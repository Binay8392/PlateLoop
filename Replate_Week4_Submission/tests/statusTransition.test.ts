import { describe, it, expect } from 'vitest';
import { isValidTransition, VALID_TRANSITIONS } from '../src/features/donations/types/donation';
import type { DonationStatus } from '../src/features/donations/types/donation';

describe('Donation Lifecycle State Machine & Transition Rules', () => {
  describe('Valid Status Transitions', () => {
    it('allows AVAILABLE to ACCEPTED transition', () => {
      expect(isValidTransition('AVAILABLE', 'ACCEPTED')).toBe(true);
    });

    it('allows AVAILABLE to CANCELLED transition', () => {
      expect(isValidTransition('AVAILABLE', 'CANCELLED')).toBe(true);
    });

    it('allows AVAILABLE to EXPIRED transition', () => {
      expect(isValidTransition('AVAILABLE', 'EXPIRED')).toBe(true);
    });

    it('allows ACCEPTED to PICKUP_ASSIGNED transition', () => {
      expect(isValidTransition('ACCEPTED', 'PICKUP_ASSIGNED')).toBe(true);
    });

    it('allows ACCEPTED to CANCELLED transition', () => {
      expect(isValidTransition('ACCEPTED', 'CANCELLED')).toBe(true);
    });
  });

  describe('Invalid / Disallowed Status Transitions', () => {
    it('disallows AVAILABLE directly to DELIVERED transition', () => {
      expect(isValidTransition('AVAILABLE', 'DELIVERED')).toBe(false);
    });

    it('disallows DELIVERED to AVAILABLE backward transition', () => {
      expect(isValidTransition('DELIVERED', 'AVAILABLE')).toBe(false);
    });

    it('disallows DELIVERED to ACCEPTED backward transition', () => {
      expect(isValidTransition('DELIVERED', 'ACCEPTED')).toBe(false);
    });

    it('disallows CANCELLED to ACCEPTED transition', () => {
      expect(isValidTransition('CANCELLED', 'ACCEPTED')).toBe(false);
    });

    it('disallows EXPIRED to ACCEPTED transition', () => {
      expect(isValidTransition('EXPIRED', 'ACCEPTED')).toBe(false);
    });

    it('disallows CANCELLED to AVAILABLE transition', () => {
      expect(isValidTransition('CANCELLED', 'AVAILABLE')).toBe(false);
    });
  });

  describe('Transition Matrix Integrity', () => {
    it('defines valid transition target arrays for active states', () => {
      expect(VALID_TRANSITIONS['AVAILABLE']).toEqual(['ACCEPTED', 'CANCELLED', 'EXPIRED']);
      expect(VALID_TRANSITIONS['ACCEPTED']).toEqual(['PICKUP_ASSIGNED', 'CANCELLED']);
    });

    it('handles undefined or unrecognized status gracefully', () => {
      expect(isValidTransition('EXPIRED' as DonationStatus, 'DELIVERED')).toBe(false);
      expect(isValidTransition('CANCELLED' as DonationStatus, 'DELIVERED')).toBe(false);
    });
  });
});
