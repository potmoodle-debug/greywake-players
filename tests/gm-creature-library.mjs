import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
globalThis.window = globalThis;
require('../gm-creature-library.js');
const L = globalThis.GreywakeCreatureLibrary;

const hearthshell = [
  '---','type: creature','status: active','canon: true','audience: gm','publish: false',
  'tags: [greywake/creature, greywake/fauna, tier-1]','aliases: [Hearthshell]',
  '---','# Hearthshell Forager','## Appearance','An armoured desert omnivore.',
  '## Game function','A territorial movement problem.',
  '## Approved adversary stat block — GM only','**Tier 1 · Bruiser**',
  '**Difficulty:** 12','**Thresholds:** 8/14','**HP:** 5','**Stress:** 3',
  '## Beastform','No Beastform.'
].join('\n');
const parsed = L.parseRecord('06 Creatures and Beasts/Hearthshell Forager.md',hearthshell);
assert.equal(parsed.title,'Hearthshell Forager');
assert.equal(parsed.statusLabel,'GM-only');
assert.equal(parsed.hasStats,true);
assert.equal(parsed.tier,'Tier 1 · Bruiser');
assert.equal(parsed.beastform,false);
assert.equal(parsed.summary,'An armoured desert omnivore.');
assert.equal(parsed.use,'A territorial movement problem.');

const cacklemaw = [
  '---','type: creature','tags: [greywake, creature, fauna, pursuit-predator]','---',
  '# Cacklemaw','## Daggerheart adversaries',
  '- Young Cacklemaw — Tier 1 Standard',
  '- Cacklemaw Hunter — Tier 1 Skulk',
  '- Cacklemaw Scavenger — Tier 1 Minion',
  '- Circling Cacklemaw Pack — Tier 1 Horde'
].join('\n');
const cacklemawRecord = L.parseRecord('06 Creatures and Beasts/Cacklemaw.md',cacklemaw);
assert.equal(cacklemawRecord.hasStats,false);
assert.equal(cacklemawRecord.tier,'Tier 1 variants · 4 roles noted');
assert.equal(cacklemawRecord.role,'Predator');

const youngCacklemaw = [
  '---','type: creature','tags: [greywake, creature, druid-form, tier-1, pack-predator]','---',
  '# Young Cacklemaw','**Daggerheart Beastform:** Tier 1 — Pack Predator',
  '**Daggerheart adversary:** Tier 1 — Standard'
].join('\n');
const youngRecord = L.parseRecord('06 Creatures and Beasts/Young Cacklemaw.md',youngCacklemaw);
assert.equal(youngRecord.role,'Predator');
assert.equal(youngRecord.tier,'Tier 1 · Pack Predator Beastform');
assert.equal(youngRecord.hasAdversaryReference,true);

const foldling = [
  '---','type: creature','tags: [greywake, creature, fauna]','---',
  '# Foldling','## Ecology','A scavenger and insectivore adapted to deep ruins.',
  '## Behaviour','It avoids people rather than hunting them.',
  '**Daggerheart Beastform:** Tier 1 — Agile Scout',
  '## Beastform expression','Agile Scout.'
].join('\n');
assert.equal(L.parseRecord('06 Creatures and Beasts/Foldling.md',foldling).role,'Scavenger / insectivore');

const siltmouth = [
  '---','type: creature','tags: [greywake, creature, fauna]','---',
  '# Siltmouth Burrower','## Core ecological truth','Sediment-feeding omnivore.',
  '## Game function','Tier 1 hazard-first; Tier 1 Standard adversary only when exposed or cornered.',
  '## Behaviour','Not a territorial predator; surface-averse.'
].join('\n');
const siltRecord = L.parseRecord('06 Creatures and Beasts/Siltmouth Burrower.md',siltmouth);
assert.equal(siltRecord.role,'Terrain hazard / burrower');
assert.equal(siltRecord.tier,'Tier 1 hazard-first · no full adversary profile');

const deferredForm = [
  '---','type: design-record','canon: false','status: deferred','canon_role: deferred-design',
  'tags: [greywake, creature-design, fauna, druid-form]','---',
  '# Resin-Lurker','## Retained concept','An earlier proposed Tier 1 Stalking Arachnid expression.'
].join('\n');
assert.equal(L.parseRecord('06 Creatures and Beasts/Resin-Lurker.md',deferredForm).beastform,false);

const shared = [
  '---','status: canon','audience: party','publish: true',
  'tags: [greywake/creature, greywake/fauna, pursuit-predator]','---',
  '# Cacklemaw','## Ecology','A pack predator of broken ground.'
].join('\n');
const sharedRecord = L.parseRecord('06 Creatures and Beasts/Cacklemaw.md',shared,['Cacklemaw']);
assert.equal(sharedRecord.statusLabel,'Player-shared');
assert.equal(sharedRecord.role,'Predator');

const working = [
  '---','type: creature','status: working-canon','audience: gm','publish: false',
  'tags: [greywake, creature, fauna]','---','# Salt-Spine','## Ecology','Details remain under review.'
].join('\n');
assert.equal(L.parseRecord('06 Creatures and Beasts/Salt-Spine.md',working).statusLabel,'Working canon · review before use');

const deferred = [
  '---','type: design-record','canon: false','status: deferred','canon_role: deferred-design',
  'tags: [greywake, creature-design, fauna]','---','# Resin-Lurker','A retained proposal.'
].join('\n');
assert.equal(L.parseRecord('06 Creatures and Beasts/Resin-Lurker.md',deferred).category,'deferred');

const flora = ['---','type: flora','tags: [greywake/flora]','---','# Shellfeed','A plant.'].join('\n');
assert.equal(L.parseRecord('06 Creatures and Beasts/Shellfeed.md',flora),null);

const index = [
  '# Ecology and Creatures Index',
  '## Established but under-documented bestiary',
  '- Bonehook Vultures','- Sand-Skitter Swarms','- White-Eyed Listeners','- Rattlewings',
  '### Niche boundaries still open',
  '- **Bonehook Vultures:** established carrion creatures; distinction from Carrion Kites remains undefined.',
  '- **Rattlewings:** precise ecological niche remains under-documented.',
  '## Creature design standard'
].join('\n');
const sparse = L.parseIndexEntries(index,['Cacklemaw']);
assert.equal(sparse.length,4);
assert.ok(sparse.some(x=>x.title==='Bonehook Vultures' && x.summary.includes('distinction from Carrion Kites')));
assert.ok(sparse.every(x=>x.indexOnly && !x.hasStats));

const dry = [
  '# Thirst-Marrow and Drywalking','## Drywalking',
  'Extended reliance on Thirst-Marrow without genuinely repaying the water debt can lead toward becoming a Drywalker.',
  '## Relationship to Stress'
].join('\n');
assert.equal(L.parseDrywalker(dry).title,'Drywalker');

const catalogue = L.buildCatalogue([
  {path:'06 Creatures and Beasts/Hearthshell Forager.md',body:hearthshell},
  {path:'06 Creatures and Beasts/Cacklemaw.md',body:shared},
  {path:'06 Creatures and Beasts/Shellfeed.md',body:flora}
],index,dry,['Cacklemaw']);
assert.ok(catalogue.some(x=>x.title==='Drywalker'));
assert.ok(catalogue.some(x=>x.title==='Bonehook Vultures'));
assert.ok(catalogue.some(x=>x.title==='Hearthshell Forager'));
assert.ok(!catalogue.some(x=>x.title==='Shellfeed'));
assert.equal(catalogue.filter(x=>x.title==='Cacklemaw').length,1);
console.log('GM creature library tests passed.');