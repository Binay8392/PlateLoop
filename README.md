# Replate — Smart Surplus Food Redistribution Platform

> **Week 2 Internship Module — Surplus Food Posting & Automated Recipient Matching System**  
> *Built for scale, maintainability, and clean software architecture.*

---

## 📌 Executive Summary

**Replate** is a smart surplus food redistribution platform that connects food donors (restaurants, hotels, college canteens, bakeries, event organizers) with local NGOs and community organizations.

In traditional food rescue, surplus food is often wasted due to a lack of real-time visibility, distance barriers, manual coordination delays, and perishability windows. **Replate** solves this problem by providing a centralized platform with an **Automated Multi-Criteria Matching Engine** that ranks local NGOs based on proximity, capacity, perishability urgency, dietary alignment, and operating windows.

---

## 🎯 Week 2 Internship Assignment Requirements & Scope

This repository represents the **Week 2 Mini Software Module** submission for the 5-week Software Engineering Trainee Internship.

### Week 2 Focus Area:
- ✅ **Core Feature Implementation:** Surplus Food Listing creation with rich safety parameters + Pure Business Logic Matching Engine.
- ✅ **Small-System Architecture:** Clean 4-tier layered architecture (Presentation → Service → Domain Engine → Repository).
- ✅ **Repository Pattern:** Swappable `MockDonationRepository` (in-memory demo) and `SupabaseDonationRepository` (live PostgreSQL DB).
- ✅ **Validation & State Machine:** Zod schema cross-field validation and explicit status transition matrix validation (`AVAILABLE` → `MATCHED` → `CLAIMED` → `IN_TRANSIT` → `COMPLETED`).
- ✅ **Automated Testing:** 100% test coverage on pure logic (Haversine distance, scoring functions, matching orchestrator, validation, state transitions) using Vitest.

---

## 🏗️ Architecture & Component Design

The project strictly follows software engineering separation of concerns:

```
src/
├── components/          # Reusable UI component library (Design System)
│   ├── layout/          # Layout, Header, Sidebar components
│   └── ui/              # Button, Card, Badge, Input, Select, Modal, Toast
├── context/             # Auth & Repository context (Demo vs Supabase mode switch)
├── features/            # Feature-sliced domain modules
│   ├── donations/       # Donation management feature
│   │   ├── components/  # DonationCard, DonationList, DonationForm
│   │   ├── hooks/       # useDonations custom React hook
│   │   ├── services/    # DonationService business logic coordinator
│   │   ├── types/       # TypeScript interfaces & status state machine
│   │   └── validation/  # Zod schema validation
│   └── matching/        # Pure matching engine domain logic
│       ├── distance.ts  # Haversine formula calculation
│       ├── scoring.ts   # Multi-criteria scoring functions
│       ├── matchingEngine.ts # RankRecipients orchestrator
│       └── types.ts     # Match & score breakdown interfaces
├── lib/                 # Shared utilities, mock seed data, Supabase client
├── pages/               # Page views (Donor, NGO Recipient, Admin, Matching)
├── repositories/        # Repository pattern interfaces & implementations
└── tests/               # Automated unit & integration tests (Vitest)
```

---

## 🧮 Multi-Criteria Matching Engine Algorithm

The core innovation in Week 2 is the pure algorithm orchestrator: `matchingEngine.rankRecipients()`.

For any posted food listing, candidate NGO recipients are scored from **0% to 100%** using weighted multi-criteria decision analysis:

$$\text{Final Score} = (0.35 \times S_{\text{dist}}) + (0.30 \times S_{\text{cap}}) + (0.15 \times S_{\text{urg}}) + (0.10 \times S_{\text{diet}}) + (0.10 \times S_{\text{sched}})$$

| Criteria Factor | Weight | Scoring Logic |
| :--- | :---: | :--- |
| **Proximity ($S_{\text{dist}}$)** | **35%** | Linear decay using Haversine spherical distance calculation (0–25 km radius). |
| **Capacity ($S_{\text{cap}}$)** | **30%** | Ratio between listing quantity (kg) and NGO daily capacity ($\le 1.0$). |
| **Perishability ($S_{\text{urg}}$)** | **15%** | Exponential boost based on hours remaining until expiry (`CRITICAL_2HR`, `HIGH_6HR`). |
| **Dietary ($S_{\text{diet}}$)** | **10%** | Category match and allergen/dietary flag acceptance (0.0 or 1.0). |
| **Schedule ($S_{\text{sched}}$)** | **10%** | Evaluates whether current pickup window falls within NGO operating hours. |

---

## 🛠️ Tech Stack & Key Libraries

- **Framework:** React 19 + TypeScript + Vite
- **Styling:** Tailwind CSS (custom dark theme design system + HSL color tokens)
- **Icons:** Lucide React
- **Routing:** React Router v7
- **Validation:** Zod
- **Backend / DB:** Supabase Client + PostgreSQL Migration (`20260909000000_initial_schema.sql`)
- **Testing:** Vitest

---

## 🚀 Getting Started Locally

### 1. Prerequisites
- Node.js (v18.x or higher)
- npm (v9.x or higher)

### 2. Installation
```bash
# Clone repository
git clone https://github.com/Binay8392/PlateLoop.git
cd scratch/replate

# Install dependencies
npm install
```

### 3. Running the Development Server
```bash
npm run dev
```
Open your browser at `http://localhost:5173`.

