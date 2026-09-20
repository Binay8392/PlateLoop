/**
 * scoring.ts — Individual score calculators for the matching engine
 *
 * All functions are PURE: they accept inputs and return a number 0–100.
 * No side effects, no external calls, no React, no Supabase.
 *
 * WHY pure functions: Easy to unit-test (Week 3), easy to benchmark (Week 5),
 * and safe to call from any context (UI, worker, server, test).
 *
 * Each score is normalised to 0–100 and rounded to the nearest integer so
 * that the weighted sum also lands cleanly in 0–100.
 */

import type { FoodCategory, OrganizationType, StorageType } from './types';

export const DISTANCE_WEIGHT = 0.30;
export const CAPACITY_WEIGHT = 0.25;
export const URGENCY_WEIGHT = 0.20;
export const COMPATIBILITY_WEIGHT = 0.15;
export const AVAILABILITY_WEIGHT = 0.10;

export const SCORE_WEIGHTS = {
  distance: DISTANCE_WEIGHT,
  capacity: CAPACITY_WEIGHT,
  urgency:  URGENCY_WEIGHT,
  compatibility: COMPATIBILITY_WEIGHT,
  availability: AVAILABILITY_WEIGHT,
} as const;


// ─── 1. Distance Score ───────────────────────────────────────────────────────

/**
 * Maximum distance beyond which score = 0.
 * 50 km is a practical upper limit for food-donation pickup in urban/semi-urban
 * India. This constant is exported so tests can reference it explicitly.
 */
export const MAX_DISTANCE_KM = 50;

/**
 * Convert a distance in km to a score (0–100).
 *
 * Formula: score = max(0, 100 × (1 - distanceKm / MAX_DISTANCE_KM))
 *
 * Design decision: Linear decay from 100 at 0 km to 0 at 50 km.
 * A non-linear (e.g. exponential) decay could be introduced in Week 5
 * if testing reveals it better matches real-world preference.
 *
 * @param distanceKm - Distance in kilometres (≥ 0)
 * @returns Integer score 0–100
 */
export function calculateDistanceScore(distanceKm: number): number {
  if (!isFinite(distanceKm) || distanceKm < 0) return 0;
  return Math.max(0, Math.round(100 * (1 - distanceKm / MAX_DISTANCE_KM)));
}

// ─── 2. Capacity Score ───────────────────────────────────────────────────────

/**
 * Score how well a recipient's capacity matches the donation quantity.
 *
 * - If capacity >= quantity → score = 100 (recipient can handle the full load)
 * - If capacity < quantity  → proportional score (capacity / quantity × 100)
 * - Prevents negative scores (capacity could theoretically be 0)
 *
 * WHY proportional: A recipient with 60% capacity is still useful — they may
 * be able to partially fulfil or coordinate with another org. A hard 0 below
 * threshold would unfairly eliminate near-capable recipients.
 *
 * @param recipientCapacity - Maximum units the recipient can handle
 * @param donationQuantity  - Units being donated
 * @returns Integer score 0–100
 */
export function calculateCapacityScore(
  recipientCapacity: number,
  donationQuantity: number,
): number {
  if (!isFinite(recipientCapacity) || !isFinite(donationQuantity)) return 0;
  if (donationQuantity <= 0) return 100; // Edge case: zero-quantity listing treated as trivial
  if (recipientCapacity >= donationQuantity) return 100;
  return Math.max(0, Math.round((recipientCapacity / donationQuantity) * 100));
}

// ─── 3. Urgency Score ────────────────────────────────────────────────────────

/**
 * Urgency thresholds (hours until pickup deadline).
 *
 * WHY explicit steps rather than a continuous formula: Steps are easier to
 * explain to a non-technical evaluator ("< 2 h = very high urgency") and are
 * directly testable in Week 3.
 */
