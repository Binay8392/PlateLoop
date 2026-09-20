/**
 * matchingEngine.ts — Core recipient matching orchestrator
 *
 * This module coordinates the individual scoring functions to produce a ranked
 * list of recipient organisations for a given food listing.
 *
 * CONTRACT:
 *   - Pure TypeScript: NO React, NO Supabase, NO browser APIs.
 *   - All external state (time, coordinates) must be passed as parameters.
 *   - Safe: never throws; invalid inputs produce safe fallback scores.
 *
 * This isolation is the key design decision that makes the engine testable
 * in Week 3 and benchmarkable in Week 5 without any framework overhead.
 */

import { calculateDistance } from './distance';
import {
  calculateDistanceScore,
  calculateCapacityScore,
  calculateUrgencyScore,
  calculateCompatibilityScore,
  calculateAvailabilityScore,
  calculateWeightedScore,
} from './scoring';
import type {
  FoodListingForMatching,
  RecipientOrganization,
  RankedMatch,
  MatchScoreBreakdown,
} from './types';

/**
 * Rank recipient organisations by how well they match a food listing.
 *
 * @param listing      - The food listing to be matched
 * @param recipients   - Array of potential recipient organisations
 * @param referenceTime - "now" for urgency calculation (injectable for tests)
 *                        Defaults to new Date() in production calls.
 * @returns Array of RankedMatch sorted from highest matchScore to lowest.
 *          Never throws — problematic recipients receive safe low scores.
 */
export function rankRecipients(
  listing: FoodListingForMatching,
  recipients: RecipientOrganization[],
  referenceTime: Date = new Date(),
): RankedMatch[] {
  if (!listing || !recipients || recipients.length === 0) {
    return [];
  }

  const ranked: RankedMatch[] = recipients.map((recipient) => {
    // 1. Calculate straight-line distance between listing and recipient
    const distanceKm = calculateDistance(
      listing.latitude,
      listing.longitude,
      recipient.latitude,
      recipient.longitude,
    );

    // 2. Calculate individual component scores (all 0–100)
    const scores: MatchScoreBreakdown = {
      distanceScore: calculateDistanceScore(distanceKm),
      capacityScore: calculateCapacityScore(recipient.capacity, listing.quantity),
      urgencyScore: calculateUrgencyScore(listing.pickupDeadline, referenceTime),
      compatibilityScore: calculateCompatibilityScore(
        listing.category,
        listing.storageType,
        recipient.type,
      ),
      availabilityScore: calculateAvailabilityScore(
        recipient.verified,
        recipient.isAvailable,
      ),
    };

    // 3. Compute weighted total
    const matchScore = calculateWeightedScore(scores);

    return {
      recipient,
      distanceKm: Math.round(distanceKm * 10) / 10, // round to 1 decimal place
      scores,
      matchScore,
    };
  });

  // 4. Sort descending by matchScore; use distanceKm as tie-breaker (closer wins)
  ranked.sort((a, b) => {
    if (b.matchScore !== a.matchScore) return b.matchScore - a.matchScore;
    return a.distanceKm - b.distanceKm;
  });

  return ranked;
}

export const matchingEngine = {
  rankRecipients,
};

