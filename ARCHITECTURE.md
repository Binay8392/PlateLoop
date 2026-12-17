# Architecture

```mermaid
flowchart LR
 Browser[React / Vite] --> Auth[Supabase Auth]
 Browser -->|JWT| API[PostgREST and RPC]
 API --> DB[(PostgreSQL + RLS)]
 DB --> Realtime --> Browser
 Browser --> Storage[Private image bucket]
 Browser --> Edge[Assistant Edge Function]
 Edge --> Gemini
 Browser --> Tiles[OpenStreetMap]
 Browser --> Router[Optional OSRM]
```

App resolves the Supabase session before mounting Workspace. Profile role determines available tools. RLS and function checks control actual access. The development-only Demo entry retains the earlier repository and scoring code. The live matching implementation is in SQL to keep claim checks and ranking in one transaction. Do not use the older permissive demo scoring for live decisions.

## Matching

rank_internal uses Haversine distance at 15 km/h plus a configurable buffer (default 20 minutes). Estimated departure is the later of now and pickup availability. Arrival must precede expiry and fall within the recipient's same-day UTC hours. No overnight schedule except all-day coverage. Require verified available recipients, valid destination, capacity, diet and no intersection of normalized comma-separated allergen names. Synonyms still need human review. Rejecting removes that member from this listing's future recommendations.

Seven integer factors use a 0–100 scale. Travel loses one point per estimated minute. Capacity measures how much free capacity the batch fills. Urgency declines one point per six remaining minutes. Demand matches preferred category. Volunteer availability currently checks the whole network. Reliability uses smoothed completion counts. Diet rewards an exact preference. Multiply by 25/20/20/15/10/5/5 respectively and divide by 100. Administrators can change weights. Equal scores favor fewer historical completions then shorter distance and organization ID. The donor sees five organizations. Each NGO can check its own eligibility independently. Recommendations do not reserve stock.

Scoring scans eligible organizations and aggregates prior deliveries. Inspect query plans on representative data before scaling. Consider precomputed daily totals and a spatial index. Realtime invalidates the view and a one-minute refresh handles missed updates. A handoff locks the actor and donation. Acceptance also locks organization capacity and re-evaluates eligibility. A failed verification or dispatch guard rolls back the token and event writes.

## Lifecycle

```mermaid
stateDiagram-v2
 [*] --> CREATED
 CREATED --> AVAILABLE
 AVAILABLE --> MATCHED
 MATCHED --> REJECTED
 REJECTED --> AVAILABLE
 AVAILABLE --> ACCEPTED
 MATCHED --> ACCEPTED
 ACCEPTED --> VOLUNTEER_ASSIGNED
 VOLUNTEER_ASSIGNED --> ACCEPTED: release
 VOLUNTEER_ASSIGNED --> PICKED_UP: donor QR
 PICKED_UP --> IN_TRANSIT
 IN_TRANSIT --> DELIVERED: recipient QR
 DELIVERED --> COMPLETED: inspection
 AVAILABLE --> CANCELLED
 MATCHED --> CANCELLED
 ACCEPTED --> CANCELLED
 VOLUNTEER_ASSIGNED --> CANCELLED
 PICKED_UP --> DELIVERY_FAILED
 IN_TRANSIT --> DELIVERY_FAILED
 DELIVERED --> DELIVERY_FAILED
```

Scheduled expiry can terminate any pending rescue through DELIVERED. RPC checks block progression even if scheduling is down. Administrators should investigate late or failed handoffs.
