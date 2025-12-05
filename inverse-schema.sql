-- Operator note: execute only when rolling back as described in docs/manual/supabase.md.

-- 1. Drop views
DROP VIEW IF EXISTS leaderboard CASCADE;
-- DROP VIEW IF EXISTS v_active_routines CASCADE; -- Uncomment if used


-- 2. Drop triggers
DROP TRIGGER IF EXISTS trg_profiles_updated_at ON profiles;
DROP TRIGGER IF EXISTS trg_routines_updated_at ON routines;
DROP TRIGGER IF EXISTS trg_profiles_preferences ON profiles;

-- 3. Drop functions
DROP FUNCTION IF EXISTS set_updated_at CASCADE;
DROP FUNCTION IF EXISTS sync_profile_preferences CASCADE;


-- 4. Drop indexes (if not dropped with CASCADE above)
DROP INDEX IF EXISTS idx_profiles_onboarding;
DROP INDEX IF EXISTS idx_profiles_last_synced;
DROP INDEX IF EXISTS idx_routines_active;
DROP INDEX IF EXISTS idx_routine_completions_user;
DROP INDEX IF EXISTS idx_routine_completions_routine;
DROP INDEX IF EXISTS idx_streaks_user;
DROP INDEX IF EXISTS idx_badges_user;
DROP INDEX IF EXISTS idx_reward_redemptions_user;


-- 5. Drop tables (in reverse dependency order)
DROP TABLE IF EXISTS quiz_analyses CASCADE;
DROP TABLE IF EXISTS reward_redemptions CASCADE;
DROP TABLE IF EXISTS rewards CASCADE;
DROP TABLE IF EXISTS badges CASCADE;
DROP TABLE IF EXISTS streaks CASCADE;
DROP TABLE IF EXISTS routine_completions CASCADE;
DROP TABLE IF EXISTS routines CASCADE;
DROP TABLE IF EXISTS profiles CASCADE;

-- 6. Drop extension
DROP EXTENSION IF EXISTS pgcrypto CASCADE;

-- Done. All schema.sql objects removed.
