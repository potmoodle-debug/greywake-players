/* Player geography is derived exclusively from scoped claims, never static
   map positions or GM cartography. The former #/map route is a travel guide. */
(function(root,factory){
 const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.GreywakeTravelKnowledge=api;
})(typeof window==='object'?window:globalThis,function(){
 const labels={local:'Known locally',visited:'Personally visited',reported:'Reported to you',rumoured:'Rumour',inferred:'Inferred'};
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const rank={visited:0,local:1,reported:2,rumoured:3,inferred:4};
 function places(records){
  return records.filter(r=>r.category==='Locations'&&r.claims?.length).map(r=>{
   const observations=r.claims.filter(c=>c.geography&&Object.hasOwn(labels,c.geography.familiarity)).map(c=>({id:c.id,revision:c.revision,visibility:c.visibility,certainty:c.certainty,...c.geography})).sort((a,b)=>rank[a.familiarity]-rank[b.familiarity]);
   const primary=observations[0];
   return {key:r.recordKey,title:r.title,region:primary?.region||'Location details unknown',familiarity:primary?.familiarity||'unknown',observations};
  }).sort((a,b)=>a.title.localeCompare(b.title));
 }
 function groups(records){
  const grouped=new Map();
  for(const p of places(records)){if(!grouped.has(p.region))grouped.set(p.region,[]);grouped.get(p.region).push(p)}
  return [...grouped].map(([label,items])=>({label,items})).sort((a,b)=>a.label.localeCompare(b.label));
 }
 function locationInfo(record){
  if(!record||record.category!=='Locations')return '';
  const p=places([record])[0];if(!p)return '';
  return '<section class="travel-evidence"><div class="related-kicker">YOUR GEOGRAPHICAL KNOWLEDGE</div><h2>What you know of this place</h2>'+p.observations.map(o=>'<article class="personal-card"><div class="personal-tag">'+esc(labels[o.familiarity])+' · '+esc(o.certainty)+'</div><strong>'+esc(o.region)+'</strong>'+[['Direction',o.direction],['Landmark',o.landmark],['Route or experience',o.guidance],['Travel time',o.travelTime],['Conditions',o.conditions]].filter(([,v])=>v).map(([k,v])=>'<p><strong>'+esc(k)+':</strong> '+esc(v)+'</p>').join('')+'</article>').join('')+(p.observations.length?'':'<p>You know of this place, but no geographical detail has been established for you.</p>')+'</section>';
 }
 function html(records,{status='ready',href=k=>'#/record/'+encodeURIComponent(k)}={}){
  if(status==='error')return '<section class="travel-evidence"><h2>Travel knowledge unavailable</h2><p>Your previous or another character’s knowledge will not be substituted.</p><button type="button" data-travel-retry>Retry</button></section>';
  if(status!=='ready')return '<section class="travel-evidence"><h2>Loading your travel knowledge</h2><p>Retrieving your own places and routes…</p></section>';
  const list=groups(records);
  return '<section class="travel-guide"><div class="eyebrow">YOUR EXPERIENCE · NOT A MAP</div><h2>Places and routes</h2><p>These are descriptions your character knows. A reported direction is not a surveyed route. No positions, scale, complete route network or guaranteed travel times are implied.</p>'+(!list.length?'<p>No places have been established for your character yet.</p>':list.map(g=>'<section class="travel-region"><h3>'+esc(g.label)+'</h3><div class="related-grid">'+g.items.map(p=>'<a class="related-card travel-place" href="'+esc(href(p.key))+'"><small>'+esc(labels[p.familiarity]||'Location details unknown')+'</small><strong>'+esc(p.title)+'</strong><span>'+esc(p.observations[0]?.direction||p.observations[0]?.landmark||p.observations[0]?.guidance||'No reliable direction established.')+'</span><em>Open known details</em></a>').join('')+'</div></section>').join(''))+'</section>';
 }
 function mount(root,view,href){
  if(!root)return;
  root._greywakeMapCleanup?.();
  root.innerHTML=html(view?.list()||[],{status:view?.status||'error',href});
  root.querySelector('[data-travel-retry]')?.addEventListener('click',()=>window.dispatchEvent(new CustomEvent('greywake:knowledge-retry')));
 }
 return {places,groups,locationInfo,html,mount};
});
