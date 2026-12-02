const assert = require('node:assert/strict');
const {EventEmitter} = require('node:events');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const app = process.env.AGY_TEST_DESKTOP || '/Applications/Antigravity.app';
const dist = path.join(app, 'Contents/Resources/app/dist');
const autoUpdater = new EventEmitter();
const item = {};
const calls = [];
let busy = false;
const modules = {
    'electron-updater': {autoUpdater},
    electron: {app: {isPackaged: true, getVersion: () => '2.35.0'}, Menu: {getApplicationMenu: () => ({getMenuItemById: () => item})}},
    './utils': {getHubWindows: () => []},
    './types': require(path.join(dist, 'types.js')),
    './services/settingsService': {SettingKey: {AUTO_CHECK_FOR_UPDATES: 'auto'}},
    './managed-update.cjs': {isBusy: () => busy, run: (release, tools, phase) => calls.push({release, tools, phase})}
};
const api = {};
const context = {exports: api, require: n => modules[n] || require(n), process, setTimeout() {}, console};
vm.runInNewContext(fs.readFileSync(path.join(dist, 'updater.js'), 'utf8'), context);
api.initAutoUpdater(false, {onSettingChanged(){}});
assert.equal(autoUpdater.autoDownload, false);
assert.equal(autoUpdater.autoInstallOnAppQuit, false);
const release = {version: '99.0.0', files: [{url: 'https://example.invalid/test.zip'}]};
autoUpdater.emit('update-available', release);
assert.equal(api.getLastState().type, 'available for download');
assert.equal(item.enabled, true);
assert.equal(calls.length, 0);
assert.equal(api.getLastState().update.version, release.version);
api.updateActions[item.label]();
assert.equal(calls.length, 1);
assert.equal(calls[0].release, release);
assert.equal(api.applyHostUpdate(), true);
assert.equal(calls.length, 2);
busy = true;
calls[0].phase('Downloading');
autoUpdater.emit('update-available', release);
assert.equal(api.getLastState().type, 'downloading');
assert.equal(item.enabled, false);
calls[0].phase('Ready');
assert.equal(api.getLastState().type, 'ready');
assert(fs.existsSync(calls[0].tools.script));
assert(fs.existsSync(calls[0].tools.python));
// Exercise the installed preload's title-bar listener through the same IPC
// channels as the Hub, including clicks on a child of its compact button.
async function testTitlebar() {
    const ipc = fs.readFileSync(path.join(dist, 'ipcHandlers.js'), 'utf8');
    const handlers = {};
    for (const channel of ['updater:get-state', 'updater:apply']) {
        const start = ipc.indexOf("localOnly('" + channel + "'");
        assert.notEqual(start, -1, channel);
        const registration = channel === 'updater:apply'
            ? ipc.slice(start, ipc.indexOf('\n', start))
            : ipc.slice(start, ipc.indexOf('});', start) + 3);
        vm.runInNewContext(registration, {updater_1: api, localOnly: (name, fn) => { handlers[name] = fn; }});
    }
    let click;
    const electron = {
        contextBridge: {exposeInMainWorld() {}},
        ipcRenderer: {on() {}, invoke: async name => handlers[name]?.()}
    };
    const window = {addEventListener(type, fn, capture) { if (type === 'click' && capture) click = fn; }};
    vm.runInNewContext(fs.readFileSync(path.join(dist, 'preload.js'), 'utf8'), {
        require: () => electron, window, process, exports: {}, console,
        document: {addEventListener() {}}, MutationObserver: class {}
    });
    const event = {isTrusted: true, target: {closest: selector => selector === '[data-testid="app-update-button"]'}};
    busy = false;
    autoUpdater.emit('update-available', release);
    const before = calls.length;
    await click({...event, target: {closest: () => null}});
    await click({...event, isTrusted: false});
    assert.equal(calls.length, before);
    await click(event);
    assert.equal(calls.length, before + 1);
    assert.equal(calls.at(-1).release, release);
    calls.at(-1).phase('Downloading');
    await click(event);
    calls.at(-1).phase('Ready');
    await click(event);
    assert.equal(calls.length, before + 1);
    console.log('PASS: title-bar button and native menu route to the managed installer; other controls and phases preserved');
}
testTitlebar().catch(error => { console.error(error); process.exitCode = 1; });
