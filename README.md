# RouteLedger — Smart Trip & Itinerary Planner

An offline-first collaborative single-page trip and itinerary planner built with React, JavaScript, Tailwind CSS, and Mock Service Worker (MSW). It features real-time duration and budget rollups, multi-currency display (`L.E.`, `USD`, `EUR`), HTML5 drag-and-drop sequencing, bidirectional URL-synced filtering, multi-level undo/redo history, and optimistic UI synchronization with rollback and conflict resolution.

---

## 1. Project Setup & Scripts

### Prerequisites
- Node.js 18+ and npm

### Installation
1. Clone the repository and install dependencies:
   ```bash
   npm install
   ```
2. Initialize the Mock Service Worker (MSW) script in `public/`:
   ```bash
   npx msw init public/ --save
   ```
3. Start the development server:
   ```bash
   npm run dev
   ```
   The application will be available at `http://localhost:5173`.

### Available Scripts
- `npm run dev` — Starts the Vite development server with Hot Module Replacement (HMR).
- `npm run build` — Generates the production build in `dist/` with code-split modal chunks.
- `npm run preview` — Serves the production build locally for verification.
- `npm run lint` — Runs ESLint (`eslint-plugin-react`, `eslint-plugin-react-hooks`, `eslint-plugin-jsx-a11y`) with `--max-warnings 0`.

### Seeding the 500+ Activity Dataset
To test column virtualization and profile rendering performance with a large dataset:
1. Run the app with `npm run dev`.
2. Click the **Seed 500+** button in the top-right controls of the `Header`.
3. This invokes `generateSeedTrip(520)` from `src/utils/helpers.js`, populating 7 active day columns with 520+ realistic activities across `Transit`, `Food`, `Sightseeing`, and `Hotel` categories and saving them to `localStorage`. Any column with more than 30 visible cards automatically switches to windowed rendering.
4. To reset back to the default itinerary, clear `localStorage` via DevTools (`localStorage.clear(); location.reload();`).

---

## 2. Architecture & Engineering Trade-offs

### Component Hierarchy
The application separates persistent domain state from transient UI state through a clear component hierarchy. `TripProvider` wraps `PlannerWorkspace` (`src/App.jsx`), which manages ephemeral interface state including active modal visibility, confirmation dialogs, Dark/Light theme, display currency, and search/tag filters. Beneath the workspace, `Header` displays live trip spend against the configurable budget and sync simulation controls, `Toolbar` handles search input and category filter toggles, and `ItineraryBoard` (protected by `ErrorBoundary`) renders active `DayColumn` components. Each `DayColumn` computes its own duration and cost rollups and renders memoized `ActivityCard` items. Heavy dialogs (`ActivityDetailModal` and `ConflictModal`) are code-split using `React.lazy` and `React.Suspense` so their bundles load only when needed.

### State & URL Synchronization
All persistent trip data is managed via `useReducer` + Context (`src/context/tripReducer.js`) using a `{ past, present, future }` history structure capped at 30 steps for multi-level Undo/Redo (`Ctrl/Cmd + Z` and `Ctrl/Cmd + Y`). Inside `present`, activities are normalized in a flat dictionary keyed by UUID v4 (`activities[id]`), while each day column stores an ordered `activityIds` array. This trade-off avoids deep nested cloning during single-card edits and keeps lookups and updates at $O(1)$ complexity. Active search queries and tag filters are intentionally kept outside the reducer and synchronized bidirectionally with `window.location.search` using `URLSearchParams`, `window.history.replaceState`, and a `popstate` listener. Decoupling filters from global state enables shareable, refresh-safe filtered views without mutating stored trip data or cluttering undo history.

### Optimistic UI Rollback & Sync Flow
Every mutation flows through `mutateOptimistically` in `TripProvider.jsx`. Before dispatching an action, the provider captures a pre-mutation snapshot (`presentRef.current`) and updates the UI immediately so daily rollups recalculate with zero perceived latency. When offline, mutations are appended to a `localStorage`-persisted queue and flushed automatically via both `window.addEventListener("online", ...)` and a 45-second polling interval. When online, MSW intercepts `POST /api/trip/sync`. If the simulated server returns HTTP `500`, the provider dispatches `ROLLBACK` with the captured snapshot and alerts the user via `Toast`. If MSW returns HTTP `409` for a version mismatch, `ConflictModal` highlights differing fields between the local draft and server record so the user can choose "Keep My Version" or "Use Server Version".

### Performance Optimizations
Instead of adding a third-party virtualization dependency, `DayColumn.jsx` implements custom viewport windowing (`ITEM_HEIGHT = 152px`, `OVERSCAN = 5`) whenever a column exceeds 30 cards, mounting only the visible slice while preserving total scroll height. Pairing this with `React.memo` on `ActivityCard` and `DayColumn`, `useMemo` for filtered lists and rollups, and `useCallback` for CRUD handlers prevents sibling columns from re-rendering during single-card edits or filter typing.

### UI Debugging Challenge Solved
During strict accessibility linting (`eslint-plugin-jsx-a11y`), attaching `onKeyDown` handlers directly to `<div role="dialog">` and `<div role="alertdialog">` triggered `jsx-a11y/no-noninteractive-element-interactions` errors. Moving the `Escape` dismissal and `Tab` focus-trap listener out of JSX props and into a `document`-level `useEffect` hook with proper cleanup in `ActivityDetailModal`, `ConflictModal`, and `ConfirmDialog` resolved all lint errors while ensuring reliable keyboard trapping regardless of which child element held focus.