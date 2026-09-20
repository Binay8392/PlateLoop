/**
 * distance.ts — Haversine geographic distance calculation
 *
 * The Haversine formula computes the great-circle distance between two points
 * on a sphere given their latitude/longitude in decimal degrees. This gives a
 * close approximation of real-world driving distances for the short ranges
 * (< 50 km) relevant to food donation logistics.
 *
 * WHY Haversine: Simple, well-understood, deterministic, no external API
 * needed. For Week 5 optimization we could switch to an actual routing API,
 * but the interface stays the same.
 */

const EARTH_RADIUS_KM = 6371;

/**
 * Convert degrees to radians.
 */
function toRad(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

/**
 * Calculate the great-circle distance between two geographic coordinates
 * using the Haversine formula.
 *
 * @param lat1 - Latitude of point 1 (decimal degrees, -90 to 90)
 * @param lon1 - Longitude of point 1 (decimal degrees, -180 to 180)
 * @param lat2 - Latitude of point 2 (decimal degrees, -90 to 90)
 * @param lon2 - Longitude of point 2 (decimal degrees, -180 to 180)
 * @returns Distance in kilometers (non-negative)
 *
 * @throws Never — missing/invalid coordinates return the FALLBACK_DISTANCE_KM
 */
export function haversineDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return EARTH_RADIUS_KM * c;
}

/**
 * Fallback distance used when one or both locations have no coordinates.
 *
 * WHY 25 km: This gives a mid-range score (50/100) rather than penalising
 * recipients heavily for missing location data. In Week 3 this behaviour can
 * be verified with explicit test cases; in Week 5 it can be tuned.
 */
export const FALLBACK_DISTANCE_KM = 25;

/**
 * Safe wrapper around haversineDistance that handles missing coordinates.
 *
 * If either location is missing coordinates:
 *   - Returns FALLBACK_DISTANCE_KM (25 km → score ≈ 50)
 *   - Does NOT throw or crash
 *
 * This allows the matching engine to degrade gracefully for organisations that
 * haven't set their location yet.
 */
export function calculateDistance(
  lat1: number | undefined | null,
  lon1: number | undefined | null,
  lat2: number | undefined | null,
  lon2: number | undefined | null,
): number {
  if (
    lat1 == null ||
    lon1 == null ||
    lat2 == null ||
    lon2 == null ||
    !isFinite(lat1) ||
    !isFinite(lon1) ||
    !isFinite(lat2) ||
    !isFinite(lon2)
  ) {
    // Missing coordinates → use fallback to avoid crashing or unfairly scoring 0
    return FALLBACK_DISTANCE_KM;
  }

  return haversineDistance(lat1, lon1, lat2, lon2);
}

export const calculateHaversineDistance = haversineDistance;

