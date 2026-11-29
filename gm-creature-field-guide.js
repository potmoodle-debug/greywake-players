(function(root){
'use strict';

const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({
  '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
}[ch]));

function stripFrontmatter(source) {
  return String(source || '').replace(/^---\s*\r?\n[\s\S]*?\r?\n---\s*(?:\r?\n|$)/, '');
}

function frontmatter(source) {
  const match = String(source || '').match(/^---\s*\r?\n([\s\S]*?)\r?\n---/);
  const data = {};
  if (!match) return data;
  for (const line of match[1].split(/\r?\n/)) {
    const pair = line.match(/^([a-zA-Z0-9_-]+):\s*(.*?)\s*$/);
    if (pair) data[pair[1].toLowerCase()] = pair[2].replace(/^["']|["']$/g, '');
  }
  return data;
}

function parseDocument(source, fallbackTitle) {
  const lines = stripFrontmatter(source).split(/\r?\n/);
  const sections = [];
  const intro = [];
  let title = fallbackTitle || 'Creature record';
  let foundTitle = false;
  let active = null;

  for (const line of lines) {
    const h1 = line.match(/^#\s+(.+)$/);
    if (h1 && !foundTitle) {
      title = h1[1].trim();
      foundTitle = true;
      continue;
    }
    const h2 = line.match(/^##\s+(.+)$/);
    if (h2) {
      if (active) active.body = active.lines.join('\n').trim();
      active = { title:h2[1].trim(), lines:[] };
      sections.push(active);
      continue;
    }
    if (active) active.lines.push(line);
    else intro.push(line);
  }
  if (active) active.body = active.lines.join('\n').trim();
  return { meta:frontmatter(source), title, intro:intro.join('\n').trim(), sections };
}

function findSection(sections, pattern) {
  return sections.find(section => pattern.test(section.title)) || null;
}

function subsection(body, name) {
  const lines = String(body || '').split(/\r?\n/);
  const start = lines.findIndex(line => {
    const match = line.match(/^###\s+(.+)$/);
    return match && match[1].trim().toLowerCase() === name.toLowerCase();
  });
  if (start < 0) return '';
  const out = [];
  for (let i = start + 1; i < lines.length; i++) {
    if (/^#{1,3}\s+/.test(lines[i])) break;
    out.push(lines[i]);
  }
  return out.join('\n').trim();
}

function parseStatValues(body) {
  const values = {};
  const pattern = /\*\*([^*]+?):\*\*\s*([^|]+?)(?=\s*\|\s*\*\*|$)/g;
  for (const line of String(body || '').split(/\r?\n/)) {
    for (const match of line.matchAll(pattern)) {
      values[match[1].trim()] = match[2].trim();
    }
  }
  return values;
}

function parseFeatures(body) {
  const source = subsection(body, 'Features');
  const features = [];
  let active = null;
  for (const line of source.split(/\r?\n/)) {
    const match = line.match(/^\s*[-*]\s+\*\*(.+?)\s*[—–-]\s*(Passive|Reaction|Action):\*\*\s*(.*)$/i);
    if (match) {
      if (active) features.push(active);
      active = { name:match[1].trim(), type:match[2].trim(), text:match[3].trim() };
    } else if (active && line.trim()) {
      active.text += ' ' + line.trim();
    }
  }
  if (active) features.push(active);
  return features;
}

function behaviourPhases(guidance) {
  const first = String(guidance || '').split(/\n\s*\n/)[0];
  const phases = [];
  for (const clause of first.split(';')) {
    const trigger = clause.match(/\b(?:when|if)\s+(undisturbed|alerted|threatened|cornered)\b/i);
    if (!trigger) continue;
    const action = clause.replace(/\b(?:when|if)\s+(undisturbed|alerted|threatened|cornered)\b/i, '').trim().replace(/[.,;]+$/, '');
    phases.push({ state:trigger[1].toUpperCase(), action });
  }
  return phases;
}

function plainText(value) {
  return String(value || '').replace(/\*\*/g,'').replace(/\*/g,'').replace(/`([^`]+)`/g,'$1').replace(/\s+/g,' ').trim();
}

function splitObservations(value) {
  return String(value || '').replace(/\s+/g,' ').split(/;\s*|(?<=[.!?])\s+/).map(plainText).filter(Boolean);
}

function behaviourProfile(body) {
  const clauses = splitObservations(body);
  let temperament = '';
  const cards = [];
  for (const clause of clauses) {
    if (!temperament && /^(?:wary|curious|inquisitive|defensive|territorial|shy|aggressive|docile|cautious|social|solitary)\b/i.test(clause) &&
        !/\b(?:turns|freezes|retreats|attacks|protects|hunts|feeds|moves|remembers|warns|strikes)\b/i.test(clause)) {
      temperament = clause.replace(/[.!?]+$/, '');
      continue;
    }
    let label = 'Typical behaviour', mark = '◈';
    if (/remember|familiar|territor|feeding ground|route/i.test(clause)) { label = 'Memory & territory'; mark = '⌖'; }
    else if (/turns stones|investigat|forag|feed|search|root|crevice/i.test(clause)) { label = 'Foraging'; mark = '⌕'; }
    else if (/freez|detect|listen|watch|notice|traveller|movement/i.test(clause)) { label = 'Sensing danger'; mark = '◎'; }
    else if (/retreat|withdraw|flee|escape|approach/i.test(clause)) { label = 'Withdrawal'; mark = '↗'; }
    else if (/corner|armou?r|warning|warn|guttural|defensive|present/i.test(clause)) { label = 'Warning display'; mark = '△'; }
    else if (/attack|strike|claw|bite|charge|fight/i.test(clause)) { label = 'If attacked'; mark = '↯'; }
    else if (/mother|young|nest|offspring|solitary|group|herd|pack|pair/i.test(clause)) { label = 'Social behaviour'; mark = '⌂'; }
    const previous = cards.find(item => item.label === label);
    if (previous) previous.text += '; ' + clause.replace(/[.!?]+$/, '');
    else cards.push({label,mark,text:clause.replace(/[.!?]+$/, '')});
  }
  return {temperament,cards};
}

function fieldSignProfile(body) {
  const clauses = splitObservations(body);
  if (!clauses.length) return {evidence:[],notes:[]};
  const first = clauses.shift().replace(/[.!?]+$/, '');
  const evidence = first.split(/,|\band\b/i).map(item=>item.trim()).filter(Boolean);
  const rawNotes = clauses.map(text => {
    let label = 'Field interpretation', mark = '⌕';
    if (/distinguish|track|feeding|scavenging|excavation/i.test(text)) { label = 'Read the evidence'; mark = '◎'; }
    else if (/salvage|masonry|claim|digging|undermin/i.test(text)) { label = 'Site implications'; mark = '⌖'; }
    else if (/shed plate|craft|material|reinforc/i.test(text)) { label = 'Useful material'; mark = '◇'; }
    else if (/meren|medicinal|medical|application established/i.test(text)) { label = 'Possible relevance'; mark = '＋'; }
    return {label,mark,text:text.replace(/[.!?]+$/, '')};
  });
  const notes = [];
  for (const note of rawNotes) {
    const previous = notes[notes.length-1];
    if (previous && previous.label === note.label) previous.text += '; ' + note.text;
    else notes.push({...note});
  }
  return {evidence:evidence.map(item=>item.charAt(0).toUpperCase()+item.slice(1)),notes};
}

function runningReminders(guidance) {
  const text = String(guidance || '').replace(/\s+/g,' ').trim();
  const firstPeriod = text.indexOf('.');
  const remainder = firstPeriod >= 0 ? text.slice(firstPeriod + 1).trim() : '';
  const raw = splitObservations(remainder).map(text => {
    let label = 'GM reminder', mark = '◈';
    if (/do not pursue|fleeing/i.test(text)) { label = 'Pursuit'; mark = '↗'; }
    else if (/telegraph|structural danger|observation from safety/i.test(text)) { label = 'Signal danger'; mark = '△'; }
    else if (/armou?r|threshold/i.test(text)) { label = 'Defence'; mark = '⬡'; }
    else if (/no automatic|no forced|no guaranteed|beastform|thirst-marrow/i.test(text)) { label = 'Keep outcomes open'; mark = '◇'; }
    return {label,mark,text:text.replace(/[.!?]+$/, '')};
  });
  const reminders = [];
  for (const item of raw) {
    const previous = reminders[reminders.length-1];
    if (previous && previous.label === item.label) previous.text += '; ' + item.text;
    else reminders.push({...item});
  }
  return reminders;
}

function defaultMarkdown(value) {
  const text = esc(value).replace(/\r?\n/g, '<br>');
  return text ? '<p>' + text + '</p>' : '';
}

function renderSection(section, markdown, className) {
  if (!section || !section.body) return '';
  return '<section class="' + className + '"><h3>' + esc(section.title) + '</h3>' + markdown(section.body) + '</section>';
}

function render(options) {
  const opts = options || {};
  const body = String(opts.body || '');
  if (!body) return null;
  const doc = parseDocument(body, opts.title);
  const meta = doc.meta;
  const path = String(opts.sourcePath || '');
  const isCreature = String(meta.type || '').toLowerCase() === 'creature' ||
    /(?:^|\/)06 Creatures and Beasts\//i.test(path);
  if (!isCreature) return null;

  const markdown = typeof opts.markdown === 'function' ? opts.markdown : defaultMarkdown;
  const appearance = findSection(doc.sections, /^appearance$/i);
  const ecology = findSection(doc.sections, /^ecology$/i);
  const behaviour = findSection(doc.sections, /^behaviou?r$/i);
  const fieldSigns = findSection(doc.sections, /^field signs$/i);
  const preparation = findSection(doc.sections, /^gm preparation$/i);
  const boundaries = findSection(doc.sections, /^boundaries$/i);
  const adversary = findSection(doc.sections, /^(?:approved )?adversary stat block/i);

  const statBody = adversary ? adversary.body : '';
  const tier = statBody.match(/\*\*Tier\s+(\d+)\s*[·–—-]\s*([^*]+)\*\*/i);
  const values = parseStatValues(statBody);
  const motives = (statBody.match(/\*\*Motives\s*&\s*tactics:\*\*\s*(.+)/i) || [,''])[1].trim();
  const experiences = (statBody.match(/\*\*Experiences:\*\*\s*(.+)/i) || [,''])[1].trim();
  const features = parseFeatures(statBody);
  const running = subsection(statBody, 'Running guidance');
  const phases = behaviourPhases(running);
  const behaviourData = behaviourProfile(behaviour ? behaviour.body : '');
  const fieldSignData = fieldSignProfile(fieldSigns ? fieldSigns.body : '');
  const reminders = runningReminders(running);
  const fixedStats = ['Difficulty','Thresholds','HP','Stress','ATK','Damage'];
  const stats = fixedStats.filter(key => values[key]).map(key => ({label:key,value:values[key]}));
  const attack = Object.entries(values).find(([key]) => !fixedStats.includes(key) && !/^(motives & tactics|experiences)$/i.test(key));
  const images = (Array.isArray(opts.images) ? opts.images : [])
    .map(item => typeof item === 'string' ? {url:item,name:''} : item)
    .filter(item => item && item.url);
  const privateOnly = String(meta.audience || '').toLowerCase() === 'gm' ||
    String(meta.publish || '').toLowerCase() === 'false';
  const notPlayed = /not encountered in play|not an actual-play event|not a player discovery/i.test(doc.intro + '\n' + statBody);
  const approval = adversary ? (statBody.split(/\r?\n/).find(line => line.trim() && !line.startsWith('**')) || '') : '';
  const privacyNote = statBody.match(/Keep this stat block private[^.\n]*\.?/i);
  const statusTags = [];
  if (privateOnly) statusTags.push('GM ONLY');
  if (tier) statusTags.push('TIER ' + tier[1] + ' · ' + tier[2].trim());
  if (notPlayed) statusTags.push('PREPARED · NOT ENCOUNTERED IN PLAY');

  const hero = images.length
    ? '<div class="gw-guide-hero"><img src="' + esc(images[0].url) + '" alt="' + esc(doc.title) + ' field reference" loading="lazy"><div class="gw-guide-hero-shade"></div><div class="gw-guide-hero-copy"><span>GREYWAKE FIELD RECORD</span><h2>' + esc(doc.title) + '</h2><div class="gw-guide-tags">' + statusTags.map(tag => '<span>' + esc(tag) + '</span>').join('') + '</div></div></div>'
    : '<div class="gw-guide-hero gw-guide-hero-empty"><div class="gw-guide-hero-copy"><span>GREYWAKE FIELD RECORD</span><h2>' + esc(doc.title) + '</h2><div class="gw-guide-tags">' + statusTags.map(tag => '<span>' + esc(tag) + '</span>').join('') + '</div><small>No approved image is linked in this source record.</small></div></div>';

  const gallery = images.length > 1
    ? '<div class="gw-guide-gallery" aria-label="Additional reference images">' + images.slice(1,5).map(image => '<img src="' + esc(image.url) + '" alt="' + esc(image.name || doc.title) + '" loading="lazy">').join('') + '</div>'
    : '';

  const statGrid = stats.length
    ? '<section class="gw-guide-stat-grid" aria-label="Adversary statistics">' + stats.map(stat => '<div class="gw-guide-stat"><small>' + esc(stat.label) + '</small><strong>' + esc(stat.value) + '</strong></div>').join('') + '</section>'
    : '<div class="gw-guide-no-stat">No approved adversary stat block is recorded here. Do not infer mechanics from descriptive ecology.</div>';

  const attackLine = attack
    ? '<div class="gw-guide-attack"><span>ATTACK</span><strong>' + esc(attack[0]) + '</strong><em>' + esc(attack[1]) + '</em></div>'
    : '';

  const featureGrid = features.length
    ? '<section class="gw-guide-features"><header><div><small>APPROVED ADVERSARY ABILITIES</small><h3>Features</h3></div><span>' + features.length + ' recorded</span></header><div class="gw-guide-feature-grid">' + features.map(feature => {
        const symbol = feature.type.toLowerCase() === 'passive' ? '◈' : feature.type.toLowerCase() === 'reaction' ? '↻' : '→';
        return '<article class="gw-guide-feature"><div class="gw-guide-feature-mark">' + symbol + '</div><div><small>' + esc(feature.type) + '</small><h4>' + esc(feature.name) + '</h4><p>' + esc(feature.text) + '</p></div></article>';
      }).join('') + '</div></section>'
    : '';

  const motivePanel = motives || experiences
    ? '<section class="gw-guide-context-grid">' +
      (motives ? '<div><small>MOTIVES & TACTICS</small><p>' + esc(motives) + '</p></div>' : '') +
      (experiences ? '<div><small>EXPERIENCES</small><p>' + esc(experiences) + '</p></div>' : '') +
      '</section>'
    : '';

  const phaseMarks = {UNDISTURBED:'⌕',ALERTED:'◎',THREATENED:'△',CORNERED:'↯'};
  const phaseStrip = phases.length
    ? '<section class="gw-guide-run-sequence"><header><div><small>AT THE TABLE</small><h3>Response sequence</h3></div><span>How the creature escalates</span></header><div class="gw-guide-run-sequence-grid">' + phases.map((phase,index) => '<article><div class="gw-guide-sequence-top"><span>' + (index+1) + '</span><strong>' + (phaseMarks[phase.state] || '◈') + '</strong></div><small>' + esc(phase.state) + '</small><p>' + esc(phase.action) + '</p></article>').join('') + '</div></section>'
    : '';

  const guidance = reminders.length
    ? '<section class="gw-guide-reminders"><header><small>GM QUICK CUES</small><span>Keep these boundaries in view</span></header><div>' + reminders.map(item => '<article><span>' + item.mark + '</span><div><small>' + esc(item.label) + '</small><p>' + esc(item.text) + '</p></div></article>').join('') + '</div></section>'
    : '';

  const lore = [];
  if (appearance && appearance.body) lore.push(renderSection(appearance, markdown, 'gw-guide-lore-section'));
  if (ecology && ecology.body) lore.push(renderSection(ecology, markdown, 'gw-guide-lore-section'));
  if (behaviour && behaviour.body) lore.push(renderSection(behaviour, markdown, 'gw-guide-lore-section'));
  if (fieldSigns && fieldSigns.body) lore.push(renderSection(fieldSigns, markdown, 'gw-guide-lore-section'));
  if (preparation && preparation.body) lore.push(renderSection(preparation, markdown, 'gw-guide-lore-section'));
  if (boundaries && boundaries.body) lore.push(renderSection(boundaries, markdown, 'gw-guide-lore-section'));
  const known = new Set([appearance,ecology,behaviour,fieldSigns,preparation,boundaries,adversary].filter(Boolean));
  const other = doc.sections.filter(section => !known.has(section) && section.body)
    .map(section => renderSection(section, markdown, 'gw-guide-lore-section'));
  const loreDetails = lore.length || other.length
    ? '<details class="gw-guide-details"><summary>Ecology, history and GM boundaries <span>' + (lore.length + other.length) + ' sections</span></summary><div class="gw-guide-lore-grid">' + lore.join('') + other.join('') + '</div></details>'
    : '';

  const caution = privacyNote
    ? '<aside class="gw-guide-private-warning"><strong>PRIVATE PREPARATION</strong><span>' + esc(privacyNote[0]) + '</span></aside>'
    : '';

  return '<article class="gw-creature-guide">' + hero + gallery +
    '<div class="gw-guide-content">' +
    (adversary ? '<div class="gw-guide-stat-heading"><div><small>APPROVED ADVERSARY PROFILE</small><h3>' + esc(tier ? 'Tier ' + tier[1] + ' · ' + tier[2].trim() : 'Creature mechanics') + '</h3></div><span>GM REFERENCE</span></div>' : '') +
    statGrid + attackLine + motivePanel + featureGrid +
    (behaviourData.temperament || behaviourData.cards.length ? '<section class="gw-guide-behaviour-profile"><header><div><small>FIELD OBSERVATIONS</small><h3>Behaviour</h3></div><span>' + behaviourData.cards.length + ' observations</span></header>' +
      (behaviourData.temperament ? '<div class="gw-guide-temperament"><span>◆</span>' + esc(behaviourData.temperament) + '</div>' : '') +
      '<div class="gw-guide-behaviour-grid">' + behaviourData.cards.map(item => '<article><span class="gw-guide-observation-mark">' + item.mark + '</span><div><small>' + esc(item.label) + '</small><p>' + esc(item.text) + '</p></div></article>').join('') + '</div></section>' : '') +
    (fieldSignData.evidence.length || fieldSignData.notes.length ? '<section class="gw-guide-field-signs"><header><div><small>TRACKS & TRACE EVIDENCE</small><h3>Field signs</h3></div><span>' + fieldSignData.evidence.length + ' primary signs</span></header>' +
      (fieldSignData.evidence.length ? '<div class="gw-guide-evidence-strip">' + fieldSignData.evidence.map((item,index) => '<div><span>' + ['⌁','▧','⌖','◇'][index%4] + '</span><strong>' + esc(item) + '</strong></div>').join('') + '</div>' : '') +
      (fieldSignData.notes.length ? '<div class="gw-guide-field-note-grid">' + fieldSignData.notes.map(item => '<article><span>' + item.mark + '</span><div><small>' + esc(item.label) + '</small><p>' + esc(item.text) + '</p></div></article>').join('') + '</div>' : '') + '</section>' : '') +
    phaseStrip + guidance + caution + loreDetails +
    '<div class="gw-guide-source-status">' + (approval ? esc(approval) : esc(doc.intro || 'Private Greywake creature record.')) + '</div>' +
    '</div></article>';
}

root.GreywakeCreatureFieldGuide = {
  isCreature: function(body, sourcePath) {
    const meta = frontmatter(body);
    return String(meta.type || '').toLowerCase() === 'creature' ||
      /(?:^|\/)06 Creatures and Beasts\//i.test(String(sourcePath || ''));
  },
  render
};
})(typeof window !== 'undefined' ? window : globalThis);
