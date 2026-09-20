import { describe, it, expect } from 'vitest';
import {
  calculateDistance,
  haversineDistance,
  calculateHaversineDistance,
  FALLBACK_DISTANCE_KM,
} from '../src/features/matching/distance';

describe('Haversine Geographic Distance Calculator', () => {
  it('returns 0 km for identical coordinates', () => {
    const lat = 37.7749;
    const lng = -122.4194;
    expect(haversineDistance(lat, lng, lat, lng)).toBe(0);
    expect(calculateDistance(lat, lng, lat, lng)).toBe(0);
  });

  it('accurately calculates distance between San Francisco and Oakland (~13.4 km)', () => {
    // SF: 37.7749, -122.4194 | Oakland: 37.8044, -122.2712
    const dist = calculateDistance(37.7749, -122.4194, 37.8044, -122.2712);
    expect(dist).toBeGreaterThan(12.5);
    expect(dist).toBeLessThan(14.5);
  });

  it('calculates short intra-city distance (~2.2 km)', () => {
    const dist = calculateDistance(37.7749, -122.4194, 37.7599, -122.4148);
    expect(dist).toBeGreaterThan(1.5);
    expect(dist).toBeLessThan(2.8);
  });

  it('calculates long distance between SF and San Jose (~70 km)', () => {
    const dist = calculateDistance(37.7749, -122.4194, 37.3382, -121.8863);
    expect(dist).toBeGreaterThan(60);
    expect(dist).toBeLessThan(80);
  });

  it('handles symmetry (distance A -> B equals B -> A)', () => {
    const d1 = calculateDistance(37.7749, -122.4194, 37.8044, -122.2712);
    const d2 = calculateDistance(37.8044, -122.2712, 37.7749, -122.4194);
    expect(d1).toBeCloseTo(d2, 5);
  });

  it('returns FALLBACK_DISTANCE_KM when latitude/longitude is undefined or null', () => {
    expect(calculateDistance(undefined, -122.4194, 37.8044, -122.2712)).toBe(FALLBACK_DISTANCE_KM);
    expect(calculateDistance(37.7749, null, 37.8044, -122.2712)).toBe(FALLBACK_DISTANCE_KM);
    expect(calculateDistance(undefined, undefined, undefined, undefined)).toBe(FALLBACK_DISTANCE_KM);
  });

  it('returns FALLBACK_DISTANCE_KM when coordinates are non-finite (NaN, Infinity)', () => {
    expect(calculateDistance(NaN, -122.4194, 37.8044, -122.2712)).toBe(FALLBACK_DISTANCE_KM);
    expect(calculateDistance(37.7749, Infinity, 37.8044, -122.2712)).toBe(FALLBACK_DISTANCE_KM);
  });

  it('supports alias function calculateHaversineDistance', () => {
    expect(calculateHaversineDistance(37.7749, -122.4194, 37.7749, -122.4194)).toBe(0);
  });
});
