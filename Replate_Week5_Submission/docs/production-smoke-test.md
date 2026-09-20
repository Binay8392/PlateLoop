# Replate — Production Smoke Test Checklist

## 📌 Overview
This checklist defines the mandatory smoke test steps to execute immediately after deploying Replate to Vercel (Preview or Production).

---

## 📋 Smoke Testing Checklist

### 1. General & System Initialisation
- [ ] **Homepage Load**: Direct access to base URL (`/`) loads cleanly without console errors.
- [ ] **Banner Status**: Mode indicator banner displays `Mock Repository` or `Supabase Live`.
- [ ] **Header Toggle**: Clicking repository toggle switches between Mock mode and Supabase Live mode safely.

### 2. Authentication Flow
- [ ] **Login View**: `/login` page renders role selection cards (Food Donor, Recipient NGO, Admin).
- [ ] **Demo User Login**: Selecting `Food Donor` logs in as `Demo Provider` and updates user avatar in header.
- [ ] **Role Switching**: Switching to `Recipient NGO` routes user to `/recipient` and updates role badge to `NGO Recipient`.

### 3. Food Donor Workflow
- [ ] **Provider Dashboard**: `/dashboard` displays metrics cards, active listings, and action buttons.
- [ ] **Create Donation Form**: `/donations/new` loads form inputs (Food name, category, quantity, unit, prepared time, pickup deadline, storage type, address).
- [ ] **Form Validation**: Submitting zero quantity or past deadline triggers validation error callout without crashing.
- [ ] **Post Donation**: Submitting valid food listing creates item and redirects to `/my-donations`.
- [ ] **My Donations List**: Created listing appears at the top of `/my-donations` with `AVAILABLE` status badge.
- [ ] **Cancel Donation**: Clicking `Cancel` updates status badge to `CANCELLED`.

### 4. Recipient NGO Workflow
- [ ] **Recipient Dashboard**: `/recipient` loads available surplus listings with category and status filters.
- [ ] **Listing Filter**: Filtering by `COOKED_MEAL` updates list dynamically.
- [ ] **Donation Details**: Clicking listing opens `/donations/:id` detail view showing expiration clock and safety parameters.

### 5. Automated Matching Engine
- [ ] **Matches Page**: Navigating to `/donations/:id/matches` displays ranked candidate NGOs.
- [ ] **Score Breakdown**: Top match displays match confidence percentage, distance (km), and progress bar breakdown.
- [ ] **Accept Donation**: Clicking `Assign & Notify NGO` updates status to `ACCEPTED` and renders `Assigned to NGO` badge.

### 6. Client-Side SPA Routing & Refresh
- [ ] **Direct URL Refresh**: Manually refreshing browser on `/recommended-matches` or `/donations/:id` reloads page cleanly without 404 error.
- [ ] **Browser Back/Forward**: Using browser navigation buttons operates predictably without broken state.
