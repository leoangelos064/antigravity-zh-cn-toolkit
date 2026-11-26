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
    './types': {UpdateState: {Idle: 'idle', AvailableForDownload: 'available', Ready: 'ready', Downloading: 'downloading'}},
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
assert.equal(api.getLastState().type, 'available');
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
console.log('PASS: background detection, menu action and localization installer routing');
