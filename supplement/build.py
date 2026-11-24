from pathlib import Path
import importlib.util, json, subprocess, shutil, os

root = Path(__file__).resolve().parent
baseline_path = os.environ.get('AGY_DESKTOP_BASELINE')
if not baseline_path:
    raise SystemExit('旧应用备份已清理。重新构建时，请用 AGY_DESKTOP_BASELINE 指定仅应用作者补丁的相同版本应用路径。')
baseline = Path(baseline_path)
assert baseline.is_dir(), '基础应用路径不存在'
vendor = root.parent / 'Antigravity-Patcher.py'
spec = importlib.util.spec_from_file_location('vendor', vendor)
mod = importlib.util.module_from_spec(spec)
spec.loader.exec_module(mod)
phrases = json.loads((root / 'phrases.json').read_text())
dom = mod.DOM_TRANSLATOR_INJECTION.replace('  const coreWords = {',
    '  // Additional labels observed in 2.33.0; original engine retained.\n'
    '  Object.assign(dictionary, ' + json.dumps(phrases, ensure_ascii=False, indent=2) + ');\n\n  const coreWords = {', 1)
dom = dom.replace('    // Dynamic Regex Translations', (root / 'dynamic.js').read_text() + '\n    // Dynamic Regex Translations', 1)
rules = json.loads((root / 'template-rules.json').read_text())
dom = dom.replace('  function translateText(text) {',
    '  const supplementalTemplates = ' + json.dumps([[r['pattern'],r['target'],r['fixed']] for r in rules], ensure_ascii=False) + '.map(([p,t,f]) => [new RegExp(p),t,f]);\n  function translateText(text) {',1)
dom = dom.replace('    // Dynamic Regex Translations', '''    for (const [pattern, target, fixed] of supplementalTemplates) {
      if (fixed < 12 && trimmed.split(/\\s+/).length > 9) continue;
      const match = trimmed.match(pattern);
      if (match) return text.replace(trimmed, target.replace(/\\$\\{(\\d+)\\}/g, (_, n) => match[Number(n)] || ''));
    }
    // Dynamic Regex Translations''',1)
# Keep the author's translator, adding a scope guard so UI translations do not
# rewrite authored messages, editor contents, filenames, or plugin board posts.
protected = 'pre, code, script, style, .monaco-editor, [contenteditable="true"], [data-lexical-editor], [data-testid="user-message-content"], [data-testid="file-title-name"], #swarm-title, #raw, .msg-body, .ov-body, .o2-runt, .o2-runnote:not(.o2-live), .o2-sttxt, .o2-tvcap, .o2-rcap'
dom = dom.replace("closest('pre, code, .monaco-editor')", 'closest(' + json.dumps(protected) + ')')
dom = dom.replace('      // Recursively process child nodes', '      if (node.closest && node.closest(' + json.dumps(protected) + ')) return;\n      // Recursively process child nodes')
dom = dom.replace('      const translated = translateText(node.textContent);', '''      // Preserve authored prose while allowing its own table/action controls.
      if (node.parentElement?.closest('[data-markdown-root]') &&
          !node.parentElement.closest('button, [role="button"], [role="menuitem"]')) return;
      const translated = translateText(node.textContent);''',1)
# The vendor's empty-state decoration replaces React-owned child elements and
# caused layout/content mismatches. Translate text only; keep the real nodes.
dom = dom.replace('  function checkEmptyContainer(el) {', '  function checkEmptyContainer(el) {\n    return false; // Preserve application-owned layout and event bindings.')
# Attribute-only changes occur when tooltips and icon buttons change state.
dom = dom.replace("} else if (mutation.type === 'characterData') {", "} else if (mutation.type === 'characterData' || mutation.type === 'attributes') {")
dom = dom.replace('      characterData: true', "      characterData: true, attributes: true, attributeFilter: ['title','aria-label','placeholder']")
(root / 'injection.js').write_text(dom)
extra_menu = {
    'Docs':'文档', 'Speech':'语音', 'Start Speaking':'开始朗读', 'Stop Speaking':'停止朗读',
    'Bring All to Front':'全部置于前台', 'Toggle Developer Tools':'切换开发者工具',
    'Paste and Match Style':'粘贴并匹配样式', 'Zoom':'缩放', 'Close Tab':'关闭标签页',
    'Show Tab Bar':'显示标签栏', 'Show All Tabs':'显示所有标签页',
    'Merge All Windows':'合并所有窗口', 'Move Tab to New Window':'将标签页移到新窗口',
    'Debug Console':'调试控制台', 'Toggle Debug Console':'切换调试控制台',
    'Confirm Quit':'确认退出', 'Quit':'退出', 'Cancel':'取消',
    'Delete':'删除', 'Substitutions':'替换', 'Show Substitutions':'显示替换',
    'Smart Quotes':'智能引号', 'Smart Dashes':'智能破折号', 'Text Replacement':'文本替换'
}
menu = mod.MENU_TRANSLATOR_INJECTION.replace('  function translateMenu(menuItem) {',
    '  Object.assign(menuTranslationMap, ' + json.dumps(extra_menu, ensure_ascii=False) + ');\n  function translateMenu(menuItem) {', 1)
# v2.33 modifies an existing menu rather than rebuilding it. Run the author's
# own translateMenu on that path too; preserve actual MenuItem instances/actions.
menu = menu.replace('      Menu.__isTranslated = true;', '''      const originalSetApplicationMenu = Menu.setApplicationMenu;
      Menu.setApplicationMenu = function(menu) {
        if (menu && Array.isArray(menu.items)) menu.items.forEach(translateMenu);
        return originalSetApplicationMenu.call(this, menu);
      };
      Menu.__isTranslated = true;''', 1)
