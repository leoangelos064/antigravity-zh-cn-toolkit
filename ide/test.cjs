const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {JSDOM}=require('../audit/node_modules/jsdom');
const root=(process.env.AGY_TEST_APP||(fs.existsSync(__dirname+'/staged/Antigravity IDE.app')?__dirname+'/staged/Antigravity IDE.app':'/Applications/Antigravity IDE.app'))+'/Contents/Resources/app/out/';
let bootstrap=fs.readFileSync(__dirname+'/bootstrap.mjs','utf8');
bootstrap=bootstrap.slice(bootstrap.indexOf('export function isAgentFrame'),bootstrap.indexOf('function inject')).replace('export ','');
const sandbox={URL};vm.runInNewContext(bootstrap,sandbox);
for(const url of ['https://google.com/?extensionView=true&hostVariant=antigravity-ide','https://127.0.0.1:4000/','https://127.0.0.1:4000/file?extensionView=true&hostVariant=antigravity-ide','vscode-file://vscode-app/workbench.html'])assert.equal(sandbox.isAgentFrame(url),false);
assert.equal(sandbox.isAgentFrame('https://127.0.0.1:4000/?extensionView=true&hostVariant=antigravity-ide'),true);
for (const route of ['c/ef86c000-96f8-45f3-bc47-bc3b9d537f0a','settings-standalone','artifact','terminal-standalone','customizations/installed']) assert.equal(sandbox.isAgentFrame('https://127.0.0.1:4000/'+route+'?extensionView=true&hostVariant=antigravity-ide'),true);
(async()=>{
 const dom=new JSDOM('<body><button id="ui">New Conversation</button><div data-testid="user-message-content">New Project</div><div class="monaco-editor">Settings</div><code>Settings</code><div data-testid="conversation-view"><div data-markdown-root>Open Settings</div></div></body>',{runScripts:'outside-only'});
 await new Promise(r=>dom.window.addEventListener('load',r));
 const d=dom.window.document,button=d.querySelector('#ui');let clicked=0;button.onclick=()=>clicked++;
 const script=fs.readFileSync(root+'antigravity-zh-cn.js','utf8');const status=dom.window.eval(script);assert.equal(status.ready,true);assert.equal(status.version,'2026-11-21.1');assert.equal(dom.window.eval(script),status);
 assert.equal(button.textContent,'新建对话');button.click();assert.equal(clicked,1);
 assert.equal(d.querySelector('[data-testid="user-message-content"]').textContent,'New Project');assert.equal(d.querySelector('.monaco-editor').textContent,'Settings');assert.equal(d.querySelector('code').textContent,'Settings');assert.equal(d.querySelector('[data-markdown-root]').textContent,'Open Settings');
 const next=d.createElement('button');next.textContent='Settings';d.body.append(next);await new Promise(r=>setTimeout(r,30));assert.equal(next.textContent,'设置');dom.window.close();
 // The real standalone settings page labels observed before deployment.
 const settings=new JSDOM('<body></body>',{runScripts:'outside-only'});const sd=settings.window.document;
 for (const text of ['Settings','General','Appearance','Notifications','Models','Browser','Global Permissions','Permission Preset','Tool Permissions','Network Access Rules','Queued Messages']) {const button=sd.createElement('button');button.textContent=text;sd.body.append(button);}
 settings.window.eval(script);await new Promise(r=>settings.window.addEventListener('load',r));
 assert.equal(settings.window.__antigravityZhCnStatus.ready,true);
 for(const button of sd.querySelectorAll('button'))assert(/[\u4e00-\u9fff]/.test(button.textContent),button.textContent);
 settings.window.close();
 const labels=JSON.parse(fs.readFileSync(root+'nls.messages.json'));assert.equal(labels.length,16558);assert(labels.includes('编辑器设置'));console.log('PASS: 16558 NLS messages; scoped agent frame; late and duplicate initialization; dynamic UI; preserved actions, prose and code');
})().catch(e=>{console.error(e);process.exit(1)});
