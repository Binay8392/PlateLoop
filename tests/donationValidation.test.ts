import { describe, it, expect } from 'vitest';
import { donationSchema, parseDonationForm } from '../src/features/donations/validation/donationSchema';
import { isValidTransition } from '../src/features/donations/types/donation';

describe('Donation Validation & State Machine', () => {
  describe('Zod Form Validation (parseDonationForm)', () => {
    it('successfully parses valid food listing input', () => {
      const now = new Date();
      const prepTime = now.toISOString();
      const futureDeadline = new Date(now.getTime() + 6 * 60 * 60 * 1000).toISOString();

      const rawInput = {
        foodName: 'Fresh Bread Loaves',
        category: 'BAKED_GOODS',
        quantity: 15,
        unit: 'KG',
        preparedAt: prepTime,
        pickupDeadline: futureDeadline,
        storageType: 'AMBIENT',
        address: '456 Bakery Row, San Francisco, CA',
      };

      const result = parseDonationForm(rawInput);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.foodName).toBe('Fresh Bread Loaves');
        expect(result.data.quantity).toBe(15);
      }
    });

    it('returns field errors when pickup deadline is before preparation time', () => {
      const now = new Date();
      const prepTime = now.toISOString();
      const pastDeadline = new Date(now.getTime() - 2 * 60 * 60 * 1000).toISOString();

      const rawInput = {
        foodName: 'Expired Milk Boxes',
        category: 'DAIRY',
        quantity: 10,
        unit: 'LITRES',
        preparedAt: prepTime,
        pickupDeadline: pastDeadline,
        storageType: 'REFRIGERATED',
      };

      const result = parseDonationForm(rawInput);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.errors).toHaveProperty('pickupDeadline');
      }
    });

    it('returns error when foodName is shorter than 2 characters', () => {
      const now = new Date();
      const result = parseDonationForm({
        foodName: 'A',
        category: 'COOKED_MEAL',
        quantity: 5,
        unit: 'KG',
        preparedAt: now.toISOString(),
        pickupDeadline: new Date(now.getTime() + 3600000).toISOString(),
        storageType: 'HOT_HOLD',
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.errors).toHaveProperty('foodName');
      }
    });
  });

  describe('Status Transition Validation (isValidTransition)', () => {
    it('allows valid forward status transitions from AVAILABLE', () => {
      expect(isValidTransition('AVAILABLE', 'ACCEPTED')).toBe(true);
      expect(isValidTransition('AVAILABLE', 'CANCELLED')).toBe(true);
      expect(isValidTransition('AVAILABLE', 'EXPIRED')).toBe(true);
    });

    it('allows transition from ACCEPTED to PICKUP_ASSIGNED or CANCELLED', () => {
      expect(isValidTransition('ACCEPTED', 'PICKUP_ASSIGNED')).toBe(true);
      expect(isValidTransition('ACCEPTED', 'CANCELLED')).toBe(true);
    });

    it('disallows invalid backwards or direct jump transitions', () => {
      expect(isValidTransition('AVAILABLE', 'DELIVERED')).toBe(false);
      expect(isValidTransition('EXPIRED', 'ACCEPTED')).toBe(false);
    });
  });
});
