'use strict';
const assert=require('node:assert/strict');
const {resolve,candidates}=require('../artwork-resolver.js');
const a=id=>({src:'assets/fallback/'+id+'.webp',state:'approved',visibility:'party',illustrative:true});
const catalog={assets:{region:a('region'),category:a('category'),uncertain:a('uncertain'),neutral:a('neutral'),draft:{...a('draft'),state:'awaiting-upload'},private:{...a('private'),visibility:'gm'}},regions:{'Known region':'region'},familiarity:{reported:'uncertain',rumoured:'uncertain'},categories:{Locations:'category'},default:'neutral'};
const place={key:'Known place',region:'Known region',familiarity:'visited',observations:[{id:'seen',familiarity:'visited'}]};
const registry={'Known place':{src:'assets/canon/known.webp',claimId:'seen',familiarity:'visited'}};
const context={visible:true,place,registry,catalog,category:'Locations'};
assert.deepEqual(candidates(context).map(x=>x.src),['assets/canon/known.webp','assets/fallback/region.webp','assets/fallback/category.webp','assets/fallback/neutral.webp']);
assert.equal(resolve({...context,registry:{}}).src,'assets/fallback/region.webp');
assert.equal(resolve({...context,visible:false}),null);
const rumour={...place,familiarity:'reported',observations:[{id:'told',familiarity:'reported'}]};
assert.deepEqual(candidates({...context,place:rumour}).map(x=>x.src),['assets/fallback/uncertain.webp','assets/fallback/neutral.webp']);
assert.equal(resolve({...context,place:undefined,registry:{},category:'Objects'}).src,'assets/fallback/neutral.webp');
assert.equal(resolve({...context,registry:{},catalog:{...catalog,regions:{'Known region':'draft'},categories:{Locations:'private'}}}).src,'assets/fallback/neutral.webp');
assert.equal(resolve({...context,registry:{},catalog:{}}),null);
assert.equal(resolve({...context,registry:{'Known place':{...registry['Known place'],src:'assets/maps/known.webp'}},catalog:{}}),null);
console.log('PASS: hierarchy, approval, non-recipient exclusion, ambiguous reports, missing art and unsafe assets');

// Validate the actual deployed generic catalogue and wilderness safety gates.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto');
const site=path.resolve(__dirname,'..'),sandbox={window:{}};
vm.runInNewContext(fs.readFileSync(path.join(site,'generic-artwork.js'),'utf8'),sandbox);
const actual=sandbox.window.GREYWAKE_GENERIC_ARTWORK;
const wilderness={"open-wastes":"36c1cbc63c6bc4dcfb4a1537411201cf82e5f9d4eb027d398f538ae5ac526cc2","ancient-ruins":"4447030ad771b75b645efc0f728d984114ccd5d8e4a39b3c701b5f6319324558","caravan-routes":"02b94072e82611f251e6ab1b55a20261a59858942647a0196c858837d767445a","broken-terrain":"6b989a7379148338be1dc3f43d2d2daa62382af10d6e4b471f33c081b19b3d02"};
for(const [id,hash] of Object.entries(wilderness)){
 const a=actual.assets[id];assert.equal(a.state,'approved');assert.equal(a.visibility,'party');assert.equal(a.illustrative,true);assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(site,a.src))).digest('hex'),hash);
}
for(const region of ['The Wastes — East','The Wastes — South']){
 const wild={...place,region};assert.equal(resolve({visible:true,place:wild,catalog:actual,registry:{},category:'Locations'}).src,actual.assets['open-wastes'].src);
 assert.equal(resolve({visible:true,place:{...wild,familiarity:'rumoured'},catalog:actual,registry:{},category:'Ancient ruins'}).src,actual.assets['neutral-atmosphere'].src);
 assert.equal(resolve({visible:false,place:wild,catalog:actual}),null);
 assert.equal(resolve({visible:true,place:wild,catalog:actual,registry}).kind,'dedicated');
}
for(const [category,id] of Object.entries({'Ancient ruins':'ancient-ruins','Caravan routes':'caravan-routes','Broken terrain':'broken-terrain','Open wastes':'open-wastes'})){
 assert.equal(resolve({visible:true,place:{...place,region:'Other region'},catalog:actual,category}).src,actual.assets[id].src);
}
assert.equal(resolve({visible:true,place:{...place,region:'Beyond Greywake — direction unconfirmed'},catalog:actual,category:'Locations'}).src,actual.assets['neutral-atmosphere'].src);
assert.equal(actual.default,'neutral-atmosphere');
console.log('PASS: verified public wilderness images, explicit categories, known-region fallback, no rumour or unknown-region leakage');

