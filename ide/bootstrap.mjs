// Author-derived localization, restricted to the Antigravity IDE agent frame.
import {app, webContents, webFrameMain} from 'electron';
import {readFileSync, appendFileSync, mkdirSync} from 'node:fs';
import {join} from 'node:path';
const translation = readFileSync(new URL('./antigravity-zh-cn.js', import.meta.url), 'utf8');
export function isAgentFrame(raw) {
  try {
    const url = new URL(raw);
    return ['http:', 'https:'].includes(url.protocol) && url.hostname === '127.0.0.1' &&
      /^\/(?:$|c\/[a-f0-9-]+\/?$|settings-standalone\/?$|artifact\/?$|terminal-standalone\/?$|customizations(?:\/[a-z0-9-]+)*\/?$)/.test(url.pathname) && url.searchParams.get('extensionView') === 'true' &&
      url.searchParams.get('hostVariant') === 'antigravity-ide';
  } catch { return false; }
}
function inject(frame) {
  try {
    if (!frame || !isAgentFrame(frame.url)) return;
    const path = new URL(frame.url).pathname;
    const scope = path === '/' ? 'home' : path.split('/')[1];
    frame.executeJavaScript(translation).then(status => {
      record(status?.ready ? 'ready' : 'not-ready', scope, status?.version);
    }).catch(error => {
      if (!frame.isDestroyed()) record('failed', scope, undefined, error?.name);
    });
  } catch { /* A frame may close while its load event is being delivered. */ }
}
function record(event, scope, version, error) {
  // Only patch health metadata is recorded, never URLs, tokens or page contents.
  try {
    const folder = join(app.getPath('userData'), 'logs');
    mkdirSync(folder, {recursive: true});
    appendFileSync(join(folder, 'zh-cn-runtime.jsonl'), JSON.stringify({
      time: new Date().toISOString(), pid: process.pid, event, scope, version, error
    }) + '\n');
  } catch { /* Diagnostic I/O must not interrupt the application. */ }
}
function attach(contents) {
  contents.on('did-frame-finish-load', (_event, _isMainFrame, processId, routingId) => {
    inject(webFrameMain.fromId(processId, routingId));
  });
  try { for (const frame of contents.mainFrame.framesInSubtree) inject(frame); } catch {}
}
app.on('web-contents-created', (_event, contents) => attach(contents));
for (const contents of webContents.getAllWebContents()) attach(contents);
