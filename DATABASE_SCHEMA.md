# Data model

```mermaid
erDiagram
 AUTH_USERS ||--o| PROFILES : identifies
 ORGANIZATIONS o|--o{ PROFILES : includes
 PROFILES ||--o{ FOOD_LISTINGS : donates
 PROFILES o|--o{ FOOD_LISTINGS : receives
 PROFILES o|--o{ FOOD_LISTINGS : delivers
 FOOD_LISTINGS ||--o{ DONATION_MATCHES : ranks
 ORGANIZATIONS ||--o{ DONATION_MATCHES : candidate
 FOOD_LISTINGS ||--o{ DONATION_STATUS_HISTORY : transitions
 FOOD_LISTINGS ||--o{ VERIFICATION_TOKENS : verifies
 FOOD_LISTINGS ||--o{ COMPLAINTS : concerns
 PROFILES ||--o{ FOOD_REQUIREMENTS : requests
 PROFILES ||--o{ NOTIFICATIONS : receives
 PROFILES ||--o| ADMIN_GRANTS : authorizes
 PROFILES ||--o| ASSISTANT_USAGE : limits
```

Use the existing profiles and food_listings as the source of truth. Each NGO signup creates an organization. Current assignment, declarations, inspection, timestamps and remaining stock live on the listing. Assignment changes can be reconstructed from event actors. Scores are snapshots. platform_settings has one row. audit_logs records administrative and inventory actions. Token digests are private and keyed by listing and stage.

Apply migrations in ascending filename order. 20260909 creates the original tables, 0910 adds rescue state and replaces permissive policies, 0911 creates the private bucket, 0912 adds grants, audit, quotas and scheduling, 0913 adds inventory and requests and 0914 guards dispatch. Apply to isolated staging first. If the original migration is already recorded, skip it. Do not rerun the baseline against an upgraded database.

The provider foreign key starts NOT VALID so existing orphan records survive. Audit before validating it. Review old roles, memberships, organization ownership, verified flags, coordinates and provider IDs against independent records before enabling access. Quarantine disputed rows. Existing PICKUP_ASSIGNED and COLLECTED rows have no trustworthy assignment history. Reconcile manually. A legacy listing lacks required fields until a donor reviews and edits it. Never fabricate declarations.