const finalFour={"buried-passages":"89243cce7eb957e80b9827172c483a5981e76378a08628a7c4b1cc451db801b1","natural-shelters":"5500e40a5b2ac15751af339274eca41d0710a4b73339ceaa542d0e19efedfc24","uncertain-discoveries":"6923bad41ecb8bc249db45f9d06af1b0ddacb7b627712d51525afb056370a4f7","neutral-atmosphere":"4ffa7d8bf4e8294d23cf819fc135fc3d2fcafb428f0fb99629cac9b3d7440cab"};
for(const [id,hash] of Object.entries(finalFour)){const a=actual.assets[id];assert.equal(a.state,'approved');assert.equal(a.visibility,'party');assert.equal(a.illustrative,true);assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(site,a.src))).digest('hex'),hash);}
for(const [category,id] of Object.entries({'Buried passages':'buried-passages','Natural shelters':'natural-shelters'})){assert.equal(resolve({visible:true,place:{...place,region:'Other region'},catalog:actual,category}).src,actual.assets[id].src);assert.equal(resolve({visible:true,place:rumour,catalog:actual,category}).src,actual.assets['neutral-atmosphere'].src);}
assert.deepEqual(Object.keys(actual.familiarity),[]);
assert.equal(resolve({visible:true,place:rumour,catalog:actual,category:'Uncertain discoveries'}).src,actual.assets['uncertain-discoveries'].src);
assert.equal(resolve({visible:true,place:{...rumour,familiarity:'unknown'},catalog:actual,category:'Uncertain discoveries'}).src,actual.assets['neutral-atmosphere'].src);
assert.equal(resolve({visible:true,place:rumour,catalog:actual,category:'Locations'}).src,actual.assets['neutral-atmosphere'].src);
assert.equal(resolve({visible:false,place:rumour,catalog:actual,category:'Uncertain discoveries'}),null);
assert.equal(resolve({visible:true,place,registry,catalog:actual}).kind,'dedicated');
console.log('PASS: final four exact hashes, explicit shelter and passage categories, structural lead gate, neutral fallback and hidden record exclusion');

 // Generic card fallback is reusable across future sessions and character views.
 const {cardFallback,cardImage,cardCaption}=require('../artwork-resolver.js');
 const visibleCard={visible:true,catalog:actual};
 assert.equal(cardFallback({...visibleCard,visible:false}),null);
 assert.equal(cardImage(null),'');
 assert.equal(cardFallback(visibleCard).src,actual.assets['neutral-atmosphere'].src);
 assert.equal(cardFallback({...visibleCard,category:'Natural shelters'}).src,actual.assets['natural-shelters'].src);
 assert.equal(cardFallback({...visibleCard,category:'Uncertain discoveries'}).src,actual.assets['neutral-atmosphere'].src);
 const future={key:'A future place',region:'A future region',familiarity:'reported',observations:[]};
 assert.equal(cardFallback({...visibleCard,place:future,category:'Ancient ruins'}).src,actual.assets['neutral-atmosphere'].src);
 assert.equal(cardFallback({...visibleCard,place:future,category:'Uncertain discoveries'}).src,actual.assets['uncertain-discoveries'].src);
 const neutral=cardFallback(visibleCard);
 assert(cardImage(neutral).includes('data-gw-generic-art'));
 assert(cardCaption(neutral).includes('not an exact depiction'));
 assert.equal(cardCaption({kind:'dedicated'}),'');
 assert.equal(cardImage({src:'blob:private',kind:'generic'}),'');
 assert.equal(cardImage({src:'assets/maps/secret.webp',kind:'generic'}),'');
 assert(!cardImage(neutral,'x" onclick="evil').includes(' onclick="evil'));
 for(const name of ['current-threads.js','personal-knowledge.js','gm-prep-library.js','gm-dynamic-scene.js','app.js','gm-operations.js']){
   const code=fs.readFileSync(path.join(site,name),'utf8');new vm.Script(code,{filename:name});
   assert(code.includes('cardFallback'),name+' should consume shared artwork resolver');
 }
 console.log('PASS: shared card fallback, future session/category, disclosure gates and surface syntax');
