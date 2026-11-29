import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const migration = readFileSync(new URL('../supabase/migrations/20261129120000_greywake_security_market.sql', import.meta.url), 'utf8');
const access = readFileSync(new URL('../player-access.js', import.meta.url), 'utf8');
const required = [
  'create table if not exists public.greywake_access_codes',
  'public.verify_greywake_access',
  'security definer',
  'set row_security = off',
  'public.greywake_is_gm',
  'public.greywake_can_read_knowledge_entry',
  'profiles_read_self_or_gm',
  'entries_read_by_visibility',
  'entry_character_links_read_if_entry_visible',
  'greywake_market_accounts',
  'greywake_market_listings',
  'greywake_market_transactions',
  'greywake_market_inventory',
  'greywake_market_trade_offers',
  'pg_advisory_xact_lock',
  'for update',
  'not enough owned water',
  'not enough stock',
  'source_transaction_id',
];
for (const marker of required) assert.ok(migration.toLowerCase().includes(marker.toLowerCase()), `Migration missing: ${marker}`);
for (const plainCode of ["code: 'MAREK'", "code: 'VELMIRA'", "code: 'ODIE'", "code: 'GREYWAKE'"]) {
  assert.ok(!access.includes(plainCode), `Public client must not contain a shared access code: ${plainCode}`);
}
assert.ok(access.includes('sessionStorage.setItem(ACCESS_KEY'), 'Access code must stay in the current browser session, not persistent localStorage.');
assert.ok(access.includes('/functions/v1/live-session-state'), 'Login must verify the code with the server before entering.');
assert.ok(access.includes('type="password"'), 'Access code input must be masked.');
assert.ok(!/localStorage\\.setItem\\([^,]*(?:code|pass)/i.test(access), 'Access codes must not be stored in localStorage.');
assert.ok(!/insert into public\\.greywake_market_accounts[\\s\\S]*?values/i.test(migration), 'No character Water balances may be invented.');
assert.ok(!/insert into public\\.greywake_market_listings[\\s\\S]*?values/i.test(migration), 'No merchant stock or asking prices may be invented.');
console.log('Greywake security and market database contract passed.');
