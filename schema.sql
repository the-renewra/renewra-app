-- Operator note: run via Supabase SQL Editor as outlined in docs/manual/supabase.md before any onboarding tests.

-- 0. Extensions (ensure UUID + crypto functions available)
create extension if not exists "pgcrypto";

-- 1. Profiles (extends Supabase auth.users)
create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  onboarding_complete boolean not null default false,
  renewal_cycle text not null default 'anytime',
  focus_intensity int not null default 3,
  preferences jsonb not null default '{}'::jsonb,
  metadata jsonb not null default '{}'::jsonb,
  last_synced_at timestamptz default now(),
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  constraint preferences_is_json check (jsonb_typeof(preferences) in ('object', 'null')),
  constraint metadata_is_json check (jsonb_typeof(metadata) in ('object', 'null'))
);

create or replace function set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_profiles_updated_at on profiles;
create trigger trg_profiles_updated_at
before update on profiles
for each row execute function set_updated_at();

create index if not exists idx_profiles_onboarding on profiles(onboarding_complete);
create index if not exists idx_profiles_last_synced on profiles(last_synced_at desc);

-- 2. Routines catalog
create table if not exists routines (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  season text not null default 'all',
  category text default 'mindful',
  estimated_duration_minutes int not null default 10,
  xp_reward int not null default 10,
  sparks_reward int not null default 5,
  content jsonb not null default '{}'::jsonb,
  is_active boolean not null default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

drop trigger if exists trg_routines_updated_at on routines;
create trigger trg_routines_updated_at
before update on routines
for each row execute function set_updated_at();

create index if not exists idx_routines_active on routines(is_active, season);

-- 3. Routine completions (immutable activity log)
create table if not exists routine_completions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  routine_id uuid not null references routines(id) on delete cascade,
  completed_at timestamptz not null,
  season text,
  xp int not null default 10,
  sparks int not null default 5,
  source text not null default 'app',
  notes text,
  constraint routine_completion_unique unique(user_id, routine_id, completed_at)
);

create index if not exists idx_routine_completions_user on routine_completions(user_id, completed_at desc);
create index if not exists idx_routine_completions_routine on routine_completions(routine_id);

-- 4. Streaks (per user per season)
create table if not exists streaks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  season text not null,
  streak_count int not null default 0,
  longest_streak int not null default 0,
  last_completed timestamptz,
  unique(user_id, season)
);

create index if not exists idx_streaks_user on streaks(user_id);

-- 5. Badges (awarded achievements)
create table if not exists badges (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  badge text not null,
  awarded_at timestamptz default now()
);

create index if not exists idx_badges_user on badges(user_id);

-- 6. Rewards catalog + redemptions
create table if not exists rewards (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  season text default 'all',
  unlock_criteria jsonb not null default '{}'::jsonb,
  created_at timestamptz default now(),
  constraint unlock_criteria_is_json check (jsonb_typeof(unlock_criteria) = 'object')
);

create table if not exists reward_redemptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  reward_id uuid not null references rewards(id) on delete cascade,
  redeemed_at timestamptz default now(),
  source text not null default 'app',
  unique(user_id, reward_id)
);

create index if not exists idx_reward_redemptions_user on reward_redemptions(user_id);

-- 7. Quiz analyses (AI insights)
create table if not exists quiz_analyses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  quiz jsonb not null,
  analysis text,
  analyzed_at timestamptz default now(),
  constraint quiz_is_json check (jsonb_typeof(quiz) = 'object')
);

-- 8. Leaderboard view (xp + streaks)
create or replace view leaderboard as
select
  p.id as user_id,
  p.email,
  coalesce(sum(rc.xp), 0) as total_xp,
  coalesce(sum(rc.sparks), 0) as total_sparks,
  coalesce(max(s.streak_count), 0) as streak,
  coalesce(max(s.longest_streak), 0) as longest_streak,
  max(rc.completed_at) as last_completed
from profiles p
left join routine_completions rc on rc.user_id = p.id
left join streaks s on s.user_id = p.id
group by p.id, p.email;

-- 9. Helper policy-friendly views (optional future use)
-- create or replace view v_active_routines as
-- select id, title, description, season, category, xp_reward, sparks_reward
-- from routines where is_active = true;

-- 10. Safety defaults for spark/xp sync (ensures preferences mirror columns)
create or replace function sync_profile_preferences()
returns trigger as $$
begin
  if new.preferences is null then
    new.preferences := '{}'::jsonb;
  end if;
  new.preferences := jsonb_set(new.preferences, '{xp}', to_jsonb(coalesce((new.preferences->>'xp')::int, 0)));
  new.preferences := jsonb_set(new.preferences, '{sparks}', to_jsonb(coalesce((new.preferences->>'sparks')::int, 0)));
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_profiles_preferences on profiles;
create trigger trg_profiles_preferences
before insert or update on profiles
for each row execute function sync_profile_preferences();
