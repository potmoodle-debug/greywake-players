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

  const phaseStrip = phases.length
    ? '<section class="gw-guide-behaviour"><header><small>BEHAVIOUR AT A GLANCE</small><span>Observe · interpret · respond</span></header><div>' + phases.map(phase => '<article><small>' + esc(phase.state) + '</small><p>' + esc(phase.action) + '</p></article>').join('') + '</div></section>'
    : '';

  const guidance = running
    ? '<details class="gw-guide-details"><summary>Running guidance</summary><div>' + markdown(running) + '</div></details>'
    : '';

  const lore = [];
  if (appearance && appearance.body) lore.push(renderSection(appearance, markdown, 'gw-guide-lore-section'));
  if (ecology && ecology.body) lore.push(renderSection(ecology, markdown, 'gw-guide-lore-section'));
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
    (behaviour && behaviour.body ? '<section class="gw-guide-summary"><header><small>BEHAVIOUR</small></header>' + markdown(behaviour.body) + '</section>' : '') +
    (fieldSigns && fieldSigns.body ? '<section class="gw-guide-field-signs"><header><small>FIELD SIGNS</small><h3>What to look for</h3></header>' + markdown(fieldSigns.body) + '</section>' : '') +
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
