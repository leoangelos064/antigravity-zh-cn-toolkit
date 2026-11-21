const fs=require('fs'),vm=require('vm'),path=require('path');
const acorn=require('../audit/node_modules/acorn');
const root=process.argv[2];
let engine=fs.readFileSync(__dirname+'/../supplement/injection.js','utf8');
engine=engine.slice(0,engine.indexOf('  const observer ='))+'  return translateText;\n})();';
const translate=vm.runInNewContext(engine,{}),overrides=JSON.parse(fs.readFileSync(__dirname+'/overrides.json'));
function tr(t){return overrides[t]??translate(t)}
const file=path.join(root,'extensions/agy/vscode/extension.js');let source=fs.readFileSync(file,'utf8');
const start=source.indexOf('const Qo={unknown:'),end=source.indexOf('Po.showStatusMenu=Xo;',start);if(start<0||end<0)throw Error('Status menu scope changed');
const part=source.slice(start,end);const tree=acorn.parse(part,{ecmaVersion:'latest'}),edits=[];
function walk(node){if(!node||typeof node!=='object')return;if(node.type==='Property'&&['text','label','tooltip','placeHolder'].includes(node.key.name)&&node.value.type==='Literal'&&typeof node.value.value==='string'){
 const v=tr(node.value.value);if(v!==node.value.value)edits.push([node.value.start,node.value.end,JSON.stringify(v)]);
}for(const [k,v]of Object.entries(node)){if(k==='start'||k==='end')continue;if(Array.isArray(v))v.forEach(walk);else if(v&&typeof v==='object')walk(v)}}walk(tree);
let result=part;for(const [a,b,value] of edits.sort((a,b)=>b[0]-a[0]))result=result.slice(0,a)+value+result.slice(b);
result=result.replace('signed in as ${b.email}','已登录：${b.email}');
source=source.slice(0,start)+result+source.slice(end);source=source.replace('b.title=`${m} Settings`','b.title=`${m} 设置`');for(const [before,after] of [
 ['${Ev("Loading Antigravity...")}','${Ev("正在加载 Antigravity…")}'],
 ['<div class="product-subtitle">for VS Code</div>','<div class="product-subtitle">适用于 VS Code</div>']
]) {if(!source.includes(before))throw Error('Loading screen marker changed');source=source.replaceAll(before,after)}
fs.writeFileSync(file,source);
// Manifest display fields only; command IDs, schema defaults and paths are retained.
const manifest=path.join(root,'extensions/agy/package.json'),j=JSON.parse(fs.readFileSync(manifest));const missed=[];
function localize(obj){if(!obj||typeof obj!=='object')return;for(const [key,value]of Object.entries(obj)){
 if(['title','description','displayName','category','markdownDescription'].includes(key)&&typeof value==='string'){
  const translated=tr(value);obj[key]=translated;if(translated===value&&/[a-z]{3}/i.test(value))missed.push(value);
 }else if(typeof value==='object')localize(value);
}}localize(j);fs.writeFileSync(manifest,JSON.stringify(j,null,2)+'\n');fs.writeFileSync(__dirname+'/extension-remaining.json',JSON.stringify([...new Set(missed)],null,2));console.log('Localized extension status menu',edits.length,'entries; manifest remaining',missed.length);
