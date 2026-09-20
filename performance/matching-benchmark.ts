/**
 * matching-benchmark.ts — Performance benchmark runner for Replate matching engine
 *
 * Evaluates execution time, scaling characteristics, throughput (ops/sec), and
 * per-recipient processing latency for rankRecipients() across dataset sizes:
 *   [10, 50, 100, 500, 1000, 5000] candidate recipient organizations.
 */

import fs from 'fs';
import path from 'path';
import { rankRecipients } from '../src/features/matching/matchingEngine';
import type { FoodListingForMatching, RecipientOrganization } from '../src/features/matching/types';

// Deterministic test food listing fixture
const testListing: FoodListingForMatching = {
  id: 'benchmark-listing-1',
  foodName: 'Surplus Catering Meals',
  category: 'COOKED_MEAL',
  quantity: 150,
  unit: 'MEALS',
  preparedAt: new Date('2026-09-20T10:00:00Z'),
  pickupDeadline: new Date('2026-09-20T16:00:00Z'),
  storageType: 'HOT_HOLD',
  latitude: 37.7749,
  longitude: -122.4194,
};

const ORG_TYPES: RecipientOrganization['type'][] = ['SHELTER', 'NGO', 'FOOD_BANK', 'CANTEEN', 'OTHER'];

// Generate deterministic candidate recipient organization dataset
function generateCandidateRecipients(count: number): RecipientOrganization[] {
  const recipients: RecipientOrganization[] = [];
  for (let i = 0; i < count; i++) {
    // Generate pseudo-random coordinates within ~50km radius of SF (37.7749, -122.4194)
    const latOffset = ((i * 17) % 1000 - 500) / 10000; // ±0.05 deg (~5.5km)
    const lngOffset = ((i * 31) % 1000 - 500) / 10000;
    
    recipients.push({
      id: `org-bench-${i + 1}`,
      name: `Recipient Organization #${i + 1}`,
      type: ORG_TYPES[i % ORG_TYPES.length],
      capacity: 50 + (i * 13) % 450, // 50 to 500 units
      latitude: 37.7749 + latOffset,
      longitude: -122.4194 + lngOffset,
      verified: i % 10 !== 0, // 90% verified
    });
  }
  return recipients;
}

export interface BenchmarkResult {
  datasetSize: number;
  iterations: number;
  totalTimeMs: number;
  averageTimePerRunMs: number;
  averageTimePerRecipientUs: number;
  opsPerSecond: number;
}

export function runBenchmark(): BenchmarkResult[] {
  const datasetSizes = [10, 50, 100, 500, 1000, 5000];
  const iterationsPerSize = 100;
  const refTime = new Date('2026-09-20T12:00:00Z');
  const results: BenchmarkResult[] = [];

  console.log('===========================================================');
  console.log('  REPLATE MATCHING ENGINE PERFORMANCE BENCHMARK  ');
  console.log('===========================================================');
  console.log(`Reference Listing: ${testListing.foodName} (${testListing.quantity} ${testListing.unit})`);
  console.log(`Iterations per scale: ${iterationsPerSize} runs\n`);

  for (const size of datasetSizes) {
    const candidates = generateCandidateRecipients(size);

    // Warmup run
    rankRecipients(testListing, candidates, refTime);

    const startTime = performance.now();
    for (let i = 0; i < iterationsPerSize; i++) {
      rankRecipients(testListing, candidates, refTime);
    }
    const endTime = performance.now();

    const totalTimeMs = endTime - startTime;
    const avgTimePerRunMs = totalTimeMs / iterationsPerSize;
    const avgTimePerRecipientUs = (avgTimePerRunMs / size) * 1000;
    const opsPerSec = Math.round(1000 / avgTimePerRunMs);

    const result: BenchmarkResult = {
      datasetSize: size,
      iterations: iterationsPerSize,
      totalTimeMs: Number(totalTimeMs.toFixed(3)),
      averageTimePerRunMs: Number(avgTimePerRunMs.toFixed(4)),
      averageTimePerRecipientUs: Number(avgTimePerRecipientUs.toFixed(3)),
      opsPerSecond: opsPerSec,
    };

    results.push(result);

    console.log(
      `[${size.toString().padStart(4)} Recipients] -> ` +
      `Avg Run: ${avgTimePerRunMs.toFixed(4)} ms | ` +
      `Latency/NGO: ${avgTimePerRecipientUs.toFixed(2)} µs | ` +
      `Throughput: ${opsPerSec.toLocaleString()} ops/sec`
    );
  }

  return results;
}

// Always execute when script is loaded via CLI/vite-node
const results = runBenchmark();
const outputDir = path.join(process.cwd(), 'performance', 'results');
if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir, { recursive: true });
}

const outputPath = path.join(outputDir, 'matching-benchmark-results.json');
fs.writeFileSync(outputPath, JSON.stringify(results, null, 2), 'utf-8');
console.log(`\n✅ Benchmark results saved to: ${outputPath}`);

