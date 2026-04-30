# Analysis: App State vs CLAUDE.md

## STACK CONGRUENCE
| Claim | Reality | Status |
|-------|---------|--------|
| Chakra UI v3 | `@chakra-ui/react` v3.28 + `defaultSystem` | OK |
| Framer Motion | v12 | OK |
| react-virtuoso | v4.14 installed | NOT USED |
| ECharts v6 | `echarts` v6 + `echarts-for-react` | OK |
| Local-first, no backend | 100% client-side | OK |

## ARCHITECTURE CONGRUENCE
| CLAUDE.md | App |
|----------|-----|
| `src/components/ui/` | EXISTS: Button, Card, GlassCard, Input, Tabs, FancyNumberInput |
| `src/components/calendar/` | EXISTS: YearlyHeatmap, WeekSidebar, DayDetailModal, WeekDetailModal |
| `src/components/layout/` | EXISTS: Sidebar |
| `src/pages/` | Dashboard, Trades, OverviewPage, RiskManagement, DataCleaner, ExpectancyAnalysis, MaeMfeAnalysis, Selection | OK |
| `src/store/` | useStore, useRiskStore, usePrefsStore | OK |
| `src/workers/` | analysis.worker.js + 11 handlers | OK |

## CSS CHAOS (MAJOR)
`index.css` (legacy) + `App.css` (1409 lines) BOTH define CSS vars. Two systems fighting:
- Custom CSS drives layout (`.layout`, `.sidebar`, `.card`)
- Chakra components use `colorScheme`, `variant`, `size` props

## PAGES STATUS
| Page | Status |
|------|--------|
| Dashboard | DONE - CSV upload, KPI cards, Overview |
| Trades | DONE - Calendar + Table + mini analytics toggle |
| OverviewPage | DONE - Filtered Overview wrapper |
| RiskManagement | DONE - RiskDashboard with 3 tabs (dashboard/personal/funded) |
| ExpectancyAnalysis | DONE - Advanced expectancy, Kelly, Monte Carlo, portfolio builder, what-if |
| MaeMfeAnalysis | DONE - MAE/MFE scatter, optimization, clustering, anomaly detection, Monte Carlo |
| Selection | DONE - Strategy ranking, portfolio optimizer, correlation matrix |
| DataCleaner | DONE - CSV editor (text + table), bulk edit, row management |

## WORKER HANDLERS (11)
maeMfe, riskOfRuin, monteCarlo, correlation, rrSimulation, optimizationMatrix, kMeans, duration, smartInsights, anomalyDetection, comparison, advancedExpectancy, efficientFrontier