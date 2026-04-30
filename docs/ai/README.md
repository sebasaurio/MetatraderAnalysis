# AI Context Index

## Stack
React 19, Vite, React Router v7, Chakra UI v3, Zustand v5, ECharts 6, PapaParse, date-fns, Framer Motion, Web Workers.

## Docs
01-architecture.md - stack, directories, routes, data model, filtering
02-components.md - UI base, 30+ charts, calendar, feature components
03-state.md - Zustand stores (useStore, useRiskStore, usePrefsStore)
04-workers.md - Web Worker message routing, handlers, utility modules

## Conventions
- Components: PascalCase (DayDetailModal.jsx)
- Hooks: camelCase + `use` prefix (useStore.js)
- Workers: suffixed `.worker.js`
- Commits: conventional (feat:, fix:, refactor:)