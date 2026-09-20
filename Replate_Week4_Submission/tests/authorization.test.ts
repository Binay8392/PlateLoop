import { describe, it, expect, beforeEach } from 'vitest';
import { MockDonationRepository, resetMockStore } from '../src/repositories/mockDonationRepository';
import { DonationService } from '../src/features/donations/services/donationService';

describe('Authorization & Business Rule Enforcement', () => {
  let repository: MockDonationRepository;
  let service: DonationService;

  beforeEach(() => {
    resetMockStore();
    repository = new MockDonationRepository();
    service = new DonationService(repository);
  });

  it('allows owning provider to update their own donation listing', async () => {
    const created = await service.createDonation('user-provider-1', {
      foodName: 'Provider 1 Meal',
      category: 'COOKED_MEAL',
      quantity: 15,
      unit: 'MEALS',
      preparedAt: new Date().toISOString(),
      pickupDeadline: new Date(Date.now() + 3600000).toISOString(),
      storageType: 'HOT_HOLD',
    });

    const updated = await service.updateDonation(created.id, 'user-provider-1', {
      foodName: 'Updated Provider 1 Meal',
    });

    expect(updated.foodName).toBe('Updated Provider 1 Meal');
  });

  it('prevents non-owning provider from updating another provider donation listing', async () => {
    const created = await service.createDonation('user-provider-1', {
      foodName: 'Provider 1 Protected Item',
      category: 'COOKED_MEAL',
      quantity: 15,
      unit: 'MEALS',
      preparedAt: new Date().toISOString(),
      pickupDeadline: new Date(Date.now() + 3600000).toISOString(),
      storageType: 'HOT_HOLD',
    });

    await expect(
      service.updateDonation(created.id, 'user-provider-2', { foodName: 'Hacked Name' }),
    ).rejects.toThrow(/Unauthorised/i);
  });

  it('prevents non-owning provider from cancelling another provider donation listing', async () => {
    const created = await service.createDonation('user-provider-1', {
      foodName: 'Provider 1 Protected Item',
      category: 'COOKED_MEAL',
      quantity: 15,
      unit: 'MEALS',
      preparedAt: new Date().toISOString(),
      pickupDeadline: new Date(Date.now() + 3600000).toISOString(),
      storageType: 'HOT_HOLD',
    });

    await expect(
      service.cancelDonation(created.id, 'user-provider-2'),
    ).rejects.toThrow(/Unauthorised/i);
  });

  it('prevents accepting a donation that is already ACCEPTED or CANCELLED', async () => {
    const created = await service.createDonation('user-provider-1', {
      foodName: 'Single Acceptance Item',
      category: 'COOKED_MEAL',
      quantity: 10,
      unit: 'MEALS',
      preparedAt: new Date().toISOString(),
      pickupDeadline: new Date(Date.now() + 3600000).toISOString(),
      storageType: 'HOT_HOLD',
    });

    // First acceptance succeeds
    await service.acceptDonation(created.id, 'org-hope-kitchen');

    // Second acceptance attempt fails with transition error
    await expect(
      service.acceptDonation(created.id, 'org-green-shelter'),
    ).rejects.toThrow(/Cannot accept/i);
  });

  it('prevents accepting a cancelled donation', async () => {
    const created = await service.createDonation('user-provider-1', {
      foodName: 'Cancelled Item',
      category: 'COOKED_MEAL',
      quantity: 10,
      unit: 'MEALS',
      preparedAt: new Date().toISOString(),
      pickupDeadline: new Date(Date.now() + 3600000).toISOString(),
      storageType: 'HOT_HOLD',
    });

    await service.cancelDonation(created.id, 'user-provider-1');

    await expect(
      service.acceptDonation(created.id, 'org-hope-kitchen'),
    ).rejects.toThrow(/Cannot accept/i);
  });
});
