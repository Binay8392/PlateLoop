# Replate — Week 5 Production Deployment Plan & Rollback Strategy

## 📌 Executive Summary

This document details the production deployment architecture, Vercel configuration, Supabase PostgreSQL configuration, preview testing workflow, promotion strategy, and emergency rollback plan for **Replate (Smart Surplus Food Redistribution Platform)**.

---

## 🏗️ 1. Production Deployment Architecture

```text
                               ┌────────────────────────────────┐
                               │         End User Browser       │
                               └───────────────┬────────────────┘
                                               │
                                               ▼
                               ┌────────────────────────────────┐
                               │   Vercel Global Edge Network   │
                               │  (Vite SPA Static Host + CDN)  │
                               └───────────────┬────────────────┘
                                               │
                                               ▼
                     ┌─────────────────────────────────────────────────────┐
                     │            Replate React 19 Frontend               │
                     │  (Client-side Router + Pure Matching Engine)        │
                     └───────────────┬───────────────────┬─────────────────┘
                                     │                   │
                  (Live Mode)        │                   │ (Mock Mode Fallback)
                                     ▼                   ▼
                     ┌───────────────────────┐   ┌───────────────────────┐
                     │ Supabase Cloud BaaS   │   │ MockDonationRepo      │
                     │  - Auth (JWT/Cookie)  │   │  - In-memory store    │
                     │  - PostgreSQL DB      │   │  - Zero network dependency│
                     │  - RLS Access Policy  │   └───────────────────────┘
                     └───────────────────────┘
```

---

## ⚙️ 2. Vercel Configuration Settings

The repository contains `vercel.json` to ensure Single Page Application (SPA) routing is preserved across direct URL access and page refreshes.

```json
{
  "framework": "vite",
  "buildCommand": "npm run build",
  "outputDirectory": "dist",
  "rewrites": [
    {
      "source": "/(.*)",
      "destination": "/index.html"
    }
  ]
}
```

### Vercel Dashboard Environment Variables
Configure the following environment variables in the Vercel Project Settings (`Environment Variables`):

| Variable Name | Required | Purpose / Value |
| :--- | :---: | :--- |
| `VITE_SUPABASE_URL` | **Required** (for Live Mode) | Supabase project URL (`https://<project-ref>.supabase.co`) |
| `VITE_SUPABASE_ANON_KEY` | **Required** (for Live Mode) | Supabase public anon key |

> ⚠️ **SECURITY WARNING**: `SUPABASE_SERVICE_ROLE_KEY` must **NEVER** be added to Vercel frontend environment variables.

---

## 🚀 3. Step-by-Step Deployment Protocol

1. **Code Verification**: Run local Quality Gate:
   ```bash
   npx tsc --noEmit
   npx eslint .
   npx vitest run
   npm run build
   ```
2. **Git Branch Push**: Push `week5-performance-deployment` branch to GitHub repository:
   ```bash
   git push origin week5-performance-deployment
   ```
3. **Vercel Preview Deployment**: Vercel automatically builds a Preview URL for the `week5-performance-deployment` branch.
4. **Smoke Testing**: Run automated/manual smoke tests against the Vercel Preview deployment using `docs/production-smoke-test.md`.
5. **Production Promotion**: Merge `week5-performance-deployment` into `main` via GitHub Pull Request or promote the preview build to Production in Vercel.

---

## 🔄 4. Emergency Rollback Strategy

In the event of a critical production anomaly, execute the following rollback protocol:

```text
New Deployment → Production Anomaly Detected → Trigger Instant Vercel Rollback → Restore Previous Build (0d downtime)
```

1. **Instant Vercel Rollback**:
   - Open Vercel Dashboard → Project → **Deployments**.
   - Locate the previous healthy deployment commit.
   - Click `...` → **Instant Rollback**.
   - Vercel immediately points traffic back to the prior static asset bundle in `< 5 seconds`.
2. **Database Migration Safety**:
   - Database schema migrations in `supabase/migrations/20260909000000_initial_schema.sql` are strictly additive and non-destructive.
   - Rolling back frontend deployments does not require database schema rollbacks, preserving database data integrity.
