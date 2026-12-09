# Real-Time Trusted Electronics Deals — Implementation Documentation

## 1. Feature Overview

This feature replaces Velora's 4 hardcoded storefront products with **live, verified electronics deals** fetched in real time from SerpAPI Google Shopping (India), strictly filtered to **trusted platforms** and **electronics items only**, persisted in **Cloud Firestore** with **discount metadata and expiry timestamps**, and rendered on the **Home** page with direct external product links (`View Deal`), category/platform filters, and cart integration.

---

## 2. Step-by-Step Implementation Breakdown

### Step 1: Trusted Platform & Electronics Filtering Utility
- **File created**: `server/utils/dealFilter.js`
- **What was implemented**:
  - `TRUSTED_PLATFORM_RULES`: Strict allowlist covering **Flipkart**, **Amazon.in**, **Meesho**, **Croma**, **Reliance Digital**, **Vijay Sales**, **Tata CLiQ**, and **JioMart** (matched against both seller `source`/`merchant` names and URL hostnames via `matchTrustedPlatform`).
  - `classifyElectronicsCategory`: Classifies items into electronics categories (`Laptops`, `Smartphones`, `Audio`, `Smartwatches`, `Tablets`, `TV & Monitors`, `Cameras & Gaming`, `Electronics`) while rejecting non-electronics clutter (e.g., phone covers, screen guards, apparel, watch straps, bags) via `NON_ELECTRONICS_PATTERNS`.
  - `extractDiscountInfo`: Calculates `discountPercent` and `savings` from `extracted_old_price` vs `extracted_price` (or extracts `% OFF` from SerpAPI promotional `tag`/`extensions`).
  - `computeDiscountExpiry`: Assigns `discountExpiresAt` (ISO string) and `discountExpiresAtMs` (epoch ms). Parses hints like `"Today only"` / `"Ends in Xh"` when present, and defaults to a 24-hour flash-deal window (`defaultTtlHours = 24`).
  - `buildDealId`: Generates a deterministic SHA-1 ID (`platform + title`) so repeated syncs upsert cleanly instead of creating duplicate Firestore documents.

### Step 2: Real-Time SerpAPI Fetcher & Firestore Persistence Service
- **File created**: `server/services/dealsService.js`
- **What was implemented**:
  - `syncRealtimeDeals()`:
    - Queries SerpAPI (`engine: "google_shopping"`, `gl: "in"`, `hl: "en"`, `timeout: 10000`) in parallel across 3 electronics deal queries (`DEAL_SEARCH_QUERIES`).
    - Normalizes, filters (trusted platform + electronics + valid price + product link), deduplicates, and ranks deals by highest `discountPercent`, then `rating`, then `reviews` (keeping top `16`).
    - Runs a Firestore batch to delete expired documents (`discountExpiresAtMs <= now`) from the `deals` collection and upsert the fresh deals.
  - `getActiveElectronicsDeals({ category, platform })`:
    - Reads active (non-expired) deals from Firestore `deals`.
    - Purges any newly expired records automatically.
    - Automatically triggers `syncRealtimeDeals()` if no active deals exist or the newest snapshot is older than `CACHE_FRESHNESS_MS` (6 hours). Falls back to cached active deals if SerpAPI fails while cached deals exist.
    - Supports optional `category` and `platform` filtering.

### Step 3: API Controller, Routes & Server Registration
- **Files created**:
  - `server/controllers/dealsController.js`
  - `server/routes/dealsRoutes.js`
- **File modified**:
  - `server/server.js`
- **Endpoints exposed**:
  - `GET /api/deals` (Public storefront endpoint): Returns active deals from Firestore (auto-refreshing if empty/stale). Supports `?category=` and `?platform=`.
  - `POST /api/deals/refresh` (Protected via `verifyToken`): Forces a live SerpAPI fetch & Firestore sync with a 5-minute server-side cooldown (`MANUAL_REFRESH_COOLDOWN_MS`) to protect SerpAPI credits.

### Step 4: Frontend State & Live Storefront UI
- **Files modified**:
  - `frontend/src/context/ProductContext.jsx`
  - `frontend/src/pages/Home.jsx`
  - `frontend/src/App.css`
