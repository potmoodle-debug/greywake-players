const DATA=window.GREYWAKE_DATA,EDGES=window.GREYWAKE_EDGES,CATS=window.GREYWAKE_CATEGORIES;
const DISC=window.GREYWAKE_DISCOVERIES||[];
const nav=document.getElementById('nav'),article=document.getElementById('article'),brain=document.getElementById('brainView'),home=document.getElementById('home');
const searchInput=document.getElementById('searchInput'),searchStatus=document.getElementById('searchStatus');
const SEARCH_INDEX=new Map();
const APP_EXTERNAL_ROUTES=new Set(['#/updates','#/character','#/my-greywake','#/greywake','#/campaign','#/map','#/possibilities','#/mind','#/inbox','#/explore']);

function escapeRegExp(s){return s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}
function routeFor(name){
 const fullGM=document.body.dataset.role==='gm'&&document.body.dataset.gmPreview!=='true';
 return (fullGM?'#/gm-world/record/':'#/record/')+encodeURIComponent(name)
}
function safeRecordName(value){try{return decodeURIComponent(value)}catch{return ''}}
function currentRoute(){
 const h=location.hash||'';
 if(h==='#/brain')return{type:'brain'};
 if(h.startsWith('#/gm-world/record/'))return{type:'record',name:safeRecordName(h.slice('#/gm-world/record/'.length))};
 if(h.startsWith('#/record/'))return{type:'record',name:safeRecordName(h.slice(9))};
 if(APP_EXTERNAL_ROUTES.has(h)||h.startsWith('#/possibilities/'))return{type:'external'};
 return{type:'home'};
}
function go(route){window.GreywakeNavigation.navigate(route)}

