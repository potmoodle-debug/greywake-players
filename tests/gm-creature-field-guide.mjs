import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
globalThis.window = globalThis;
require('../gm-creature-field-guide.js');

const fixture = [
  '---',
  'type: creature',
  'audience: gm',
  'publish: false',
  '---',
  '# Example Burrower',
  'GM-approved preparation. Not encountered in play.',
  '## Appearance',
  'A compact armoured animal.',
  '## Ecology',
  'It feeds on insects and roots.',
  '## Behaviour',
  'It freezes when disturbed.',
  '## Field signs',
  'Clawed tracks and overturned stones.',
  '## Approved adversary stat block — GM only',
  'Approved by the GM for reusable encounters. Not an actual-play event.',
  '**Tier 1 · Bruiser**',
  '',
  '**Motives & tactics:** Forage, detect danger, protect itself, escape.',
  '',
  '**Difficulty:** 12 | **Thresholds:** 8/14 | **HP:** 5 | **Stress:** 3',
  '**ATK:** +1 | **Digging Claws:** Melee | **Damage:** 1d10+2 physical',
  '**Experiences:** Keen Senses +3',
  '',
  '### Features',
  '- **Earthbreaker — Passive:** Excavates loose earth and displaces rubble.',
  '- **Warning Charge — Action:** Charges a target and knocks it back.',
  '',
  '### Running guidance',
  'Forage when undisturbed; freeze and listen when alerted; present armour when threatened; escape if cornered.',
  '',
  'Keep this stat block private; no player publication is authorized.',
  '## Boundaries',
  'No guaranteed discovery or unlocked form.'
].join('\n');

const html = window.GreywakeCreatureFieldGuide.render({
  body:fixture,
  sourcePath:'06 Creatures and Beasts/Example Burrower.md'
});
assert.ok(html.includes('Example Burrower'));
assert.ok(html.includes('Tier 1 · Bruiser'));
assert.ok(html.includes('Difficulty'));
assert.ok(html.includes('1d10+2 physical'));
assert.ok(html.includes('Earthbreaker'));
assert.ok(html.includes('Warning Charge'));
assert.ok(html.includes('FIELD SIGNS'));
assert.ok(html.includes('PRIVATE PREPARATION'));
assert.ok(html.includes('NOT ENCOUNTERED IN PLAY'));
assert.ok(html.includes('FIELD OBSERVATIONS'));
assert.ok(html.includes('Foraging'));
assert.ok(html.includes('Sensing danger'));
assert.ok(html.includes('Withdrawal'));
assert.ok(html.includes('Warning display'));
assert.ok(html.includes('TRACKS & TRACE EVIDENCE'));
assert.ok(html.includes('Clawed tracks'));
assert.ok(html.includes('Overturned stones'));
assert.ok(html.includes('Excavation marks'));
assert.ok(html.includes('Read the evidence'));
assert.ok(html.includes('Site implications'));
assert.ok(html.includes('Useful material'));
assert.ok(html.includes('Possible relevance'));
assert.ok(html.includes('Response sequence'));
assert.ok(html.includes('UNDISTURBED'));
assert.ok(html.includes('ALERTED'));
assert.ok(html.includes('THREATENED'));
assert.ok(html.includes('CORNERED'));
assert.ok(html.includes('GM QUICK CUES'));
assert.ok(html.includes('Pursuit'));
assert.ok(html.includes('Signal danger'));
assert.ok(html.includes('Keep outcomes open'));

assert.equal(window.GreywakeCreatureFieldGuide.render({body:'# Ordinary note\nNo creature metadata.'}), null);
assert.equal(window.GreywakeCreatureFieldGuide.isCreature('---\ntype: creature\n---\n# A',''), true);
console.log('GM creature field-guide tests passed.');
