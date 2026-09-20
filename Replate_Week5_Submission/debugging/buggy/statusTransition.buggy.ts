/**
 * BUGGY VERSION — statusTransition.buggy.ts
 * DELIBERATE DEFECT:
 *   - Bug 8: Allows invalid AVAILABLE -> DELIVERED transition
 */

import type { DonationStatus } from '../../src/features/donations/types/donation';

export function isValidTransitionBuggy(from: DonationStatus, to: DonationStatus): boolean {
  // BUG 8: Flawed transition table allows direct jump from AVAILABLE -> DELIVERED
  if (from === 'AVAILABLE' && to === 'DELIVERED') {
    return true; // DEFECT!
  }
  if (from === 'AVAILABLE' && ['ACCEPTED', 'CANCELLED', 'EXPIRED'].includes(to)) {
    return true;
  }
  return false;
}
