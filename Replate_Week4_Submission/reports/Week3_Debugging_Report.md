# Replate — Smart Surplus Food Redistribution Platform
## Week 3 — Software Testing and Debugging Exercise Report

**Author:** Software Engineering Trainee  
**Project:** Replate (Smart Surplus Food Redistribution Platform)  
**Date:** September 20, 2026  
**Repository:** `https://github.com/Binay8392/PlateLoop`

---

## 1. Objective

The primary objective of Week 3 is to establish a comprehensive automated testing suite, implement a controlled debugging exercise using realistic defects, systematically diagnose root causes using modern debugging methodologies, fix identified bugs, refactor core business logic for maintainability, and verify software reliability and code coverage (>80%).

---

## 2. System Under Test

**Replate** is a smart surplus food redistribution platform built with React 18, TypeScript, Vite, and Tailwind CSS. The core system architecture consists of:

1. **Pure Business Logic Matching Engine (`src/features/matching/`)**:
   - `distance.ts`: Great-circle spherical distance computation using the Haversine formula.
   - `scoring.ts`: Multi-criteria decision analysis evaluating distance decay (30%), recipient capacity ratio (25%), perishability urgency (20%), category/storage compatibility (15%), and schedule availability (10%).
   - `matchingEngine.ts`: `rankRecipients()` orchestrator sorting candidate NGOs by match confidence score (0–100%).

2. **Domain Models & Validation (`src/features/donations/`)**:
   - `donationSchema.ts`: Zod runtime schema enforcing type constraints, quantity boundaries, string length limits, and cross-field date validation (`pickupDeadline > preparedAt`).
   - `donation.ts`: Status transition state machine restricting valid lifecycle movements (`AVAILABLE` → `ACCEPTED` / `CANCELLED` / `EXPIRED` → `PICKUP_ASSIGNED` → `COLLECTED` → `DELIVERED`).

3. **Repository Abstraction Layer (`src/repositories/`)**:
   - `DonationRepository` interface supporting swappable `MockDonationRepository` (in-memory test data) and `SupabaseDonationRepository` (live PostgreSQL database with Row Level Security).

---

## 3. Testing Strategy

Our testing strategy follows a multi-tiered approach:

- **Unit Testing**: Isolated verification of pure mathematical functions (Haversine distance, linear decay, capacity ratios, exponential urgency boost).
- **State Machine Testing**: Validation of state transition matrices to prevent invalid state skips or backward jumps.
- **Validation Testing**: Edge-case input parsing for string lengths, negative quantities, past dates, and invalid coordinate ranges.
- **Integration & Service Testing**: Testing the `DonationService` coordinator with the `MockDonationRepository` data store.
- **Access Control & Authorization Testing**: Enforcing provider ownership boundaries and preventing unauthorized updates or double-acceptances.
- **Coverage Measurement**: Code coverage tracking using `@vitest/coverage-v8`.

---

## 4. Test Suite Summary

The test suite consists of **63 automated test cases** across **8 primary test suites**:

| Test Suite File | Tests | Core Objective & Focus Area |
| :--- | :---: | :--- |
| `tests/distance.test.ts` | 8 | Haversine formula, identical coordinates, SF-Oakland distance, symmetry, null/undefined fallback |
| `tests/scoring.test.ts` | 14 | Individual component scoring functions (0–100 scale), distance decay, capacity ratio, urgency thresholds, weighted total |
| `tests/matchingEngine.test.ts` | 4 | Multi-criteria recipient ranking, tie-breaking by distance, score breakdown object integrity |
| `tests/donationValidation.test.ts` | 6 | Zod form input parsing, string length, non-positive quantities, cross-field date checks |
| `tests/statusTransition.test.ts` | 13 | State machine matrix rules, valid forward transitions, rejection of invalid backward/skip jumps |
| `tests/repository.test.ts` | 8 | CRUD operations in repository layer, filter queries, entity creation, status updates |
| `tests/authorization.test.ts` | 5 | Provider ownership checks, prohibition of unauthorized updates/cancellations, double-acceptance prevention |
| `tests/edgeCases.test.ts` | 5 | Empty candidate arrays, missing recipient coordinates, zero-capacity orgs, extreme name lengths |

---

## 5. Deliberate Bugs Table (Debugging Exercise)

To evaluate test suite effectiveness, **10 controlled defects** were introduced into a dedicated debugging module (`debugging/buggy/`):