- **What was implemented**:
  - **Removed hardcoded mock products** (`Nova Buds Pro 2`, `Infinity VR Headset`, `Quantum Watch 7`, `Swift Drone X4`) from `ProductContext.jsx`.
  - **Live API fetching**: `ProductContext` calls `GET /api/deals` on mount, filters out expired deals client-side, and combines Navbar `searchQuery` with dynamic `selectedCategory` and `selectedPlatform` filters. Also exposes `refreshDeals()` (uses `POST /api/deals/refresh` with Firebase ID token when logged in).
  - **Deal Cards on `Home.jsx`**:
    - Displays **Trusted Platform badge** (`Flipkart`, `Amazon.in`, `Meesho`, etc.)
    - Displays **Discount badge** (`XX% OFF` or promotional tag) & **Category label**
    - Displays **Current Price**, **Strikethrough Original Price**, and **Rating / Reviews**
    - Displays **Discount Expiry Date & Countdown** (`formatExpiryLabel`)
    - Provides a direct **`View Deal` external product link** (`target="_blank" rel="noopener noreferrer"`) alongside **`Add to Cart`**
    - Adds category pills, trusted-platform dropdown, loading skeletons, inline error/retry banner, empty-filter reset, and wires the Hero `SHOP NOW` button to scroll smoothly to `#deals-section`.

---

## 3. Firestore Data Schema (`deals/{dealId}`)

| Field | Type | Description |
| :--- | :--- | :--- |
| `id` | `string` | Deterministic 20-char SHA-1 ID from `platform + title` |
| `name` | `string` | Product title |
| `category` | `string` | Normalized electronics category (`Laptops`, `Audio`, etc.) |
| `platform` | `string` | Canonical trusted platform (`Flipkart`, `Amazon.in`, `Meesho`, etc.) |
| `rawSource` | `string` | Raw merchant/source string returned by SerpAPI |
| `price` | `string` | Formatted discounted price (`₹1,999`) |
| `extractedPrice` | `number` | Numeric discounted price |
| `originalPrice` | `string \| null` | Formatted pre-discount price (`₹3,999`) |
| `extractedOriginalPrice` | `number \| null` | Numeric pre-discount price |
| `discountPercent` | `number` | Discount percentage (`0`–`99`) |
| `savings` | `number` | Numeric amount saved |
| `dealTag` | `string` | Deal badge text (`50% OFF`, `Top Electronics Deal`, etc.) |
| `discountExpiresAt` | `string` | ISO-8601 expiry timestamp |
| `discountExpiresAtMs` | `number` | Epoch milliseconds used for expiry checks/cleanup |
| `rating` | `number \| null` | Product rating |
| `reviews` | `number \| null` | Review count |
| `img` | `string` | Thumbnail URL |
| `productLink` | `string` | External URL to the deal/product page |
| `delivery` | `string \| null` | Delivery text if returned by SerpAPI |
| `isTrustedPlatform` | `boolean` | Always `true` |
| `isElectronics` | `boolean` | Always `true` |
| `fetchedAt` | `string` | ISO timestamp of when the deal was fetched |
| `fetchedAtMs` | `number` | Epoch ms of fetch |
| `updatedAt` | `string` | ISO timestamp of last Firestore upsert |

---

## 4. Verification & How to Run

### Checks Performed in This Environment
- `node --check` passed with exit code `0` on `dealFilter.js`, `dealsService.js`, `dealsController.js`, `dealsRoutes.js`, and `server.js`.
- Unit assertions on `dealFilter.js` passed (`matchTrustedPlatform`, `classifyElectronicsCategory`, `extractDiscountInfo`, `parseNumericPrice`, `computeDiscountExpiry`).
- *(Note: Full live runtime & frontend Vite build were not executed here because `node_modules`, `.env`, and `serviceAccountKey.json` are not present in this checkout.)*

### Running Locally
1. **Backend (`server/`)**:
   - Ensure `server/.env` contains `SERP_API_KEY` (and `FIREBASE_SERVICE_ACCOUNT` or `server/config/serviceAccountKey.json`).
   - Run `npm install && npm run dev`.
2. **Frontend (`frontend/`)**:
   - Ensure `frontend/.env` contains your `VITE_*` Firebase keys and `VITE_API_URL=http://localhost:5000/api`.
   - Run `npm install && npm run dev`.
3. Open `http://localhost:5173/` — `Home` will fetch `GET /api/deals`, trigger SerpAPI + Firestore population on the first load, and render live electronics deals with expiry dates and direct product links.
