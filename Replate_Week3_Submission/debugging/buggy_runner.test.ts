import { describe, it, expect } from 'vitest';
import { haversineDistanceBuggy, calculateDistanceBuggy } from './buggy/distance.buggy';
import {
  calculateDistanceScoreBuggy,
  calculateCapacityScoreBuggy,
  calculateUrgencyScoreBuggy,
  calculateWeightedScoreBuggy,
} from './buggy/scoring.buggy';
import { parseDonationFormBuggy } from './buggy/donationSchema.buggy';
import { isValidTransitionBuggy } from './buggy/statusTransition.buggy';
import { updateDonationBuggy } from './buggy/repository.buggy';

describe('Controlled Bug Detection Suite (Week 3 Debugging Exercise)', () => {
  it('detects Bug 1: Incorrect Earth radius in distance calculation', () => {
    // SF to Oakland is ~13.4 km. Buggy version uses 371 km radius giving ~0.78 km!
    const dist = haversineDistanceBuggy(37.7749, -122.4194, 37.8044, -122.2712);
    expect(() => {
      expect(dist).toBeGreaterThan(12.5);
    }).toThrow(); // Test fails on buggy code as expected!
  });

  it('detects Bug 2: Inverted distance score decay', () => {
    // 0 km should score 100. Buggy version scores 0!
    const score = calculateDistanceScoreBuggy(0);
    expect(() => {
      expect(score).toBe(100);
    }).toThrow(); // Test fails on buggy code as expected!
  });

  it('detects Bug 3: Capacity score returns 100 when capacity < quantity', () => {
    // 200 quantity vs 100 capacity should score 50. Buggy version returns 100!
    const score = calculateCapacityScoreBuggy(100, 200);
    expect(() => {
      expect(score).toBe(50);
    }).toThrow(); // Test fails on buggy code as expected!
  });

  it('detects Bug 4: Urgency score time subtraction reversed', () => {
    const referenceTime = new Date('2026-09-09T10:00:00Z');
    const pickupDeadline = new Date('2026-09-09T11:30:00Z'); // 1.5h remaining -> should score 100
    const score = calculateUrgencyScoreBuggy(pickupDeadline, referenceTime);
    expect(() => {
      expect(score).toBe(100);
    }).toThrow(); // Test fails on buggy code as expected!
  });

  it('detects Bug 5: Incorrect match weighting sum calculation', () => {
    const scores = {
      distanceScore: 100,
      capacityScore: 0,
      urgencyScore: 0,
      compatibilityScore: 0,
      availabilityScore: 0,
    };
    // Expected distance weight 30% -> score 30. Buggy version uses 80% -> score 80!
    const total = calculateWeightedScoreBuggy(scores);
    expect(() => {
      expect(total).toBe(30);
    }).toThrow(); // Test fails on buggy code as expected!
  });

  it('detects Bug 6: Quantity validation accepts zero or negative quantity', () => {
    const result = parseDonationFormBuggy({
      foodName: 'Bread',
      category: 'BAKERY',
      quantity: -5, // Negative quantity
      unit: 'KG',
      preparedAt: '2026-09-09T10:00:00Z',
      pickupDeadline: '2026-09-09T12:00:00Z',
      storageType: 'AMBIENT',
    });
    expect(() => {
      expect(result.success).toBe(false);
    }).toThrow(); // Test fails on buggy code as expected!
  });

  it('detects Bug 7: Date validation allows pickup deadline before prepared time', () => {
    const result = parseDonationFormBuggy({
      foodName: 'Bread',
      category: 'BAKERY',
      quantity: 10,
      unit: 'KG',
      preparedAt: '2026-09-09T12:00:00Z',
      pickupDeadline: '2026-09-09T10:00:00Z', // Pickup before prepared time!
      storageType: 'AMBIENT',
    });
    expect(() => {
      expect(result.success).toBe(false);
    }).toThrow(); // Test fails on buggy code as expected!
  });

  it('detects Bug 8: State machine allows AVAILABLE to DELIVERED direct jump', () => {
    const isValid = isValidTransitionBuggy('AVAILABLE', 'DELIVERED');
    expect(() => {
      expect(isValid).toBe(false);
    }).toThrow(); // Test fails on buggy code as expected!
  });

  it('detects Bug 9: Authorization check omitted when updating donation listing', async () => {
    const result = await updateDonationBuggy('listing-owner-1', 'user-provider-2', {
      foodName: 'Unauthorized Modify',
    });
    expect(() => {
      expect(result.foodName).not.toBe('Unauthorized Modify');
    }).toThrow(); // Test fails on buggy code as expected!
  });

  it('detects Bug 10: Missing coordinates throws unhandled TypeError crash', () => {
    expect(() => {
      calculateDistanceBuggy(null, null, 37.8, -122.2);
    }).toThrow(TypeError); // Unhandled exception detected!
  });
});