export const URGENCY_THRESHOLDS = {
  VERY_HIGH_HOURS: 2,   // score = 100
  HIGH_HOURS: 6,        // score = 85
  MODERATE_HOURS: 24,   // score = 60
  // > 24 h → score = 30
} as const;

/**
 * Calculate urgency score based on time remaining until pickup deadline.
 *
 * WHY referenceTime parameter: Injecting the reference time makes this
 * function fully deterministic in tests — Week 3 can pass fixed timestamps
 * without mocking global Date.
 *
 * @param pickupDeadline - When the donation must be picked up
 * @param referenceTime  - "now" (pass new Date() in production; fixed date in tests)
 * @returns Integer score 0–100
 */
export function calculateUrgencyScore(
  pickupDeadline: Date,
  referenceTime: Date,
): number {
  const hoursRemaining =
    (pickupDeadline.getTime() - referenceTime.getTime()) / (1000 * 60 * 60);

  if (hoursRemaining <= 0) return 0;   // Deadline has passed
  if (hoursRemaining <= URGENCY_THRESHOLDS.VERY_HIGH_HOURS) return 100; // < 2h
  if (hoursRemaining <= URGENCY_THRESHOLDS.HIGH_HOURS) return 85;       // 2–6h
  if (hoursRemaining <= URGENCY_THRESHOLDS.MODERATE_HOURS) return 60;   // 6–24h
  return 30; // > 24h — low urgency
}

// ─── 4. Compatibility Score ───────────────────────────────────────────────────

/**
 * Compatibility values between a food category and a recipient organisation type.
 *
 * FULLY_COMPATIBLE = 100, PARTIAL = 50, INCOMPATIBLE = 0.
 *
 * This matrix is kept as a plain constant so it can be read, extended and
 * tested without any runtime logic.  When new categories/org types are added
 * in Week 4, only this table needs updating.
 */
type CompatibilityLevel = 100 | 50 | 0;

const CATEGORY_ORG_COMPATIBILITY: Record<
  FoodCategory,
  Partial<Record<OrganizationType, CompatibilityLevel>>
> = {
  COOKED_MEAL: {
    SHELTER:   100,
    NGO:       100,
    FOOD_BANK: 50,   // Food banks prefer packaged; cooked meals need fast distribution
    CANTEEN:   100,
    OTHER:     50,
  },
  BAKED_GOODS: {
    SHELTER:   100,
    NGO:       100,
    FOOD_BANK: 100,
    CANTEEN:   100,
    OTHER:     100,
  },
  RAW_PRODUCE: {
    SHELTER:   50,
    NGO:       100,
    FOOD_BANK: 100,
    CANTEEN:   100,
    OTHER:     50,
  },
  DAIRY: {
    SHELTER:   100,
    NGO:       100,
    FOOD_BANK: 100,
    CANTEEN:   50,
    OTHER:     50,
  },
  PACKAGED_FOOD: {
    SHELTER:   100,
    NGO:       100,
    FOOD_BANK: 100,
    CANTEEN:   50,
    OTHER:     100,
  },
  BEVERAGES: {
    SHELTER:   100,
    NGO:       100,
    FOOD_BANK: 50,
    CANTEEN:   50,
    OTHER:     100,
  },
  MIXED: {
    SHELTER:   100,
    NGO:       100,
    FOOD_BANK: 50,
    CANTEEN:   50,
    OTHER:     50,
  },
  OTHER: {
    SHELTER:   50,
    NGO:       50,
    FOOD_BANK: 50,
    CANTEEN:   50,
    OTHER:     50,
  },
};

/**
 * Storage type compatibility: some storage types require facilities the
 * recipient may not have.
 *
 * AMBIENT food can go anywhere.
 * HOT_HOLD food must be collected quickly — only organisations that can
 * receive and serve immediately are fully compatible.
 * REFRIGERATED / FROZEN food requires cold-chain capability.
 *
 * For Week 2 we assume NGO/SHELTER/FOOD_BANK have ambient-only capability
 * unless later data says otherwise.
 */