### 4. Running Verification Commands & Unit Tests
```bash
# Type check TypeScript code
npx tsc --noEmit

# Run ESLint validation
npx eslint .

# Run Vitest unit tests suite (all 20+ tests)
npx vitest run

# Test production build
npx vite build
```

---

## 🗄️ Database Setup (Supabase)

To connect Replate to a live PostgreSQL database:
1. Create a project at [Supabase.com](https://supabase.com).
2. Execute the migration file located at: `supabase/migrations/20260909000000_initial_schema.sql` in the Supabase SQL Editor.
3. Copy `.env.example` to `.env` and fill in your keys:
   ```env
   VITE_SUPABASE_URL=https://your-project-ref.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-key-here
   ```
4. Toggle from **Mock Repository** to **Supabase Live** in the header banner.

---

## 🧪 Week 3 — Software Testing & Debugging Exercise

Week 3 focuses on comprehensive unit testing, controlled defect detection, debugging root cause analysis, refactoring, and verifying code quality.

### Key Highlights:
- **Testing Framework:** Vitest 3.2.7 + `@vitest/coverage-v8`
- **Total Test Cases:** **63 automated test cases** across **8 test files**
- **Core Matching Engine Coverage:** **98.75%** Statement Coverage
- **Controlled Debugging Exercise:** **10 deliberate defects** created in `debugging/buggy/` and detected with **100% detection rate** by `debugging/buggy_runner.test.ts`.

### Test Commands:
```bash
# Run complete test suite (63 tests)
npx vitest run

# Generate code coverage report (v8 provider)
npx vitest run --coverage

# Run controlled bug detection exercise
npx vitest run debugging/buggy_runner.test.ts

# Type-check TypeScript code
npx tsc --noEmit

# Run ESLint linter
npx eslint .

# Test production build bundle
npm run build
```

---

## 🛠️ Week 4 — Code Review & Refactoring

Week 4 simulates a professional peer code review and architectural refactoring process.

### Major Findings & Refactoring Accomplishments:
- **Domain Error Hierarchy (`src/lib/errors.ts`)**: Implemented `AppError`, `NotFoundError`, `UnauthorisedError`, `ValidationError`, and `StateTransitionError` to replace string matching.
- **Hook Lifecycle & Stability (`src/features/donations/hooks/useDonations.ts`)**: Memoized `DonationService` with `useMemo()`, eliminating all `eslint-disable-line react-hooks/exhaustive-deps` linter suppressions.
- **UI Decoupling (`src/pages/RecommendedMatchesPage.tsx` & `DonationDetailPage.tsx`)**: Refactored pages to delegate matching data fetching and status commands to `useDonations()` hook instead of instantiating services inline.
- **Utility Formatters (`src/lib/utils.ts`)**: Added `formatCategory` and `formatStorageType` helpers to ensure consistent UI formatting.

### Verification Matrix:
| Metric | Pre-Refactor | Post-Refactor | Status |
| :--- | :---: | :---: | :---: |
| **TypeScript Errors** | 0 | **0** | ✅ PASS |
| **ESLint Warnings** | 3 | **3** | ✅ PASS |
| **Total Test Cases** | 73 | **73** | ✅ PASS (100% Passed) |
| **Matching Engine Coverage** | 98.78% | **98.78%** | ✅ PASS |
| **Production Build** | 2.62s | **2.07s** | ✅ PASS |

---

## ⚡ Week 5 — Performance Evaluation & Production Deployment

Week 5 evaluates empirical matching engine performance scaling, computational complexity, security boundaries, and Vercel/Supabase production deployment readiness.

### Key Highlights & Performance Benchmarks:
- **Performance Evaluation Suite:** `performance/matching-benchmark.ts` evaluates candidate dataset scaling from 10 to 5,000 recipient NGOs.
- **Sub-Millisecond Engine Latency:** Processes 5,000 recipient NGOs in **2.51 milliseconds** ($0.50~\mu\text{s}$ per recipient).
- **Vercel SPA Routing Configuration:** `vercel.json` rewrite configuration handles client-side routes (`/dashboard`, `/recommended-matches`, `/donations/:id`) on direct access or page refresh.
- **Production Deployment & Rollback Strategy:** Documented in `docs/Week5_Deployment_Plan.md` and `docs/production-smoke-test.md`.

### Benchmark Latency Summary:
| Recipient Scale | Runs | Avg Latency | Latency / NGO | Throughput (ops/sec) |
| :---: | :---: | :---: | :---: | :---: |
| **10 NGOs** | 100 | 0.0385 ms | 3.85 µs | **26,001** |
| **100 NGOs** | 100 | 0.0416 ms | 0.42 µs | **24,067** |
| **1,000 NGOs** | 100 | 0.4722 ms | 0.47 µs | **2,118** |
| **5,000 NGOs** | 100 | 2.5073 ms | 0.50 µs | **399** |

---

## 📅 Internship Roadmap (Weeks 1–5)

- [x] **Week 1:** Architecture Design & Requirements Specs
- [x] **Week 2:** Mini Software Module (Surplus Posting & Matching Engine Implementation)
- [x] **Week 3:** Software Testing & Debugging (Unit Testing, Debugging Report & Coverage >80%)
- [x] **Week 4:** Code Review & Refactoring (Architecture Decoupling & Clean Code Standards)
- [x] **Week 5:** Performance Evaluation & Production Deployment (Vercel & Supabase Ready)

---

## 📄 License
MIT License. Built as part of the Software Engineering Internship.



