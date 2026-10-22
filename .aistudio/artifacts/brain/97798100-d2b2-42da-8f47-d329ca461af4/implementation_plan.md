# Lite Mode for Low-End Devices & Theme-Adaptive Loading Screens

A high-performance Lite Mode engineered specifically for low-end mobile devices and resource-constrained environments. It eliminates heavy GPU-intensive animations, removes backdrop-blur filters, applies clean flat solid theme colors, throttles background network and API calls, and automatically persists user preferences across sessions. The system also introduces the `/lite` direct URL route with a confirmation banner, places a floating quick badge and Settings toggle, and updates the app loading screen to dynamically reflect the selected theme palette in both normal and lite modes without decorative emojis.

## User Review & Critical Decisions

> [!IMPORTANT]
> The design choices confirmed in Phase 1 and follow-up user refinements have been fully implemented and verified:
> - **Button Placement**: Dedicated toggle switch inside the Settings & Preferences menu only (floating badge removed per user preference).
> - **Lighter Surface Colors**: In Lite Mode, themes now use elevated, lighter background tones (`#1c2d52`, `#1a3d2e`, `#3d1d2b`, `#332f28`, `#3a2c1f`, `#351d54`, `#1d314e`) with high-contrast borders and bubbles instead of pitch-black surfaces, maintaining zero blur filters for maximum FPS.
> - **`/lite` Route Behavior**: Directly enables Lite Mode, persists the preference permanently to local storage and user profile, updates URL, and displays a clean confirmation banner.
> - **Theme-Adaptive Loading Screen (All Themes)**: The loading screen dynamically adapts its background atmosphere, animated orbs, rotating accent rings, center emblems, and glowing progress indicators to match every theme (`Midnight`, `Forest`, `Crimson`, `Luxury`, `Egypt`, `Vibrant`, and `Liquid Glass`) rather than just Liquid Glass or Cyber Stars.
> - **System Update Log**: Comprehensive changelog entries in both Arabic and English added to the top of the release notes in `UPDATES`.

---

## 1. Overview & Core Concept

- **What It Does**:
  - Provides a single global toggle for Lite Mode that disables all CSS keyframe animations, Framer Motion springs, cyber star particle fields, and blur scrims.
  - Switches UI components to solid flat theme surfaces with crisp contrast.
  - Optimizes network utilization by throttling presence updates, extending debounce thresholds, and reducing non-critical API requests.
  - Automatically activates whenever a user visits `https://.../lite` or reopens the app after previously enabling Lite Mode.
- **Target Devices**: Budget smartphones, low-spec tablets, battery-saver modes, and devices on metered or high-latency mobile data.
- **Key Value**: Delivers 60 FPS fluid touch navigation, near-zero GPU memory usage, reduced thermal throttling, and faster boot times.

---

## 2. User Experience & Visual Design

### Key User Flows

1. **Direct URL Activation (`/lite`)**:
   - User opens or is directed to `/lite`.
   - The application instantly flags `isLiteMode = true`, saves `memuer_lite_mode = "true"` in `localStorage`, and updates Firestore user preferences.
   - A non-intrusive floating confirmation banner appears: *"Lite Mode activated: animations and blur filters disabled for maximum performance."* / *"تم تفعيل الوضع الخفيف: تم إيقاف التأثيرات لتوفير الأداء والبطارية."* with a quick "Dismiss" or "Revert" action.
   - Smoothly rewrites the browser address bar to `/` via `history.replaceState`.

2. **Quick-Access Floating Badge & Settings Toggle**:
   - A minimalist, compact floating badge (e.g. `Zap` icon with "Lite" label) anchored in the bottom-right or top control bar (with touch target $\ge 44 \times 44\text{px}$) lets users toggle between Lite and Standard modes instantly.
   - In **Settings & Preferences**, a dedicated "Performance & Lite Mode" section displays full status details, battery savings summary, and explicit toggles.