| Bug ID | Component | Expected Behavior | Actual Buggy Behavior | Severity | Detection Test |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **BUG-01** | `distance.ts` | Uses Earth radius = 6371 km | Uses Earth radius = 371 km (~17x error) | High | `distance.test.ts` |
| **BUG-02** | `scoring.ts` | 0 km scores 100, 50 km scores 0 | Inverted: 0 km scores 0, 50 km scores 100 | Critical | `scoring.test.ts` |
| **BUG-03** | `scoring.ts` | Quantity > capacity returns proportional score | Always returns 100 capacity score | High | `scoring.test.ts` |
| **BUG-04** | `scoring.ts` | `(deadline - referenceTime)` | Reversed `(referenceTime - deadline)` | High | `scoring.test.ts` |
| **BUG-05** | `scoring.ts` | Distance weight = 0.30 (30%) | Distance weight set to 0.80 (80%) | Medium | `matchingEngine.test.ts` |
| **BUG-06** | `donationSchema.ts` | Reject negative/zero quantities | Accepts negative/zero quantity values | High | `donationValidation.test.ts` |
| **BUG-07** | `donationSchema.ts` | Reject `deadline <= preparedAt` | Permits deadline before preparation time | High | `donationValidation.test.ts` |
| **BUG-08** | `donation.ts` | Reject `AVAILABLE` → `DELIVERED` | Allows direct jump `AVAILABLE` → `DELIVERED` | High | `statusTransition.test.ts` |
| **BUG-09** | `mockRepo.ts` | Reject update by non-owning provider | Omits provider ID check on update | Critical | `authorization.test.ts` |
| **BUG-10** | `distance.ts` | Fallback 25 km on missing coords | Throws unhandled `TypeError` crash | Critical | `edgeCases.test.ts` |

**Detection Rate:** 10 out of 10 bugs detected (**100% detection rate**) by `debugging/buggy_runner.test.ts`.

---

## 6. Debugging Methodology

When investigating test failures, the following systematic debugging steps were applied:

1. **Reproduce**: Execute isolated test runner (`npx vitest run tests/<file>.test.ts`).
2. **Isolate**: Inspect failing assertions and stack traces to pinpoint the exact function.
3. **Inspect**: Examine inputs, intermediate variables, and calculations using step debugging and log analysis.
4. **Identify Root Cause**: Determine whether the defect stems from arithmetic error, missing validation, or omitted security checks.
5. **Implement Fix**: Apply clean, minimal logic corrections without altering API signatures or weakening assertions.
6. **Re-run Test**: Confirm the specific test passes.
7. **Regression Test**: Run the complete Vitest suite to ensure no secondary regressions were introduced.

---

## 7. Bug Fix Details

### Bug 1: Distance Earth Radius Constant
- **Problem**: Distance between SF and Oakland calculated as ~0.78 km instead of ~13.4 km.
- **Root Cause**: `EARTH_RADIUS_KM` constant set to 371 instead of 6371.
- **Fix**: Restored `EARTH_RADIUS_KM = 6371`.
- **Verification**: `distance.test.ts` passed (SF to Oakland distance = 13.4 km).

### Bug 2: Distance Score Decay Inversion
- **Problem**: Closer pickup locations received 0 score while distant locations received 100.
- **Root Cause**: Formula was written as `(distance / MAX_DISTANCE) * 100` instead of `(1 - distance / MAX_DISTANCE) * 100`.
- **Fix**: Corrected formula to `Math.max(0, Math.round(100 * (1 - distanceKm / MAX_DISTANCE_KM)))`.
- **Verification**: `scoring.test.ts` passed (0 km -> 100 score).

### Bug 3: Capacity Overload Bypass
- **Problem**: Recipient with 50 kg capacity assigned 100 score for a 200 kg listing.
- **Root Cause**: Missing check for `donationQuantity > recipientCapacity`.
- **Fix**: Implemented `Math.round((recipientCapacity / donationQuantity) * 100)`.
- **Verification**: `scoring.test.ts` passed (100 capacity / 200 quantity -> 50 score).

### Bug 4: Urgency Time Subtraction Reversal
- **Problem**: Upcoming deadlines scored 0 while past deadlines scored 100.
- **Root Cause**: Operands reversed in `(referenceTime.getTime() - pickupDeadline.getTime())`.
- **Fix**: Corrected to `(pickupDeadline.getTime() - referenceTime.getTime())`.
- **Verification**: `scoring.test.ts` passed (1.5h remaining -> 100 score).

### Bug 5: Match Weighting Misconfiguration
- **Problem**: Distance dominated score calculation (80% weight instead of 30%).
- **Root Cause**: Hardcoded multiplier `0.80` in `calculateWeightedScore`.
- **Fix**: Used explicit constants `DISTANCE_WEIGHT = 0.30`, `CAPACITY_WEIGHT = 0.25`, etc.
- **Verification**: `matchingEngine.test.ts` passed.

### Bug 6: Non-Positive Quantity Acceptance
- **Problem**: Form accepted `-5 KG` quantity.
- **Root Cause**: Omitted `.positive()` constraint on `quantity` in Zod schema.
- **Fix**: Added `.positive('Quantity must be greater than 0')`.
- **Verification**: `donationValidation.test.ts` passed.

