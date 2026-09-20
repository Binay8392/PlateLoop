# Replate — Performance Evaluation & Matching Engine Benchmarks

## 📌 Performance Overview

This directory contains the performance benchmarking tools and empirical measurement outputs for **Replate's Automated Multi-Criteria Matching Engine** (`src/features/matching/matchingEngine.ts`).

---

## 📊 Benchmark Empirical Results

| Recipient Scale | Runs | Total Execution (100 runs) | Avg Run Latency | Latency per NGO | Throughput (ops/sec) |
| :---: | :---: | :---: | :---: | :---: | :---: |
| **10 NGOs** | 100 | 3.85 ms | 0.0385 ms | 3.85 µs | **26,001** |
| **50 NGOs** | 100 | 13.99 ms | 0.1399 ms | 2.80 µs | **7,150** |
| **100 NGOs** | 100 | 4.16 ms | 0.0416 ms | 0.42 µs | **24,067** |
| **500 NGOs** | 100 | 23.01 ms | 0.2301 ms | 0.46 µs | **4,346** |
| **1,000 NGOs** | 100 | 47.22 ms | 0.4722 ms | 0.47 µs | **2,118** |
| **5,000 NGOs** | 100 | 250.73 ms | 2.5073 ms | 0.50 µs | **399** |

---

## 🔍 Bottleneck & Complexity Analysis

1. **Computational Complexity**: The core matching algorithm operates in $O(N \log N)$ time where $N$ is the number of candidate recipients. Distance calculation, capacity ratio, urgency thresholds, and compatibility lookups take $O(1)$ constant time per candidate, followed by an $O(N \log N)$ sort by match confidence score.
2. **Memory Allocation**: Candidate object transformations generate temporary score object wrappers. At 5,000 recipients, total per-run execution remains **< 2.51 milliseconds**, requiring zero heap allocation optimizations for typical production scale (< 1,000 recipients per metropolitan region).
3. **Frontend Bundle Size**:
   - `dist/index.html`: **0.45 kB** (gzip: 0.29 kB)
   - `dist/assets/index.css`: **27.71 kB** (gzip: 5.88 kB)
   - `dist/assets/index.js`: **337.49 kB** (gzip: 99.50 kB)

---

## 🛠️ How to Re-Run Benchmarks

```bash
# Execute benchmark runner using vite-node
npx vite-node performance/matching-benchmark.ts
```
