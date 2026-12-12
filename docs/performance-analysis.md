# Performance Analysis: 500+ Activity Dataset

## Observed Bottlenecks
When seeding 520+ activities across seven day columns without render isolation, two primary bottlenecks occur during high-frequency interactions such as typing in the search bar or editing a single activity:
1. **DOM Node Saturation:** Mounting over 500 full `ActivityCard` trees simultaneously creates thousands of nested DOM nodes, increasing layout recalculation and style paint times during scroll and filter updates.
2. **Cascading Sibling Re-renders:** Inline callback props passed from `App.jsx` recreate new function references on every state update, causing `DayColumn` and every child `ActivityCard` across unaffected days to re-render even when only one card changes.

## Applied Optimizations
1. **Viewport Windowing (`DayColumn.jsx`):** Columns exceeding 30 cards switch to custom virtualized rendering (`ITEM_HEIGHT = 152px`, `OVERSCAN = 5`), mounting only ~8–10 visible cards per column instead of 70+ while maintaining accurate scroll container height.
2. **Memoization & Reference Stability:** Wrapping `ActivityCard` and `DayColumn` in `React.memo`, memoizing filtered lists and rollups with `useMemo`, and stabilizing CRUD handlers with `useCallback` ensures only the modified column commits updates in the React Profiler flamegraph.
3. **Route/Modal Code Splitting:** Lazy-loading `ActivityDetailModal` and `ConflictModal` via `React.lazy` keeps initial bundle parsing lean.
