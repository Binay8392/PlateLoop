import { describe, it, expect } from 'vitest';
import { parseDonationForm } from '../src/features/donations/validation/donationSchema';
import { rankRecipients } from '../src/features/matching/matchingEngine';
import type { FoodListingForMatching, RecipientOrganization } from '../src/features/matching/types';

describe('Edge Case & Robustness Testing', () => {
  it('handles empty recipient organization candidate list cleanly', () => {
    const listing: FoodListingForMatching = {
      id: 'listing-edge-1',
      foodName: 'Edge Case Meal',
      category: 'COOKED_MEAL',
      quantity: 50,
      unit: 'MEALS',
      preparedAt: new Date(),
      pickupDeadline: new Date(Date.now() + 3600000),
      storageType: 'HOT_HOLD',
    };

    const matches = rankRecipients(listing, []);
    expect(matches).toEqual([]);
  });

  it('handles candidate recipient with missing optional coordinates gracefully', () => {
    const listing: FoodListingForMatching = {
      id: 'listing-edge-2',
      foodName: 'Edge Case Meal',
      category: 'COOKED_MEAL',
      quantity: 50,
      unit: 'MEALS',
      preparedAt: new Date(),
      pickupDeadline: new Date(Date.now() + 3600000),
      storageType: 'HOT_HOLD',
      latitude: 37.7749,
      longitude: -122.4194,
    };

    const recipientWithoutCoords: RecipientOrganization = {
      id: 'org-no-coords',
      name: 'No Coordinates Org',
      type: 'SHELTER',
      capacity: 100,
      verified: true,
    };

    const matches = rankRecipients(listing, [recipientWithoutCoords]);
    expect(matches.length).toBe(1);
    expect(matches[0].distanceKm).toBe(25); // Fallback distance
    expect(matches[0].scores.distanceScore).toBe(50); // Fallback score
  });

  it('handles extremely long food names (up to 100 chars)', () => {
    const longName = 'A'.repeat(100);
    const result = parseDonationForm({
      foodName: longName,
      category: 'COOKED_MEAL',
      quantity: 10,
      unit: 'MEALS',
      preparedAt: new Date().toISOString(),
      pickupDeadline: new Date(Date.now() + 3600000).toISOString(),
      storageType: 'HOT_HOLD',
    });

    expect(result.success).toBe(true);
  });

  it('rejects food names exceeding maximum length (>100 chars)', () => {
    const tooLongName = 'A'.repeat(101);
    const result = parseDonationForm({
      foodName: tooLongName,
      category: 'COOKED_MEAL',
      quantity: 10,
      unit: 'MEALS',
      preparedAt: new Date().toISOString(),
      pickupDeadline: new Date(Date.now() + 3600000).toISOString(),
      storageType: 'HOT_HOLD',
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errors).toHaveProperty('foodName');
    }
  });

  it('handles recipient with zero capacity without crashing or returning negative score', () => {
    const listing: FoodListingForMatching = {
      id: 'listing-edge-3',
      foodName: 'Test Meal',
      category: 'COOKED_MEAL',
      quantity: 50,
      unit: 'MEALS',
      preparedAt: new Date(),
      pickupDeadline: new Date(Date.now() + 3600000),
      storageType: 'HOT_HOLD',
    };

    const zeroCapacityOrg: RecipientOrganization = {
      id: 'org-zero-cap',
      name: 'Zero Capacity Org',
      type: 'SHELTER',
      capacity: 0,
      verified: true,
    };

    const matches = rankRecipients(listing, [zeroCapacityOrg]);
    expect(matches.length).toBe(1);
    expect(matches[0].scores.capacityScore).toBe(0);
    expect(matches[0].matchScore).toBeGreaterThanOrEqual(0);
  });
});
