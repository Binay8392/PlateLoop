# Replate — Code Review Report (Pre-Refactoring Audit)
## Week 4 — Software Engineering Trainee Internship

**Author:** Senior Full-Stack Software Engineer & Architect  
**Project:** Replate (Smart Surplus Food Redistribution Platform)  
**Date:** September 20, 2026  
**Target Repository:** `scratch/replate`

---

## 1. Executive Summary & Audit Scope

This document presents a professional code review of the **Replate** codebase following the completion of Week 3 automated testing and debugging. The audit covers architecture separation, React component practices, hook dependency management, domain logic purity, type safety, error handling, code duplication, and Supabase/Mock repository abstractions.

---

## 2. Quantitative Baseline Status

Prior to any refactoring changes, baseline empirical metrics were recorded across the system:

```text
Baseline Metrics (Pre-Refactoring)
----------------------------------
TypeScript (npx tsc --noEmit) : PASS (0 errors)
ESLint (npx eslint .)          : PASS (0 errors, 3 warnings)
Vitest Suite (npx vitest run)  : PASS (9 test files, 73 tests passed)
Core Engine Coverage           : 98.78% (matching engine), 95.00% (validation)
Production Build               : PASS (dist generated in 2.62s)
```

---

## 3. Detailed Code Review Findings

The static analysis and code review identified the following specific issues in the codebase:

### ID: FINDING-01
- **Category:** React Quality / Hook Dependency Management
- **Location:** `src/features/donations/hooks/useDonations.ts` (lines 42, 62, 73, 83, 92, 102)
- **Current Problem:** `const service = new DonationService(repository)` is instantiated on every render without `useMemo`. Because `service` reference changes every render, `useCallback` dependency arrays were bypassing linter checks using `// eslint-disable-line react-hooks/exhaustive-deps`.
- **Why It Matters:** Bypassing hook dependency lint rules risks subtle stale-closure bugs and unnecessary hook function re-creations.
- **Severity:** **HIGH**
- **Recommendation:** Memoize `DonationService` with `useMemo(() => new DonationService(repository), [repository])` to stabilize memory references.

---

### ID: FINDING-02
- **Category:** Separation of Concerns / Logic Leakage
- **Location:** `src/pages/RecommendedMatchesPage.tsx` (lines 50–78)
- **Current Problem:** Page component directly imports `DEMO_ORGANISATIONS`, manually converts listing structures, filters recipient types, and manually invokes `matchingEngine.rankRecipients()` inline inside `useEffect`.
- **Why It Matters:** UI pages should not contain database querying heuristics or manual matching conversion pipelines. `DonationService.getMatchesForListing()` already encapsulates this logic.
- **Severity:** **HIGH**
- **Recommendation:** Refactor `RecommendedMatchesPage` to use `useDonations().getMatches(listing)` or service coordinator.

---

### ID: FINDING-03
- **Category:** Architecture / Component Service Instantiation
- **Location:** `src/pages/RecommendedMatchesPage.tsx` (lines 37, 87) & `src/pages/DonationDetailPage.tsx` (lines 34, 49)
- **Current Problem:** Pages instantiate `new DonationService(repository)` directly inside button click handlers and data-fetching effects instead of consuming service abstractions via custom hooks.
- **Why It Matters:** Direct instantiation mixes UI orchestration with service lifecycle management, making component testing and mocking harder.
- **Severity:** **MEDIUM**
- **Recommendation:** Consume `useDonations` hook or memoized service methods in page components.

---

### ID: FINDING-04
- **Category:** Error Handling / Domain Type Safety
- **Location:** `src/features/donations/services/donationService.ts` & `src/repositories/`
- **Current Problem:** Methods throw generic `new Error('Unauthorised: ...')` strings, forcing UI components to parse error messages with string matching (`err.message || 'Failed'`).
- **Why It Matters:** String-based error checks are fragile and hard to localize or format consistently in UI toasts and alerts.
- **Severity:** **MEDIUM**
- **Recommendation:** Create a custom `AppError` class hierarchy (`UnauthorisedError`, `ValidationError`, `NotFoundError`, `StateTransitionError`) with structured domain codes.

---

### ID: FINDING-05
- **Category:** Code Duplication / Formatting Helpers
- **Location:** `src/pages/` & `src/features/donations/components/DonationCard.tsx`
- **Current Problem:** Category string formatting (`category.replace('_', ' ')`), date formatting, and status transition button checks are repeated across multiple components.
- **Why It Matters:** Duplicate formatting logic leads to visual inconsistencies across different pages.
- **Severity:** **LOW**
- **Recommendation:** Centralize category formatting, storage labels, and status transition helpers in `src/lib/utils.ts` and `src/features/donations/types/donation.ts`.

---

### ID: FINDING-06
- **Category:** React Fast Refresh Warnings
- **Location:** `src/components/ui/Toast.tsx` & `src/context/AuthContext.tsx`
- **Current Problem:** Non-component exports (`useToast`, `useAuth`) are exported from the same file as React component functions (`Toast`, `ToastContainer`, `AuthProvider`), triggering `react-refresh/only-export-components` ESLint warnings.
- **Why It Matters:** Mixed exports break Vite Fast Refresh during local development.
- **Severity:** **LOW**
- **Recommendation:** Separate custom hooks or configure clean export boundaries.

---

## 4. Prioritized Refactoring Plan

Based on these audit findings, refactoring will proceed in 5 ordered steps:

1. **Step 1 (Domain Error Handling)**: Introduce structured `AppError` class hierarchy in `src/lib/errors.ts`.
2. **Step 2 (Hook & Service Stability)**: Refactor `useDonations.ts` to memoize `DonationService` with `useMemo`, eliminating `eslint-disable` hacks and stabilizing callback references.
3. **Step 3 (Page Logic Decoupling)**: Refactor `RecommendedMatchesPage.tsx` and `DonationDetailPage.tsx` to delegate matching and status commands to `useDonations()` hook.
4. **Step 4 (Centralized Formatters & Helpers)**: Consolidate category, status, and transition helpers in `src/lib/utils.ts` and `donation.ts`.
5. **Step 5 (Regression Verification)**: Run full test suite, coverage, linter, and build commands to verify zero functional regressions.
