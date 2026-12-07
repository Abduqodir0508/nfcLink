-- Run this SQL in your Supabase SQL Editor to set up the database tables.

create extension if not exists "pgcrypto";

create table if not exists public.nfc_cards (
  id uuid primary key default gen_random_uuid(),
  card_number integer unique not null,
  slug text unique not null,
  is_configured boolean not null default false,
  tap_count integer not null default 0,
  profile jsonb not null default '{}'::jsonb,
  theme jsonb not null default '{"mode":"dark","accentColor":"#D4AF37"}'::jsonb,
  buttons jsonb not null default '[]'::jsonb,
  admin_login text not null,
  admin_password_hash text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_nfc_cards_slug on public.nfc_cards (slug);
create index if not exists idx_nfc_cards_card_number on public.nfc_cards (card_number);

create table if not exists public.nfc_tap_events (
  id uuid primary key default gen_random_uuid(),
  card_id uuid not null references public.nfc_cards (id) on delete cascade,
  tapped_at timestamptz not null default now()
);

create index if not exists idx_nfc_tap_events_card_time
  on public.nfc_tap_events (card_id, tapped_at desc);

-- Atomic tap increment function
create or replace function public.increment_card_tap(target_slug text)
returns integer
language plpgsql
security definer
as $$
declare
  v_card_id uuid;
  v_new_count integer;
begin
  update public.nfc_cards
  set tap_count = tap_count + 1
  where slug = target_slug
  returning id, tap_count into v_card_id, v_new_count;

  if v_card_id is null then
    return null;
  end if;

  insert into public.nfc_tap_events (card_id) values (v_card_id);
  return v_new_count;
end;
$$;