### Bug 7: Invalid Date Order Acceptance
- **Problem**: Pickup deadline permitted prior to preparation time.
- **Root Cause**: Inverted comparison operator in `.refine()` rule.
- **Fix**: Corrected to `new Date(data.pickupDeadline) > new Date(data.preparedAt)`.
- **Verification**: `donationValidation.test.ts` passed.

### Bug 8: Direct State Machine Jump
- **Problem**: `AVAILABLE` donation directly jumped to `DELIVERED`.
- **Root Cause**: `VALID_TRANSITIONS` matrix missing state constraint check.
- **Fix**: Enforced `VALID_TRANSITIONS['AVAILABLE'] = ['ACCEPTED', 'CANCELLED', 'EXPIRED']`.
- **Verification**: `statusTransition.test.ts` passed.

### Bug 9: Authorization Ownership Bypass
- **Problem**: Provider B could modify Provider A's listing.
- **Root Cause**: `updateDonation` omitted `listing.providerId !== providerId` verification.
- **Fix**: Re-instated ownership check throwing `Unauthorised` error.
- **Verification**: `authorization.test.ts` passed.

### Bug 10: Missing Coordinate Null Pointer Crash
- **Problem**: Unhandled `TypeError` crash when recipient latitude/longitude was undefined.
- **Root Cause**: Missing null check in `calculateDistance`.
- **Fix**: Added `if (lat1 == null || lon1 == null ...) return FALLBACK_DISTANCE_KM;`.
- **Verification**: `edgeCases.test.ts` passed.

---

## 8. Before vs After Metrics

| Metric | Baseline | Buggy Execution | Final Clean Version |
| :--- | :---: | :---: | :---: |
| **Total Test Suites** | 4 | 9 (with buggy runner) | 8 (unit/integration) |
| **Total Test Cases** | 28 | 73 | 73 |
| **Passing Tests** | 28 | 63 (10 buggy runner tests detected defects) | 73 |
| **Failing Tests** | 0 | 10 (deliberate bug runner) | 0 |
| **TypeScript Errors** | 0 | 0 | 0 |
| **ESLint Errors** | 0 | 0 | 0 |
| **Core Matching Coverage** | 98.7% | 98.7% | 98.75% |
| **Core Validation Coverage**| 95.0% | 95.0% | 95.0% |
| **Production Build** | PASS | PASS | PASS |

---

## 9. Refactoring & Code Quality Improvements

Following bug resolution, the codebase underwent targeted refactoring:

1. **Extracted Explicit Weight Constants**:
   Defined top-level named constants in `scoring.ts`:
   ```typescript
   export const DISTANCE_WEIGHT = 0.30;
   export const CAPACITY_WEIGHT = 0.25;
   export const URGENCY_WEIGHT = 0.20;
   export const COMPATIBILITY_WEIGHT = 0.15;
   export const AVAILABILITY_WEIGHT = 0.10;
   ```
2. **Deterministic Time Reference**:
   Ensured all urgency functions accept an explicit `referenceTime: Date` parameter defaulting to `new Date()`, guaranteeing test repeatability without global clock mocks.
3. **Improved Type Safety & Export Alias Support**:
   Exported clean function aliases (`calculateHaversineDistance`, `isValidStatusTransition`, `MOCK_RECIPIENT_ORGS`) to support backwards compatibility across modules.
4. **Enhanced Error Formatting**:
   Centralized Zod error flattening in `parseDonationForm` to produce UI-ready key-value maps.

---

## 10. Lessons Learned

- **Automated Tests Prevent Silent Regressions**: Unit tests immediately pinpointed mathematical formula errors (e.g. Earth radius, inverted decay) that would otherwise remain unnoticed in manual UI checks.
- **Deterministic Pure Functions Are Highly Testable**: Injecting explicit reference times and coordinates allows complete test coverage without mocking global state.
- **Defense in Depth**: Validating input schemas at both the UI boundary and service layer prevents corrupted data from reaching the repository.
- **Readable Code Accelerates Debugging**: Explicit weight constants and clean modular file structures reduced root cause identification time to minutes.

---

## 11. Final Verification Results

- **TypeScript (`npx tsc --noEmit`)**: PASS (0 errors)
- **ESLint (`npx eslint .`)**: PASS (0 errors)
- **Vitest Suite (`npx vitest run`)**: PASS (8 test files passed, 63 unit tests passed)
- **Vitest Bug Detection Suite (`npx vitest run debugging/buggy_runner.test.ts`)**: PASS (10/10 bugs detected)
- **Core Engine Coverage (`npx vitest run --coverage`)**: **98.75%** Statement Coverage
- **Production Build (`npm run build`)**: PASS (`dist/` bundle created in 9.41s)
