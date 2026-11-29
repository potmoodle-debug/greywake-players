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
assert.equal(parsed.summary,'A territorial movement problem.');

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