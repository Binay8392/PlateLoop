import { describe, it, expect, beforeEach } from 'vitest';
import { MockDonationRepository, resetMockStore } from '../src/repositories/mockDonationRepository';
import { DonationService } from '../src/features/donations/services/donationService';
import type { CreateDonationInput } from '../src/features/donations/types/donation';

describe('Repository & DonationService Integration Tests', () => {
  let repository: MockDonationRepository;
  let service: DonationService;

  beforeEach(() => {
    resetMockStore();
    repository = new MockDonationRepository();
    service = new DonationService(repository);
  });

  it('retrieves all initial seed donations', async () => {
    const list = await service.getDonations();
    expect(list.length).toBeGreaterThan(0);
  });

  it('filters donations by provider ID', async () => {
    const list = await service.getMyDonations('user-provider-1');
    expect(list.length).toBeGreaterThan(0);
    list.forEach((item) => {
      expect(item.providerId).toBe('user-provider-1');
    });
  });

  it('filters available donations', async () => {
    const available = await service.getAvailableDonations();
    available.forEach((item) => {
      expect(item.status).toBe('AVAILABLE');
    });
  });

  it('creates a new donation and persists it to repository', async () => {
    const now = new Date();
    const prep = now.toISOString();
    const deadline = new Date(now.getTime() + 4 * 3600 * 1000).toISOString();

    const input = {
      foodName: 'Fresh Fruit Salad',
      category: 'RAW_PRODUCE' as const,
      quantity: 25,
      unit: 'KG' as const,
      preparedAt: prep,
      pickupDeadline: deadline,
      storageType: 'REFRIGERATED' as const,
      address: '789 Market Street, SF',
    };

    const created = await service.createDonation('user-provider-1', input);
    expect(created.id).toBeDefined();
    expect(created.foodName).toBe('Fresh Fruit Salad');
    expect(created.status).toBe('AVAILABLE');

    const fetched = await service.getDonationById(created.id);
    expect(fetched).not.toBeNull();
    expect(fetched?.foodName).toBe('Fresh Fruit Salad');
  });

  it('updates an existing donation', async () => {
    const created = await service.createDonation('user-provider-1', {
      foodName: 'Initial Meal',
      category: 'COOKED_MEAL',
      quantity: 10,
      unit: 'MEALS',
      preparedAt: new Date().toISOString(),
      pickupDeadline: new Date(Date.now() + 3600000).toISOString(),
      storageType: 'HOT_HOLD',
    });

    const updated = await service.updateDonation(created.id, 'user-provider-1', {
      foodName: 'Updated Meal Name',
      quantity: 20,
    });

    expect(updated.foodName).toBe('Updated Meal Name');
    expect(updated.quantity).toBe(20);
  });

  it('cancels an available donation', async () => {
    const created = await service.createDonation('user-provider-1', {
      foodName: 'Canceled Meal Item',
      category: 'COOKED_MEAL',
      quantity: 10,
      unit: 'MEALS',
      preparedAt: new Date().toISOString(),
      pickupDeadline: new Date(Date.now() + 3600000).toISOString(),
      storageType: 'HOT_HOLD',
    });

    const canceled = await service.cancelDonation(created.id, 'user-provider-1');
    expect(canceled.status).toBe('CANCELLED');
  });

  it('accepts an available donation as recipient organisation', async () => {
    const created = await service.createDonation('user-provider-1', {
      foodName: 'Acceptable Meal',
      category: 'COOKED_MEAL',
      quantity: 10,
      unit: 'MEALS',
      preparedAt: new Date().toISOString(),
      pickupDeadline: new Date(Date.now() + 3600000).toISOString(),
      storageType: 'HOT_HOLD',
    });

    const accepted = await service.acceptDonation(created.id, 'org-hope-kitchen');
    expect(accepted.status).toBe('ACCEPTED');
  });

  it('returns null when querying nonexistent donation ID', async () => {
    const result = await service.getDonationById('nonexistent-id-999');
    expect(result).toBeNull();
  });
});
