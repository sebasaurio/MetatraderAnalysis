# Architecture

## Stack
- React 19 + Vite + React Router v7
- Chakra UI v3 (Provider: `defaultSystem`)
- Zustand v5 (persist middleware)
- Apache ECharts 6 via `echarts-for-react`
- PapaParse v5 (CSV)
- date-fns v4
- Framer Motion v12
- Web Workers (heavy calcs)

## Directory Structure
```
src/
  components/
    charts/          # 30+ ECharts wrappers
    calendar/       # YearlyHeatmap, WeekSidebar, DayDetailModal
    layout/          # Sidebar
    ui/              # Button, Card, GlassCard, Input, Tabs, etc.
  features/
    risk/            # RiskDashboard, RiskProfileCard, RiskSimulator
    strategy/        # selectors
    trades/          # selectors
  pages/
    Dashboard.jsx    # CSV upload + KPI cards + Overview
    Trades.jsx        # Calendar + Table + mini analytics
    OverviewPage.jsx # Filtered Overview
    RiskManagement.jsx # RiskDashboard wrapper
    DataCleaner.jsx
    ExpectancyAnalysis.jsx
    MaeMfeAnalysis.jsx
    Selection.jsx
  routes/
    Layout.jsx        # Sidebar + Outlet
    ChartRoute.jsx
  store/
    useStore.js       # Trades, filters, strategies
    useRiskStore.js   # Risk profiles (personal/funded)
    usePrefsStore.js  # User preferences
  workers/
    analysis.worker.js # Message router
    analysis/handlers/ # maeMfe, monteCarlo, risk, correlation, etc.
  services/
    csv.js            # PapaParse wrapper + normalization
  shared/
    config/          # format, risk, alerts
    constants/       # colors, dashes
    utils/           # series
```

## Routes
```
/              -> Dashboard
/trades        -> Trades
/overview      -> OverviewPage
/risk          -> RiskManagement
/expectancy    -> ExpectancyAnalysis
/maemfe        -> MaeMfeAnalysis
/selection     -> Selection
```

## Data Model (Trade)
```js
{
  type, ticket, symbol, lots, side,
  openPrice, closePrice,
  openTime, closeTime, openDate, closeDate,
  profit, swap, commission, netProfit,
  tp, sl, pips, result,
  durationHours, magic,
  comment, commentRaw, strategy,
  account, operationType
}
```

## Filtering Pipeline
1. `selectFilteredTrades(trades, filters, selectedStrategies)` - date range, symbol, comment, type, day/hour/duration
2. `applyWeights(trades, strategyWeights)` - multiply numeric fields by strategy weight