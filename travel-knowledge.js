/* Player geography is derived exclusively from scoped claims, never static
   map positions or GM cartography. The former #/map route is a travel guide. */
(function(root,factory){
 const api=factory(typeof module==='object'&&module.exports?require('./artwork-resolver.js'):root.GreywakeArtwork);if(typeof module==='object'&&module.exports)module.exports=api;else root.GreywakeTravelKnowledge=api;
})(typeof window==='object'?window:globalThis,function(resolver){
 const labels={local:'Known locally',visited:'Personally visited',reported:'Reported to you',rumoured:'Rumour',inferred:'Inferred'};
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const rank={visited:0,local:1,reported:2,rumoured:3,inferred:4,unknown:5};
 const byFamiliarity=(a,b)=>rank[a.familiarity]-rank[b.familiarity]||a.title.localeCompare(b.title);
 function places(records){
  return records.filter(r=>r.category==='Locations'&&r.claims?.length).map(r=>{
   const observations=r.claims.filter(c=>c.geography&&Object.hasOwn(labels,c.geography.familiarity)).map(c=>({id:c.id,revision:c.revision,visibility:c.visibility,certainty:c.certainty,...c.geography})).sort((a,b)=>rank[a.familiarity]-rank[b.familiarity]);
   const primary=observations[0];
   return {key:r.recordKey,title:r.title,region:primary?.region||'Location details unknown',familiarity:primary?.familiarity||'unknown',observations};
  }).sort(byFamiliarity);
 }
 function groups(records){
  const grouped=new Map();
  for(const p of places(records)){if(!grouped.has(p.region))grouped.set(p.region,[]);grouped.get(p.region).push(p)}
  return [...grouped].map(([label,items])=>({label,items})).sort((a,b)=>rank[a.items[0].familiarity]-rank[b.items[0].familiarity]||a.label.localeCompare(b.label));
 }
 function locationInfo(record){
  if(!record||record.category!=='Locations')return '';
  const p=places([record])[0];if(!p)return '';
  return '<section class="travel-evidence"><div class="related-kicker">YOUR GEOGRAPHICAL KNOWLEDGE</div><h2>What you know of this place</h2>'+p.observations.map(o=>'<article class="personal-card"><div class="personal-tag">'+esc(labels[o.familiarity])+' · '+esc(o.certainty)+'</div><strong>'+esc(o.region)+'</strong>'+[['Direction',o.direction],['Landmark',o.landmark],['Route or experience',o.guidance],['Travel time',o.travelTime],['Conditions',o.conditions]].filter(([,v])=>v).map(([k,v])=>'<p><strong>'+esc(k)+':</strong> '+esc(v)+'</p>').join('')+'</article>').join('')+(p.observations.length?'':'<p>You know of this place, but no geographical detail has been established for you.</p>')+'</section>';
 }
 // Each character gets a fresh region state when the selected perspective changes.
 // Keep collapse choices in memory only; never cache another character's places.
 let identity=null,expanded=new Map();
 function defaultOpen(group,index){return group.items.some(p=>p.familiarity==='visited')||index===0}
 function regionOpen(group,index,preferences){return preferences.has(group.label)?preferences.get(group.label):defaultOpen(group,index)}
 function counts(items){
  const visited=items.filter(p=>p.familiarity==='visited').length;
  const local=items.filter(p=>p.familiarity==='local').length;
  const reported=items.filter(p=>['reported','rumoured','inferred'].includes(p.familiarity)).length;
  return {visited,local,reported,unknown:items.length-visited-local-reported};
 }
 function countLabel(items){
  const c=counts(items);
  return [[c.visited,'visited'],[c.local,'local'],[c.reported,'leads'],[c.unknown,'uncertain']].filter(([n])=>n).map(([n,label])=>n+' '+label).join(' · ');
 }
 function imageFor(p,artwork,catalog){return resolver?.resolve({visible:!!p?.observations,place:p,registry:artwork,catalog,category:'Locations'})||null}
 function card(p,href,artwork,catalog){
  const o=p.observations[0],status=labels[p.familiarity]||'Location details unknown';
  const summary=o?.landmark||o?.guidance||o?.direction||'No reliable geographical detail has been established.';
  const tone=p.familiarity==='visited'?' thread-personal':p.familiarity==='rumoured'||p.familiarity==='inferred'?' thread-rumour':'';
  const direction=o?.direction&&o.direction!==summary?'<span class="thread-direction">'+esc(o.direction)+'</span>':'';
  const choices=resolver?.candidates({visible:true,place:p,registry:artwork,catalog,category:'Locations'})||[];
  const art=choices[0];
  const picture=art?'<img class="thread-card-image travel-card-art" src="'+esc(art.src)+'" data-art-choices="'+esc(JSON.stringify(choices))+'" alt="" loading="lazy" decoding="async">':'';
  const artNote=art?.caption?'<p class="travel-art-caption">'+esc(art.caption)+'</p>':'';
  const time=o?.travelTime?'<p class="thread-known travel-time">Remembered travel time: '+esc(o.travelTime)+'</p>':'';
  return '<a class="thread-card travel-place travel-'+esc(p.familiarity)+tone+(art?' travel-has-art':'')+'" href="'+esc(href(p.key))+'"><div class="thread-card-image thread-card-image-fallback" aria-hidden="true"></div>'+picture+'<div class="thread-card-shade" aria-hidden="true"></div><div class="thread-card-content"><div class="thread-topline"><span class="thread-status">'+esc(status)+'</span></div><h3>'+esc(p.title)+'</h3>'+direction+'<p class="thread-summary">'+esc(summary)+'</p>'+time+artNote+'<span class="travel-action">Open known details <span aria-hidden="true">→</span></span></div></a>';
 }
 function html(records,{status='ready',href=k=>'#/record/'+encodeURIComponent(k),preferences=new Map(),artwork={},catalog={}}={}){
  if(status==='error')return '<section class="travel-evidence travel-notice"><h2>Travel knowledge unavailable</h2><p>Your previous or another character’s knowledge will not be substituted.</p><button class="thread-open-all" type="button" data-travel-retry>Retry</button></section>';
  if(status!=='ready')return '<section class="travel-evidence travel-notice"><h2>Loading your travel knowledge</h2><p>Retrieving your own places and routes…</p></section>';
  const list=groups(records),all=list.flatMap(g=>g.items),c=counts(all);
  return '<section class="travel-guide"><header class="travel-guide-intro"><div class="related-kicker">YOUR EXPERIENCE · NOT A MAP</div><h2>Places and routes</h2><p>Places you have visited, landmarks you know and directions you have heard. A reported direction is not a surveyed route. No exact positions or guaranteed travel times are implied.</p><div class="travel-stats" aria-label="Your geographical knowledge">'+[[c.visited,'Personally visited'],[c.local,'Known locally'],[c.reported,'Reports & leads'],[c.unknown,'Details unknown']].filter(([n,label])=>n||label==='Personally visited').map(([n,label])=>'<span><strong>'+n+'</strong> '+esc(label)+'</span>').join('')+'</div></header>'+(!list.length?'<p>No places have been established for your character yet.</p>':'<div class="travel-region-tools"><span>'+list.length+' '+(list.length===1?'region':'regions')+' · '+all.length+' known '+(all.length===1?'place':'places')+'</span><div><button type="button" class="thread-open-all" data-travel-regions="open">Expand all</button><button type="button" class="thread-open-all" data-travel-regions="close">Collapse all</button></div></div>'+list.map((g,i)=>'<details class="travel-region" data-travel-region="'+esc(g.label)+'"'+(regionOpen(g,i,preferences)?' open':'')+'><summary><div class="travel-region-heading"><h3>'+esc(g.label)+'</h3><span class="travel-region-meta">'+esc(countLabel(g.items))+'</span></div><span class="travel-region-count">'+g.items.length+' '+(g.items.length===1?'place':'places')+'</span><span class="travel-chevron" aria-hidden="true"></span></summary><div class="current-threads-grid travel-card-grid">'+g.items.map(p=>card(p,href,artwork,catalog)).join('')+'</div></details>').join(''))+'</section>';
 }
 function mount(root,view,href){
  if(!root)return;
  root._greywakeMapCleanup?.();
  const selected=view?.identity||'';
  if(selected!==identity){identity=selected;expanded=new Map();}
  const preferences=expanded;
  root.innerHTML=html(view?.list()||[],{status:view?.status||'error',href,preferences,artwork:window.GREYWAKE_TRAVEL_ARTWORK||{},catalog:window.GREYWAKE_GENERIC_ARTWORK||{}});
  root.querySelectorAll('.travel-card-art').forEach(img=>{
   const choices=JSON.parse(img.dataset.artChoices||'[]');let index=0;
   const fallback=()=>{
    const card=img.closest('.travel-place');if(!card)return;
    const next=choices[++index];let note=card.querySelector('.travel-art-caption');
    if(next){
     if(next.caption&&!note){note=document.createElement('p');note.className='travel-art-caption';card.querySelector('.travel-action')?.before(note);}
     if(note){if(next.caption)note.textContent=next.caption;else note.remove();}
     img.src=next.src;return;
    }
    note?.remove();card.classList.remove('travel-has-art');img.remove();
   };
   img.addEventListener('error',fallback);if(img.complete&&!img.naturalWidth)fallback();
  });
  const regions=[...root.querySelectorAll('[data-travel-region]')];
  for(const el of regions)el.addEventListener('toggle',()=>{
   if(expanded===preferences&&root.contains(el))preferences.set(el.dataset.travelRegion,el.open);
  });
  root.querySelectorAll('[data-travel-regions]').forEach(button=>button.addEventListener('click',()=>{
   if(expanded!==preferences)return;
   const open=button.dataset.travelRegions==='open';
   for(const el of regions){el.open=open;preferences.set(el.dataset.travelRegion,open);}
  }));
  root.querySelector('[data-travel-retry]')?.addEventListener('click',()=>window.dispatchEvent(new CustomEvent('greywake:knowledge-retry')));
 }
 return {places,groups,locationInfo,imageFor,html,mount};
});
