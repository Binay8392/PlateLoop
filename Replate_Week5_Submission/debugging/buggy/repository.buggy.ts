/**
 * BUGGY VERSION — repository.buggy.ts
 * DELIBERATE DEFECT:
 *   - Bug 9: Omits provider ownership check when updating donation listings
 */

import type { FoodListing } from '../../src/features/donations/types/donation';

const _mockStore: FoodListing[] = [
  {
    id: 'listing-owner-1',
    providerId: 'user-provider-1',
    foodName: 'Protected Owner Meal',
    category: 'COOKED_MEAL',
    quantity: 10,
    unit: 'MEALS',
    preparedAt: new Date().toISOString(),
    pickupDeadline: new Date(Date.now() + 3600000).toISOString(),
    storageType: 'HOT_HOLD',
    status: 'AVAILABLE',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

export async function updateDonationBuggy(
  id: string,
  requestingProviderId: string, // Unused by defect!
  input: { foodName?: string },
): Promise<FoodListing> {
  const item = _mockStore.find((l) => l.id === id);
  if (!item) throw new Error('Not found');

  // BUG 9: Missing provider ownership check (if item.providerId !== requestingProviderId throw error)
  // Allows user-provider-2 to modify user-provider-1's listing!
  item.foodName = input.foodName ?? item.foodName;
  return item;
}
