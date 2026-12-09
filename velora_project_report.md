# Velora — Complete Project Report & Technical Audit

> [!NOTE]
> This report is based on a complete static code review of all files in `frontend/` and `server/`. Note that `node_modules`, `.env` files, and `server/config/serviceAccountKey.json` are not present in this local checkout, so the app was audited by reading the source code rather than executing live API calls.

---

## 1. Executive Summary

**Velora** is a full-stack web application combining a **mock tech e-commerce storefront** with an **AI Tech Buying Advisor** targeted at Indian consumers.

| Layer | Stack & Libraries | Purpose |
| :--- | :--- | :--- |
| **Frontend** | React 19, Vite 8, React Router DOM 7, Tailwind CSS v4 + custom CSS, Lucide Icons, Axios, Firebase Web SDK v12 | Storefront UI, Firebase Auth (Email + Google + Email Verification), Firestore Cart/Profile, AI Advisor UI |
| **Backend** | Node.js (ES Modules), Express 5, Firebase Admin SDK 14, `@google/generative-ai` (`gemini-2.5-flash`), Axios + SerpAPI (`google_shopping`) | Token verification, daily usage limiting, Gemini product recommendations, Google Shopping (India) price matching |
| **Database & Auth** | Firebase Authentication + Cloud Firestore | User auth, user profiles, shopping carts, daily AI advisor usage counters |

### Core Verdict
The **AI Tech Buying Advisor** (`Adviser.jsx` + `server/`) is the real, working core of the project. The surrounding **e-commerce storefront** (`Home.jsx`, `Cart.jsx`, `Navbar.jsx`, `ProductContext.jsx`) is mostly a static prototype/shell with hardcoded dummy products and several unfinished UI controls.

---

## 2. How Everything Works (Architecture & Data Flow)

```mermaid
flowchart LR
    U["User Browser (React + Vite)"] -->|"Email / Google Auth"| FA["Firebase Auth"]
    U -->|"Profile & Cart Read/Write"| FS["Cloud Firestore"]
    U -->|"GET /api/advisor/usage<br/>POST /api/advisor (Bearer ID Token)"| API["Express Server (:5000)"]
    API -->|"verifyIdToken()"| FA
    API -->|"Check / Increment usage/{uid}"| FS
    API -->|"Prompt -> 5 Products JSON"| GEM["Gemini 2.5 Flash"]
    API -->|"category + under ₹budget (gl=in)"| SERP["SerpAPI (Google Shopping)"]
    SERP -->|"shopping_results"| MATCH["matchProducts.js"]
    GEM -->|"recommendations"| MATCH
    MATCH -->|"Matched sellers + prices"| U
```

