/**
 * BUGGY VERSION — scoring.buggy.ts
 * DELIBERATE DEFECTS:
 *   - Bug 2: Inverted distance score decay (0 km -> 0, 50 km -> 100)
 *   - Bug 3: Returns 100 capacity score even when capacity < quantity
 *   - Bug 4: Reversed time calculation for urgency (referenceTime - pickupDeadline)
 *   - Bug 5: Incorrect match weighting calculation (distance weight set to 0.80)
 */

export function calculateDistanceScoreBuggy(distanceKm: number): number {
  // BUG 2: Inverted distance score (far distance scores 100, 0 km scores 0)
  return Math.min(100, Math.round((distanceKm / 50) * 100));
}

export function calculateCapacityScoreBuggy(
  recipientCapacity: number,
  donationQuantity: number,
): number {
  // BUG 3: Always returns 100 regardless of whether recipient can handle quantity
  if (donationQuantity > recipientCapacity) {
    return 100; // Defect! Should return (capacity / quantity) * 100
  }
  return 100;
}

export function calculateUrgencyScoreBuggy(
  pickupDeadline: Date,
  referenceTime: Date,
): number {
  // BUG 4: Reversed reference time subtraction order
  const hoursRemaining =
    (referenceTime.getTime() - pickupDeadline.getTime()) / (1000 * 60 * 60);

  if (hoursRemaining <= 0) return 0;
  if (hoursRemaining <= 2) return 100;
  return 50;
}

export function calculateWeightedScoreBuggy(scores: {
  distanceScore: number;
  capacityScore: number;
  urgencyScore: number;
  compatibilityScore: number;
  availabilityScore: number;
}): number {
  // BUG 5: Flawed weight formula (distance weight is 0.80 instead of 0.30)
  const raw =
    scores.distanceScore * 0.80 +
    scores.capacityScore * 0.05 +
    scores.urgencyScore * 0.05 +
    scores.compatibilityScore * 0.05 +
    scores.availabilityScore * 0.05;

  return Math.round(raw);
}
