from pathlib import Path
import json,re,shutil,subprocess,hashlib,base64,os

ROOT=Path(__file__).resolve().parent
LIVE=Path('/Applications/Antigravity IDE.app')
BASELINE_PATH=os.environ.get('AGY_IDE_BASELINE')
if not BASELINE_PATH:
    raise SystemExit('旧应用备份已清理。重新构建时，请用 AGY_IDE_BASELINE 指定相同版本的未汉化应用路径。')
BACKUP=Path(BASELINE_PATH)
assert BACKUP.is_dir(), '原版应用路径不存在'
STAGE=ROOT/'staged/Antigravity IDE.app'
PACK=next((Path.home()/'.antigravity-ide/extensions').glob('ms-ceintl*/translations/main.i18n.json'))
print('Confirmed source/backup/staging:', LIVE, BACKUP, STAGE)
assert LIVE.is_dir() and not STAGE.exists()
if BACKUP.exists():
    assert json.loads((LIVE/'Contents/Resources/app/product.json').read_text())['commit']==json.loads((BACKUP/'Contents/Resources/app/product.json').read_text())['commit'], 'IDE version changed; rebase the patch before rebuilding'
STAGE.parent.mkdir(exist_ok=True)
subprocess.run(['cp','-cR',str(BACKUP),str(STAGE)],check=True)
app=STAGE/'Contents/Resources/app'; out=app/'out'
original=json.loads(PACK.read_text())
packbackup=ROOT/'main.original.i18n.json'
if not packbackup.exists():shutil.copy2(PACK,packbackup)
data=json.loads(packbackup.read_text())
overrides=json.loads((ROOT/'overrides.json').read_text())
extra=json.loads((ROOT/'from-existing-pack.json').read_text())
remaining=json.loads((ROOT/'remaining-nls.json').read_text())
manual={}
for line in (ROOT/'manual.tsv').read_text().splitlines():
    index,value=line.split('\t',1);manual[int(index)]=value.replace('\\n','\n')
assert len(manual)==len(remaining)==281
for i,item in enumerate(remaining,1):extra.append({**item,'translation':manual[i]})
for item in extra:
    assert sorted(re.findall(r'\{\d+\}',item['text']))==sorted(re.findall(r'\{\d+\}',item['translation'])),item
    data['contents'].setdefault(item['module'],{})[item['key']]=item['translation']
for entries in data['contents'].values():
    for key,value in entries.items():
        if value in overrides and value!='Tab': entries[key]=overrides[value]
messages=json.loads((out/'nls.messages.json').read_text()); translated=[]; index=0
for module,keys in json.loads((out/'nls.keys.json').read_text()):
    for key in keys:
        key=key if isinstance(key,str) else key['key']
        assert key in data['contents'].get(module,{}),(module,key)
        translated.append(data['contents'][module][key]);index+=1
