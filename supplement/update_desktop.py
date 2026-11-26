"""Install a verified Google desktop release after localization and tests."""
import argparse
import ctypes
import fcntl
import hashlib
import os
from pathlib import Path
import plistlib
import re
import signal
import subprocess
import sys
import tempfile
import time
from contextlib import redirect_stdout

ROOT = Path(__file__).resolve().parent
LIVE = Path('/Applications/Antigravity.app')
SOURCE = r'https://storage\.googleapis\.com/antigravity-public/antigravity-hub/(\d+\.\d+\.\d+)-\d+/darwin-arm/Antigravity\.zip'
GOOGLE = '=anchor apple generic and certificate leaf[subject.OU] = EQHXZ8M8AV and identifier "com.google.antigravity"'
LOG = Path.home()/'Library/Logs/Antigravity/zh-update.log'


def run(args, **kw):
    subprocess.run(args, check=True, stdout=log, stderr=log, **kw)


def version(app):
    info = plistlib.loads((app/'Contents/Info.plist').read_bytes())
    if info['CFBundleIdentifier'] != 'com.google.antigravity':
        raise ValueError('应用标识不匹配')
    return tuple(int(x) for x in info['CFBundleShortVersionString'].split('.'))


def pids():
    exe = str(LIVE/'Contents/MacOS/Antigravity')
    lines = subprocess.check_output(['/bin/ps','-axo','pid=,comm='],text=True)
    return {int(parts[0]) for line in lines.splitlines()
            if len(parts := line.split(None, 1)) == 2 and parts[1] == exe}


def swap(a,b):
    func = ctypes.CDLL(None,use_errno=True).renamex_np
    if func(os.fsencode(a),os.fsencode(b),2):
        raise OSError(ctypes.get_errno(),'无法交换应用副本')


def launch():
    run(['/usr/bin/open','-g',str(LIVE)])
    for _ in range(30):
        if pids():
            time.sleep(3)
            if pids():
                return
        time.sleep(.4)
    raise RuntimeError('启动验证失败')


def download_package(url):
    # A detached downloader may finish after its original window is closed.
    # Reuse the complete archive on the next attempt, even after a relaunch.
    folder = Path.home()/'Library/Caches/Antigravity-zh-update'
    folder.mkdir(mode=0o700, parents=True, exist_ok=True)
    archive = folder/(hashlib.sha256(url.encode()).hexdigest() + '.zip')
    if not archive.exists():
        with tempfile.NamedTemporaryFile(dir=folder) as partial:
            run(['/usr/bin/curl','--proto','=https','--fail','--silent','--show-error',
                 '--retry','2','--max-time','1200','-o',partial.name,url])
            os.link(partial.name,archive)
    return archive


def acquire_lock(lock, parent):
    deadline = time.monotonic() + 1500
    while True:
        if parent and os.getppid() != parent:
            return False
        try:
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
            return True
        except BlockingIOError:
            if time.monotonic() >= deadline:
                raise RuntimeError('前一次更新仍在进行，请稍后重试')
            time.sleep(.5)


def update(args):
    original = LIVE.stat()
    current = version(LIVE)
    with tempfile.TemporaryDirectory(prefix='.antigravity-update-',dir=LIVE.parent) as tmp:
        temp = Path(tmp)
        if args.url:
            matched = re.fullmatch(SOURCE,args.url)
            if not matched:
                raise ValueError('仅支持 Google 官方 macOS ARM64 桌面更新包')
            archive = download_package(args.url)
            if args.parent and args.parent not in pids():
                return
            source = temp/'source/Antigravity.app'
        else:
            archive = None
            source = args.official_app.resolve()
        try:
            if archive:
                run(['/usr/bin/ditto','-x','-k',archive,temp/'source'])
            run(['/usr/bin/codesign','--verify','--deep','--strict','-R',GOOGLE,source])
        except subprocess.CalledProcessError:
            if archive:
                archive.unlink(missing_ok=True)
            raise
        run(['/usr/bin/lipo','-verify_arch','arm64',source/'Contents/MacOS/Antigravity'])
        target = version(source)
        if args.url and tuple(map(int,matched[1].split('.'))) != target:
            raise ValueError('下载地址版本和签名应用不符')
        if target == current and args.url and not args.reapply:
            archive.unlink(missing_ok=True)
            return
        if target < current or (target == current and not args.reapply):
            raise ValueError('安装包必须比当前版本更新')
        stage = temp/'result/Antigravity.app'
        env = dict(os.environ, AGY_MANAGED_UPDATE='1', AGY_DESKTOP_BASELINE=str(source),
                   AGY_DESKTOP_OUTPUT=str(stage), AGY_TEST_DESKTOP=str(stage), PYTHONDONTWRITEBYTECODE='1')
        run([sys.executable,ROOT/'build.py'],env=env)
        for test in [ROOT/'test.cjs',ROOT.parent/'audit/test-plugin.cjs',ROOT/'test-managed.cjs']:
            run(['node',test],env=env)
        if version(stage) != target:
            raise ValueError('构建版本不匹配')
        if args.parent:
            if args.parent not in pids():
                return
            print('READY',file=sys.__stdout__,flush=True)
            if sys.stdin.readline().strip() != 'install':
                return
        else:
            for pid in pids():
                os.kill(pid,signal.SIGTERM)
        for _ in range(300):
            if not pids():
                break
            time.sleep(.2)
        if pids() or not os.path.samestat(original,LIVE.stat()):
            raise RuntimeError('应用仍在运行或已发生变化，取消替换')
        swap(stage,LIVE)
        try:
            run(['/usr/bin/codesign','--verify','--deep','--strict',LIVE])
            launch()
        except BaseException:
            swap(stage,LIVE)
            for pid in pids():
                os.kill(pid,signal.SIGTERM)
            for _ in range(25):
                if not pids(): break
                time.sleep(.2)
            launch()
            raise
        if archive:
            archive.unlink(missing_ok=True)
        print('已升级至','.'.join(map(str,target)),file=log,flush=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    source = parser.add_mutually_exclusive_group(required=True)
    source.add_argument('--url')
    source.add_argument('--official-app',type=Path)
    parser.add_argument('--parent',type=int)
    parser.add_argument('--reapply', action='store_true', help='从同版本官方安装包重新构建汉化')
    args = parser.parse_args()
    LOG.parent.mkdir(parents=True,exist_ok=True)
    with LOG.open('a') as log, redirect_stdout(log):
        try:
            if not acquire_lock(log, args.parent):
                sys.exit(0)
            print(time.strftime('%Y-%m-%d %H:%M:%S'),'开始检查更新包',file=log,flush=True)
            update(args)
        except Exception as exc:
            print(str(exc),file=log,flush=True)
            sys.exit(1)