(root / 'menu-injection.js').write_text(menu)
app = Path(os.environ.get('AGY_DESKTOP_OUTPUT', root / 'staged/Antigravity.app'))
app.parent.mkdir(exist_ok=True)
assert not app.exists(), 'Do not overwrite an existing staged application'
assert baseline.is_dir()
subprocess.run(['ditto',str(baseline),str(app)],check=True)
dist = app / 'Contents/Resources/app/dist'
resources = app / 'Contents/Resources'
if (resources/'app.asar').exists() and not dist.exists():
    mod.extract_asar(str(resources/'app.asar'), str(resources/'app'))
    unpacked = resources/'app.asar.unpacked'
    if unpacked.is_dir():
        shutil.copytree(unpacked, resources/'app', dirs_exist_ok=True, symlinks=True)
    (resources/'app.asar').rename(resources/'app.asar.disabled')
    for name, script in [('preload.js', mod.DOM_TRANSLATOR_INJECTION), ('menu.js', mod.MENU_TRANSLATOR_INJECTION)]:
        with (dist/name).open('a') as stream:
            stream.write('\n' + script + '\n')
    for name, pairs in [('tray.js', [("'Show Antigravity'", "'显示 Antigravity'"), ("'Quit'", "'退出'")]),
                        ('loadingOverlay.js', [('>Loading Antigravity<', '>正在加载 Antigravity<')])]:
        file = dist/name
        if file.exists():
            source = file.read_text()
            for old, new in pairs:
                source = source.replace(old, new)
            file.write_text(source)
for filename, old, new in [('preload.js',mod.DOM_TRANSLATOR_INJECTION,dom),('menu.js',mod.MENU_TRANSLATOR_INJECTION,menu)]:
    path = dist / filename
    text = path.read_text()
    assert text.count(old) == 1, filename
    path.write_text(text.replace(old,new,1))
# Keep the updater's label-to-action lookup consistent with its displayed text.
path = dist / 'updater.js'
text = path.read_text()
for source,target in [('Check for Updates','检查更新'),('Checking for Updates...','正在检查更新...'),('Downloading Update...','正在下载更新...'),('Restart to Update','重启以应用更新')]:
    text = text.replace('= "'+source+'";', '= "'+target+'";')
path.write_text(text)
# Menu lookup must still work if the already translated menu is reused.
path = dist / 'menu.js'
text = path.read_text().replace("item.label === 'View'", "(item.label === 'View' || item.label === '视图')")
text = text.replace('item.label === submenuLabel', "(item.label === submenuLabel || item.label === ({File:'文件',Edit:'编辑',View:'视图',Window:'窗口',Help:'帮助'}[submenuLabel]))")
path.write_text(text)
path = dist / 'main.js'
text = path.read_text()
for source,target in [('Cancel','取消'),('Quit','退出'),('Confirm Quit','确认退出'),('Are you sure you want to quit?','确定要退出吗？'),('There may be agents or background tasks running.','可能仍有智能体或后台任务在运行。')]:
    text = text.replace("'"+source+"'", "'"+target+"'")
path.write_text(text)
# Built-in plugins are unpacked again at startup. Localize only the Swarm
# board's own frontend response so no generated/user document is touched.
path = dist / 'customScheme.js'
text = path.read_text()
original = '''            const response = await (0, redirects_1.fetchWithoutFollowing)(targetUrl.href, request);
            return (0, redirects_1.pluginResponse)(response, targetUrl, url);'''
replacement = '''            let response = await (0, redirects_1.fetchWithoutFollowing)(targetUrl.href, request);
            if (/^swarm--swarm_board-/.test(url.hostname) && url.pathname === '/app.js' &&
                request.method === 'GET' && response.status === 200 &&
                /(?:javascript|ecmascript)/i.test(response.headers.get('content-type') || '')) {
                const headers = new Headers(response.headers);
                headers.delete('content-length');
                headers.delete('content-encoding');
                headers.delete('etag');
                headers.set('cache-control', 'no-store');
                const source = await response.text();
                const translation = require('node:fs').readFileSync(require('node:path').join(__dirname, 'swarm-zh-cn.js'), 'utf8');
                response = new Response(source + '\\n;' + translation, { status: response.status, statusText: response.statusText, headers });
            }
            return (0, redirects_1.pluginResponse)(response, targetUrl, url);'''
assert text.count(original)==1
path.write_text(text.replace(original,replacement,1))
(dist/'swarm-zh-cn.js').write_text(dom)
from native_zh import localize_native
localize_native(dist)
if os.environ.get('AGY_MANAGED_UPDATE') == '1':
    from managed_update import configure
    configure(dist, root)
    subprocess.run(['node','--check',str(dist/'managed-update.cjs')],check=True)
for filename in ['preload.js','menu.js','updater.js','main.js','tray.js','customScheme.js','swarm-zh-cn.js']:
    subprocess.run(['node','--check',str(dist/filename)],check=True)
subprocess.run(['codesign','--force','--sign','-','--options=0','--preserve-metadata=entitlements',str(app)],check=True)
subprocess.run(['codesign','--verify','--deep','--strict',str(app)],check=True)
print('Supplemented vendor patch staged; added exact labels:',len(phrases))
