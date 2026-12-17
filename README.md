# Replate 2.0
**Save Food. Serve People. Sustain Tomorrow.**

Development branch for PlateLoop. Donors list surplus food and declare handling conditions. Approved NGOs request food and claim eligible listings. Volunteers verify pickup and delivery. Recipients inspect deliveries and record distribution. Administrators approve organizations, review feedback and configure matching. This branch requires staging validation before real-world use.

## Start locally

Use Node 24 and npm. Run these commands at the repository root.

```sh
npm ci
cp .env.example .env.local
npm run dev
```

Use a separate local or staging Supabase project. Follow [Deployment](DEPLOYMENT.md) for migrations, email and environment settings. Without configuration the landing page works, account features stay disabled and /login?demo in development opens the legacy sandbox. Never use sample data to measure impact.

## Review the design

[Architecture and lifecycle diagrams](ARCHITECTURE.md) · [Database ER diagram](DATABASE_SCHEMA.md) · [Security](SECURITY.md) · [Verification](TEST_REPORT.md) · [Interview guide](INTERVIEW_GUIDE.md)

The React 18 and TypeScript client uses Vite, Supabase JS, Leaflet, OpenStreetMap, jsQR and qrcode.react. PostgreSQL filters unsafe candidates before weighting travel, capacity, urgency, demand, volunteer supply, reliability and diet. The optional Edge Function calls Gemini. CSS and native progress bars render trends. The service worker caches only an offline fallback.

## Backend contracts

Use supabase.auth for signup, confirmation, password login, recovery, password changes and logout. Signup metadata accepts name and role (PROVIDER, RECIPIENT or VOLUNTEER). The app reads profiles, organizations, listings, requests, notifications, history and complaints via PostgREST under RLS. Call supabase.rpc with the following names and named arguments.

|Function|Contract|
|---|---|
|impact()|Public aggregate of completed rescues, kg and servings|
|my_role()|Current authorized role|
|publish_food(payload,item)|Donor creates with null item or edits an open UUID. Supply food_name, category, storage_type, quantity, unit, prepared_at, pickup_from, pickup_deadline, address, latitude, longitude, description, vegetarian, allergens array, packaging, temperature, declared and photos array. Times are ISO timestamps. Returns UUID.|
|recommendations(item)|Eligible organization, distance, estimated minutes, factor vector and score|
|handoff(item,action,code)|Use ACCEPTED, REJECTED, VOLUNTEER_ASSIGNED, RELEASE, TOKEN, VERIFY, IN_TRANSIT, COMPLETED, DELIVERY_FAILED or CANCELLED. Only VERIFY requires code. TOKEN returns the new secret.|
|distribute(item,amount)|Recipient subtracts positive stock in original units before expiry|
|approve_ngo(org,approved), announce(body)|Administrator operations|

Invoke functions/v1/assistant with a user token, prompt and optional base64 JPEG image. Returns answer. Confirm every suggestion manually. No expiry or safety certification should be inferred. Upload up to four JPEG images to rescue-images under the user UUID prefix.

## Verification

```sh
npm run lint
npx tsc -b
npm test
npm run test:concurrency
npx playwright install chromium
npm run test:e2e
npm run build
npm audit
```

For system Chromium set CHROMIUM_PATH to its executable. The independent two-session test starts a disposable local PostgreSQL server on port 56549. Use a non-root account. Browser tests use local transports. Never run test fixtures against a hosted project.

## Reporting and limits

The impact view summarizes the filtered page (50 listings). Estimates use two meals per kg plus one per separately declared serving. The illustrative emissions multiplier uses 2.5 kg CO₂e/kg and excludes unweighed servings. These are modeling assumptions, not measured savings. Reports support CSV and browser print. See TEST_REPORT.md for staging gaps, remaining limitations and regression scope.

Landing photo from [Unsplash](https://images.unsplash.com/photo-1542838132-92c53300491e). Map data © OpenStreetMap contributors.
