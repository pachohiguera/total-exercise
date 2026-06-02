-- Total Exercise — Supabase Schema
-- Run this in the Supabase SQL editor

-- Enable UUID extension (already enabled by default in Supabase)
-- create extension if not exists "uuid-ossp";

-- ── Users table ──────────────────────────────────────────────────────────────
create table if not exists public.users (
  id          uuid primary key references auth.users(id) on delete cascade,
  name        text not null default 'Francisco',
  email       text not null,
  created_at  timestamptz not null default now()
);

alter table public.users enable row level security;

create policy "Users can read own profile"
  on public.users for select
  using (auth.uid() = id);

create policy "Users can update own profile"
  on public.users for update
  using (auth.uid() = id);

-- Auto-create user row on signup
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.users (id, email, name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1))
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ── Sessions table ───────────────────────────────────────────────────────────
create type public.sport_type as enum (
  'savage',
  'stride',
  'les_trois',
  'outdoor_running',
  'outdoor_cycling',
  'golf'
);

create type public.feeling_type as enum (
  'easy',
  'just_right',
  'hard'
);

create table if not exists public.sessions (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null references public.users(id) on delete cascade,
  date              date not null,
  sport             public.sport_type not null,
  blocks_completed  integer not null default 0,
  duration_minutes  integer not null default 0,
  feeling           public.feeling_type,
  session_data      jsonb not null default '{}',
  created_at        timestamptz not null default now()
);

alter table public.sessions enable row level security;

create policy "Users can read own sessions"
  on public.sessions for select
  using (auth.uid() = user_id);

create policy "Users can insert own sessions"
  on public.sessions for insert
  with check (auth.uid() = user_id);

create policy "Users can update own sessions"
  on public.sessions for update
  using (auth.uid() = user_id);

-- Index for frequent queries
create index if not exists sessions_user_date_idx on public.sessions (user_id, date desc);
create index if not exists sessions_user_sport_idx on public.sessions (user_id, sport);
