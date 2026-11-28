/* Shared artwork selection. This is presentation only, never a grant of knowledge.
   Pass already-visible records; approved public generic art conveys no canon. */
(function(root,factory){
 const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else {root.GreywakeArtwork=api;root.document?.addEventListener('error',e=>{const img=e.target;if(img?.matches?.('img[data-gw-generic-art]'))img.remove();},true);}
})(typeof window==='object'?window:globalThis,function(){
 const own=(o,k)=>o&&Object.prototype.hasOwnProperty.call(o,k);
 const safe=src=>typeof src==='string'&&/^assets\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]+\.(?:webp|png|jpe?g|avif)$/i.test(src)&&!/(?:^|\/)[^/]*(?:map|grid|hex)[^/]*(?:\/|$)/i.test(src);
 function exact(place,registry){
  if(!place||!own(registry,place.key))return null;
  const a=registry[place.key];
  if(!a||!safe(a.src)||!['local','visited'].includes(a.familiarity)||!place.observations?.some(o=>o.id===a.claimId&&o.familiarity===a.familiarity))return null;
  return {src:a.src,caption:typeof a.caption==='string'?a.caption:'',kind:'dedicated'};
 }
 function generic(catalog,id){
  if(!own(catalog?.assets,id))return null;
  const a=catalog.assets[id];
  if(!a||a.state!=='approved'||a.visibility!=='party'||a.illustrative!==true||!safe(a.src))return null;
  return {src:a.src,caption:'Atmospheric illustration — not an exact depiction',kind:'generic'};
 }
 function candidates({visible,place,registry,catalog,category}={}){
  if(visible!==true)return [];
  const uncertain=place&&!['visited','local'].includes(place.familiarity);
  const ids=[];
  // No region-specific imagery for unconfirmed or reported-only places.
  if(place&&!uncertain&&own(catalog?.regions,place.region))ids.push(catalog.regions[place.region]);
  if(uncertain&&own(catalog?.familiarity,place.familiarity))ids.push(catalog.familiarity[place.familiarity]);
  // Structural or archaeological leads require an explicit approved category, never an inferred one.
  if(uncertain&&['reported','rumoured','inferred'].includes(place.familiarity)&&own(catalog?.uncertainCategories,category))ids.push(catalog.uncertainCategories[category]);
  if(!uncertain&&own(catalog?.categories,category))ids.push(catalog.categories[category]);
  if(catalog?.default)ids.push(catalog.default);
  const entries=[exact(place,registry),...ids.map(id=>generic(catalog,id))].filter(Boolean);
  return entries.filter((a,i)=>entries.findIndex(b=>b.src===a.src)===i);
 }
 function resolve(context){return candidates(context)[0]||null}
 // Shared card presentation consumes already-visible content only.
 function cardFallback({visible,catalog,category,place}={}){
  return resolve({visible,catalog,category,place,registry:{}});
 }
 const escAttr=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function cardImage(art,cls='gw-record-card-art'){
  if(!art||!safe(art.src))return '';
  return '<img class="'+escAttr(cls)+'" src="'+escAttr(art.src)+'" alt="" loading="lazy" decoding="async"'+(art.kind==='generic'?' data-gw-generic-art="true"':'')+'>';
 }
 function cardCaption(art,cls='gw-generic-caption'){
  return art?.kind==='generic'?'<span class="'+escAttr(cls)+'">Atmospheric illustration — not an exact depiction</span>':'';
 }
 return {candidates,resolve,exact,safe,cardFallback,cardImage,cardCaption};
});