3. **Flat Solid Theme Colors (No Blurs)**:
   - Replaces `.backdrop-blur-*` and `liquid-glass-panel` with solid hex backgrounds matching each theme:
     - `Liquid Glass`: Solid deep oceanic navy (`#020712`) with flat cyan borders.
     - `Midnight`: Solid cyber midnight (`#02040b`) with flat sky blue borders.
     - `Forest`: Solid deep emerald dark (`#020c08`) with flat mint borders.
     - `Crimson`: Solid dark ruby (`#0e0206`) with flat rose borders.
     - `Luxury`: Solid pure obsidian (`#050505`) with flat gold hairline borders.
     - `Egypt`: Solid onyx stone (`#0b0704`) with flat desert gold borders.
     - `Vibrant`: Solid deep amethyst (`#080212`) with flat purple borders.
   - Chat bubbles render as solid high-contrast cards with zero shadow blur computations.

4. **Theme-Adaptive Loading Screen (All Modes)**:
   - Replaces any generic yellow-only loading elements with dynamic styling tied to `themeName`:
     - Primary accent ring, central emblem, and progress bars adopt the theme's core color token.
     - In Lite Mode, the loading screen renders with zero spinning particle trails or canvas loops, displaying a clean linear progress indicator.
     - Zero unnecessary decorative emojis throughout the loading interface.

---

## 3. Key Product Decisions & Trade-Offs

- **Decision 1: Persistence Strategy**
  - *Chosen Approach*: Immediate write to `localStorage.setItem('memuer_lite_mode', 'true')` plus background sync to Firestore `user.preferences.liteMode`.
  - *Why*: Synchronous `localStorage` read allows the app to boot immediately in Lite Mode on the very first render frame before Firestore auth completes, preventing UI flashes or animation stutter.
- **Decision 2: API Call Throttling**
  - *Chosen Approach*: In Lite Mode, increase presence heartbeat intervals from 30s to 90s, suppress non-essential background activity polling, and debounce chat typing status signals.
  - *Why*: Substantially decreases background thread wakeups, battery drain, and cloud function invocations on low-end hardware.
- **Decision 3: Single Global State Integration**
  - *Chosen Approach*: Introduce `isLiteMode` into `App.tsx` and pass down through existing theme objects, automatically setting `stopAllAnimations = true` and `enableCyberStars = false`.
  - *Why*: Perfectly integrates with existing architecture without refactoring existing subcomponents.

---

## 4. Technical Architecture & Component Flow

```
┌─────────────────────────────────────────────────────────────┐
│             Route & Storage Initialization                  │
│   (window.location.pathname === '/lite' || localStorage)    │
└──────────────────────────────┬──────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────┐
│                 App State: isLiteMode = true                │
│                                                             │
│  ├─ localStorage: 'memuer_lite_mode' = 'true'               │
│  ├─ Firestore: sync user.preferences.liteMode               │
│  ├─ Animations: all keyframes & particle meshes disabled    │
│  ├─ CSS: blur filters stripped, solid theme colors applied  │
│  └─ Network: heartbeat & typing broadcast intervals reduced │
└──────────────┬──────────────────────────────┬───────────────┘
               │                              │
               ▼                              ▼
┌──────────────────────────────┐┌──────────────────────────────┐
│  Theme-Adaptive Loading UI   ││     Interface Handlers       │
│ • Colors match active theme  ││ • Floating Quick Badge       │
│ • Zero heavy blur/particles  ││ • Settings Menu Full Toggle  │
│ • Clean progress indicator   ││ • Banner on /lite activation │
└──────────────────────────────┘└──────────────────────────────┘
```

### Component & File Mapping
- `src/App.tsx`:
  - Route listener for `/lite` (enables Lite Mode, displays activation banner, updates URL).
  - `isLiteMode` state initialized from `localStorage.getItem('memuer_lite_mode') === 'true'` or `/lite` pathname.
  - Pass `isLiteMode` to `currentTheme` and loading screens.
  - Floating Lite Mode badge with `Zap` icon and active state indicator.
  - Themed loading screen color adaptation using `getThemeAccent(themeName)`.
- `src/components/FullscreenSettingsModal.tsx`:
  - Add "Performance & Lite Mode" toggle with descriptive low-end device explanation.
- `src/components/popcorn/PopcornLoadingScreen.tsx`:
  - Accept `themeName` prop to theme background glows and progress highlights dynamically across all themes, disabling physics tosses when Lite Mode is active.
