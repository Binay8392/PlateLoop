import { describe, it, expect } from 'vitest';
import { matchingEngine, rankRecipients } from '../src/features/matching/matchingEngine';
import type { FoodListingForMatching, RecipientOrganization } from '../src/features/matching/types';

const sampleListing: FoodListingForMatching = {
  id: 'listing-test-1',
  foodName: 'Fresh Boxed Lunches',
  category: 'COOKED_MEAL',
  quantity: 50,
  unit: 'MEALS',
  preparedAt: new Date('2026-09-09T08:00:00Z'),
  pickupDeadline: new Date('2026-09-09T14:00:00Z'),
  storageType: 'HOT_HOLD',
  latitude: 37.7749,
  longitude: -122.4194,
};

const candidateRecipients: RecipientOrganization[] = [
  {
    id: 'org-1',
    name: 'San Francisco Community Shelter',
    type: 'SHELTER',
    latitude: 37.7833,
    longitude: -122.4167,
    capacity: 100,
    verified: true,
    isAvailable: true,
  },
  {
    id: 'org-2',
    name: 'Oakland Food Bank',
    type: 'FOOD_BANK',
    latitude: 37.8044,
    longitude: -122.2712,
    capacity: 200,
    verified: true,
    isAvailable: true,
  },
  {
    id: 'org-3',
    name: 'Distant Relief Canteen',
    type: 'CANTEEN',
    latitude: 37.3382,
    longitude: -121.8863, // San Jose ~70km away
    capacity: 30,
    verified: false,
    isAvailable: true,
  },
];

describe('MatchingEngine Orchestrator', () => {
  it('returns empty array when candidate list is empty', () => {
    const results = rankRecipients(sampleListing, []);
    expect(results).toEqual([]);
  });

  it('ranks recipients in descending order of matchScore', () => {
    const results = rankRecipients(sampleListing, candidateRecipients);
    expect(results.length).toBe(3);

    for (let i = 0; i < results.length - 1; i++) {
      expect(results[i].matchScore).toBeGreaterThanOrEqual(results[i + 1].matchScore);
    }
  });

  it('populates distanceKm and score breakdown for every ranked match', () => {
    const results = rankRecipients(sampleListing, candidateRecipients);
    const topMatch = results[0];

    expect(topMatch).toHaveProperty('distanceKm');
    expect(topMatch).toHaveProperty('matchScore');
    expect(topMatch.scores).toHaveProperty('distanceScore');
    expect(topMatch.scores).toHaveProperty('capacityScore');
    expect(topMatch.scores).toHaveProperty('urgencyScore');
    expect(topMatch.scores).toHaveProperty('compatibilityScore');
    expect(topMatch.scores).toHaveProperty('availabilityScore');
  });

  it('gives highest score to closest verified shelter with sufficient capacity', () => {
    const results = rankRecipients(sampleListing, candidateRecipients);
    expect(results[0].recipient.id).toBe('org-1'); // SF Community Shelter is closest (~1km)
    expect(results[0].matchScore).toBeGreaterThan(75);
  });
});

