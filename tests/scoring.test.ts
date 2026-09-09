import { describe, it, expect } from 'vitest';
import {
  calculateDistanceScore,
  calculateCapacityScore,
  calculateUrgencyScore,
  calculateCompatibilityScore,
  calculateAvailabilityScore,
  calculateWeightedScore,
  MAX_DISTANCE_KM,
} from '../src/features/matching/scoring';

describe('Scoring Functions (0-100 scale)', () => {
  describe('calculateDistanceScore', () => {
    it('returns 100 for 0 km distance', () => {
      expect(calculateDistanceScore(0)).toBe(100);
    });

    it('returns 0 for distance equal to or greater than MAX_DISTANCE_KM (50 km)', () => {
      expect(calculateDistanceScore(50)).toBe(0);
      expect(calculateDistanceScore(60)).toBe(0);
    });

    it('decays linearly between 0 and 50 km (25 km -> 50 score)', () => {
      expect(calculateDistanceScore(25)).toBe(50);
    });
  });

  describe('calculateCapacityScore', () => {
    it('returns 100 when recipient capacity is >= donation quantity', () => {
      expect(calculateCapacityScore(100, 50)).toBe(100);
      expect(calculateCapacityScore(100, 100)).toBe(100);
    });

    it('decays proportionally when recipient capacity is less than donation quantity', () => {
      expect(calculateCapacityScore(100, 200)).toBe(50);
    });

    it('handles 0 or negative quantities gracefully', () => {
      expect(calculateCapacityScore(100, 0)).toBe(100);
    });
  });

  describe('calculateUrgencyScore', () => {
    it('returns high urgency score (100) for listings expiring within 2 hours', () => {
      const referenceTime = new Date('2026-09-09T10:00:00Z');
      const pickupDeadline = new Date('2026-09-09T11:30:00Z'); // 1.5 hours remaining

      const score = calculateUrgencyScore(pickupDeadline, referenceTime);
      expect(score).toBe(100);
    });

    it('returns moderate urgency score (60) for listings expiring in 12 hours', () => {
      const referenceTime = new Date('2026-09-09T10:00:00Z');
      const pickupDeadline = new Date('2026-09-09T22:00:00Z'); // 12 hours remaining

      const score = calculateUrgencyScore(pickupDeadline, referenceTime);
      expect(score).toBe(60);
    });

    it('returns 0 if deadline has already passed', () => {
      const referenceTime = new Date('2026-09-09T10:00:00Z');
      const pickupDeadline = new Date('2026-09-09T09:00:00Z'); // Past deadline

      const score = calculateUrgencyScore(pickupDeadline, referenceTime);
      expect(score).toBe(0);
    });
  });

  describe('calculateCompatibilityScore', () => {
    it('returns high compatibility score for matching category and storage type', () => {
      expect(calculateCompatibilityScore('COOKED_MEAL', 'HOT_HOLD', 'SHELTER')).toBe(100);
    });

    it('returns lower score for incompatible frozen storage with shelter lacking freezer', () => {
      expect(calculateCompatibilityScore('COOKED_MEAL', 'FROZEN', 'SHELTER')).toBe(50);
    });
  });

  describe('calculateAvailabilityScore', () => {
    it('returns 100 for verified active organizations', () => {
      expect(calculateAvailabilityScore(true, true)).toBe(100);
    });

    it('returns 0 when org is explicitly marked unavailable', () => {
      expect(calculateAvailabilityScore(true, false)).toBe(0);
    });
  });

  describe('calculateWeightedScore', () => {
    it('accurately calculates overall score based on weights', () => {
      const scores = {
        distanceScore: 100,      // 100 * 0.30 = 30
        capacityScore: 100,      // 100 * 0.25 = 25
        urgencyScore: 100,       // 100 * 0.20 = 20
        compatibilityScore: 100, // 100 * 0.15 = 15
        availabilityScore: 100,  // 100 * 0.10 = 10
      };
      expect(calculateWeightedScore(scores)).toBe(100);
    });
  });
});