function gmRecordAccess(){return document.body.dataset.role==='gm' && document.body.dataset.gmPreview!=='true'}
function playerRecordAllowed(name){
 const e=DATA[name];
 if(!gmRecordAccess()&&window.GreywakeKnowledgeView?.isManaged(name))return !!e&&window.GreywakeKnowledgeView.allowed(name);
 return !!e && (gmRecordAccess() || !e.playerHidden || typeof e.playerHtml==='string');
}
function playerRecordListed(name){
 const e=DATA[name];if(!e)return false;
 if(gmRecordAccess())return true;
 if(window.GreywakeKnowledgeView?.isManaged(name))return window.GreywakeKnowledgeView.allowed(name);
 return !e.playerHidden;
}
function safeEntryHTML(name){
 const e=DATA[name]||{};
 if(!gmRecordAccess()&&e.category==='Possibilities')return '<p>See the current campaign possibilities available to your character.</p><p><a href="#/campaign">Open your campaign possibilities →</a></p>';
 if(gmRecordAccess())return e.html||'';
 if(window.GreywakeKnowledgeView?.isManaged(name))return window.GreywakeKnowledgeView.html(name);
 return e.playerHidden ? (e.playerHtml||'') : (e.playerHtml||e.html||'');
}
function searchableText(name){
 if(!gmRecordAccess()&&window.GreywakeKnowledgeView?.isManaged(name))return window.GreywakeKnowledgeView.text(name).toLowerCase();
 if(SEARCH_INDEX.has(name))return SEARCH_INDEX.get(name);
 const entry=DATA[name]||{};
 const text=document.createElement('div');text.innerHTML=safeEntryHTML(name);
 const value=`${entry.title||name} ${name} ${entry.category||''} ${text.textContent||''}`.toLowerCase();SEARCH_INDEX.set(name,value);return value;
}
function groupedLocations(names){
 if(!gmRecordAccess()){
   const known=new Set(names),groups=window.GreywakeTravelKnowledge?.groups(window.GreywakeKnowledgeView?.list()||[])||[];
   const used=new Set(),out=groups.map(g=>({label:g.label,names:g.items.filter(p=>known.has(p.key)).map(p=>{used.add(p.key);return p.key})})).filter(g=>g.names.length);
   const other=names.filter(n=>!used.has(n));if(other.length)out.push({label:'Location details unknown',names:other});
   return out;
 }
 const fallback='Other known places';
 const configured=window.GREYWAKE_GEOGRAPHY?.regions||{};
 const groups=new Map();
 for(const name of new Set(names)){
   const record=DATA[name];
   if(!record)continue;
   const regionId=record.geography?.regionId;
   const region=regionId&&Object.hasOwn(configured,regionId)?configured[regionId]:null;
   const key=region?regionId:'';
   if(!groups.has(key))groups.set(key,{label:region?.label||fallback,order:region?.order??Infinity,names:[]});
   groups.get(key).names.push(name);
 }
 return [...groups.values()].sort((a,b)=>a.order-b.order||a.label.localeCompare(b.label)).map(({label,names})=>({label,names:names.sort((a,b)=>(DATA[a].geography?.order??Infinity)-(DATA[b].geography?.order??Infinity)||(DATA[a].title||a).localeCompare(DATA[b].title||b))}));
}
function locationLabelHTML(value){return String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function navLink(name){
 const button=document.createElement('button');button.className='nav-link';button.textContent=DATA[name].title;button.dataset.note=name;button.onclick=()=>go(routeFor(name));return button;
}
function appendLocationNav(group,names,searching){
 const directory='Known Locations';
 if(names.includes(directory))group.appendChild(navLink(directory));
 const active=currentRoute().type==='record'?currentRoute().name:'';
 groupedLocations(names.filter(name=>name!==directory)).forEach(area=>{
   const subgroup=document.createElement('div');subgroup.className='nav-subgroup';
   const expanded=searching||area.names.includes(active);subgroup.classList.toggle('is-collapsed',!expanded);
   const toggle=document.createElement('button');toggle.type='button';toggle.className='nav-subtoggle';toggle.setAttribute('aria-expanded',String(expanded));
   toggle.innerHTML=`<span>${locationLabelHTML(area.label)}</span><small>${area.names.length}</small>`;
   toggle.onclick=()=>{const collapsed=subgroup.classList.toggle('is-collapsed');toggle.setAttribute('aria-expanded',String(!collapsed))};
   const items=document.createElement('div');items.className='nav-subitems';area.names.forEach(name=>items.appendChild(navLink(name)));
   subgroup.append(toggle,items);group.appendChild(subgroup);
 });
}
function buildNav(filter=''){
 nav.innerHTML='';
 const terms=filter.trim().toLowerCase().split(/\s+/).filter(Boolean);let resultCount=0;
 for(const [cat,names] of Object.entries(CATS)){
   const m=names.filter(n=>playerRecordListed(n)&&terms.every(term=>searchableText(n).includes(term)));
   if(!m.length)continue;
   const g=document.createElement('div');g.className='nav-group';g.innerHTML=`<h3>${cat==='Locations'?'Places & Routes':cat}</h3>`;
   if(cat==='Locations')appendLocationNav(g,m,Boolean(terms.length));else m.forEach(name=>g.appendChild(navLink(name)));
   nav.appendChild(g);resultCount+=m.length;
 }
 if(terms.length&&!resultCount){const empty=document.createElement('p');empty.className='nav-empty';empty.textContent='No known records match that search.';nav.appendChild(empty)}
 if(searchStatus){searchStatus.textContent=terms.length?`${resultCount} ${resultCount===1?'record':'records'} found`:'';if(!gmRecordAccess()&&window.GreywakeKnowledgeView?.status==='error'){const retry=document.createElement('button');retry.type='button';retry.textContent='Retry character knowledge';retry.addEventListener('click',()=>window.dispatchEvent(new CustomEvent('greywake:knowledge-retry')));searchStatus.appendChild(retry)}}
}

// Presentation only: no new record access or knowledge grant.
function archiveCardArtwork(name){
 const r=window.GreywakeArtwork;
 if(!r||!playerRecordAllowed(name))return '';
 const e=DATA[name],view=window.GreywakeKnowledgeView;
 const projection=!gmRecordAccess()?view?.get(name):null;
 const place=e.category==='Locations'&&projection?window.GreywakeTravelKnowledge?.places([projection])?.[0]:null;
 let exact=null;
 if(recordMediaAllowed(name)){
  if(e.category==='Locations'&&!gmRecordAccess())exact=r.exact(place,window.GREYWAKE_TRAVEL_ARTWORK||{});
  else{
   const media=window.GREYWAKE_MEDIA?.[name];
   const image=Array.isArray(media)?media.find(a=>a&&a.layout!=='reference'&&r.safe(a.src)):null;
   if(image)exact={src:image.src,kind:'dedicated'};
  }
 }
 const art=exact||r.cardFallback({visible:true,catalog:window.GREYWAKE_GENERIC_ARTWORK,place});
 return r.cardImage(art)+r.cardCaption(art);
}
function renderDiscoveries(){
 const grid=document.getElementById('discoveryGrid');if(!grid)return;grid.innerHTML='';
 recordDiscoveries().filter(d=>playerRecordAllowed(d.note)).forEach(d=>{
   const projection=!gmRecordAccess()&&window.GreywakeKnowledgeView?.isManaged(d.note)?window.GreywakeKnowledgeView.get(d.note):null;
   const summary=projection?(projection.claims.find(c=>c.discovered===d.when)||projection.claims.find(c=>c.visibility==='party')||projection.claims.find(c=>c.visibility!=='common')||projection.claims[0])?.body:d.text;
   const b=document.createElement('button');b.className='discovery-card';b.dataset.note=d.note;b.onclick=()=>go(routeFor(d.note));
   b.innerHTML=`${archiveCardArtwork(d.note)}<div><small>${locationLabelHTML(d.kind)}</small><strong>${locationLabelHTML(d.title)}</strong><p>${locationLabelHTML(summary||'Open your record')}</p><em>${locationLabelHTML(d.when||'')}</em></div>`;
   grid.appendChild(b);
 });
}

function autoLinkHTML(html,current){
 const wrap=document.createElement('div');wrap.innerHTML=html;
 const names=Object.keys(DATA).filter(n=>n!==current&&n!=='Player Brain'&&playerRecordListed(n)).sort((a,b)=>(DATA[b].title||b).length-(DATA[a].title||a).length);
 const walker=document.createTreeWalker(wrap,NodeFilter.SHOW_TEXT);
 const nodes=[];while(walker.nextNode())nodes.push(walker.currentNode);
 nodes.forEach(node=>{
   if(node.parentElement?.closest('a,button,script,style'))return;
   let parts=[{text:node.nodeValue,linked:false}];
   for(const name of names){
     const title=DATA[name].title||name;
     const re=new RegExp(`\\b(${escapeRegExp(title)})\\b`,'gi');
     parts=parts.flatMap(p=>{
       if(p.linked)return[p];
       const out=[];let last=0,m;re.lastIndex=0;
       while((m=re.exec(p.text))){
         if(m.index>last)out.push({text:p.text.slice(last,m.index),linked:false});
         out.push({text:m[0],linked:true,name});
         last=m.index+m[0].length;
       }
       if(last<p.text.length)out.push({text:p.text.slice(last),linked:false});
       return out.length?out:[p];
     });
   }
   if(parts.some(p=>p.linked)){
     const frag=document.createDocumentFragment();
     parts.forEach(p=>{
       if(!p.linked)frag.appendChild(document.createTextNode(p.text));
       else{const a=document.createElement('a');a.href=routeFor(p.name);a.dataset.note=p.name;a.textContent=p.text;frag.appendChild(a)}
     });
     node.replaceWith(frag);
   }
 });
 return wrap.innerHTML;
}

function categoryDirectoryHTML(name){
 const directories={'Known Flora and Fauna':'Flora & Fauna','Known Locations':'Locations','Known People':'People'};
 const category=directories[name];if(!category)return'';
 const names=[...new Set(CATS[category]||[])].filter(n=>n!==name&&playerRecordListed(n));
 if(category==='Locations'&&!gmRecordAccess())return '<section data-greywake-travel-mount></section>';
 if(!names.length)return'';
 if(category==='Locations'){
   const groups=groupedLocations(names);
   const mapHTML='<section class="greywake-map-card" aria-label="Current player map"><div class="greywake-map-head"><div><div class="related-kicker">CURRENT PLAYER MAP</div><h2>Greywake settlement map</h2><p>Explore the known surface landmarks. Concealed entrances and underground routes are not shown.</p></div><a class="greywake-map-full" href="#/map">Open map →</a></div><div data-greywake-map-mount><p>Interactive map loading…</p></div></section>';
   return `${mapHTML}<section class="record-directory location-directory"><div class="related-kicker">YOUR KNOWN REGIONS & ROUTES</div><h2>Explore known places</h2><p class="location-directory-intro">Places are grouped by geography, not by the expedition or session in which they were discovered. A broad region does not establish an exact position or route. Unclassified places remain under Other known places.</p>${groups.map(group=>`<details class="location-directory-group"><summary><strong>${locationLabelHTML(group.label)}</strong><span>${group.names.length} ${group.names.length===1?'place':'places'}</span></summary><div class="related-grid">${group.names.map(n=>`<a class="related-card" href="${routeFor(n)}" data-note="${n.replace(/"/g,'&quot;')}">${archiveCardArtwork(n)}<small>${locationLabelHTML(group.label)}</small><strong>${DATA[n].title}</strong><span>Open record →</span></a>`).join('')}</div></details>`).join('')}</section>`;
 }
 names.sort((a,b)=>(DATA[a].title||a).localeCompare(DATA[b].title||b));
 return `<section class="record-directory"><div class="related-kicker">YOUR KNOWN ${category.toUpperCase()}</div><h2>${category}</h2><div class="related-grid">${names.map(n=>`<a class="related-card" href="${routeFor(n)}" data-note="${n.replace(/"/g,'&quot;')}">${archiveCardArtwork(n)}<small>${DATA[n].category}</small><strong>${DATA[n].title}</strong><span>Open record →</span></a>`).join('')}</div></section>`;
}

