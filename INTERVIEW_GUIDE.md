# Explaining Replate in an interview

## Start with a rescue

A bakery has four kilograms of surplus food. The donor records ingredients, storage and a cutoff. A verified NGO with room for eight servings can claim it. A volunteer presents two codes, one at each handoff. The NGO confirms inspection. Only then does the rescue count toward impact.

## From data structures to decisions

- An array stores seven normalized factor scores. A dot product combines scores with weights. A high score cannot compensate for an allergen conflict because filtering happens first.
- Haversine estimates straight-line distance on a sphere. Traffic, road barriers and preparation delays make it optimistic. A buffer reduces risk but cannot prove safe arrival.
- A full sort of n eligible NGOs costs O(n log n). A bounded heap can maintain five best results in O(n log 5). SQL may optimize LIMIT automatically. Aggregating history per candidate can cost more than sorting, so measure with EXPLAIN ANALYZE.
- The lifecycle is a directed graph. A release creates a cycle back to acceptance. Record events in order rather than relying on one timestamp.

## OOP and APIs

The original DonationRepository interface separates persistence from the donation service. A mock implements the same contract for tests. React favors composition for rendering. The live workflow uses SQL functions because several writes must succeed together. An HTTP request returning an error should leave no partial claim. A timeout after commit is ambiguous, so refresh status before retrying.

## DBMS and authentication

A primary key identifies a listing. Foreign keys bind histories and tokens. The composite token key allows one current token per stage. A transaction locks a listing before checking its state. If two NGOs accept at once, the waiting transaction sees the new status and fails. Locking the organization also prevents two listings consuming the same remaining capacity.

Auth establishes identity. RLS restricts which rows that identity sees. A grant controls operations and columns. An administrator requires both an approved role and a trusted grant. SECURITY DEFINER changes execution privileges, so each callable operation needs its own authorization checks, a fixed search path and restricted grants.

## Security, system design and deployment

Explain why QR payloads contain random tokens rather than names, how hashing protects stored codes, and how expiry and one-time consumption limit replay. Discuss residual risk from shared devices, misleading declarations, stale coordinates and screenshots of valid codes. Realtime informs clients of changes but never authorizes transitions.

Vite embeds public variables during build. Use an Edge Function for secret keys, a preview project for integration and a separate staging database. At higher scale consider geospatial indexing, precomputed daily aggregates, an outbox for durable notifications, monitoring for failed deliveries and access reviews. Describe the difference between the browser test with simulated sessions and an actual hosted email-to-delivery smoke test.
