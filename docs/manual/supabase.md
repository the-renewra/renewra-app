# Supabase Manual Runbook

Use this checklist whenever you provision a new Supabase project or need to validate the Renewra schema after a reset. Follow the steps in order; each one unblocks the next stage of the landing → onboarding → Clerk auth → Home workflow.

## 1. Prerequisites
1. Sign into https://app.supabase.com/ and open the target project.
2. Confirm the environment variables listed in `manual.md` are already copied into `.env` / `.env.local` so local scripts can connect.
3. Keep the following files open locally for copy/paste:
   - `schema.sql`
   - `inverse-schema.sql`
   - `scripts/seed-dev.sql`

## 2. Apply the Renewra Schema
1. In the Supabase dashboard, open **SQL Editor → New query**.
2. Paste the full contents of `schema.sql`.
3. Click **Run**. The script is idempotent, so rerunning is safe.
4. Verify the console output shows `statement returned successfully`. If anything fails, re-run after fixing the reported object.
5. Optional rollback: run `inverse-schema.sql` in the editor to drop every object created by the schema script.

## 3. Seed Dev Data
1. With the same project selected, open **SQL Editor → New query** again.
2. Paste the contents of `scripts/seed-dev.sql`.
3. Update any placeholder UUIDs or emails so they match the Clerk test users you intend to exercise.
4. Click **Run**. Confirm that rows were inserted into `profiles`, `routines`, and `rewards`.
5. Re-run the seed any time you need to reset demo data; it is written to be additive.

## 4. Validate Policies & Service Role Access
1. Navigate to **Authentication → Policies** and locate the tables touched above (`profiles`, `routine_completions`, `reward_redemptions`).
2. Ensure policies permit the service-role key to `select`, `insert`, and `update`. Until automation lands, toggle the policies manually in the dashboard.
3. Run the following quick smoke from your terminal to confirm the service role key works:
   ```cmd
   set SUPABASE_SERVICE_ROLE_KEY=your-key
   npx ts-node scripts/validate-phase1.mjs
   ```
   The script should complete without permission errors.

## 5. Confirm Onboarding Persistence
1. Start the local stack (`npm run dev` for the frontend, `npm run backend:dev` for the API).
2. Complete the onboarding quiz until you hit `/api/user/onboarding`.
3. In Supabase, open **Table Editor → profiles** and locate your user (same UUID as in Clerk).
4. Confirm the row now shows:
   - `onboarding_complete = true`
   - `renewal_cycle` and `focus_intensity` populated from the quiz answers
   - `metadata` mirroring Clerk public metadata
5. If any field is missing, re-run the onboarding API manually:
   ```cmd
   curl -X POST http://localhost:8080/api/user/onboarding ^
     -H "Content-Type: application/json" ^
     -H "Authorization: Bearer <Clerk JWT>" ^
     -d "{\"renewalCycle\":\"weekly\",\"focusIntensity\":4}"
   ```

## 6. Troubleshooting
- **Schema run failed:** execute `inverse-schema.sql`, refresh the SQL editor, then re-run `schema.sql`.
- **Seed script rejected rows:** check for UUID collisions or FK violations; rerun after truncating the child tables via SQL editor if needed.
- **Profiles missing onboarding flag:** ensure the backend logs show `/api/user/onboarding` succeeding and that the Supabase service-role key used by the backend has insert/update rights.
