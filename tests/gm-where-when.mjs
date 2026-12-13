import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source=fs.readFileSync(new URL('../gm-dynamic-scene.js',import.meta.url),'utf8');
const start=source.indexOf('const gm=');
const end=source.indexOf('let remote=null');
const code=source.slice(start,end);
assert.match(source,/if\(!gm\(\)\)\{document\.getElementById\('gmWhereWhen'\)\?\.remove\(\);syncedWhereWhen=null;return;\}/);
assert.match(source,/mountContext\(host,liveSession\(s\)\)/);
assert.doesNotMatch(code,/fetch\(|XMLHttpRequest|sendBeacon/);
const saved=new Map();
const location={hash:'#/gm-session'};
let panel;
const document={
 body:{dataset:{role:'gm',gmPreview:'false'}},
 getElementById:()=>panel||null,
 createElement:tag=>{
  const output={}, note={}, summary={focus(){}};
  const fields={position:{},daylight:{},estimated:{}};
  const form={elements:fields,addEventListener:(name,fn)=>{form[name]=fn},querySelector:()=>note};
  return {tag,dataset:{},style:{},form,output,note,querySelector:s=>s==='summary'?summary:s==='form'?(tag==='details'?form:null):output,remove(){this.isConnected=false;panel=undefined}};
 }
};
const host={closest:()=>({querySelector:()=>({after(el){panel=el;el.isConnected=true}})})};
function instance(){
 const localStorage={getItem:key=>saved.get(key),setItem:(key,value)=>saved.set(key,value),removeItem:key=>saved.delete(key)};
 return vm.runInNewContext('let remote;const schedule=()=>{};'+code+';({gm,liveSession,mountContext,setSyncedContext,setScene(scene){remote={scene}}})',{document,location,localStorage,window:{dispatchEvent(){}},CustomEvent:class{}});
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
app.setSyncedContext({detail:JSON.stringify({v:1,session:current.session,position:'Co-DM trail',daylight:'Dusk',estimated:false})});
app.mountContext(host,app.liveSession(current));
assert.equal(panel.tag,'div','Synced context must not be inside a closed disclosure');
assert.equal(panel.output.textContent,'Co-DM trail · Dusk');
app.setSyncedContext({detail:'null'});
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
const bridge=fs.readFileSync(new URL('../tools/greywake-live-bridge.user.js',import.meta.url),'utf8');
const contextHandlers=bridge.slice(bridge.indexOf('  function runContextValue('),bridge.indexOf('  function snapshot()'));
const values=new Map([['roles',{liveKey:'live',updaterKey:'updater'}]]);
const events=[];
let writes=0;
const handlers=vm.runInNewContext(`${contextHandlers};({latestRunContext,captureRunContext,emitRunContext})`,{
  RUN_MARKER:'GREYWAKE_RUN_CONTEXT ',RUN_CONTEXT_KEY:'context',ROLES_KEY:'roles',DAYLIGHT:['Dusk'],
  readObject:key=>values.get(key)||{},
  GM_setValue:(key,val)=>{writes++;values.set(key,val)},
  location:{hash:'#/gm-session'},document,
  window:{dispatchEvent:event=>events.push(JSON.parse(event.detail))},
  CustomEvent:class{constructor(type,init){this.detail=init.detail}}
});
const content={v:1,session:'Session Fifty',position:'Co-DM trail',daylight:'Dusk',estimated:false,privateExtra:'not forwarded'};
const msg={role:'assistant',text:'The shadows lengthen.\nGREYWAKE_RUN_CONTEXT '+JSON.stringify(content)};
assert.equal(handlers.latestRunContext([{...msg,role:'user'}]),null);
assert.equal(handlers.latestRunContext([{...msg,text:'GREYWAKE_RUN_CONTEXT {"v":'}]),null);
assert.equal(handlers.latestRunContext([{...msg,text:'GREYWAKE_RUN_CONTEXT '+JSON.stringify({...content,daylight:'18:34'})}]),null);
handlers.captureRunContext('updater',[msg]);
assert.equal(writes,0);
handlers.captureRunContext('live',[msg]);
handlers.captureRunContext('live',[msg]);
assert.equal(writes,1);
assert.equal(values.get('context').context.privateExtra,undefined);
handlers.emitRunContext();
assert.equal(events.length,0,'Player must not receive bridge payload');
document.body.dataset.role='gm';
document.body.dataset.gmPreview='true';
handlers.emitRunContext();
assert.equal(events.length,0,'Player preview must not receive bridge payload');
document.body.dataset.gmPreview='false';
handlers.emitRunContext();
assert.equal(events.at(-1).position,'Co-DM trail');
values.set('roles',{liveKey:'new-live',updaterKey:'updater'});
handlers.emitRunContext();
assert.equal(events.at(-1),null,'Switching chat must clear prior projection');
console.log('Bridge: valid assistant markers, one selected chat, deduplication and GM-only delivery passed.');
