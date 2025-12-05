# Schema Update Guide

This playbook keeps Supabase + repo schemas coherent, predictable, and agent-safe.

- **Primary artifact:** `schema.sql` (idempotent, canonical structure).
- **Change log:** Update `docs/gaps/gaps-schema.md` whenever schema adjustments are proposed/applied.
- **Tagging:** Reference schema version in commits using `schema:vX.Y` notation.

## 2. Workflow Overview
1. **Plan**
   - Capture the feature/use-case triggering the change.
   - Identify affected tables, contracts (API payloads, AppContext, Supabase policies).
- 2. **Design**
   - Modify `schema.sql` (additive, backward-compatible where possible).
   - Document gaps + SLOs in `docs/gaps/gaps-schema.md`.
3. **Validate Locally**
   - Spin up Supabase SQL editor (or `psql`).
   - Run `schema.sql` end-to-end. Confirm no errors on re-run.
4. **Test**
   - Re-run backend health checks (`/api/health`, `/api/user/profile`).
   - Execute Cypress atomic workflow if auth/onboarding touched.
   - Verify data writes/reads for impacted tables.
5. **Deploy**
   - Apply SQL to staging/prod via Supabase migrations.
   - Tag commit + note schema version.
6. **Monitor**
   - Watch Sentry + Supabase logs for errors.
   - Validate SLO metrics (latency, duplication, etc.).

## 3. Safe Migration Patterns
- Prefer **additive columns** over destructive changes.
- When removing/renaming columns, create a backward-compatible view or populate both columns until clients updated.
- Use **triggers** to keep JSON fields (e.g., `preferences`) consistent when adding new scalar columns.
- For large data backfills, chunk updates to avoid long locks.

## 4. Testing Checklist
- `SELECT` queries for new columns return expected defaults.
- Insert/update scripts succeed for both new and legacy rows.
- Unique constraints tested with duplicate inserts (expect constraint violation).
- Views dependent on altered tables re-created.
- Re-run `schema.sql`; ensure zero diff output and no warnings.

## 5. Rollback Strategy
- Maintain previous schema snapshot (git history of `schema.sql`).
- For each migration, prepare an inverse SQL script (drop new columns, revert constraints) if feasible.
- If rollback impossible (data shape changed), document manual recovery path in `docs/gaps/gaps-schema.md` before deployment.

- Add CI step to run `psql -f schema.sql` against disposable DB on PRs.
- Add lint rule to block PRs that change backend models without schema updates.
- Configure Supabase CLI migrations to track production vs repo schema drift.


## 7. Agent Notes
- **Never** edit `schema.sql` directly; treat it as the canonical source and update surrounding docs instead.
- Always mention schema version + verification status in PR summaries.
- If uncertain about an existing column’s usage, search in `/backend` and `/src` before altering.

Following this guide ensures every schema change is traceable, reversible, and aligned with the MVP workflow.
