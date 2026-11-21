const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const app=process.env.AGY_TEST_APP||(fs.existsSync(__dirname+'/staged/Antigravity IDE.app')?__dirname+'/staged/Antigravity IDE.app':'/Applications/Antigravity IDE.app');
const wb=fs.readFileSync(app+'/Contents/Resources/app/out/vs/workbench/workbench.desktop.main.js','utf8');
const helper=fs.readFileSync(__dirname+'/settings-display.js','utf8');
const context={MSa:new Set(['css','html','http','json','php','scss','uri','wsl']),D$:new Map(),ZUi:t=>t};vm.createContext(context);vm.runInContext(helper,context);
function extract(s,a,b){const start=s.indexOf(a);assert(start>=0,a);const end=s.indexOf(b,start);assert(end>start,b);return s.slice(start,end)}
vm.runInContext(extract(wb,'function PSa(t){','var kUu=')+extract(wb,'function Gxe(t,','function E3u('),context);
for(const [key,label] of Object.entries({'files.autoSave':'自动保存','editor.fontSize':'字体大小','editor.fontFamily':'字体系列','editor.renderWhitespace':'显示空白字符','editor.autoClosingBrackets':'自动闭合括号','editor.lineHeight':'行高','editor.tabSize':'制表符宽度','editor.detectIndentation':'检测缩进','workbench.editor.closeOnFileDelete':'文件删除后关闭','terminal.integrated.defaultProfile':'默认配置','git.enableSmartCommit':'启用智能提交'}))assert.equal(context.Gxe(key).label,label,key);
assert.equal(context.Gxe('terminal.integrated.fontSize').category,'终端 › 集成终端');
const labels=JSON.parse(fs.readFileSync(__dirname+'/settings-labels.json'));
const technical=new Set(['Antigravity','Antigravity SSH','Emmet','Git','Grunt','Gulp','Jake','Less','Linux','Markdown','Ripgrep','WSL','Windows']);
for(const label of labels){const actual=context.__agySettingLabel(label);if(!technical.has(label)&&actual===label)throw Error('Unreviewed settings heading: '+label)}
// Execute the installed enum renderer with real callback code; translated labels must keep original stored values.
const body=extract(wb,'const n=t.setting.enumItemLabels?','}},sWu=');
context.ae=class{};context.V1a=String;context.m=()=>'';context.Pn=()=>{};context.LMn=x=>x;
vm.runInContext('globalThis.renderEnum=function(t,e,i){'+body+'}',context);
for(const values of [['off','afterDelay','onFocusChange','onWindowChange'],['none','selection','all'],['line','block','underline'],['auto','on','off']]){
 let shown,selected,stored;
 const t={setting:{key:'editor.example',enum:values,enumDescriptions:values.map(()=> '说明')},defaultValue:values[0],value:values[1],hasPolicyValue:false};
 const e={elementDisposables:{add(){}},selectBox:{setOptions(v){shown=v},setAriaLabel(){},setEnabled(){},select(v){selected=v}},enumDescriptionElement:{}};
 context.renderEnum(t,e,v=>stored=v);assert.equal(selected,1);assert.equal(shown[0].text,context.__agySettingEnum(values[0]));
 values.forEach((value,index)=>{e.onChange(index);assert.equal(stored,value)});assert.deepEqual(t.setting.enum,values);
}
assert(wb.includes('i(l&&f===0?t.defaultValue:s[f])'));assert(!context.__agySettingLabel('editor.fontSize').includes('字体'));
assert(wb.includes('`${this.productService.nameLong} 设置`'));
console.log('PASS:',labels.length,'settings segments reviewed; real formatter and enum renderer verified; original setting keys, values, and selection callbacks preserved');
