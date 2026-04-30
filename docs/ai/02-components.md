# Components

## UI Base (src/components/ui/)
| Component | File | Notes |
|-----------|------|-------|
| Button | Button.jsx | chakra: colorScheme, variant, size |
| Card | Card.jsx | title prop, children |
| GlassCard | GlassCard.jsx | backdrop-filter blur |
| Input | Input.jsx | label + input stack |
| Tabs | Tabs.jsx | Root/List/Trigger/Content pattern |
| FancyNumberInput | FancyNumberInput.jsx | numeric with stepper |
| Sparkline | Sparkline.jsx | small inline SVG chart |
| TooltipIcon | TooltipIcon.jsx | info icon + tooltip |
| PageTransition | PageTransition.jsx | framer-motion wrapper |
| toaster | toaster.jsx | useToast wrapper |

## Charts (src/components/charts/)
All wrap `echarts-for-react`. `index.js` exports named.
Each accepts `trades` prop (except equity variants which use computed series).

### Equity/Curve
- `EChartsEquityCurve` - balance over time, `isMini` for 60px sparkline
- `EChartsEquityRaceChart` - multiple strategies racing
- `EChartsEquityComparison` - strategy A vs B

### Distribution
- `EChartsReturnsHistogram` - P&L distribution
- `EChartsTimeDistribution` / `EChartsTimeDistributionBar` - hour/day heatmap
- `EChartsStreakDistributionChart` - win/loss streak lengths
- `EChartsUnderwater` / `EChartsUnderwaterComparison` - drawdown over time
- `EChartsDurationAnalysis` / `EChartsDurationScatter` / `EChartsDurationReturnScatter`

### Performance
- `EChartsMonthlyPerformance` - month grid heatmap
- `EChartsWeekHourPerformance` - day×hour heatmap
- `EChartsRollingMetrics` - rolling Sharpe/MDD
- `EChartsRollingPortfolioExpectancy`
- `EChartsStagnationAnalysis` - underperformance periods

### Strategy Analysis
- `EChartsExpectancyBreakdown` - by strategy group
- `EChartsExpectancyMatrix` - strategy vs symbol grid
- `EChartsExpectancyRanking` - strategies ranked
- `EChartsStrategyRadar` - multi-metric radar per strategy
- `EChartsStrategyScatter` - strategy scatter plot
- `EChartsStrategyDispersion` - daily P&L dispersion per strategy
- `EChartsStrategyCorrelation` - strategy correlation matrix
- `EChartsMonteCarloLines` - stochastic equity curves
- `EChartsOptimizationArea` - parameter sweep heatmap
- `EChartsOptimizationMatrix` - 2D param grid colored by metric

### Risk
- `RiskOfRuinSimulator` - risk of ruin calculator
- `KellyCriterion` - Kelly % calculator
- `ScenarioSimulator` - what-if scenarios
- `RobustnessMetrics` - robustness scoring
- `StabilityAnalysis` - stability metrics
- `OutlierAnalysis` / `EChartsOutlierAnalysis`

### MAE/MFE
- `EChartsMaeMfeScatter` - MAE vs MFE scatter

### Other
- `EChartsBarChart` - generic bar, `isMini` for sparkline
- `EChartsHeatmap` - generic heatmap
- `EChartsCalendarHeatmap` - calendar grid
- `EChartsProbabilityChart` / `EChartsProbabilityConeChart`
- `EChartsRMultipleChart` - R multiples distribution
- `EChartsCorrelationMatrix` - correlation heatmap
- `EChartsClusterScatter` - KMeans scatter
- `EChartsEfficiencyScatter` - efficiency metric

## Calendar (src/components/calendar/)
- `YearlyHeatmap` - 52-week grid, swatches
- `WeekSidebar` - 7-day cards for selected week
- `DayDetailModal` / `WeekDetailModal` - trade lists + metrics
- `EventWithTooltip` - RBC event with tooltip
- `Toolbar` - custom RBC toolbar

## Layout
- `Sidebar` (layout/Sidebar.jsx) - nav, collapsible, badge for trade count

## Feature Components
- `Overview` - main dashboard with all charts
- `MonthlyTradesCalendar` - react-big-calendar wrapper
- `TradesTable` - sortable virtualized table
- `FilterBar` - global filter inputs (date, symbol, comment, type, days, hours, duration)
- `ComparisonMode` - multi-strategy comparison
- `PortfolioOptimizer` / `PortfolioOverview`
- `WeightEditor` - strategy weight editor
- `ThresholdEditor` - alert thresholds
- `LiveOpsSimulator` - live operations
- `StrategyBenchmark` / `StrategyKpiCards` / `StrategyReport`
- `RegimeSegmentation` - market regime analysis
- `DetailedReportModal`
- `ConfidenceIntervalCard`
- `StrategyGatingDetails`
- `StrategyComparisonModal`
- `LiveOpsSimulator`
- `MetricsSummary`
- `Filters`

## Features
### Risk
- `RiskDashboard` - main risk management page (3 tabs: dashboard/personal/funded)
- `RiskSummaryCards` - aggregated risk KPIs
- `RiskProfileList` - searchable/sortable list of profiles
- `RiskProfileCard` - single profile card
- `RiskFilterBar` - filter/sort risk profiles
- `RiskSimulator` - drawer simulator
- `RiskAlerts` - threshold alerts

### Strategy
- `selectors.js` - `selectFilteredTrades`, `applyWeights`
- `useStrategyStore` (inline?)