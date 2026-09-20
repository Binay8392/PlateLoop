/**
 * donation.ts — Domain types for the donations feature
 *
 * These types are used across the entire application (UI, services,
 * repositories). They extend the matching-engine types where needed but also
 * include database-facing fields like provider_id and timestamps.
 */

import type {
  FoodCategory,
  FoodUnit,
  StorageType,
  DonationStatus,
  UserRole,
  OrganizationType,
} from '../../matching/types';

// Re-export shared enums so UI components only need to import from one place
export type { FoodCategory, FoodUnit, StorageType, DonationStatus, UserRole, OrganizationType };

// ─── Organisation ─────────────────────────────────────────────────────────────

export interface Organisation {
  id: string;
  name: string;
  type: OrganizationType;
  address?: string;
  latitude?: number;
  longitude?: number;
  capacity: number;
  verified: boolean;
  createdAt: string; // ISO string from DB
}

// ─── User / Profile ───────────────────────────────────────────────────────────

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  organisationId?: string;
  organisation?: Organisation;
  createdAt: string;
}

// ─── Food Listing ─────────────────────────────────────────────────────────────

export interface FoodListing {
  id: string;
  providerId: string;
  providerName?: string;         // denormalised for display
  providerOrganisation?: string; // denormalised for display
  foodName: string;
  category: FoodCategory;
  quantity: number;
  unit: FoodUnit;
  preparedAt: string;       // ISO string
  pickupDeadline: string;   // ISO string
  storageType: StorageType;
  latitude?: number;
  longitude?: number;
  address?: string;
  status: DonationStatus;
  createdAt: string;
  updatedAt: string;
}

// ─── Input for creating a new donation ────────────────────────────────────────

export interface CreateDonationInput {
  foodName: string;
  category: FoodCategory;
  quantity: number;
  unit: FoodUnit;
  preparedAt: string;     // ISO datetime string
  pickupDeadline: string; // ISO datetime string
  storageType: StorageType;
  latitude?: number;
  longitude?: number;
  address?: string;
}

// ─── Input for updating an existing donation ──────────────────────────────────

export type UpdateDonationInput = Partial<CreateDonationInput>;

// ─── Filter for listing queries ───────────────────────────────────────────────

export interface ListingFilter {
  status?: DonationStatus | DonationStatus[];
  category?: FoodCategory;
  providerId?: string;
  minQuantity?: number;
  maxQuantity?: number;
  // Location-based filtering can be added in Week 5
}

// ─── Donation Match record (stored result) ────────────────────────────────────

export interface DonationMatch {
  id: string;
  foodListingId: string;
  recipientOrganisationId: string;
  recipientOrganisation?: Organisation;
  distanceKm?: number;
  capacityScore?: number;
  urgencyScore?: number;
  compatibilityScore?: number;
  availabilityScore?: number;
  matchScore: number;
  createdAt: string;
}

// ─── Status transition helper ─────────────────────────────────────────────────

/**
 * Valid transitions for Week 2.
 * Only transitions that are fully implemented are listed here.
 * The other status values (PICKUP_ASSIGNED, COLLECTED, DELIVERED) are defined
 * in the DB but their transitions are intentionally left for later weeks.
 */
export const VALID_TRANSITIONS: Partial<Record<DonationStatus, DonationStatus[]>> = {
  AVAILABLE: ['ACCEPTED', 'CANCELLED', 'EXPIRED'],
  ACCEPTED:  ['PICKUP_ASSIGNED', 'CANCELLED'], // Week 3+ will implement PICKUP_ASSIGNED
};

/**
 * Check whether a status transition is valid.
 *
 * @param from - Current status
 * @param to   - Desired next status
 * @returns true if the transition is permitted in the current week's implementation
 */
export function isValidTransition(from: DonationStatus, to: DonationStatus): boolean {
  const allowed = VALID_TRANSITIONS[from];
  return allowed ? allowed.includes(to) : false;
}

export const isValidStatusTransition = isValidTransition;

