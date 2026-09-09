import { describe, it, expect } from 'vitest';
import { calculateHaversineDistance } from '../src/features/matching/distance';

describe('Haversine Distance Calculator', () => {
  it('should return 0 km for identical coordinates', () => {
    const lat = 37.7749;
    const lng = -122.4194;
    const dist = calculateHaversineDistance(lat, lng, lat, lng);
    expect(dist).toBe(0);
  });

  it('should accurately calculate distance between San Francisco and Oakland (~13.4 km)', () => {
    // SF: 37.7749, -122.4194
    // Oakland: 37.8044, -122.2712
    const dist = calculateHaversineDistance(37.7749, -122.4194, 37.8044, -122.2712);
    expect(dist).toBeGreaterThan(12.5);
    expect(dist).toBeLessThan(14.5);
  });

  it('should calculate short intra-city distance (~2.2 km)', () => {
    // Downtown SF to Mission District
    const dist = calculateHaversineDistance(37.7749, -122.4194, 37.7599, -122.4148);
    expect(dist).toBeGreaterThan(1.5);
    expect(dist).toBeLessThan(2.8);
  });

  it('should handle symmetry (distance A -> B equals B -> A)', () => {
    const d1 = calculateHaversineDistance(37.7749, -122.4194, 37.8044, -122.2712);
    const d2 = calculateHaversineDistance(37.8044, -122.2712, 37.7749, -122.4194);
    expect(d1).toBeCloseTo(d2, 5);
  });
});