const STORAGE_ORG_COMPATIBILITY: Record<
  StorageType,
  Partial<Record<OrganizationType, CompatibilityLevel>>
> = {
  AMBIENT:      {}, // All orgs default to 100 — no special facilities needed
  HOT_HOLD: {
    SHELTER:   100,
    NGO:       100,
    FOOD_BANK: 50,
    CANTEEN:   100,
    OTHER:     50,
  },
  REFRIGERATED: {
    SHELTER:   50,
    NGO:       50,
    FOOD_BANK: 100,
    CANTEEN:   100,
    OTHER:     50,
  },
  FROZEN: {
    SHELTER:   0,
    NGO:       50,
    FOOD_BANK: 100,
    CANTEEN:   100,
    OTHER:     0,
  },
};

/**
 * Calculate how well a food listing's category and storage type match a
 * recipient organisation's capabilities.
 *
 * Final score = average of category compatibility and storage compatibility.
 *
 * @param category     - Food category of the listing
 * @param storageType  - Storage requirement of the listing
 * @param orgType      - Recipient organisation type
 * @returns Integer score 0–100
 */
export function calculateCompatibilityScore(
  category: FoodCategory,
  storageType: StorageType,
  orgType: OrganizationType,
): number {
  // Look up category compatibility (default to 50 if not specified)
  const catScore: CompatibilityLevel =
    CATEGORY_ORG_COMPATIBILITY[category]?.[orgType] ?? 50;

  // Look up storage compatibility (default to 100 for AMBIENT where nothing is specified)
  const storageScore: CompatibilityLevel =
    STORAGE_ORG_COMPATIBILITY[storageType]?.[orgType] ?? 100;

  return Math.round((catScore + storageScore) / 2);
}

// ─── 5. Availability Score ────────────────────────────────────────────────────

/**
 * Calculate availability score for a recipient organisation.
 *
 * Week 2 implementation: Binary — verified active orgs score 100, others 0.
 *
 * WHY so simple: Real availability scheduling (operating hours, calendar
 * integration) is Week 4/5 scope. The function signature accepts `isAvailable`
 * as an explicit parameter so that Week 4 can pass real schedule data without
 * changing callers.
 *
 * @param verified    - Whether the organisation is verified by admin
 * @param isAvailable - Optional explicit availability flag (defaults to true)
 * @returns 100 if available, 0 otherwise
 */
export function calculateAvailabilityScore(
  verified: boolean,
  isAvailable?: boolean,
): number {
  // If isAvailable is explicitly false, score 0 regardless of verification
  if (isAvailable === false) return 0;
  // Verified organisations are assumed available unless stated otherwise
  return verified ? 100 : 50;
}

// ─── Weighted total ───────────────────────────────────────────────────────────

/**
 * Combine component scores into a single weighted match score.
 *
 * matchScore =
 *   distanceScore × 0.30
 *   + capacityScore × 0.25
 *   + urgencyScore × 0.20
 *   + compatibilityScore × 0.15
 *   + availabilityScore × 0.10
 *
 * Result is rounded to the nearest integer.
 *
 * WHY rounded: Displaying "92%" is clearer than "91.87%" for a donation
 * coordinator who needs to make a quick decision.
 */
export function calculateWeightedScore(scores: {
  distanceScore: number;
  capacityScore: number;
  urgencyScore: number;
  compatibilityScore: number;
  availabilityScore: number;
}): number {
  const raw =
    scores.distanceScore    * SCORE_WEIGHTS.distance +
    scores.capacityScore    * SCORE_WEIGHTS.capacity +
    scores.urgencyScore     * SCORE_WEIGHTS.urgency +
    scores.compatibilityScore * SCORE_WEIGHTS.compatibility +
    scores.availabilityScore  * SCORE_WEIGHTS.availability;

  return Math.round(raw);
}
