# Metatrader Analyzer

SPA enfocada en análisis cuantitativo de estrategias de trading. Procesa archivos CSV de MetaTrader para ofrecer métricas, simulaciones y visualizaciones sin backend (Local-First).

## Stack
- **Core:** React 19 + Vite + React Router v7
- **Estado:** Zustand v5 (con persistencia)
- **UI:** Chakra UI v3 + Framer Motion
- **Gráficos:** Apache ECharts v6
- **Datos:** PapaParse (CSV) + date-fns
- **Performance:** Web Workers + react-virtuoso

## Comandos
```bash
npm run dev      # Dev server en localhost:5173
npm run build    # Build producción
npm run preview  # Preview del build
```

## Arquitectura
- `src/components/` — UI reusable y 30+ gráficos ECharts
  - `calendar/` — Componentes de calendario (YearlyHeatmap, WeekDetailModal, etc.)
  - `ui/` — Componentes base (Button, Card, GlassCard, Input)
  - `layout/` — Layout principal (Sidebar)
- `src/pages/` — Vistas: Dashboard, Riesgo, MAE/MFE, Expectativa
- `src/store/` — Estado Zustand (datos, filtros, preferencias)
- `src/workers/` — Web Workers para cálculos pesados (Monte Carlo, Ruina, KMeans)

## Flujo de Datos
1. CSV ingestion con PapaParse
2. Almacenamiento en Zustand store
3. Filtrado reactivo
4. Cálculos intensivos via Web Workers
5. Renderizado ECharts optimizado

## Convenciones
- Componentes: PascalCase (DayDetailModal.jsx)
- Hooks: camelCase con prefijo use (useStore.js)
- Workers: suffijo .worker.js
- commits: estilo conventional (feat:, fix:, refactor:)

## Notas
- Los cálculos de Monte Carlo y Riesgo de Ruina corren en Web Workers para no bloquear la UI
- Los gráficos ECharts usan lazy loading para performance