function legacyEdgeAllowed(a,b){return gmRecordAccess()||(!window.GreywakeKnowledgeView?.isManaged(a)&&!window.GreywakeKnowledgeView?.isManaged(b))}
function recordEdgeAllowed(a,b){return legacyEdgeAllowed(a,b)||Boolean(window.GreywakeKnowledgeView?.relationshipAllowed(a,b))}
function recordEdges(){
 if(gmRecordAccess())return EDGES;
 const seen=new Set();
 return [...EDGES.filter(e=>legacyEdgeAllowed(...e)),...(window.GreywakeKnowledgeView?.relationships()||[])].filter(([a,b])=>{
  const k=JSON.stringify([a,b].sort());if(seen.has(k))return false;seen.add(k);return playerRecordListed(a)&&playerRecordListed(b);
 });
}
function recordDiscoveries(){
 if(gmRecordAccess())return DISC;
 const current=window.GreywakeKnowledgeView?.discoveries()||[],seen=new Set(current.map(d=>d.note));
 return [...current,...DISC.filter(d=>!seen.has(d.note))].filter(d=>playerRecordAllowed(d.note));
}
function recordMediaAllowed(name){
 if(gmRecordAccess())return true;
 if(!window.GreywakeKnowledgeView?.isManaged(name))return playerRecordAllowed(name);
 const r=window.GreywakeKnowledgeView.get(name);
 return !!r&&window.GREYWAKE_KNOWLEDGE_PROVIDER?.mediaAllowed(name,r)===true;
}
window.GreywakeArchiveAccess={allowed:playerRecordAllowed,listed:playerRecordListed,html:safeEntryHTML,edgeAllowed:recordEdgeAllowed,edges:recordEdges,discoveries:recordDiscoveries,mediaAllowed:recordMediaAllowed,cardArtwork:archiveCardArtwork};
function relatedFor(name){
 const found=[];
 recordEdges().forEach(([a,b])=>{if(a===name&&DATA[b]&&playerRecordListed(b))found.push(b);else if(b===name&&DATA[a]&&playerRecordListed(a))found.push(a)});
 return [...new Set(found)].filter(n=>n!==name).sort((a,b)=>(DATA[a].category||'').localeCompare(DATA[b].category||'')||(DATA[a].title||a).localeCompare(DATA[b].title||b));
}
function relatedHTML(name){
 const related=relatedFor(name);if(!related.length)return'';
 return `<section class="related-records"><div class="related-kicker">CONNECTED RECORDS</div><h2>Related records</h2><div class="related-grid">${related.map(n=>`<a class="related-card" href="${routeFor(n)}" data-note="${n.replace(/"/g,'&quot;')}">${archiveCardArtwork(n)}<small>${DATA[n].category}</small><strong>${DATA[n].title}</strong><span>Open record →</span></a>`).join('')}</div></section>`;
}
function articleNav(){return `<div class="article-nav"><button id="articleBack">← Back</button><button id="articleHome">Greywake home</button><button id="articleBrain">Player Brain</button></div>`}
function wireArticleLinks(){
 article.querySelectorAll('a[data-note]').forEach(a=>a.onclick=e=>{e.preventDefault();go(routeFor(a.dataset.note))});
 document.getElementById('articleBack')?.addEventListener('click',()=>history.length>1?history.back():go('#/'));
 document.getElementById('articleHome')?.addEventListener('click',()=>go('#/'));
 document.getElementById('articleBrain')?.addEventListener('click',()=>go('#/brain'));
}
function scrollToTop(){window.scrollTo({top:0,behavior:window.matchMedia?.('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})}
function focusRouteHeading(target){
 requestAnimationFrame(()=>{if(document.querySelector('.player-gate'))return;const heading=target?.querySelector('h1,h2');if(!heading)return;heading.setAttribute('tabindex','-1');heading.focus({preventScroll:true})});
}
function expandActiveNav(name){
 const active=[...document.querySelectorAll('.nav-link')].find(item=>item.dataset.note===name);if(!active)return;
 document.querySelectorAll('.nav-link').forEach(item=>item.classList.toggle('active',item===active));
 const group=active.closest('.nav-group');group?.classList.remove('is-collapsed');group?.querySelector('.nav-toggle')?.setAttribute('aria-expanded','true');
 const subgroup=active.closest('.nav-subgroup');subgroup?.classList.remove('is-collapsed');subgroup?.querySelector('.nav-subtoggle')?.setAttribute('aria-expanded','true');
}
function cleanupArticleMap(){article.querySelector('[data-greywake-map-mount]')?._greywakeMapCleanup?.()}
function showNote(name){
 cleanupArticleMap();
 if(!playerRecordAllowed(name)){
 home.classList.add('hidden');brain.classList.add('hidden');article.classList.remove('hidden');
 const status=window.GreywakeKnowledgeView?.isManaged(name)||!DATA[name]?window.GreywakeKnowledgeView?.status:'';
 article.innerHTML=status==='loading'?`${articleNav()}<h1>Loading your knowledge</h1><p>Your character's record is being retrieved.</p>`:status==='error'?`${articleNav()}<h1>Knowledge temporarily unavailable</h1><p>Your character's information could not be loaded. Previous or other-character records will not be substituted.</p><button id="retryKnowledge">Retry</button>`:`${articleNav()}<h1>Record unavailable</h1><p>This record is not available in your current view. Return to the archive to choose a known record.</p>`;
 document.getElementById('retryKnowledge')?.addEventListener('click',()=>window.dispatchEvent(new CustomEvent('greywake:knowledge-retry')));
 wireArticleLinks();document.getElementById('crumb').textContent='Greywake / Record unavailable';return;
}
 home.classList.add('hidden');brain.classList.add('hidden');article.classList.remove('hidden');
 if(name==='Known People'&&window.GREYWAKE_RENDER_PEOPLE_BROWSER){
   window.GREYWAKE_RENDER_PEOPLE_BROWSER(article);
   document.getElementById('crumb').textContent='Greywake / Known People';
   document.title='Known People — Greywake';expandActiveNav(name);
   scrollToTop();window.GreywakeNavigation.closeSidebar();focusRouteHeading(article);
   return;
 }
 const body=autoLinkHTML(safeEntryHTML(name),name);
 article.innerHTML=`${articleNav()}<div class="article-meta">${DATA[name].category} / ${!gmRecordAccess()&&window.GreywakeKnowledgeView?.isManaged(name)?'Your knowledge':'Party-known record'}</div><h1>${DATA[name].title}</h1>${body}${categoryDirectoryHTML(name)}${relatedHTML(name)}`;
 const travelRoot=article.querySelector('[data-greywake-travel-mount]');
 if(travelRoot)window.GreywakeTravelKnowledge?.mount(travelRoot,window.GreywakeKnowledgeView,routeFor);
 if(!gmRecordAccess()&&DATA[name].category==='Locations'&&name!=='Known Locations'){
  const info=window.GreywakeTravelKnowledge?.locationInfo(window.GreywakeKnowledgeView?.get(name));
  if(info)article.insertAdjacentHTML('beforeend',info);
 }
 const mapRoot=article.querySelector('[data-greywake-map-mount]');
 if(mapRoot&&window.GreywakePlayerMap?.mount)window.GreywakePlayerMap.mount(mapRoot,{embedded:true,recordAllowed:playerRecordAllowed,recordHref:routeFor});
 else if(mapRoot)mapRoot.textContent='Interactive map unavailable. Use Open map to try again.';
 wireArticleLinks();
 document.getElementById('crumb').textContent=`Greywake / ${DATA[name].title}`;
 document.title=DATA[name].title==='Greywake'?'Greywake — Campaign Record':`${DATA[name].title} — Greywake`;expandActiveNav(name);
 scrollToTop();window.GreywakeNavigation.closeSidebar();focusRouteHeading(article);
}
function showBrain(){
 cleanupArticleMap();
 home.classList.add('hidden');article.classList.add('hidden');brain.classList.remove('hidden');
 document.getElementById('crumb').textContent='Greywake / Player Brain';document.querySelectorAll('.nav-link').forEach(x=>x.classList.remove('active'));document.title='Player Brain — Greywake';scrollToTop();focusRouteHeading(brain);
 if(!window.GREYWAKE_DRAW_BRAIN&&!document.querySelector('#graph svg'))drawGraph();
}
function showHome(){
 cleanupArticleMap();
 article.classList.add('hidden');brain.classList.add('hidden');home.classList.remove('hidden');
 document.getElementById('crumb').textContent='Greywake / Home';document.querySelectorAll('.nav-link').forEach(x=>x.classList.remove('active'));document.title='Greywake — Player Guide';scrollToTop();focusRouteHeading(home);
}
function showExternal(){
 cleanupArticleMap();
 home.classList.add('hidden');article.classList.add('hidden');brain.classList.add('hidden');
 document.querySelectorAll('.nav-link').forEach(x=>x.classList.remove('active'));
}
function renderRoute(){const r=currentRoute();if(r.type==='record')showNote(r.name);else if(r.type==='brain')showBrain();else if(r.type==='external')showExternal();else showHome()}

document.getElementById('brainBtn').onclick=()=>go('#/brain');
document.getElementById('heroBrain').onclick=()=>go('#/brain');
document.getElementById('fieldBrain').onclick=()=>go('#/brain');
searchInput.addEventListener('input',e=>buildNav(e.target.value));
document.addEventListener('keydown',event=>{
 if(event.key!=='/'||event.ctrlKey||event.metaKey||event.altKey||/input|textarea|select/i.test(event.target.tagName))return;
 event.preventDefault();searchInput.focus();searchInput.select();
});
document.querySelectorAll('[data-note]').forEach(x=>x.onclick=()=>go(routeFor(x.dataset.note)));
window.GreywakeNavigation.register('archive', renderRoute);

function drawGraph(){
 const host=document.getElementById('graph'),W=1200,H=650,svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox',`0 0 ${W} ${H}`);host.innerHTML='';host.appendChild(svg);
 const names=Object.keys(DATA).filter(n=>n!=='Player Brain'&&playerRecordListed(n)),center={x:W/2,y:H/2,name:'Player Brain'},nodes={'Player Brain':center},rings={'Start':220,'World':220,'Locations':350,'People':350,'Flora & Fauna':350,'Sessions':275,'Player Characters':275,'Handouts':350,'Factions':420,'Caravans':310},slots={};
 names.forEach(n=>(slots[DATA[n].category]??=[]).push(n));
 Object.keys(slots).forEach((cat,ci,all)=>{const arr=slots[cat],base=(ci/all.length)*Math.PI*2;arr.forEach((n,i)=>{const a=base+(i-(arr.length-1)/2)*.20,r=rings[cat]||320;nodes[n]={x:center.x+Math.cos(a)*r,y:center.y+Math.sin(a)*r,name:n}})});
 function line(a,b){const l=document.createElementNS(svg.namespaceURI,'line');l.setAttribute('x1',a.x);l.setAttribute('y1',a.y);l.setAttribute('x2',b.x);l.setAttribute('y2',b.y);l.setAttribute('class','edge');svg.appendChild(l)}
 const edges=recordEdges();edges.forEach(([a,b])=>{if(nodes[a]&&nodes[b])line(nodes[a],nodes[b])});names.forEach(n=>{if(nodes[n]&&!edges.some(e=>e.includes('Player Brain')&&e.includes(n)))line(center,nodes[n])});
 Object.values(nodes).forEach(nd=>{const g=document.createElementNS(svg.namespaceURI,'g');g.setAttribute('class','node'+(nd.name==='Player Brain'?' root':''));g.setAttribute('transform',`translate(${nd.x},${nd.y})`);const c=document.createElementNS(svg.namespaceURI,'circle');c.setAttribute('r',nd.name==='Player Brain'?38:25);g.appendChild(c);const t=document.createElementNS(svg.namespaceURI,'text');t.setAttribute('text-anchor','middle');t.setAttribute('y',nd.name==='Player Brain'?55:42);t.textContent=DATA[nd.name]?.title||nd.name;g.appendChild(t);g.onclick=()=>nd.name==='Player Brain'?go('#/brain'):go(routeFor(nd.name));svg.appendChild(g)});
 const nodeCount=document.getElementById('nodeCount'),edgeCount=document.getElementById('edgeCount');if(nodeCount)nodeCount.textContent=Object.keys(nodes).length;if(edgeCount)edgeCount.textContent=edges.filter(([a,b])=>nodes[a]&&nodes[b]).length;
}

function updateSummary(){
 const records=document.getElementById('recordSummaryCount'),links=document.getElementById('linkSummaryCount'),sessions=document.getElementById('sessionSummaryCount');
 if(records)records.textContent=Object.keys(DATA).filter(playerRecordListed).length;if(links)links.textContent=recordEdges().length;if(sessions)sessions.textContent=String((CATS.Sessions||[]).filter(playerRecordAllowed).length).padStart(2,'0');
}

function refreshKnowledgeArchive(){
 SEARCH_INDEX.clear();buildNav(searchInput.value);renderDiscoveries();updateSummary();const route=currentRoute();if(route.type==='record'||route.type==='brain')renderRoute();
}
window.addEventListener('greywake:knowledge-view-changed',refreshKnowledgeArchive);
buildNav();renderDiscoveries();updateSummary();renderRoute();