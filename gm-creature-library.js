(() => {
  const FRONTMATTER = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/;
  const INDEX_PATH = '06 Creatures and Beasts/Ecology and Creatures Index.md';
  const CREATURE_DIR = '06 Creatures and Beasts';
  const DRYWALKER_PATH = '08 Rules and Procedures/Thirst-Marrow and Drywalking.md';

  const unquote = value => String(value || '').trim().replace(/^(['"])([\s\S]*)\1$/, '$2');
  function parseFrontmatter(source) {
    const match = String(source || '').match(FRONTMATTER), fields = {};
    if (!match) return fields;
    const lines = match[1].split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
      const m = lines[i].match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
      if (!m) continue;
      const key = m[1], raw = m[2].trim();
      if (raw.startsWith('[') && raw.endsWith(']')) {
        fields[key] = raw.slice(1, -1).split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/).map(unquote).filter(Boolean);
      } else if (!raw) {
        const values = [];
        let j = i + 1;
        while (j < lines.length && /^\s+-\s+/.test(lines[j])) values.push(unquote(lines[j++].replace(/^\s+-\s+/, '')));
        if (values.length) { fields[key] = values; i = j - 1; } else fields[key] = '';
      } else {
        const value = unquote(raw);
        fields[key] = value === 'true' ? true : value === 'false' ? false : value;
      }
    }
    return fields;
  }
  const bodyOnly = source => String(source || '').replace(FRONTMATTER, '');

  function sectionBody(source, names) {
    const lines = bodyOnly(source).split(/\r?\n/), wanted = new Set(names.map(x => x.toLowerCase()));
    let start = -1;
    for (let i = 0; i < lines.length; i++) {
      const m = lines[i].match(/^(#{2,4})\s+(.+?)\s*#*\s*$/);
      if (m && wanted.has(m[2].toLowerCase())) { start = i + 1; break; }
    }
    if (start < 0) return '';
    const out = [];
    for (let i = start; i < lines.length; i++) {
      if (/^#{2,4}\s+/.test(lines[i])) break;
      out.push(lines[i]);
    }
    return out.join('\n').trim();
  }

  function cleanText(value) {
    return String(value || '')
      .replace(/!\[\[[^\]]+\]\]/g, '')
      .replace(/\[\[([^\]|#]+)(?:#[^\]|]+)?(?:\|([^\]]+))?\]\]/g, (_, target, alias) => alias || target)
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      .replace(/<[^>]*>/g, ' ')
      .replace(/[*_~>#]/g, '')
      .replace(/[\u0060]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function firstTextBlock(source) {
    const lines = String(source || '').split(/\r?\n/);
    const block = [];
    for (const raw of lines) {
      const line = raw.trim();
      if (!line) { if (block.length) break; else continue; }
      if (/^#{1,6}\s|^!\[\[|^\[![a-z-]+\]|^\|/.test(line)) continue;
      if (/^\*\*(?:canon status|status|authority boundary|beastform)\b/i.test(line)) continue;
      block.push(line.replace(/^>\s?/, '').replace(/^[-*]\s+/, ''));
    }
    return cleanText(block.join(' '));
  }
  function introText(source) {
    const lines = bodyOnly(source).split(/\r?\n/);
    let started = false, block = [];
    for (const raw of lines) {
      const line = raw.trim();
      if (!started) {
        if (/^#\s+/.test(line)) started = true;
        continue;
      }
      if (/^#{2,4}\s+/.test(line)) break;
      if (!line) { if (block.length) break; else continue; }
      if (/^!\[\[/.test(line) || /^\[![a-z-]+\]/i.test(line)) continue;
      if (/^(?:\*\*)?(?:Canon status|Broad group|Family\/common group|Type|Daggerheart(?:\s|:)|Beastform|Geographic placement|Typical juvenile size|Overall size|Body length|Wingspan|Current status)\b/i.test(line)) continue;
      if (/^(?:\*\*Daggerheart\b|Daggerheart\s+(?:Beastform|adversary|use):)/i.test(line)) continue;
      if (/^>\s*(?:\[!important\]|(?:\*\*)?(?:Status|Canon status|Mixed reference|Deferred\/rejected design|Authority)\b)/i.test(line)) continue;
      if (/^>\s*/.test(line)) { block.push(line.replace(/^>\s?/, '')); continue; }
      if (/^\*\*(?:Tier|Difficulty|Thresholds|HP|Stress|ATK|Damage)\b/i.test(line)) continue;
      block.push(line);
    }
    return cleanText(block.join(' '));
  }

  function firstSectionText(source, names) {
    for (const name of names) {
      const value = firstTextBlock(sectionBody(source, [name]));
      if (value) return value;
    }
    return '';
  }
  function imagePaths(source) {
    const out = [];
    for (const match of String(source || '').matchAll(/!\[\[([^\]]+)\]\]/g)) {
      const path = match[1].split('|')[0].split('#')[0].trim();
      if (/\.(?:png|jpe?g|webp|avif)$/i.test(path) && !out.includes(path)) out.push(path);
    }
    return out;
  }

  function roleFor(type, tags, source, status) {
    const tagText = tags.join(' ').toLowerCase();
    const text = (tagText + ' ' + cleanText(bodyOnly(source))).toLowerCase();
    if (type === 'beast') return 'Working animal / companion';
    if (type === 'creature-taxon') return 'Family / taxon';
    if (status === 'resolved-encounter-reference') return 'Encounter group';
    if (/pursuit-predator|pack-predator|stalking-arachnid|(?:^|\s)predator(?:\s|$)/.test(tagText)) return 'Predator';
    if (/nimble-grazer|(?:^|\s)grazer(?:\s|$)/.test(tagText)) return 'Grazer';
    if (/aquatic-scout|water-system/.test(tagText)) return 'Water-system fauna';
    if (/hazard[\s-]+first|terrain failure|surface-averse|undermining compacted ground/.test(text)) return 'Terrain hazard / burrower';
    if (/\bviper\b|snake hazard|ambush predator|ambusher/.test(text)) return 'Ambush predator';
    if (/\bscavenger\b|insectivore/.test(text)) return 'Scavenger / insectivore';
    if (/forager|omnivore/.test(text)) return 'Forager / omnivore';
    if (/\bcarrion\b/.test(text)) return 'Scavenger';
    if (/\bpredator\b/.test(text) && !/not (?:an? )?(?:apex )?predator/.test(text)) return 'Predator';
    if (/\bgrazer\b|graze/.test(text)) return 'Grazer';
    if (/aquatic|amphibious|water-system|cistern|seep channel/.test(text)) return 'Water-system fauna';
    if (/burrower|burrowing|subterranean|under the ground/.test(text)) return 'Burrower';
    if (/aerial|thermal|flying|flight/.test(text)) return 'Aerial fauna';
    if (/ruin-crawler|deep-ruin|buried passage|masonry gap/.test(text)) return 'Ruin fauna';
    if (/working animal|transport beast|heavy transport|transport animal|haul the loads/.test(text)) return 'Working animal';
    if (/moth|nocturnal/.test(text)) return 'Nocturnal fauna';
    return 'Fauna';
  }

  function placementFor(source) {
    const match = String(source || '').match(/(?:Geographic placement|Geographic range|Placement)\s*:\s*\**([^\n*]+)/i);
    const value = match ? match[1].trim().toLowerCase() : '';
    if (/unassigned|deliberately open|not yet placed/.test(value)) return 'unassigned';
    if (/not yet consolidated|unknown|undefined|open/.test(value)) return 'unknown';
    if (value) return 'assigned';
    if (/geographic placement.*(?:unassigned|open)/i.test(source)) return 'unassigned';
    return 'unknown';
  }

  function parseRecord(path, source, sharedNames = []) {
    const fm = parseFrontmatter(source), type = String(fm.type || '').toLowerCase();
    const tags = Array.isArray(fm.tags) ? fm.tags.map(String) : String(fm.tags || '').split(/[,\s]+/).filter(Boolean);
    const tagText = tags.join(' ').toLowerCase();
    const title = (bodyOnly(source).match(/^#\s+(.+)$/m) || [])[1] || path.split('/').at(-1).replace(/\.md$/i, '');
    const isDeferred = type === 'design-record' || fm.canon === false || fm.canon_role === 'deferred-design' || fm.status === 'deferred';
    const isHistorical = fm.canon_role === 'retired-continuity' || fm.status === 'historical-companion' || fm.status === 'resolved-encounter-reference';
    const isCreature = ['creature', 'beast', 'creature-taxon'].includes(type) || /(?:^|\s|\/)creature(?:\s|$|\/)|\bfauna\b/.test(tagText);
    if (!isCreature || type === 'flora' || /index|pipeline|template|harvesting/i.test(path.split('/').at(-1))) return null;

    const statText = cleanText(bodyOnly(source));
    const sourceText = bodyOnly(source).replace(/\*\*/g,'').replace(/\*/g,'');
    const hasStats = /Difficulty\s*:\s*\d+/i.test(statText) && /(?:HP|Hit Points)\s*:\s*\d+/i.test(statText) && /Stress\s*:\s*\d+/i.test(statText) && /Thresholds\s*:\s*[\d/]+/i.test(statText);
    const tierMatch = source.match(/\bTier\s+([1-4])(?:\s*[·:–-]\s*|\s+)(Bruiser|Skulk|Standard|Horde|Leader|Solo)\b/i);
    const tierMatches = [...source.matchAll(/\bTier\s+([1-4])(?:\s*[·:–-]\s*|\s+)(Bruiser|Skulk|Standard|Horde|Leader|Solo|Minion)\b/gi)];
    const tierRoles = [...new Set(tierMatches.map(m => 'Tier ' + m[1] + ' ' + m[2]))];
    const formMatch = sourceText.match(/Daggerheart Beastform:\s*Tier\s+([1-4])\s*[—–-]\s*([^\r\n]+)/i);
    const beastformTemplateOnly = /mechanical template only|rules template only/i.test(sourceText);
    const hasAdversaryReference = /Daggerheart adversar(?:y|ies)|Tier\s+[1-4]\s+(?:Bruiser|Skulk|Standard|Horde|Leader|Solo|Minion)\s+adversary/i.test(source);
    const explicitNoForm = /cannot Beastform|not a valid Beastform|Beastform:\s*\*\*No\*\*/i.test(source);
    const beastform = !isDeferred && !explicitNoForm && (!!formMatch || tagText.includes('druid-form') || /## Beastform expression/i.test(source) || /\bBeastform\b.{0,100}\b(?:Agile Scout|Nimble Grazer|Household Friend|Pack Predator|Aquatic Scout|Stalking Arachnid)\b/i.test(source));
    const statusValue = String(fm.status || '').toLowerCase();
    const shared = fm.audience === 'party' || fm.publish === true || sharedNames.includes(title);
    let statusLabel = 'Canon record';
    if (isDeferred) statusLabel = 'Deferred design · not active canon';
    else if (fm.status === 'resolved-encounter-reference') statusLabel = 'Resolved encounter reference';
    else if (isHistorical) statusLabel = 'Historical animal / continuity';
    else if (statusValue === 'working-canon') statusLabel = 'Working canon · review before use';
    else if (statusValue === 'partially-revealed') statusLabel = 'Partially revealed';
    else if (shared) statusLabel = 'Player-shared';
    else if (fm.audience === 'gm' || fm.publish === false) statusLabel = 'GM-only';
    const category = isDeferred ? 'deferred' : isHistorical ? 'historical' : type === 'beast' ? 'working' : type === 'creature-taxon' || fm.status === 'resolved-encounter-reference' ? 'groups' : 'species';
    const summary = introText(source) || firstSectionText(source, ['Behaviour and escalation', 'Habitat and behaviour', 'Behaviour and use', 'Behaviour', 'Anatomy and appearance', 'Appearance', 'Ecology', 'Core ecological truth', 'Place in Greywake', 'Known feeding ecology', 'Retained concept', 'Size and scale', 'Game function', 'Overview']) || firstTextBlock(bodyOnly(source)) || 'No concise description is recorded.';
    const use = firstSectionText(source, ['Game function', 'Encounter use', 'Daggerheart use', 'Pressure in play', 'Practical Greywake knowledge']) || (hasStats ? 'Approved Daggerheart adversary profile.' : isDeferred ? 'Retained design reference only; not active Greywake canon.' : tierRoles.length > 1 ? 'Several adversary variants are named here; open the linked profile notes for their individual mechanics.' : hasAdversaryReference ? 'Daggerheart adversary reference recorded; full stat values are not present in this note.' : beastform ? 'Recorded Beastform expression.' : (type === 'beast' || /working animal/.test(roleFor(type,tags,source,fm.status))) ? 'Working animal or companion.' : 'Field creature; no adversary profile recorded.');
    const habitat = firstSectionText(source, ['Habitat', 'Shelter', 'Geographic placement']);
    const tagsTier = (tags.find(x => /^tier-[1-4]$/i.test(x)) || '').replace(/^tier-/i, '');
    const hazardFirst = statText.match(/Tier\s+([1-4])\s+hazard[- ]first/i);
    const tier = hasStats && tierMatch ? 'Tier ' + tierMatch[1] + ' · ' + tierMatch[2]
      : hasStats ? (tagsTier ? 'Tier ' + tagsTier + ' adversary' : 'Adversary profile')
      : isDeferred ? 'Deferred design · no active profile'
      : hazardFirst ? 'Tier ' + hazardFirst[1] + ' hazard-first · no full adversary profile'
      : tierRoles.length > 1 ? tierRoles[0].split(' ').slice(0,2).join(' ') + ' variants · ' + tierRoles.length + ' roles noted'
      : formMatch ? 'Tier ' + formMatch[1] + ' · ' + formMatch[2].trim() + (beastformTemplateOnly ? ' rules template' : ' Beastform')
      : tierRoles.length === 1 ? tierRoles[0] + ' noted · no full stat block'
      : beastform ? (tagsTier ? 'Tier ' + tagsTier + ' Beastform' : 'Beastform')
      : 'No adversary profile';
    const placement = placementFor(source);
    const aliases = Array.isArray(fm.aliases) ? fm.aliases.join(' ') : String(fm.aliases || '');
    const searchable = [title, aliases, tags.join(' '), summary, use, habitat, cleanText(bodyOnly(source))].join(' ').toLowerCase();
    return {id:path,path,title,type,tags,aliases,summary:summary.slice(0,220),use:use.slice(0,170),habitat:habitat.slice(0,150),statusLabel,category,role:roleFor(type,tags,source,fm.status),hasStats,hasAdversaryReference,beastform,tier,placement,imagePath:imagePaths(source)[0]||'',searchable,isDeferred,isHistorical,indexOnly:false};
  }

  function parseIndexEntries(indexSource, existingNames = []) {
    const block = sectionBody(indexSource, ['Established but under-documented bestiary']);
    const boundaries = sectionBody(indexSource, ['Niche boundaries still open']);
    const detailMap = new Map();
    for (const line of boundaries.split(/\r?\n/)) {
      const m = line.match(/^\s*-\s*\*\*(.+?):\*\*\s*(.+)$/);
      if (m) detailMap.set(m[1].toLowerCase(), cleanText(m[2]));
    }
    const out = [];
    for (const line of block.split(/\r?\n/)) {
      const m = line.match(/^\s*-\s+(.+?)\s*$/);
      if (!m) continue;
      const name = cleanText(m[1]).replace(/\.$/, '');
      if (!name || existingNames.some(x => x.toLowerCase() === name.toLowerCase())) continue;
      const summary = detailMap.get(name.toLowerCase()) || 'Established Greywake creature name. No maintained individual record is currently listed; preserve the missing detail rather than inventing it.';
      out.push({id:'index:'+name,title:name,path:INDEX_PATH,type:'index-entry',tags:[],summary,use:'Established name only · no approved individual adversary profile recorded.',habitat:'',statusLabel:'Established name · under-documented',category:'sparse',role:'Under-documented fauna',hasStats:false,beastform:false,tier:'No adversary profile',placement:'unknown',imagePath:'',searchable:(name+' '+summary+' under-documented').toLowerCase(),isDeferred:false,isHistorical:false,indexOnly:true});
    }
    return out;
  }

  function parseDrywalker(source) {
    if (!source || !/Drywalker/i.test(source)) return null;
    const body = sectionBody(source, ['Drywalking']);
    if (!body) return null;
    const summary = firstTextBlock(body) || 'A consequence of prolonged Thirst-Marrow reliance; consult the current Drywalking procedure.';
    return {id:'consequence:Drywalker',title:'Drywalker',path:DRYWALKER_PATH,type:'creature-state',tags:[],summary,use:'Conditional creature state / consequence · not an ordinary wild species.',habitat:'',statusLabel:'GM reference · conditional consequence',category:'forms',role:'Thirst-Marrow consequence',hasStats:false,beastform:false,tier:'No adversary profile',placement:'unknown',imagePath:'',searchable:('Drywalker '+summary+' Thirst-Marrow consequence').toLowerCase(),isDeferred:false,isHistorical:false,indexOnly:false};
  }

  function buildCatalogue(files, indexSource, drywalkerSource, sharedNames = []) {
    const records = files.map(file => parseRecord(file.path,file.body,sharedNames)).filter(Boolean);
    const names = records.map(x => x.title);
    const sparse = parseIndexEntries(indexSource,names);
    const drywalker = parseDrywalker(drywalkerSource);
    if (drywalker && !names.some(x => x.toLowerCase() === 'drywalker')) records.push(drywalker);
    return [...records,...sparse].sort((a,b) => {
      const order = {species:0,working:1,groups:2,forms:3,sparse:4,historical:5,deferred:6};
      return (order[a.category] ?? 9) - (order[b.category] ?? 9) || a.title.localeCompare(b.title);
    });
  }

  window.GreywakeCreatureLibrary = {parseFrontmatter,parseRecord,parseIndexEntries,parseDrywalker,buildCatalogue};
  if (typeof document === 'undefined') return;

  const fullGM = () => document.body?.dataset.role === 'gm' && document.body?.dataset.gmPreview !== 'true';
  const esc = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[c]));
  let entries=[],byId=new Map(),imageUrls=new Map(),imageObserver=null,loadEpoch=0,activeHost=null;
  let category='all',query='',role='all',readiness='all',placement='all';

  function revokeImages() {
    for (const url of imageUrls.values()) URL.revokeObjectURL(url);
    imageUrls.clear(); imageObserver?.disconnect(); imageObserver=null;
  }
  function fallbackImage(name) {
    const media=window.GREYWAKE_MEDIA||{},alias=name==='Cacklemaw'?'Cacklemaw Pack':name;
    return (media[name]||media[alias]||[]).find(item=>item&&item.src)?.src||'';
  }
  function categoryLabel(key) {
    return ({all:'ALL CREATURES',species:'SPECIES & FAUNA',working:'WORKING ANIMALS',groups:'FAMILIES & GROUPS',forms:'FORMS & CONSEQUENCES',sparse:'UNDER-DOCUMENTED',historical:'HISTORICAL',deferred:'DEFERRED DESIGNS'})[key]||'ALL CREATURES';
  }
  function visibleEntries() {
    const term=query.trim().toLowerCase();
    return entries.filter(entry=>{
      if(category!=='all'&&entry.category!==category)return false;
      if(role!=='all'&&entry.role!==role)return false;
      if(readiness==='adversary'&&!entry.hasStats)return false;
      if(readiness==='reference'&&(!entry.hasAdversaryReference||entry.hasStats))return false;
      if(readiness==='beastform'&&!entry.beastform)return false;
      if(readiness==='field'&&(entry.hasStats||entry.beastform))return false;
      if(placement!=='all'&&entry.placement!==placement)return false;
      return !term||entry.searchable.includes(term);
    });
  }
  function cardHTML(entry) {
    const fallback=entry.imagePath?'':fallbackImage(entry.title);
    const image=entry.imagePath
      ?'<img data-creature-local-image="'+esc(entry.id)+'" alt="" loading="lazy">'
      :fallback?'<img src="'+esc(fallback)+'" alt="" loading="lazy">'
      :'<div class="gw-creature-library-placeholder"><span>FIELD RECORD</span><strong>'+esc(entry.role.toUpperCase())+'</strong></div>';
    const badges=['<span class="gw-creature-badge">'+esc(entry.statusLabel)+'</span>','<span class="gw-creature-badge subtle">'+esc(entry.tier)+'</span>',entry.beastform?'<span class="gw-creature-badge form">BEASTFORM</span>':'',entry.hasAdversaryReference&&!entry.hasStats?'<span class="gw-creature-badge reference">ADVERSARY REFERENCE</span>':''].filter(Boolean).join('');
    const habitat=entry.habitat?'<p class="gw-creature-habitat">'+esc(entry.habitat)+'</p>':'';
    return '<article class="gw-creature-library-card" data-creature-card="'+esc(entry.id)+'"><div class="gw-creature-library-image">'+image+'<span class="gw-creature-role">'+esc(entry.role.toUpperCase())+'</span></div><div class="gw-creature-library-copy"><div class="gw-creature-card-badges">'+badges+'</div><h3>'+esc(entry.title)+'</h3><p>'+esc(entry.summary)+'</p>'+habitat+'<div class="gw-creature-card-use"><small>TABLE USE</small><span>'+esc(entry.use)+'</span></div><div class="gw-creature-card-footer"><button type="button" data-creature-open="'+esc(entry.id)+'">'+(entry.indexOnly?'View index note':'Open field record')+' →</button><span>'+(entry.placement==='unassigned'?'UNPLACED':entry.placement==='unknown'?'PLACEMENT OPEN':'PLACED')+'</span></div></div></article>';
  }
  function updateResults() {
    const grid=activeHost?.querySelector('[data-creature-grid]'); if(!grid)return;
    const list=visibleEntries();
    grid.innerHTML=list.map(cardHTML).join('')||'<div class="gw-creature-empty">No creatures match these filters.</div>';
    const count=activeHost.querySelector('[data-creature-count]'); if(count)count.textContent=list.length+' of '+entries.length+' records';
    activeHost.querySelectorAll('[data-creature-category]').forEach(button=>{
      const active=button.dataset.creatureCategory===category;
      button.classList.toggle('active',active);button.setAttribute('aria-pressed',String(active));
    });
    observeImages(grid);
  }
  async function readPath(root,path) {
    const parts=String(path||'').split('/');
    if(!parts.length||parts.some(part=>!part||part==='.'||part==='..'))throw new Error('Invalid vault path');
    let dir=root;for(const part of parts.slice(0,-1))dir=await dir.getDirectoryHandle(part);
    return dir.getFileHandle(parts.at(-1));
  }
  async function findImageFile(root,imagePath) {
    const candidates=[];
    if(imagePath.startsWith('Attachments/'))candidates.push(imagePath);
    else if(imagePath.includes('/'))candidates.push(CREATURE_DIR+'/'+imagePath,imagePath,'Attachments/'+imagePath);
    else candidates.push(CREATURE_DIR+'/'+imagePath,'Attachments/'+imagePath,imagePath);
    for(const path of candidates){try{return await readPath(root,path)}catch{}}
    const base=imagePath.split('/').at(-1);
    async function search(dir,depth,budget){
      for await(const [name,handle] of dir.entries()){
        if(--budget.left<0)return null;
        if(handle.kind==='file'&&name===base)return handle;
        if(handle.kind==='directory'&&depth>0){const found=await search(handle,depth-1,budget);if(found)return found;}
      }
      return null;
    }
    try{return await search(await root.getDirectoryHandle('Attachments'),3,{left:1600})}catch{return null}
  }
  async function loadImage(root,entry,card) {
    if(!entry.imagePath||!card||!card.isConnected)return;
    const img=card.querySelector('[data-creature-local-image]');if(!img||img.getAttribute('src'))return;
    if(imageUrls.has(entry.imagePath)){img.src=imageUrls.get(entry.imagePath);return;}
    try{
      const handle=await findImageFile(root,entry.imagePath);
      if(!handle){const ph=document.createElement('div');ph.className='gw-creature-library-placeholder';ph.innerHTML='<span>FIELD RECORD</span><strong>IMAGE NOT FOUND</strong>';img.replaceWith(ph);return;}
      const file=await handle.getFile();if(file.size>35000000){const ph=document.createElement('div');ph.className='gw-creature-library-placeholder';ph.innerHTML='<span>FIELD RECORD</span><strong>IMAGE TOO LARGE</strong>';img.replaceWith(ph);return;}
      const url=URL.createObjectURL(file);imageUrls.set(entry.imagePath,url);
      if(card.isConnected)img.src=url;else URL.revokeObjectURL(url);
    }catch{
      const ph=document.createElement('div');ph.className='gw-creature-library-placeholder';ph.innerHTML='<span>FIELD RECORD</span><strong>IMAGE NOT FOUND</strong>';img.replaceWith(ph);
    }
  }
  function observeImages(grid) {
    imageObserver?.disconnect();
    const root=window.GreywakePrivateVault?.getHandle?.();if(!root)return;
    const cards=grid.querySelectorAll('[data-creature-card]');
    if('IntersectionObserver'in window){
      imageObserver=new IntersectionObserver(items=>{
        for(const item of items)if(item.isIntersecting){
          imageObserver.unobserve(item.target);
          const entry=byId.get(item.target.dataset.creatureCard);if(entry)void loadImage(root,entry,item.target);
        }
      },{rootMargin:'260px'});
      cards.forEach(card=>{if(card.querySelector('[data-creature-local-image]'))imageObserver.observe(card)});
    }else cards.forEach(card=>{const entry=byId.get(card.dataset.creatureCard);if(entry)void loadImage(root,entry,card)});
  }
  function shellHTML() {
    const categories=['all','species','working','groups','forms','sparse','historical','deferred'];
    return '<section class="gw-creature-library"><header class="gw-creature-library-hero"><div><small>PRIVATE GM FIELD LIBRARY</small><h2>Greywake Creatures</h2><p>Browse the living ecology, working animals, established names, encounter groups and retained designs. Open a record when something becomes useful at the table.</p><span class="gw-creature-local-label">READ-ONLY · LOCAL OBSIDIAN VAULT · NOTHING UPLOADED</span></div><div class="gw-creature-library-stats"><div><strong data-stat-total>—</strong><span>CURRENT / OPEN</span></div><div><strong data-stat-adversary>—</strong><span>FULL STATBLOCKS</span></div><div><strong data-stat-beastform>—</strong><span>BEASTFORMS</span></div><div><strong data-stat-sparse>—</strong><span>SPARSE</span></div></div></header>' +
      '<div class="gw-creature-library-toolbar"><label class="gw-creature-search"><span>SEARCH CREATURES</span><input type="search" data-creature-search placeholder="Name, habitat, behaviour, use…"></label><label><span>TABLE USE</span><select data-creature-readiness><option value="all">All uses</option><option value="adversary">Full adversary profiles</option><option value="reference">Adversary references</option><option value="beastform">Beastforms</option><option value="field">Field creatures / non-combat</option></select></label><label><span>ROLE</span><select data-creature-role><option value="all">All roles</option></select></label><label><span>PLACEMENT</span><select data-creature-placement><option value="all">All locations</option><option value="assigned">Placed</option><option value="unassigned">Unassigned</option><option value="unknown">Not established</option></select></label><button type="button" data-creature-refresh>↻ Refresh vault</button></div>' +
      '<nav class="gw-creature-category-tabs" aria-label="Creature categories">'+categories.map(key=>'<button type="button" data-creature-category="'+key+'" aria-pressed="'+(key==='all')+'">'+categoryLabel(key)+'</button>').join('')+'</nav>' +
      '<div class="gw-creature-library-meta"><span data-creature-count>Loading records…</span><span data-creature-source>Waiting for private vault connection</span></div><div class="gw-creature-library-grid" data-creature-grid><div class="gw-creature-library-loading">Reading the local creature index…</div></div>' +
      '<details class="gw-creature-library-legend"><summary>How to read this catalogue</summary><div><p><strong>Player-shared / GM-only</strong> describes the current record boundary, not what every character personally knows.</p><p><strong>Working canon</strong> and <strong>under-documented</strong> entries preserve uncertainty. They are not invitations to fill gaps automatically.</p><p><strong>Adversary profile</strong> means a Daggerheart stat block is present in the local note. A creature without one can still be useful as an animal, clue, hazard or environmental presence.</p><p><strong>Deferred design</strong> is not active canon. Historical and encounter records are retained for continuity.</p></div></details></section>';
  }
  function connectPanel(message) {
    const grid=activeHost?.querySelector('[data-creature-grid]');if(!grid)return;
    grid.innerHTML='<section class="gw-creature-connect"><div class="gw-creature-connect-mark">FIELD LIBRARY</div><h3>Connect the private Greywake vault</h3><p>'+esc(message||'The creature catalogue reads your local Obsidian vault. It does not upload creature notes or images to the website.')+'</p><button type="button" data-creature-connect>Connect / reconnect vault</button><small>Use the same synced Greywake vault folder you use in PREP.</small></section>';
    const source=activeHost.querySelector('[data-creature-source]');if(source)source.textContent='Private vault connection required';
  }
  function showIndexDetail(entry) {
    document.getElementById('gwCreatureIndexDetail')?.remove();
    const dialog=document.createElement('dialog');dialog.id='gwCreatureIndexDetail';dialog.className='gw-creature-index-detail';
    dialog.innerHTML='<div class="gw-creature-index-detail-inner"><header><small>ESTABLISHED · UNDER-DOCUMENTED</small><button type="button" data-close>Close</button></header><h2>'+esc(entry.title)+'</h2><p>'+esc(entry.summary)+'</p><section><strong>Current boundary</strong><p>No maintained individual creature note is listed in the Ecology Index. This entry preserves the established name and the recorded uncertainty; it does not supply missing biology or an adversary profile.</p></section><footer>Source: Ecology and Creatures Index · private local vault</footer></div>';
    dialog.querySelector('[data-close]').addEventListener('click',()=>dialog.close());
    dialog.addEventListener('close',()=>dialog.remove());document.body.append(dialog);dialog.showModal();
  }
  function updateFilters() {
    const select=activeHost?.querySelector('[data-creature-role]');if(!select)return;
    const roles=[...new Set(entries.map(x=>x.role))].sort(),selected=role;
    select.innerHTML='<option value="all">All roles</option>'+roles.map(x=>'<option value="'+esc(x)+'">'+esc(x)+'</option>').join('');
    select.value=roles.includes(selected)?selected:'all';role=select.value;
    const stats={total:entries.filter(x=>!x.isDeferred&&!x.isHistorical).length,adversary:entries.filter(x=>x.hasStats).length,beastform:entries.filter(x=>x.beastform).length,sparse:entries.filter(x=>x.category==='sparse').length};
    for(const [key,value] of Object.entries(stats)){const el=activeHost.querySelector('[data-stat-'+key+']');if(el)el.textContent=String(value)}
  }
  async function loadCatalogue() {
    if(!activeHost||!fullGM())return;
    const api=window.GreywakePrivateVault,root=api?.getHandle?.();
    if(!root){connectPanel(api?.getStatus?.().message||'Reconnect the same local vault folder used by PREP.');return}
    const epoch=++loadEpoch,grid=activeHost.querySelector('[data-creature-grid]');
    if(grid)grid.innerHTML='<div class="gw-creature-library-loading">Reading creature notes from Obsidian…</div>';
    try{
      const dir=await root.getDirectoryHandle(CREATURE_DIR),files=[];
      for await(const [name,handle] of dir.entries()){
        if(handle.kind!=='file'||!name.toLowerCase().endsWith('.md'))continue;
        const file=await handle.getFile();if(file.size>2000000)continue;
        files.push({path:CREATURE_DIR+'/'+name,body:await file.text()});
      }
      const [indexFile,dryFile]=await Promise.all([
        dir.getFileHandle('Ecology and Creatures Index.md').then(h=>h.getFile()).then(f=>f.text()),
        root.getDirectoryHandle('08 Rules and Procedures').then(d=>d.getFileHandle('Thirst-Marrow and Drywalking.md')).then(h=>h.getFile()).then(f=>f.text()).catch(()=>'')
      ]);
      if(epoch!==loadEpoch||!activeHost?.isConnected||!fullGM())return;
      const shared=window.GREYWAKE_GM_ECOLOGY?.shared||[];
      entries=window.GreywakeCreatureLibrary.buildCatalogue(files,indexFile,dryFile,shared);
      byId=new Map(entries.map(entry=>[entry.id,entry]));
      updateFilters();
      const source=activeHost.querySelector('[data-creature-source]');if(source)source.textContent='Source: synced local Obsidian vault · read-only';
      updateResults();
    }catch(error){connectPanel('The local creature folder could not be read: '+String(error.message||error)+'. Use Refresh vault or reconnect the folder.')}
  }
  function bindHost(host) {
    activeHost=host;host.innerHTML=shellHTML();
    host.addEventListener('input',event=>{if(event.target.matches('[data-creature-search]')){query=event.target.value;updateResults()}});
    host.addEventListener('change',event=>{
      if(event.target.matches('[data-creature-role]')){role=event.target.value;updateResults()}
      if(event.target.matches('[data-creature-readiness]')){readiness=event.target.value;updateResults()}
      if(event.target.matches('[data-creature-placement]')){placement=event.target.value;updateResults()}
    });
    host.addEventListener('click',event=>{
      const tab=event.target.closest('[data-creature-category]');
      if(tab){category=tab.dataset.creatureCategory;updateResults();return}
      if(event.target.closest('[data-creature-refresh]')){void loadCatalogue();return}
      if(event.target.closest('[data-creature-connect]')){void window.GreywakePrivateVault?.reconnect?.();return}
      const open=event.target.closest('[data-creature-open]');
      if(open){const entry=byId.get(open.dataset.creatureOpen);if(!entry)return;if(entry.indexOnly){showIndexDetail(entry);return}window.GreywakePrivateVault?.openRecord?.(entry.path)}
    });
    void loadCatalogue();
  }
  function cleanup(){loadEpoch++;activeHost=null;entries=[];byId.clear();revokeImages()}
  function mount(){
    if(!fullGM()){cleanup();return}
    const host=document.getElementById('gmCreatureLibraryHost');
    if(!host){if(activeHost)cleanup();return}
    if(activeHost===host)return;
    cleanup();bindHost(host);
  }
  window.addEventListener('hashchange',()=>setTimeout(mount,30));
  window.addEventListener('greywake:private-vault-ready',()=>{if(activeHost)void loadCatalogue()});
  window.addEventListener('greywake:private-vault-cleared',()=>{if(activeHost)connectPanel('Private notes were cleared. Reconnect the vault to browse creatures.')});
  window.addEventListener('greywake:player-ready',()=>setTimeout(mount,60));
  document.addEventListener('DOMContentLoaded',()=>setTimeout(mount,180));
  new MutationObserver(()=>setTimeout(mount,0)).observe(document.documentElement,{childList:true,subtree:true});
  setTimeout(mount,260);
})();