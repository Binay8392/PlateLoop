/**
 * types.ts — Matching engine type definitions
 *
 * These are pure TypeScript interfaces shared across the matching engine.
 * They have ZERO dependencies on React, Supabase, or any browser API.
 * This isolation is intentional: it allows the engine to be tested in
 * plain Node/Vitest without any framework overhead.
 */

// ─── Food Listing (input to matcher) ────────────────────────────────────────

export interface FoodListingForMatching {
  id: string;
  foodName: string;
  category: FoodCategory;
  quantity: number;   // in selected unit (e.g. 80 meals)
  unit: FoodUnit;
  preparedAt: Date;
  pickupDeadline: Date;
  storageType: StorageType;
  latitude?: number;
  longitude?: number;
}

// ─── Recipient Organization (input to matcher) ───────────────────────────────

export interface RecipientOrganization {
  id: string;
  name: string;
  type: OrganizationType;
  latitude?: number;
  longitude?: number;
  capacity: number;   // max meals/units they can receive
  verified: boolean;
  isAvailable?: boolean; // optional: defaults to true if verified & active
}

// ─── Individual Score Breakdown ───────────────────────────────────────────────

export interface MatchScoreBreakdown {
  /** Distance score (0–100). 0 km → 100, 50 km → 0. Weight: 30% */
  distanceScore: number;
  /** Capacity score (0–100). Capacity >= quantity → 100. Weight: 25% */
  capacityScore: number;
  /** Urgency score (0–100). Closer deadline → higher score. Weight: 20% */
  urgencyScore: number;
  /** Food compatibility score (0–100). Category/storage match. Weight: 15% */
  compatibilityScore: number;
  /** Availability score (0–100). Active & verified → 100. Weight: 10% */
  availabilityScore: number;
}

// ─── Ranked Match Output ──────────────────────────────────────────────────────

export interface RankedMatch {
  recipient: RecipientOrganization;
  distanceKm: number;
  scores: MatchScoreBreakdown;
  /** Final weighted match score (0–100), rounded to nearest integer */
  matchScore: number;
}

// ─── Enums / Controlled Vocabularies ─────────────────────────────────────────

export type FoodCategory =
  | 'COOKED_MEAL'
  | 'BAKED_GOODS'
  | 'RAW_PRODUCE'
  | 'DAIRY'
  | 'PACKAGED_FOOD'
  | 'BEVERAGES'
  | 'MIXED'
  | 'OTHER';

export type FoodUnit = 'MEALS' | 'KG' | 'LITRES' | 'SERVINGS' | 'BOXES' | 'PACKETS';

export type StorageType = 'AMBIENT' | 'REFRIGERATED' | 'FROZEN' | 'HOT_HOLD';

export type OrganizationType =
  | 'SHELTER'
  | 'NGO'
  | 'FOOD_BANK'
  | 'CANTEEN'
  | 'RESTAURANT'
  | 'HOTEL'
  | 'BAKERY'
  | 'OTHER';

export type DonationStatus =
  | 'AVAILABLE'
  | 'ACCEPTED'
  | 'PICKUP_ASSIGNED'
  | 'COLLECTED'
  | 'DELIVERED'
  | 'EXPIRED'
  | 'CANCELLED';

export type UserRole = 'PROVIDER' | 'RECIPIENT' | 'ADMIN';
