"""Connect the tested macOS update actions to the localization builder."""
import json
import shutil
import sys
from pathlib import Path


def configure(dist, root):
    path = dist / 'updater.js'
    script = path.read_text()
    config = {'python': sys.executable, 'script': str(root / 'update_desktop.py'),
              'nodeDir': str(Path(shutil.which('node')).parent)}
    changes = [
        ('electron_updater_1.autoUpdater.autoDownload = true;',
         'electron_updater_1.autoUpdater.autoDownload = false;'),
        ("electron_1.app.isPackaged && process.platform !== 'win32';",
         "false; // The verified localization installer handles app replacement."),
        ('let isManualCheck = false;', 'let isManualCheck = false;\nlet localizationUpdate;'),
        ('type: types_1.UpdateState.AvailableForDownload,',
         'type: types_1.UpdateState.Ready,'),
        ('updateMenuState(MenuUpdateStep.DownloadingUpdate);\n        isManualCheck = false;',
         'localizationUpdate = info;\n        updateMenuState(MenuUpdateStep.RestartToUpdate);\n'
         '        if (isManualCheck && !isHeadless) void quitAndInstall();\n        isManualCheck = false;'),
        ("console.log(`[AutoUpdater] Up to date (${info.version})`);",
         "localizationUpdate = undefined;\n        console.log(`[AutoUpdater] Up to date (${info.version})`);"),
        ('async function quitAndInstall(isSilent = false) {',
         "async function quitAndInstall(isSilent = false) {\n"
         "    if (process.platform === 'darwin') {\n"
         "        if (!isSilent) await require('./managed-update.cjs').run(localizationUpdate, "
         + json.dumps(config) + ");\n        return;\n    }"),
        ('= "重启以应用更新";', '= "更新并保留汉化…";')
    ]
    for old, new in changes:
        if script.count(old) != 1:
            raise ValueError('新版更新入口需要适配：' + old[:70])
        script = script.replace(old, new)
    ipc = (dist / 'ipcHandlers.js').read_text()
    if "localOnly('updater:quit-and-install', () => (0, updater_1.quitAndInstall)());" not in ipc:
        raise ValueError('新版重启入口需要适配')
    shutil.copy2(root/'managed-update.cjs', dist/'managed-update.cjs')
    path.write_text(script)
