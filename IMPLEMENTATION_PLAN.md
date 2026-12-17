# Replate 2.0 implementation plan

Baseline 7814043. Compared main with week3-testing-debugging (tests), week4-code-review-refactoring (domain errors and hooks) and week5-performance-deployment (SPA rewrite, benchmark, smoke checklist). Reuse the later root tests and fixes selectively. Exclude submission copies and intentionally buggy exercises. This is a repository review, not a live Supabase audit.

1. Isolate the in-memory demo and its role selector from production. Main checks login without checking route roles, references sample organizations, and links to /donation instead of /donations. Retain the demo for local regression testing. Reuse Vite, Tailwind, React Router, Supabase, Haversine and validation tests.
2. Replace public reads and unrestricted updates, including editable roles and verification. Existing provider_id has no FK and legacy rows lack safety and assignment data. Preserve rows, require explicit review before dispatch. Use authenticated, locked database functions for mutations and one-time handoffs. Test on disposable PostgreSQL.
3. Replace the live two-write claim path. Apply safety exclusions before weighted ranking (currently unverified recipients and missing locations still score). Add recipient settings, history, alerts and admin review.
4. Build responsive live workspaces, registration and recovery, tracking, maps, reports and optional server AI. Never infer safety from a model. Keep authenticated content out of caches.
5. Verify tests, build and deployment prerequisites. Document gaps, publish only the feature branch and request review. No live schema or production changes.
