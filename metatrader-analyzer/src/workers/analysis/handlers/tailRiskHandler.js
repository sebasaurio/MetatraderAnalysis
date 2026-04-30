/**
 * Tail Risk Handler — VaR and CVaR (Expected Shortfall)
 * Uses historical simulation approach
 */
export const calculateTailRisk = ({ trades, confidenceLevel = 0.95 }) => {
  if (!trades || trades.length < 3) {
    return { var: 0, cvar: 0, confidenceLevel, trades: 0 }
  }

  const returns = trades
    .map(t => Number(t.netProfit || 0))
    .filter(v => Number.isFinite(v))
    .sort((a, b) => a - b)

  const n = returns.length

  // VaR at confidenceLevel (e.g., 0.95 = 5th percentile)
  const varIndex = Math.floor(n * (1 - confidenceLevel))
  const varValue = returns[varIndex] || 0

  // CVaR / Expected Shortfall = average of all losses beyond VaR
  const tailLosses = returns.slice(0, varIndex + 1)
  const cvarValue = tailLosses.length > 0
    ? tailLosses.reduce((a, b) => a + b, 0) / tailLosses.length
    : 0

  // Additional percentiles
  const percentiles = [0.90, 0.95, 0.99].map(p => {
    const idx = Math.floor(n * (1 - p))
    return { p: p * 100, value: returns[idx] || 0 }
  })

  // Statistics
  const mean = returns.reduce((a, b) => a + b, 0) / n
  const variance = returns.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / (n - 1)
  const stdDev = Math.sqrt(variance)

  // Skewness and Kurtosis
  const skewness = n > 2
    ? (returns.reduce((sum, r) => sum + Math.pow((r - mean) / stdDev, 3), 0) / n)
    : 0
  const kurtosis = n > 3
    ? (returns.reduce((sum, r) => sum + Math.pow((r - mean) / stdDev, 4), 0) / n) - 3
    : 0

  return {
    var: varValue,
    cvar: cvarValue,
    confidenceLevel: confidenceLevel * 100,
    percentiles,
    trades: n,
    mean,
    stdDev,
    skewness,
    kurtosis,
    min: returns[0],
    max: returns[n - 1]
  }
}
