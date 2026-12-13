import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source=fs.readFileSync(new URL('../gm-dynamic-scene.js',import.meta.url),'utf8');
const start=source.indexOf('const gm=');
const end=source.indexOf('let remote=null');
const code=source.slice(start,end);
assert.match(source,/if\(!gm\(\)\)\{document\.getElementById\('gmWhereWhen'\)\?\.remove\(\);return;\}/);
assert.match(source,/mountContext\(host,liveSession\(s\)\)/);
assert.doesNotMatch(code,/fetch\(|XMLHttpRequest|sendBeacon/);
const saved=new Map();
const location={hash:'#/gm-session'};
let panel;
const document={
 body:{dataset:{role:'gm',gmPreview:'false'}},
 getElementById:()=>panel||null,
 createElement:()=>{
  const output={}, note={}, summary={focus(){}};
  const fields={position:{},daylight:{},estimated:{}};
  const form={elements:fields,addEventListener:(name,fn)=>{form[name]=fn},querySelector:()=>note};
  return {dataset:{},style:{},form,output,note,querySelector:s=>s==='summary'?summary:s==='form'?form:output,remove(){this.isConnected=false;panel=undefined}};
 }
};
const host={closest:()=>({querySelector:()=>({after(el){panel=el;el.isConnected=true}})})};
function instance(){
 const localStorage={getItem:key=>saved.get(key),setItem:(key,value)=>saved.set(key,value),removeItem:key=>saved.delete(key)};
 return vm.runInNewContext('let remote;'+code+';({gm,liveSession,mountContext,setScene(scene){remote={scene}}})',{document,location,localStorage});
}
const send=p=>p.form.submit({preventDefault(){}});
const current={session:'Current session'};
const later={session:'Session Fifty',session_key:'test-s50'};
let app=instance();
assert.equal(app.gm(),true);
app.setScene(current);
app.mountContext(host,app.liveSession(current));
assert.equal(panel.output.textContent,'Not set for this session');
panel.form.elements.position.value='Route <not markup>';
panel.form.elements.daylight.value='Early afternoon';
panel.form.elements.estimated.checked=true;
send(panel);
assert.equal(panel.output.textContent,'Route <not markup> · Early afternoon (estimated)');
panel.remove();
app=instance();
app.setScene(current);
app.mountContext(host,app.liveSession(current));
assert.equal(panel.output.textContent,'Route <not markup> · Early afternoon (estimated)');
const old=panel;
app.setScene(later);
app.mountContext(host,app.liveSession(later));
assert.equal(panel.output.textContent,'Not set for this session');
assert.equal(panel.dataset.session,'test-s50');
send(old);
assert.equal(saved.size,1);
panel.form.elements.position.value='Another region';
panel.form.elements.daylight.value='Dusk';
send(panel);
assert.equal(panel.output.textContent,'Another region · Dusk');
location.hash='#/gm-prep';
assert.equal(app.gm(),false);
location.hash='#/gm-session';
document.body.dataset.gmPreview='true';
assert.equal(app.gm(),false);
document.body.dataset.gmPreview='false';
document.body.dataset.role='player';
assert.equal(app.gm(),false);
console.log('Where & when: local save, refresh, new session isolation and player/preview guards passed.');
