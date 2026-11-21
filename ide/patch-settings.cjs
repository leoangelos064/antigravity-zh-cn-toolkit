const fs=require('fs'),path=require('path');
const root=process.argv[2];
function tsv(name){return Object.fromEntries(fs.readFileSync(path.join(__dirname,name),'utf8').trim().split('\n').map(l=>l.split('\t')))}
const labels={...JSON.parse(fs.readFileSync(__dirname+'/settings-author-labels.json')), ...tsv('settings-reviewed.tsv')};
const enums=tsv('settings-enums-reviewed.tsv');
const normalized=Object.fromEntries(Object.entries(labels).map(([k,v])=>[k.toLowerCase(),v]));
const prelude='\nconst __agySettingsLabels='+JSON.stringify(normalized)+';\nconst __agySettingsEnums='+JSON.stringify(enums)+';\n'+
`function __agySettingLabel(text) {
  if (typeof text !== 'string') return text;
  return text.split(' › ').map(part => __agySettingsLabels[part.toLowerCase()] ?? part).join(' › ');
}
function __agySettingEnum(text) { return __agySettingsEnums[text] ?? text; }
`;
fs.writeFileSync(__dirname+'/settings-display.js',prelude);
const file=path.join(root,'out/vs/workbench/workbench.desktop.main.js');let s=fs.readFileSync(file,'utf8');
if(s.includes('const __agySettingsLabels='))throw Error('Already patched');
let a=s.indexOf('function PSa(t){'),b=s.indexOf('}var ',a);if(a<0||b<0)throw Error('Settings label formatter changed');
let part=s.slice(a,b+1);if(!part.endsWith('return t}'))throw Error('Unexpected settings formatter');
part=part.slice(0,-9)+'return __agySettingLabel(t)}';s=s.slice(0,a)+part+s.slice(b+1);
function replaceOnce(before,after){if(s.split(before).length!==2)throw Error('Expected one settings renderer: '+before);s=s.replace(before,after)}
replaceOnce('this._displayLabel=this.setting.title,this._displayCategory=this.setting.categoryLabel??null','this._displayLabel=__agySettingLabel(this.setting.title),this._displayCategory=__agySettingLabel(this.setting.categoryLabel)??null');
replaceOnce('return{text:n[g]?n[g]:f,detail:n[g]?f:"",description:p','return{text:n[g]?__agySettingLabel(n[g]):__agySettingEnum(f),detail:n[g]?f:"",description:p');
replaceOnce('`${this.productService.nameLong} Settings`','`${this.productService.nameLong} 设置`');
fs.writeFileSync(file,prelude+s);
console.log('Settings display translations:',Object.keys(labels).length,'titles,',Object.keys(enums).length,'option labels; original keys and option values retained');
