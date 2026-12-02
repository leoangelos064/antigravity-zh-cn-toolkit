const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict'),path=require('path');
const dist=path.join(process.env.AGY_TEST_DESKTOP||'/Applications/Antigravity.app','Contents/Resources/app/dist');
const requireFromApp=require('node:module').createRequire(path.join(dist,'customScheme.js'));
let handlers={},passed=0;
const ctx={exports:{},Response,Headers,URL,console,__dirname:dist,require(n){
 if(n==='electron')return {protocol:{handle(k,f){handlers[k]=f}}};
 // The separate MCP guest scheme is outside the Swarm handler under test.
 if(n==='./mcpAppViews') { requireFromApp.resolve(n); return {MCP_APP_VIEW_SCHEME:'agy-mcp-app'}; }
 if(n==='./faviconStore')return {FAVICON_SCHEME:'agy-favicon'};
 if(n==='./redirects')return {fetchWithoutFollowing:async()=>new Response('/* ORIGINAL PLUGIN */',{headers:{'content-type':'application/javascript','content-security-policy':"default-src 'self'",'content-length':'21'}}),pluginResponse:r=>{passed++;return r}};
 return requireFromApp(n);
}};
vm.runInNewContext(fs.readFileSync(path.join(dist,'customScheme.js'),'utf8'),ctx);ctx.exports.registerCustomSchemeHandlers();
ctx.exports.extensionAuthorities.set('swarm--swarm_board-123','http://localhost:123');ctx.exports.extensionAuthorities.set('other-plugin-123','http://localhost:123');
(async()=>{
 for(const [host,file,patched] of [['swarm--swarm_board-123','/app.js',true],['swarm--swarm_board-123','/narrator_bootstrap.js',false],['other-plugin-123','/app.js',false]]){
 const r=await handlers.plugin({url:'plugin://'+host+file,method:'GET'}),s=await r.text();assert.equal(s.includes('supplementalTemplates'),patched);assert.ok(s.startsWith('/* ORIGINAL PLUGIN */'));assert.equal(r.headers.get('content-security-policy'),"default-src 'self'");if(patched){assert.equal(r.headers.get('content-length'),null);assert.equal(r.headers.get('cache-control'),'no-store');}
 }
 assert.equal(passed,3);const denied=await handlers.plugin({url:'plugin://unknown/app.js',method:'GET'});assert.equal(denied.status,404);
 console.log('PASS: only registered Swarm app.js localized; other scripts/plugins and response security handling preserved');
})().catch(e=>{console.error(e);process.exit(1)});
