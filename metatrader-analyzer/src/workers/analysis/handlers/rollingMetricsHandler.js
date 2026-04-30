/**
 * Rolling Metrics Handler
 * Computes rolling Sharpe, Sortino, Calmar over a sliding window
 */
export const calculateRollingMetrics = ({ trades, windowSize = 50 }) => {
  if (!trades || trades.length < windowSize) {
    return { windowSize, trades: 0, data: [] }
  }

  // Sort by closeTime
  const sorted = [...trades].sort((a, b) => {
    const ta = a.closeTime ? new Date(a.closeTime).getTime() : 0
    const tb = b.closeTime ? new Date(b.closeTime).getTime() : 0
    return ta - tb
  })

  const data = []

  for (let i = windowSize; i <= sorted.length; i++) {
    const windowTrades = sorted.slice(i - windowSize, i)
    const returns = windowTrades.map(t => t.netProfit || 0)

    const mean = returns.reduce((a, b) => a + b, 0) / returns.length
    const variance = returns.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / (returns.length - 1)
    const stdDev = Math.sqrt(variance)

    // Downside deviation (only negative returns)
    const negativeReturns = returns.filter(r => r < 0)
    const downsideVariance = negativeReturns.length > 1
      ? negativeReturns.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / (returns.length - 1)
      : 0
    const downsideStd = Math.sqrt(downsideVariance)

    // Rolling Sharpe
    const sharpe = stdDev > 0 ? mean / stdDev : 0

    // Rolling Sortino
    const sortino = downsideStd > 0 ? mean / downsideStd : 0

    // Rolling Calmar (annualized return / maxDD)
    const equityCurve = []
    let peak = 0
    let equity = 0
    let maxDd = 0
    for (const r of returns) {
      equity += r
      if (equity > peak) peak = equity
      const dd = peak - equity
      if (dd > maxDd) maxDd = dd
    }
    const calmar = maxDd > 0 ? mean * (252 / windowSize) / maxDd : mean > 0 ? 999 : 0

    // System Quality Number
    const sqn = stdDev > 0 ? (mean / stdDev) * Math.sqrt(windowSize) : 0

    // Trade at center of window
    const centerTrade = windowTrades[Math.floor(windowSize / 2)]
    const tradeIndex = i - Math.floor(windowSize / 2)

    data.push({
      index: tradeIndex,
      time: centerTrade?.closeTime || centerTrade?.openTime || 0,
      sharpe,
      sortino,
      calmar,
      sqn,
      mean,
      stdDev,
      downsideStd,
      maxDd,
      trades: windowSize,
      winRate: returns.filter(r => r > 0).length / returns.length
    })
  }

  return { windowSize, trades: sorted.length, data }
}
