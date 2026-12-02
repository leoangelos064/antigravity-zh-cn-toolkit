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
        ("console.log(`[AutoUpdater] Update available: ${info.version}`);",
         "if (require('./managed-update.cjs').isBusy()) return;\n        console.log(`[AutoUpdater] Update available: ${info.version}`);"),
        ('function checkForUpdates(isManual = false) {',
         "function checkForUpdates(isManual = false) {\n    if (require('./managed-update.cjs').isBusy()) return;"),
        ('let isManualCheck = false;', 'let isManualCheck = false;\nlet localizationUpdate;'),
        ('case types_1.UpdateState.AvailableForDownload:\n        case types_1.UpdateState.Downloading:',
         'case types_1.UpdateState.AvailableForDownload:\n            void quitAndInstall();\n            return true;\n        case types_1.UpdateState.Downloading:'),
        ('updateMenuState(MenuUpdateStep.DownloadingUpdate);\n        isManualCheck = false;',
         'localizationUpdate = info;\n        updateMenuState(MenuUpdateStep.RestartToUpdate);\n'
         '        if (isManualCheck && !isHeadless) void quitAndInstall();\n        isManualCheck = false;'),
        ("console.log(`[AutoUpdater] Up to date (${info.version})`);",
         "localizationUpdate = undefined;\n        console.log(`[AutoUpdater] Up to date (${info.version})`);"),
        ('async function quitAndInstall(isSilent = false) {',
         "async function quitAndInstall(isSilent = false) {\n"
         "    if (process.platform === 'darwin') {\n"
         "        if (!isSilent) await require('./managed-update.cjs').run(localizationUpdate, "
         + json.dumps(config) + ", (phase) => {\n"
         "            const types = types_1.UpdateState;\n"
         "            broadcastState({type: types[phase], update: {version: localizationUpdate.version}});\n"
         "            updateMenuState(phase === 'Downloading' ? MenuUpdateStep.DownloadingUpdate : MenuUpdateStep.RestartToUpdate);\n"
         "        });\n        return;\n    }"),
        ('= "重启以应用更新";', '= "更新并保留汉化…";')
    ]
    for old, new in changes:
        if script.count(old) != 1:
            raise ValueError('新版更新入口需要适配：' + old[:70])
        script = script.replace(old, new)
    ipc_path = dist / 'ipcHandlers.js'
    ipc = ipc_path.read_text()
    if "localOnly('updater:quit-and-install', () => (0, updater_1.quitAndInstall)());" not in ipc:
        raise ValueError('新版重启入口需要适配')
    old_apply = """localOnly('updater:apply', async () => {
        (0, updater_1.broadcastState)({ type: types_1.UpdateState.Ready });
    });"""
    if ipc.count(old_apply) != 1:
        raise ValueError('新版下载入口需要适配')
    ipc_path.write_text(ipc.replace(old_apply, "localOnly('updater:apply', () => (0, updater_1.quitAndInstall)());"))
    # The Hub renders an enabled title-bar button for "available for download",
    # but its click dispatcher handles only downloaded/ready. Keep its other
    # states and the remote-window preload branch under the host's control.
    preload_path = dist / 'preload.js'
    preload = preload_path.read_text()
    local_bridge = "    electron_1.contextBridge.exposeInMainWorld('electronUpdater', updaterAPI);"
    if preload.count(local_bridge) != 1:
        raise ValueError('新版桌面标题栏更新入口需要适配')
    listener = """    window.addEventListener('click', async (event) => {
        if (!event.isTrusted || !event.target?.closest?.('[data-testid="app-update-button"]')) return;
        try {
            if ((await updaterAPI.getState())?.type === 'available for download') {
                await updaterAPI.applyUpdate();
            }
        } catch (error) {
            console.error('[AutoUpdater] Title-bar update failed:', error);
        }
    }, true);"""
    preload_path.write_text(preload.replace(local_bridge, local_bridge + '\n' + listener))
    shutil.copy2(root/'managed-update.cjs', dist/'managed-update.cjs')
    path.write_text(script)
