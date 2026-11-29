-- Greywake security foundation and market ledger.
-- Additive only: existing character resources, equipment and campaign rows are untouched.

create extension if not exists pgcrypto with schema extensions;

-- Server-only access-code hashes. Plaintext passcodes are never stored in GitHub or the database.
create table if not exists public.greywake_access_codes (
  character_slug text primary key check (character_slug in ('marek','velmira','odie','gm')),
  code_hash bytea not null,
  enabled boolean not null default true,
  updated_at timestamptz not null default now()
);
alter table public.greywake_access_codes enable row level security;
revoke all on public.greywake_access_codes from public, anon, authenticated;
grant all on public.greywake_access_codes to service_role;

insert into public.greywake_access_codes(character_slug,code_hash,enabled)
values
  ('marek',decode('8397971186866008f6b9ed6fc7645d9700f824af342e7ca30005068caaf14ac8','hex'),true),
  ('velmira',decode('f4248ee82466e622b6c12e2527ec935d51f07de3bab6e07b197c56882a8fe9ef','hex'),true),
  ('odie',decode('a058144c6758e1248bac9e9013b2f3238b4d72921219c3835e4d4a40d45c6960','hex'),true),
  ('gm',decode('80c7a0825cdf37e2b97f02e809b9a919dc719f4908dd286d16a78df221dbafbe','hex'),true)
on conflict (character_slug) do update
set code_hash=excluded.code_hash, enabled=true, updated_at=now();

create or replace function public.verify_greywake_access(
  p_character text,
  p_code text,
  p_preview boolean default false
)
returns boolean
language sql
stable
security definer
set search_path = public, extensions, pg_temp
set row_security = off
as $$
  select
    char_length(coalesce(p_code,'')) between 24 and 128
    and (
      exists (
        select 1
        from public.greywake_access_codes c
        where c.character_slug = lower(trim(coalesce(p_character,'')))
          and c.enabled
          and c.code_hash = extensions.digest(convert_to(p_code,'UTF8'),'sha256')
      )
      or (
        coalesce(p_preview,false)
        and lower(trim(coalesce(p_character,''))) in ('marek','velmira','odie')
        and exists (
          select 1
          from public.greywake_access_codes gm
          where gm.character_slug='gm'
            and gm.enabled
            and gm.code_hash = extensions.digest(convert_to(p_code,'UTF8'),'sha256')
        )
      )
    );
$$;
revoke all on function public.verify_greywake_access(text,text,boolean) from public, anon, authenticated;
grant execute on function public.verify_greywake_access(text,text,boolean) to service_role;

-- Remove the recursive RLS policy chain from profile and knowledge visibility.
create or replace function public.greywake_is_gm()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
set row_security = off
as $$
  select exists (
    select 1 from public.player_profiles pp
    where pp.user_id = auth.uid() and pp.role = 'gm'
  );
$$;
revoke all on function public.greywake_is_gm() from public, anon;
grant execute on function public.greywake_is_gm() to authenticated, service_role;

create or replace function public.greywake_can_read_knowledge_entry(p_entry_id bigint)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
set row_security = off
as $$
  select exists (
    select 1
    from public.knowledge_entries ke
    where ke.id = p_entry_id
      and (
        public.greywake_is_gm()
        or ke.visibility = 'party'
        or (
          ke.visibility = 'private'
          and exists (
            select 1
            from public.knowledge_entry_characters kec
            join public.player_profiles pp
              on pp.active_character_slug = kec.character_slug
            where kec.entry_id = ke.id
              and pp.user_id = auth.uid()
          )
        )
      )
  );
$$;
revoke all on function public.greywake_can_read_knowledge_entry(bigint) from public, anon;
grant execute on function public.greywake_can_read_knowledge_entry(bigint) to authenticated, service_role;

drop policy if exists profiles_read_self_or_gm on public.player_profiles;
create policy profiles_read_self_or_gm
on public.player_profiles
for select
to authenticated
using (user_id = (select auth.uid()) or public.greywake_is_gm());

drop policy if exists entries_read_by_visibility on public.knowledge_entries;
create policy entries_read_by_visibility
on public.knowledge_entries
for select
to authenticated
using (public.greywake_can_read_knowledge_entry(id));

drop policy if exists entry_character_links_read_if_entry_visible on public.knowledge_entry_characters;
create policy entry_character_links_read_if_entry_visible
on public.knowledge_entry_characters
for select
to authenticated
using (public.greywake_can_read_knowledge_entry(entry_id));

