/**
 * BUGGY VERSION — distance.buggy.ts
 * DELIBERATE DEFECTS:
 *   - Bug 1: Uses incorrect Earth radius (371 km instead of 6371 km)
 *   - Bug 10: Throws TypeError when latitude/longitude is missing (null/undefined)
 */

export const FALLBACK_DISTANCE_KM = 25;

export function haversineDistanceBuggy(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  // BUG 1: Incorrect Earth radius constant (371 km instead of 6371 km)
  const EARTH_RADIUS_INCORRECT = 371;

  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return EARTH_RADIUS_INCORRECT * c;
}

export function calculateDistanceBuggy(
  lat1: number | undefined | null,
  lon1: number | undefined | null,
  lat2: number | undefined | null,
  lon2: number | undefined | null,
): number {
  // BUG 10: No null/undefined check — crashes with TypeError when accessing properties or math
  if (lat1 === null || lat2 === null) {
    throw new TypeError('Cannot read property latitude of null');
  }

  return haversineDistanceBuggy(lat1!, lon1!, lat2!, lon2!);
}