assert len(translated)==len(messages)==16558
(ROOT/'main.complete.i18n.json').write_text(json.dumps(data,ensure_ascii=False))
(out/'nls.messages.json').write_text(json.dumps(translated,ensure_ascii=False))
source=(ROOT.parent/'supplement/injection.js').read_text()
agent_labels=dict(line.split('\t',1) for line in (ROOT/'agent-reviewed.tsv').read_text().splitlines())
agent_labels.update({f'Select Sidebar Item {i}':f'选择侧边栏第 {i} 项' for i in range(1,10)})
source=source.replace('  function translateText(text) {','  Object.assign(dictionary,'+json.dumps(agent_labels,ensure_ascii=False)+');\n  function translateText(text) {',1)
source=source.replace("'选择项目，当前：' + extra[1]", "'选择项目，当前：' + (extra[1] === 'No Project' ? '无项目' : extra[1])")
# Use the same author dictionary for native dropdown display values, without a DOM observer.
native=source[:source.index('  const observer =')]+ '  return translateText;\n})();\n'
native=native.replace('(function() {','const __agyZhBase = (function() {',1)
native+='\nconst __agyZhOverrides='+json.dumps(overrides,ensure_ascii=False)+';\nconst __agyZh=t=>__agyZhOverrides[t]??__agyZhBase(t);\n'
source=source.replace('(function() {','(function() {\n  if (window.__antigravityZhCnInstalled) return window.__antigravityZhCnStatus;\n  window.__antigravityZhCnInstalled = true;\n  const status = window.__antigravityZhCnStatus = {version: "2026-11-21.1", ready: false};',1)
old="  document.addEventListener('DOMContentLoaded', () => {"
assert source.count(old)==1
source=source.replace(old,'  const startTranslation = () => {')
ending='  });\n})();'
assert source.endswith(ending+'\n') or source.endswith(ending)
source=source.rsplit(ending,1)[0]+"    status.ready = true;\n  };\n  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', startTranslation, {once: true});\n  else startTranslation();\n  return status;\n})();\n"
(out/'antigravity-zh-cn.js').write_text(source)
shutil.copy2(ROOT/'bootstrap.mjs',out/'zh-cn-bootstrap.mjs')
main=(out/'main.js').read_text();assert 'zh-cn-bootstrap.mjs' not in main
(out/'main.js').write_text("import './zh-cn-bootstrap.mjs';\n"+main)
wb=out/'vs/workbench/workbench.desktop.main.js';s=wb.read_text()
for before,after in {'title:"Editor-Specific Settings"':'title:"编辑器专用设置"','description:"Google Data Cloud for your intelligent IDE."':'description:"为智能 IDE 提供 Google Data Cloud 服务。"'}.items():
    assert s.count(before)==1,(before,s.count(before));s=s.replace(before,after)
start=s.index('var Tor=class');end=s.index('var bDh=',start);part=s[start:end]
for before,after in {'this.label.textContent=n.label':'this.label.textContent=__agyZh(n.label)','i.textContent=e.label':'i.textContent=__agyZh(e.label)','i.title=s':'i.title=__agyZh(s)','h.textContent=d.label':'h.textContent=__agyZh(d.label)','content:d.description.join':'content:d.description.map(__agyZh).join','Rt("div.category-header",[o])':'Rt("div.category-header",[__agyZh(o)])'}.items():
    assert part.count(before)==1,(before,part.count(before));part=part.replace(before,after)
s=s[:start]+part+s[end:]
assert s.count('value:"Agent",original:"Agent"')==2
s=s.replace('value:"Agent",original:"Agent"','value:"智能体",original:"Agent"')
wb.write_text(native+s)
subprocess.run(['node',str(ROOT/'patch-settings.cjs'),str(app)],check=True)
subprocess.run(['node',str(ROOT/'patch-extension.cjs'),str(app)],check=True)
# Update the build's existing integrity manifest to match the localized files.
product=json.loads((app/'product.json').read_text())
for file,expected in product['checksums'].items():
    originalfile=BACKUP/'Contents/Resources/app/out'/file
    assert base64.b64encode(hashlib.sha256(originalfile.read_bytes()).digest()).decode().rstrip('=')==expected,file
    product['checksums'][file]=base64.b64encode(hashlib.sha256((out/file).read_bytes()).digest()).decode().rstrip('=')
(app/'product.json').write_text(json.dumps(product,ensure_ascii=False,indent=2)+'\n')
for p in [out/'main.js',out/'antigravity-zh-cn.js',out/'zh-cn-bootstrap.mjs',wb]:subprocess.run(['node','--check',str(p)],check=True)
subprocess.run(['codesign','--force','--deep','--sign','-','--options=0','--preserve-metadata=entitlements',str(STAGE)],check=True)
subprocess.run(['codesign','--verify','--deep','--strict',str(STAGE)],check=True)
print('Built and signed; localized',len(translated),'messages, supplemented',len(extra),'missing entries')
