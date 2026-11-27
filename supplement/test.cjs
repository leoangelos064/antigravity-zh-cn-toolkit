const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const base=__dirname;
const js=fs.readFileSync(base+'/injection.js','utf8').replace('  function checkEmptyContainer(el) {','  globalThis.translateForTest = translateText;\n  function checkEmptyContainer(el) {');
const context={document:{addEventListener(){}},MutationObserver:class{constructor(){} observe(){}},console};
vm.runInNewContext(js,context);
const t=context.translateForTest;
const phrases=JSON.parse(fs.readFileSync(base+'/phrases.json','utf8'));
for(const [a,b] of Object.entries(phrases))assert.equal(t(a),b,a);
assert.equal(t('Hey Ada, what should we build today?'),'你好，Ada，今天想做点什么？');
assert.equal(t("Good to see you, Ada. What's next?"),'很高兴见到你，Ada。接下来做什么？');
assert.equal(t('Welcome back, Ada. Where should we pick up?'),'欢迎回来，Ada。从哪里继续？');
assert.equal(t('Shortcut ⌘K for Open Conversation Picker'),'打开对话选择器的快捷键：⌘K');
assert.equal(t('Remove shortcut ⌘K for Open Conversation Picker'),'移除“打开对话选择器”的快捷键 ⌘K');
assert.equal(t('Gemini 4 Argon Weekly Limit'),'Gemini 4 Argon 每周限额');
assert.equal(t('Select model, current: Gemini 4 Hydrogen High'),'选择模型，当前：Gemini 4 Hydrogen 高');
assert.equal(t('Select model, current: Gemini 4 Neon Medium'),'选择模型，当前：Gemini 4 Neon 中');
assert.equal(t('Select model, current: Custom $& High'),'选择模型，当前：Custom $& High');
assert.equal(t('Proxy'),'代理');
assert.equal(t('Where the agent runs, current: This Computer'),'智能体运行位置，当前：本机');
assert.equal(t('Where the agent runs, current: my-host'),'智能体运行位置，当前：my-host');
for (const [original, expected] of [
 ['3/3 steps. Show plan','已完成 3/3 步，展开计划'],
 ['2/5 steps · 1 failed · 2 skipped. Hide plan','已完成 2/5 步 · 1 步失败 · 已跳过 2 步，收起计划'],
 ['0/4 steps','已完成 0/4 步'],
 ['Conversation: A $& B','对话：A $& B'],
 ['Global: Installed in ~/.gemini/config/rules','全局，安装位置：~/.gemini/config/rules'],
 ['Filter skills and rules: Built In','筛选技能和规则：内置'],
 ['Move this conversation to "my-project"?','将此对话移至“my-project”吗？']
]) assert.equal(t(original), expected, original);
let current;
const Menu={buildFromTemplate:x=>x,setApplicationMenu:x=>{current=x;}};
vm.runInNewContext(fs.readFileSync(base+'/menu-injection.js','utf8'),{require:()=>({Menu}),console});
const handler=()=>42;
const item={label:'New Window',click:handler,accelerator:'CmdOrCtrl+Shift+N'};
const menu={items:[{label:'File',submenu:{items:[item]}}]};
Menu.setApplicationMenu(menu);
assert.equal(current,menu);assert.equal(current.items[0].label,'文件');
assert.equal(item.label,'新建窗口');assert.equal(item.click,handler);assert.equal(item.click(),42);
assert.equal(item.accelerator,'CmdOrCtrl+Shift+N');
console.log('PASS:',Object.keys(phrases).length,'exact labels; dynamic names/shortcuts; native menu identity/actions');