### 2.1 Backend Pipeline (`server/`)
1. **Entry & Routing** ([server.js](file:///c:/Users/HP/Desktop%20(4180)%20(4180)/Velora/server/server.js), [advisorRoutes.js](file:///c:/Users/HP/Desktop%20(4180)%20(4180)/Velora/server/routes/advisorRoutes.js)):
   - `GET /`: Health check returning JSON status.
   - `GET /api/advisor/usage`: Protected by `verifyToken`; returns `{ remaining }` from [usageService.js](file:///c:/Users/HP/Desktop%20(4180)%20(4180)/Velora/server/services/usageService.js).
   - `POST /api/advisor`: Protected by `verifyToken`; validates non-empty `query` and runs `getRecommendations(query, uid)`.
2. **Authentication Middleware** ([authMiddleware.js](file:///c:/Users/HP/Desktop%20(4180)%20(4180)/Velora/server/middleware/authMiddleware.js)):
   - Extracts `Authorization: Bearer <token>`, verifies it via `adminAuth.verifyIdToken(token)`, and sets `req.user = { uid, email }`.
3. **Advisor Orchestration** ([advisorService.js](file:///c:/Users/HP/Desktop%20(4180)%20(4180)/Velora/server/services/advisorService.js)):
   - **Step 1**: `checkUsage(uid)` checks Firestore `usage/{uid}` against `DAILY_LIMIT = 2`. Returns `429 LIMIT_REACHED` if exhausted.
   - **Step 2**: `analyzeUserQuery(query)` ([recommendationService.js](file:///c:/Users/HP/Desktop%20(4180)%20(4180)/Velora/server/services/recommendationService.js)) calls `gemini-2.5-flash` ([geminiService.js](file:///c:/Users/HP/Desktop%20(4180)%20(4180)/Velora/server/services/geminiService.js)) to return JSON with `requirements` (`category`, `budget`, `useCases`, `userType`) and 5 `recommendations`.
   - **Step 3**: `buildSearchQuery(requirements)` ([searchQueryService.js](file:///c:/Users/HP/Desktop%20(4180)%20(4180)/Velora/server/services/searchQueryService.js)) builds `"<category> under ₹<budget>"`.
   - **Step 4**: `searchProducts(searchQuery)` ([serpService.js](file:///c:/Users/HP/Desktop%20(4180)%20(4180)/Velora/server/services/serpService.js)) queries SerpAPI Google Shopping (`gl: "in"`, `hl: "en"`). SerpAPI errors are caught so AI results still return without seller links.
   - **Step 5**: `matchProducts(...)` ([matchProducts.js](file:///c:/Users/HP/Desktop%20(4180)%20(4180)/Velora/server/utils/matchProducts.js)) filters out Intel/AMD CPU brand & tier mismatches, computes a word-overlap score (`MATCH_THRESHOLD = 0.6`), and sorts sellers by score descending then price ascending.
   - **Step 6**: `consumeUsage(uid)` increments today's count, then fetches `remaining` and returns the payload.

### 2.2 Frontend Architecture (`frontend/`)
- **Routing** ([App.jsx](file:///c:/Users/HP/Desktop%20(4180)%20(4180)/Velora/frontend/src/App.jsx)): `/`, `/login`, `/register`, `/verify`, `/profile`, `/cart`, `/ai_adviser`.
- **Global Contexts** ([main.jsx](file:///c:/Users/HP/Desktop%20(4180)%20(4180)/Velora/frontend/src/main.jsx)):
  - [AuthContext.jsx](file:///c:/Users/HP/Desktop%20(4180)%20(4180)/Velora/frontend/src/context/AuthContext.jsx): Subscribes to `onAuthStateChanged`; **only** sets `user` if `currentUser && currentUser.emailVerified`.
  - [CartContext.jsx](file:///c:/Users/HP/Desktop%20(4180)%20(4180)/Velora/frontend/src/context/CartContext.jsx): Loads and appends items in Firestore for logged-in users.
  - [ProductContext.jsx](file:///c:/Users/HP/Desktop%20(4180)%20(4180)/Velora/frontend/src/context/ProductContext.jsx): Holds 4 hardcoded products and filters them via `searchQuery`.

### 2.3 Firestore Collections Used
- `apps/Velora/users/{uid}` — User profiles (`uid`, `email`, `username`, `app`, `createdAt`) written by [userService.js](file:///c:/Users/HP/Desktop%20(4180)%20(4180)/Velora/frontend/src/services/userService.js) and read by [Profile.jsx](file:///c:/Users/HP/Desktop%20(4180)%20(4180)/Velora/frontend/src/pages/Profile.jsx).
- `carts/Velora/userItems/{uid}` — `{ items: [...] }` read/written by [cartService.js](file:///c:/Users/HP/Desktop%20(4180)%20(4180)/Velora/frontend/src/services/cartService.js).
- `usage/{uid}` — `{ date: "YYYY-MM-DD", count: number }` read/written by [usageService.js](file:///c:/Users/HP/Desktop%20(4180)%20(4180)/Velora/server/services/usageService.js).

---

## 3. Bugs & Security Loopholes

### Critical / High Severity

1. **Daily Rate-Limit Race Condition & Bypass**
   - **Where**: [usageService.js](file:///c:/Users/HP/Desktop%20(4180)%20(4180)/Velora/server/services/usageService.js#L9-L103), [advisorService.js](file:///c:/Users/HP/Desktop%20(4180)%20(4180)/Velora/server/services/advisorService.js#L10-L60)
   - **Issue**: `checkUsage(uid)` runs before Gemini + SerpAPI (several seconds of async I/O), and `consumeUsage(uid)` runs at the end using a non-atomic read-then-write (`count: usageData.count + 1`).
   - **Loophole**: Sending concurrent `POST /api/advisor` requests allows all of them to pass `checkUsage`, burn paid Gemini/SerpAPI credits, and overwrite each other's count increment.
   - **Fix**: Reserve usage atomically inside a Firestore `runTransaction()` before calling Gemini (and refund/roll back on failure if desired).

2. **Backend Accepts Unverified Email Accounts**
   - **Where**: [authMiddleware.js](file:///c:/Users/HP/Desktop%20(4180)%20(4180)/Velora/server/middleware/authMiddleware.js#L34-L42)
   - **Issue**: The frontend treats `emailVerified === false` as logged out, but `verifyToken` only checks `adminAuth.verifyIdToken(token)` and never checks `decodedToken.email_verified`.
   - **Loophole**: Anyone can register a throwaway unverified email via Firebase REST/SDK, obtain a valid ID token immediately, and call `/api/advisor` directly, bypassing email verification and multiplying daily limits across fake emails.
   - **Fix**: Reject requests in `verifyToken` with `403` when `!decodedToken.email_verified`.

3. **Cart State Desync (`arrayUnion` vs. Local State)**
   - **Where**: [cartService.js](file:///c:/Users/HP/Desktop%20(4180)%20(4180)/Velora/frontend/src/services/cartService.js#L8-L16), [CartContext.jsx](file:///c:/Users/HP/Desktop%20(4180)%20(4180)/Velora/frontend/src/context/CartContext.jsx#L21-L25)
   - **Issue**: `addToCartFirestore` uses `arrayUnion(product)`, which silently ignores identical objects in Firestore, while `CartContext` unconditionally runs `setCartItems((prev) => [...prev, product])`.
   - **Bug**: Adding the same product twice makes the UI badge say `2`, but refreshing the page drops it back to `1`.
   - **Fix**: Store `{ productId, name, price, quantity }` items and increment `quantity` instead of using `arrayUnion` on raw product objects.

4. **Server Crashes at Import Time Without Credentials**
   - **Where**: [firebaseAdmin.js](file:///c:/Users/HP/Desktop%20(4180)%20(4180)/Velora/server/config/firebaseAdmin.js#L25-L37)
   - **Issue**: If neither `FIREBASE_SERVICE_ACCOUNT` nor `serviceAccountKey.json` exists, `initializeApp()` is skipped, yet lines 36-37 immediately call `getAuth()` and `getFirestore()`, throwing a fatal `FirebaseAppError`. Also, `createRequire` is declared twice (lines 6 & 17).

5. **SerpAPI Search Query Ignores AI Product Names**
   - **Where**: [searchQueryService.js](file:///c:/Users/HP/Desktop%20(4180)%20(4180)/Velora/server/services/searchQueryService.js#L1-L16), [matchProducts.js](file:///c:/Users/HP/Desktop%20(4180)%20(4180)/Velora/server/utils/matchProducts.js#L51-L71)
   - **Issue**: Only one generic SerpAPI query (`"<category> under ₹<budget>"`) is executed, then `matchProducts` tries to find Gemini's 5 exact model names inside that generic list. Furthermore, `coreAiName` splits on `"-"` (`aiName.split("-")[0]`), which truncates hyphenated model names like `Sony WH-1000XM5` or `HP Victus 15-fa0000`.
   - **Impact**: High miss rate (`"No matching shopping links found for this product in India."`) and truncated model matching.
   - **Fix**: Search SerpAPI per recommended product name (e.g., top 3-5 in `Promise.allSettled`), and stop splitting on `"-"` in `getMatchScore`.

### Medium Severity

6. **Google Sign-Up Overwrites Profiles; Google Login Skips Profile Creation**
   - **Where**: [Register.jsx](file:///c:/Users/HP/Desktop%20(4180)%20(4180)/Velora/frontend/src/pages/Register.jsx#L49-L53), [Login.jsx](file:///c:/Users/HP/Desktop%20(4180)%20(4180)/Velora/frontend/src/pages/Login.jsx#L15-L31), [userService.js](file:///c:/Users/HP/Desktop%20(4180)%20(4180)/Velora/frontend/src/services/userService.js#L4-L12)
   - **Bug**: `Register.jsx` calls `setDoc` without `{ merge: true }`, overwriting an existing user's custom `username` and `createdAt` if they click "Sign up with Google". Conversely, `Login.jsx` never calls `createUserProfile`, so brand-new Google users via `/login` have no Firestore profile document.

7. **Missing Route Guards on `/profile` and `/cart`**
   - **Where**: [Profile.jsx](file:///c:/Users/HP/Desktop%20(4180)%20(4180)/Velora/frontend/src/pages/Profile.jsx), [Cart.jsx](file:///c:/Users/HP/Desktop%20(4180)%20(4180)/Velora/frontend/src/pages/Cart.jsx)
   - **Bug**: Unlike `Adviser.jsx`, neither `Profile` nor `Cart` redirects unauthenticated users. Visiting `/profile` logged out shows `"User"` / `"Guest"` with a broken Logout button.

8. **Verify Email Page Dead-Ends on Refresh & Drops Redirect Target**
   - **Where**: [VerifyNotice.jsx](file:///c:/Users/HP/Desktop%20(4180)%20(4180)/Velora/frontend/src/pages/VerifyNotice.jsx#L11-L22)
   - **Bug**: If `auth.currentUser` is `null` (e.g. session lost or navigated directly to `/verify`), the `setInterval` polls forever doing nothing, with no "Resend email" button or redirect to `/login`. It also hardcodes `navigate("/")` instead of honoring `location.state?.from`.

9. **Fragile Gemini JSON Parsing & Missing Request Guards**
   - **Where**: [recommendationService.js](file:///c:/Users/HP/Desktop%20(4180)%20(4180)/Velora/server/services/recommendationService.js#L92-L103), [advisorController.js](file:///c:/Users/HP/Desktop%20(4180)%20(4180)/Velora/server/controllers/advisorController.js#L8-L24), [serpService.js](file:///c:/Users/HP/Desktop%20(4180)%20(4180)/Velora/server/services/serpService.js#L5)
   - **Bug**: Relies on `indexOf("{")` / `lastIndexOf("}")` + `JSON.parse()` instead of Gemini's native `responseMimeType: "application/json"` schema mode. No `query` length limit (allowing huge prompt payloads) and no Axios timeout on SerpAPI calls.

10. **Deployment & Routing Configuration Mismatch**
    - **Where**: [package.json](file:///c:/Users/HP/Desktop%20(4180)%20(4180)/Velora/frontend/package.json#L11-L13), [vite.config.js](file:///c:/Users/HP/Desktop%20(4180)%20(4180)/Velora/frontend/vite.config.js#L6), [App.jsx](file:///c:/Users/HP/Desktop%20(4180)%20(4180)/Velora/frontend/src/App.jsx#L12)
    - **Bug**: Configured for GitHub Pages (`https://shivambhardwajwebdev.github.io/Velora`) via `gh-pages -d dist`, but `vite.config.js` sets `base: "/"` and `BrowserRouter` has no `basename`. Subpath asset loading and page reloads will break on GitHub Pages.

### Low / Code Quality & CSS Bugs

11. **Global CSS Leakage & Selector Typos**:
    - [Auth.css](file:///c:/Users/HP/Desktop%20(4180)%20(4180)/Velora/frontend/src/pages/Auth.css#L24-L33) puts `* { margin: 0; padding: 0; }` and `body` rules globally inside a page stylesheet, while [Cart.css](file:///c:/Users/HP/Desktop%20(4180)%20(4180)/Velora/frontend/src/pages/Cart.css#L2-L9), [Auth.css](file:///c:/Users/HP/Desktop%20(4180)%20(4180)/Velora/frontend/src/pages/Auth.css#L4-L22), and [Profile.css](file:///c:/Users/HP/Desktop%20(4180)%20(4180)/Velora/frontend/src/pages/Profile.css#L2-L20) redefine conflicting `:root` variables (e.g., `--border-color` as `#222222` vs `#e5e7eb`).
    - [Auth.css](file:///c:/Users/HP/Desktop%20(4180)%20(4180)/Velora/frontend/src/pages/Auth.css#L218-L219) has `.auth-footer\np` (missing comma / broken selector) and `.google-icon` vs `className="google_icon"` in [Login.jsx](file:///c:/Users/HP/Desktop%20(4180)%20(4180)/Velora/frontend/src/pages/Login.jsx#L67) & [Register.jsx](file:///c:/Users/HP/Desktop%20(4180)%20(4180)/Velora/frontend/src/pages/Register.jsx#L102).
    - [VerifyNotice.jsx](file:///c:/Users/HP/Desktop%20(4180)%20(4180)/Velora/frontend/src/pages/VerifyNotice.jsx#L29-L35) uses invalid Tailwind classes `text-black-300` and `text-black-400`.
    - [Adviser.css](file:///c:/Users/HP/Desktop%20(4180)%20(4180)/Velora/frontend/src/pages/Adviser.css#L388) sets `max-width: 30%` on `.usage-indicator`, cramping it on mobile screens.
12. **Login UX & Error Handling Gaps**:
    - [Login.jsx](file:///c:/Users/HP/Desktop%20(4180)%20(4180)/Velora/frontend/src/pages/Login.jsx#L56-L63) is missing a `<form onSubmit>` (pressing `Enter` won't log in) and duplicates `handleAuthAction` / `handleLogin`.
    - [Adviser.jsx](file:///c:/Users/HP/Desktop%20(4180)%20(4180)/Velora/frontend/src/pages/Adviser.jsx#L58-L111) uses native `alert()` popups instead of inline UI error banners, and runs a redundant `auth.onAuthStateChanged` listener alongside `useAuth()`.
13. **Security / Package Bloat**:
    - [frontend/package.json](file:///c:/Users/HP/Desktop%20(4180)%20(4180)/Velora/frontend/package.json#L16-L19) lists `@google/generative-ai` and `dotenv` as frontend dependencies even though they are backend-only.
    - [server.js](file:///c:/Users/HP/Desktop%20(4180)%20(4180)/Velora/server/server.js#L17) uses open `app.use(cors())` without origin restrictions.

---

## 4. Good Features (What Works Well)

1. **End-to-End AI Buying Advisor (`Adviser.jsx` + `server/`)**:
   - Actually integrates Gemini 2.5 Flash + SerpAPI Google Shopping India + Firebase Auth into a cohesive product-recommendation and price-comparison workflow.
   - Displays ranked cards (`Rank #1`..`#5`), pros/cons lists, editor verdicts, skeleton loaders, seller thumbnails, prices, ratings, and direct `Buy` links.
2. **Server-Side Token Verification (`authMiddleware.js`)**:
   - Derives `uid` strictly from the verified Firebase ID token on the backend instead of trusting user IDs from the request body.
3. **Daily Quota Tracking & UI Feedback (`usageService.js` + `Adviser.jsx`)**:
   - Exposes `GET /api/advisor/usage` so the UI proactively shows `Daily Limit Remaining: X` and disables the prompt box when `remainingLimit === 0`.
4. **Resilient SerpAPI Fallback (`advisorService.js`)**:
   - Wraps `searchProducts` in `try/catch` so if SerpAPI fails or runs out of quota, the user still gets the AI recommendations rather than a full 500 failure.
5. **Email Verification Auto-Redirect (`VerifyNotice.jsx`)**:
   - Polls `auth.currentUser.reload()` every 3 seconds and automatically redirects once the user clicks the email link.
6. **Clean Service/Context Separation**:
   - Splitting `api.js`, `authService.js`, `cartService.js`, `userService.js`, and React Contexts keeps the codebase modular and easy to refactor.

---

## 5. "Bekar" Features (Useless, Dead, or Half-Baked)

| Feature | Location | Why It's "Bekar" (Useless / Half-Baked) |
| :--- | :--- | :--- |
| **Wishlist Heart Icon** | [Navbar.jsx](file:///c:/Users/HP/Desktop%20(4180)%20(4180)/Velora/frontend/src/components/Navbar.jsx#L50-L52) | Purely decorative icon — no `onClick`, no state, no wishlist page. |
| **Navbar Links (`Shop`, `New Arrivals`, `Deals`)** | [Navbar.jsx](file:///c:/Users/HP/Desktop%20(4180)%20(4180)/Velora/frontend/src/components/Navbar.jsx#L25-L31) | All three link to `"/"` identically (`Best Sellers` is commented out). |
| **`SHOP NOW` & `View All` CTAs** | [Home.jsx](file:///c:/Users/HP/Desktop%20(4180)%20(4180)/Velora/frontend/src/pages/Home.jsx#L45-L58) | `SHOP NOW` button has no `onClick`; `View All` is an `<a href="#">` dead link. |
| **Dummy Storefront Catalog** | [ProductContext.jsx](file:///c:/Users/HP/Desktop%20(4180)%20(4180)/Velora/frontend/src/context/ProductContext.jsx#L12-L17) | Only 4 hardcoded mock products (`Nova Buds Pro 2`, etc.), all sharing `"Feature: cutting-edge tech"`, with no detail pages or connection to AI Advisor products. |
| **Unfinished Cart & Fake Checkout** | [Cart.jsx](file:///c:/Users/HP/Desktop%20(4180)%20(4180)/Velora/frontend/src/pages/Cart.jsx#L23-L39) | Cannot remove items, adjust quantities, or see a total; `Proceed to Checkout` has no `onClick` handler. |
| **Dead `ProductCard.jsx` Component** | [ProductCard.jsx](file:///c:/Users/HP/Desktop%20(4180)%20(4180)/Velora/frontend/src/components/ProductCard.jsx) | Never imported anywhere; `Home.jsx` duplicates its own card markup. |
| **Unused AI Output & Dead State** | [recommendationService.js](file:///c:/Users/HP/Desktop%20(4180)%20(4180)/Velora/server/services/recommendationService.js#L29-L39), [Adviser.jsx](file:///c:/Users/HP/Desktop%20(4180)%20(4180)/Velora/frontend/src/pages/Adviser.jsx#L21-L22) | Gemini spends tokens generating `bestFor`, `avoidIf`, `whyChosen`, `requirements`, and `searchQuery` — the frontend stores `requirements` & `searchQuery` in unused state and never renders `bestFor`, `avoidIf`, or `whyChosen`. |
| **Empty Backend Stubs** | `server/config/firebase.js`, `server/services/firebaseService.js` | Both are 0-byte empty files. |
| **Unused Import & Repo Clutter** | [Navbar.jsx](file:///c:/Users/HP/Desktop%20(4180)%20(4180)/Velora/frontend/src/components/Navbar.jsx#L7), `frontend/commits.*` | `Navbar.jsx` imports `Adviser` without using it; `commits.csv/tsv/txt` and default Vite `README.md` clutter `frontend/`. |
| **Search Bar on Non-Home Pages** | [Navbar.jsx](file:///c:/Users/HP/Desktop%20(4180)%20(4180)/Velora/frontend/src/components/Navbar.jsx#L34-L43) | Typing in search while on `/ai_adviser`, `/cart`, or `/profile` silently filters `Home` without navigating or showing feedback. |

---

## 6. Recommended Fix Priority

1. **Fix Security & Quota Loopholes First**:
   - Enforce `decodedToken.email_verified` in `authMiddleware.js`.
   - Use a Firestore transaction in `usageService.js` before calling Gemini.
   - Add `query` length limits, Axios timeout, and Gemini `responseMimeType: "application/json"`.
2. **Improve AI + SerpAPI Matching**:
   - Query SerpAPI for the actual recommended product names from Gemini instead of a single generic `"<category> under ₹<budget>"` query, and remove `.split("-")` truncation in `matchProducts.js`.
   - Render `bestFor`, `avoidIf`, `whyChosen`, and `requirements` in `Adviser.jsx` (or remove them from the Gemini prompt to save tokens & latency).
3. **Clean Up Auth & Storefront**:
   - Wrap `/profile`, `/cart`, and `/ai_adviser` in a shared `<ProtectedRoute>` component.
   - Use `{ merge: true }` in `createUserProfile` and call it on Google login too if missing.
   - Either make Cart & Wishlist real (remove/quantity/total/checkout or "Save AI Recommendations") or remove dead links/buttons (`SHOP NOW`, `View All`, Heart icon, `ProductCard.jsx`, empty server files, unused `frontend` dependencies).