-- Persistent market records. No balances, prices, listings or stock are seeded here.
-- Owned Water is distinct from carried Water used by rest mechanics.
create table if not exists public.greywake_market_accounts (
  owner_type text not null check (owner_type in ('character','merchant','keeper')),
  owner_key text not null,
  water_units bigint not null default 0 check (water_units >= 0),
  updated_at timestamptz not null default now(),
  primary key(owner_type,owner_key)
);

create table if not exists public.greywake_market_listings (
  listing_id uuid primary key default gen_random_uuid(),
  seller_type text not null check (seller_type in ('merchant','character')),
  seller_key text not null,
  seller_name text not null,
  item_key text not null,
  item_name text not null,
  category text not null check (category in ('weapon','armor','consumable','gear','provision','material','service','other')),
  description text not null default '',
  item_condition text not null default 'Used',
  unit_price_water bigint not null check (unit_price_water >= 0),
  stock_quantity integer not null default 0 check (stock_quantity >= 0),
  status text not null default 'draft' check (status in ('draft','active','sold_out','withdrawn')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists greywake_market_listings_active_idx
  on public.greywake_market_listings(status,category,seller_name);

create table if not exists public.greywake_market_transactions (
  transaction_id uuid primary key default gen_random_uuid(),
  idempotency_key text not null unique,
  buyer_character_slug text not null check (buyer_character_slug in ('marek','velmira','odie')),
  seller_type text not null check (seller_type in ('merchant','character')),
  seller_key text not null,
  listing_id uuid not null references public.greywake_market_listings(listing_id),
  item_key text not null,
  item_name text not null,
  quantity integer not null check (quantity > 0),
  unit_price_water bigint not null check (unit_price_water >= 0),
  total_water bigint not null check (total_water >= 0),
  created_at timestamptz not null default now()
);
create index if not exists greywake_market_transactions_buyer_idx
  on public.greywake_market_transactions(buyer_character_slug,created_at desc);

create table if not exists public.greywake_market_inventory (
  inventory_id uuid primary key default gen_random_uuid(),
  character_slug text not null check (character_slug in ('marek','velmira','odie')),
  item_key text not null,
  item_name text not null,
  category text not null check (category in ('weapon','armor','consumable','gear','provision','material','other')),
  description text not null default '',
  item_condition text not null default 'Used',
  quantity integer not null check (quantity > 0),
  source_transaction_id uuid not null unique references public.greywake_market_transactions(transaction_id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists greywake_market_inventory_character_idx
  on public.greywake_market_inventory(character_slug,created_at desc);

create table if not exists public.greywake_market_trade_offers (
  offer_id uuid primary key default gen_random_uuid(),
  from_character_slug text not null check (from_character_slug in ('marek','velmira','odie')),
  to_character_slug text not null check (to_character_slug in ('marek','velmira','odie')),
  offered_inventory_id uuid not null references public.greywake_market_inventory(inventory_id),
  offered_quantity integer not null check (offered_quantity > 0),
  requested_water bigint not null default 0 check (requested_water >= 0),
  requested_item_key text,
  requested_item_name text,
  requested_quantity integer not null default 0 check (requested_quantity >= 0),
  status text not null default 'pending' check (status in ('pending','accepted','rejected','cancelled','expired')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (from_character_slug <> to_character_slug),
  check ((requested_item_key is null and requested_quantity = 0) or (requested_item_key is not null and requested_quantity > 0))
);

alter table public.greywake_market_accounts enable row level security;
alter table public.greywake_market_listings enable row level security;
alter table public.greywake_market_transactions enable row level security;
alter table public.greywake_market_inventory enable row level security;
alter table public.greywake_market_trade_offers enable row level security;
revoke all on public.greywake_market_accounts, public.greywake_market_listings,
  public.greywake_market_transactions, public.greywake_market_inventory,
  public.greywake_market_trade_offers from public, anon, authenticated;
grant all on public.greywake_market_accounts, public.greywake_market_listings,
  public.greywake_market_transactions, public.greywake_market_inventory,
  public.greywake_market_trade_offers to service_role;

-- A purchase, Water transfer, stock decrement and inventory grant are one transaction.
create or replace function public.greywake_market_purchase(
  p_character_slug text,
  p_listing_id uuid,
  p_quantity integer,
  p_idempotency_key text
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
set row_security = off
as $$
declare
  v_character text := lower(trim(coalesce(p_character_slug,'')));
  v_listing public.greywake_market_listings%rowtype;
  v_buyer public.greywake_market_accounts%rowtype;
  v_seller public.greywake_market_accounts%rowtype;
  v_existing public.greywake_market_transactions%rowtype;
  v_transaction public.greywake_market_transactions%rowtype;
  v_inventory public.greywake_market_inventory%rowtype;
  v_total bigint;
begin
  if v_character not in ('marek','velmira','odie') then
    raise exception 'Invalid character.';
  end if;
  if p_quantity is null or p_quantity < 1 or p_quantity > 20 then
    raise exception 'Choose a quantity from 1 to 20.';
  end if;
  if p_idempotency_key is null or length(p_idempotency_key) < 16 or length(p_idempotency_key) > 128 then
    raise exception 'A valid purchase reference is required.';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(p_idempotency_key,0));
  select * into v_existing
  from public.greywake_market_transactions
  where idempotency_key = p_idempotency_key;

  if found then
    if v_existing.buyer_character_slug <> v_character then
      raise exception 'Purchase reference has already been used.';
    end if;
    select * into v_inventory
    from public.greywake_market_inventory
    where source_transaction_id = v_existing.transaction_id;
    return jsonb_build_object('transaction',to_jsonb(v_existing),'inventory',to_jsonb(v_inventory),'replayed',true);
  end if;

  select * into v_listing
  from public.greywake_market_listings
  where listing_id = p_listing_id
  for update;
  if not found or v_listing.status <> 'active' then
    raise exception 'This listing is no longer available.';
  end if;
  if v_listing.stock_quantity < p_quantity then
    raise exception 'There is not enough stock for that quantity.';
  end if;
  if v_listing.seller_type = 'character' and v_listing.seller_key = v_character then
    raise exception 'You cannot buy your own listing.';
  end if;

  v_total := v_listing.unit_price_water * p_quantity;
  select * into v_buyer
  from public.greywake_market_accounts
  where owner_type = 'character' and owner_key = v_character
  for update;
  if not found then
    raise exception 'No owned Water holding is recorded for this character.';
  end if;
  if v_buyer.water_units < v_total then
    raise exception 'There is not enough owned Water for this purchase.';
  end if;

  select * into v_seller
  from public.greywake_market_accounts
  where owner_type = v_listing.seller_type and owner_key = v_listing.seller_key
  for update;
  if not found then
    raise exception 'The seller has no recognised Water account.';
  end if;

  update public.greywake_market_accounts
  set water_units = water_units - v_total, updated_at = now()
  where owner_type = 'character' and owner_key = v_character;

  update public.greywake_market_accounts
  set water_units = water_units + v_total, updated_at = now()
  where owner_type = v_listing.seller_type and owner_key = v_listing.seller_key;

  update public.greywake_market_listings
  set stock_quantity = stock_quantity - p_quantity,
      status = case when stock_quantity - p_quantity = 0 then 'sold_out' else status end,
      updated_at = now()
  where listing_id = p_listing_id;

  insert into public.greywake_market_transactions(
    idempotency_key,buyer_character_slug,seller_type,seller_key,listing_id,
    item_key,item_name,quantity,unit_price_water,total_water
  ) values (
    p_idempotency_key,v_character,v_listing.seller_type,v_listing.seller_key,p_listing_id,
    v_listing.item_key,v_listing.item_name,p_quantity,v_listing.unit_price_water,v_total
  ) returning * into v_transaction;

  insert into public.greywake_market_inventory(
    character_slug,item_key,item_name,category,description,item_condition,quantity,source_transaction_id
  ) values (
    v_character,v_listing.item_key,v_listing.item_name,
    case when v_listing.category='service' then 'other' else v_listing.category end,
    v_listing.description,v_listing.item_condition,p_quantity,v_transaction.transaction_id
  ) returning * into v_inventory;

  return jsonb_build_object('transaction',to_jsonb(v_transaction),'inventory',to_jsonb(v_inventory),'replayed',false);
end;
$$;
revoke all on function public.greywake_market_purchase(text,uuid,integer,text) from public, anon, authenticated;
grant execute on function public.greywake_market_purchase(text,uuid,integer,text) to service_role;
