# Workers

`analysis.worker.js` routes messages by `type` field.

## Message Format
Request: `{ type, payload, id }`
Response: `{ type: resType, result, success }` or `{ type, id, error, success: false }`

## Handlers
| Type | Handler | Output |
|------|---------|--------|
| `MAE_MFE_ANALYSIS` | maeMfeHandler | MAE/MFE stats per trade |
| `RISK_OF_RUIN` | riskHandler | Risk of ruin metrics |
| `MONTE_CARLO` | monteCarloHandler | Simulated equity curves |
| `CORRELATION_MATRIX` | correlationHandler | Strategy correlation matrix |
| `RR_SIMULATION` | rrSimulationHandler | Reward/risk sim |
| `RUN_OPTIMIZATION_MATRIX` | optimizationHandler | Parameter optimization grid |
| `RUN_KMEANS_CLUSTERING` | clusteringHandler | KMeans clusters |
| `RUN_DURATION_ANALYSIS` | durationHandler | Duration analysis |
| `RUN_SMART_INSIGHTS` | insightsHandler | AI-like insights |
| `RUN_ANOMALY_DETECTION` | anomalyHandler | Anomaly flags |
| `RUN_COMPARISON_ANALYSIS` | comparisonHandler | Strategy comparison |
| `RUN_ADVANCED_EXPECTANCY` | expectancyHandler | Advanced expectancy |
| `RUN_EFFICIENT_FRONTIER` | expectancyHandler | Efficient frontier |

## Utility Modules
- `utils/math.js` - stdev, sharpe, sortino, kelly, percentiles
- `utils/simulation.js` - Monte Carlo, random sampling
- `utils/clustering.js` - KMeans implementation