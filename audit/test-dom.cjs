const fs=require('fs'),assert=require('node:assert/strict');
const {JSDOM}=require('jsdom');
const js=fs.readFileSync(__dirname+'/../supplement/injection.js','utf8');
const next=()=>new Promise(r=>setTimeout(r,20));
(async()=>{
 const dom=new JSDOM(`<body><div id="empty"><span>No projects found</span></div><button id="a" title="Play replay">Play replay</button><div data-testid="conversation-view"><div data-markdown-root><p id="prose">Open settings</p><button id="table" aria-label="Table options">Table options</button></div></div><div data-testid="user-message-content" id="user">New Project</div><div contenteditable="true" id="edit">Settings</div><code id="code">Open Settings</code><span data-testid="file-title-name" id="file">New Project</span><div class="msg-body" id="post">Settings</div></body>`,{runScripts:'outside-only'});
 const d=dom.window.document,span=d.querySelector('#empty span'),button=d.querySelector('#a');let clicked=0;button.onclick=()=>clicked++;
 dom.window.eval(js);d.dispatchEvent(new dom.window.Event('DOMContentLoaded'));await next();
 assert.equal(d.querySelector('#empty span'),span);assert.equal(d.querySelector('#a'),button);button.click();assert.equal(clicked,1);
 assert.equal(button.textContent,'播放回放');button.setAttribute('title','Pause replay');await next();assert.equal(button.title,'暂停回放');
 for(const [id,t] of Object.entries({prose:'Open settings',user:'New Project',edit:'Settings',code:'Open Settings',file:'New Project',post:'Settings'}))assert.equal(d.getElementById(id).textContent,t,id);
 assert.equal(d.getElementById('table').textContent,'表格选项');assert.equal(d.getElementById('table').getAttribute('aria-label'),'表格选项');
 let n=d.createElement('button');n.textContent='Close preview';d.body.append(n);await next();assert.equal(n.textContent,'关闭预览');dom.window.close();
 // Run the actual Swarm markup through the same author-derived engine.
 const html=fs.readFileSync(require('node:path').join(require('node:os').homedir(), '.gemini/antigravity/builtin/plugins/swarm/sidecars/swarm_board/index.html'),'utf8');
 const sw=new JSDOM(html,{runScripts:'outside-only'});sw.window.eval(js);sw.window.document.dispatchEvent(new sw.window.Event('DOMContentLoaded'));await next();
 const sd=sw.window.document;assert.equal(sd.querySelector('#empty-title').textContent,'此对话尚无智能体群');assert.equal(sd.querySelector('#replay-play').getAttribute('aria-label'),'播放回放');
 sd.querySelector('#empty-body').innerHTML='Open this pane from a conversation to see its swarm. Swarms started there appear here automatically; start one with <code>/swarm</code>.';await next();assert.match(sd.querySelector('#empty-body').textContent,/从对话中打开此面板/);assert.equal(sd.querySelector('#empty-body code').textContent,'/swarm');
 fs.writeFileSync(__dirname+'/swarm-translated-test.html',sd.documentElement.outerHTML);sw.window.close();
 console.log('PASS: original DOM nodes/actions preserved; prose/editor/code/filenames/posts untouched; attributes and new nodes localized; actual Swarm markup localized');
})().catch(e=>{console.error(e);process.exit(1)});
