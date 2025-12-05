-- Dev seed for reset-thrive aligned with schema.sql
-- Requires pgcrypto extension for gen_random_uuid() and expects tables already created via schema.sql
-- Guard: fail fast with actionable message if schema hasn't been applied
DO $$
DECLARE
  has_profiles boolean := to_regclass('public.profiles') IS NOT NULL;
  has_routines boolean := to_regclass('public.routines') IS NOT NULL;
  has_rewards boolean := to_regclass('public.rewards') IS NOT NULL;
  has_completions boolean := to_regclass('public.routine_completions') IS NOT NULL;
BEGIN
  IF NOT (has_profiles AND has_routines AND has_rewards AND has_completions) THEN
    RAISE EXCEPTION
      'Missing required schema objects. profiles=% routines=% rewards=% routine_completions=%; Run schema.sql before running seed-dev.sql. See docs/manual/supabase.md for exact steps. Quick fix: open Supabase → SQL Editor → paste schema.sql and click Run.'
      , has_profiles, has_routines, has_rewards, has_completions;
  END IF;
END
$$ LANGUAGE plpgsql;

-- Create minimal auth.users placeholders for local dev IDs so profiles FK constraints succeed.
-- Run this block in Supabase SQL Editor (service-role privileges required). Safe to re-run.
INSERT INTO auth.users (id, aud, role, email, raw_user_meta_data, created_at, email_confirmed_at)
VALUES
  ('11111111-1111-1111-1111-111111111111', 'authenticated', 'authenticated', 'dev+user1@example.com', '{"name":"Dev User 1"}', '2023-05-02T07:59:00Z', '2023-05-02T07:59:00Z'),
  ('22222222-2222-2222-2222-222222222222', 'authenticated', 'authenticated', 'dev+user2@example.com', '{"name":"Dev User 2"}', '2023-05-10T09:29:00Z', '2023-05-10T09:29:00Z'),
  ('33333333-3333-3333-3333-333333333333', 'authenticated', 'authenticated', 'dev+user3@example.com', '{"name":"Dev User 3"}', '2023-07-14T15:44:00Z', '2023-07-14T15:44:00Z'),
  ('44444444-4444-4444-4444-444444444444', 'authenticated', 'authenticated', 'dev+user4@example.com', '{"name":"Dev User 4"}', '2023-08-01T11:19:00Z', '2023-08-01T11:19:00Z')
ON CONFLICT (id) DO NOTHING;

-- Upsert reference profiles and metadata for Clerk test users
INSERT INTO profiles (id, email, onboarding_complete, renewal_cycle, focus_intensity, preferences, metadata, created_at)
VALUES
  ('11111111-1111-1111-1111-111111111111', 'dev+user1@example.com', true, 'weekly', 4,
    '{"xp":1200,"sparks":500,"currentStreak":5,"longestStreak":6,"totalCompletions":12,"resetCycle":"weekly","intensity":4}',
    '{"relay":"seed","profile":{"source":"dev"}}', '2023-05-02T08:00:00Z'),
  ('22222222-2222-2222-2222-222222222222', 'dev+user2@example.com', true, 'daily', 5,
    '{"xp":800,"sparks":320,"currentStreak":3,"longestStreak":3,"totalCompletions":7,"resetCycle":"daily","intensity":5}',
    '{"relay":"seed","profile":{"source":"dev"}}', '2023-05-10T09:30:00Z'),
  ('33333333-3333-3333-3333-333333333333', 'dev+user3@example.com', true, 'monthly', 3,
    '{"xp":420,"sparks":190,"currentStreak":1,"longestStreak":2,"totalCompletions":4,"resetCycle":"monthly","intensity":3}',
    '{"relay":"seed","profile":{"source":"dev"}}', '2023-07-14T15:45:00Z'),
  ('44444444-4444-4444-4444-444444444444', 'dev+user4@example.com', false, 'anytime', 3,
    '{"xp":120,"sparks":80,"currentStreak":0,"longestStreak":0,"totalCompletions":1,"resetCycle":"anytime","intensity":3}',
    '{"relay":"seed","profile":{"pendingOnboarding":true}}', '2023-08-01T11:20:00Z')
ON CONFLICT (id) DO NOTHING;

-- Add routines used in dev/testing plus diverse seasons/categories
INSERT INTO routines (id, title, description, season, category, estimated_duration_minutes, xp_reward, sparks_reward, content, is_active, created_at)
VALUES
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Morning Stretch', '5–10 minute mobility routine', 'spring', 'mindful', 10, 10, 3, '{"steps":["neck rolls","cat cow","deep breath"]}', true, '2023-04-01T06:00:00Z'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Evening Journaling', 'Reflect silently for 10 minutes about the day', 'autumn', 'reflective', 10, 15, 4, '{"steps":["gratitude","highlight","plan"]}', true, '2023-06-05T20:00:00Z'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'Desk Reset', 'Standing mobility micro-break', 'all', 'movement', 5, 8, 2, '{"steps":["shoulder rolls","ankle pumps"]}', true, '2023-05-03T11:30:00Z'),
  ('dddddddd-dddd-dddd-dddd-dddddddddddd', 'Power Breath', 'Box breathing warmup for focus', 'winter', 'breath', 3, 5, 1, '{"steps":["inhale","hold","exhale","hold"]}', true, '2023-08-15T07:45:00Z')
ON CONFLICT (id) DO NOTHING;

-- Seed reward catalog entries
INSERT INTO rewards (id, title, description, season, unlock_criteria, created_at)
VALUES
  ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 'Focus Session', '25 minutes focused work', 'all', '{"sparks":50}', '2023-03-20T10:00:00Z'),
  ('ffffffff-ffff-ffff-ffff-ffffffffffff', 'Mini Break', '5 minute walk', 'all', '{"sparks":20}', '2023-03-25T10:00:00Z'),
  ('1111eeee-2222-3333-4444-555566667777', 'Tea Pause', 'Sip herbal tea mindfully', 'autumn', '{"sparks":10}', '2023-04-10T09:00:00Z'),
  ('8888dddd-9999-aaaa-bbbb-ccccddddeeee', 'Sunrise Walk', '10 minute walk outside', 'summer', '{"sparks":40}', '2023-06-18T06:15:00Z')
ON CONFLICT (id) DO NOTHING;

-- Routine completions keep demo data interconnected
INSERT INTO routine_completions (id, routine_id, user_id, completed_at, xp, sparks, source)
VALUES
  ('ccccc111-cccc-1111-cccc-111111111111', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', '2023-05-02T08:30:00Z', 10, 3, 'app'),
  ('ddddc222-eeee-2222-eeee-222222222222', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '22222222-2222-2222-2222-222222222222', '2023-05-10T21:10:00Z', 15, 4, 'app'),
  ('ffffc333-4444-3333-ffff-333333333333', 'cccccccc-cccc-cccc-cccc-cccccccccccc', '33333333-3333-3333-3333-333333333333', '2023-07-15T07:00:00Z', 8, 2, 'app'),
  ('aaaaa444-1111-4444-aaaa-444444444444', 'dddddddd-dddd-dddd-dddd-dddddddddddd', '11111111-1111-1111-1111-111111111111', '2023-08-16T08:45:00Z', 5, 1, 'app'),
  ('bbbbc555-2222-5555-bbbb-555555555555', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', '2023-05-15T08:05:00Z', 10, 3, 'app'),
  ('ccccc666-3333-6666-cccc-666666666666', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '33333333-3333-3333-3333-333333333333', '2023-05-20T18:30:00Z', 15, 4, 'app')
ON CONFLICT (id) DO NOTHING;

-- Annotation: replace these IDs with real Clerk user IDs when syncing with production data.
