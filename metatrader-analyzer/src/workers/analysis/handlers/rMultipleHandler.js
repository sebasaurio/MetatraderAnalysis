/**
 * R-Multiple System Handler
 * Converts every trade to R-multiple (profit / baseRisk)
 */
export const calculateRMultiple = ({ trades, baseRisk = null }) => {
  if (!trades || trades.length === 0) {
    return { trades: 0, baseRisk: 0, multiples: [], histogram: [], stats: {} }
  }

  // If no baseRisk provided, use average loss magnitude
  const losses = trades.filter(t => (t.netProfit || 0) < 0)
  const avgLoss = losses.length > 0
    ? Math.abs(losses.reduce((a, t) => a + (t.netProfit || 0), 0) / losses.length)
    : 1

  const risk = baseRisk || avgLoss || 1

  // Convert each trade to R-multiple
  const multiples = trades
    .map((t, i) => {
      const r = (t.netProfit || 0) / risk
      return {
        ticket: t.ticket || i,
        r,
        profit: t.netProfit || 0,
        type: (t.netProfit || 0) > 0 ? 'win' : 'loss',
        durationHours: t.durationHours || 0,
        strategy: t.strategy || 'Unknown'
      }
    })
    .sort((a, b) => b.r - a.r) // Sort by R descending

  // Histogram bins
  const bins = [
    { label: '< -3R', min: -Infinity, max: -3, count: 0 },
    { label: '-3R to -1R', min: -3, max: -1, count: 0 },
    { label: '-1R to 0', min: -1, max: 0, count: 0 },
    { label: '0 to 1R', min: 0, max: 1, count: 0 },
    { label: '1R to 3R', min: 1, max: 3, count: 0 },
    { label: '> 3R', min: 3, max: Infinity, count: 0 },
  ]

  multiples.forEach(m => {
    const bin = bins.find(b => m.r >= b.min && m.r < b.max) || bins[bins.length - 1]
    bin.count++
  })

  // Stats
  const wins = multiples.filter(m => m.type === 'win')
  const rValues = multiples.map(m => m.r)
  const meanR = rValues.reduce((a, b) => a + b, 0) / rValues.length
  const winsR = wins.map(m => m.r)
  const avgWinR = winsR.length > 0 ? winsR.reduce((a, b) => a + b, 0) / winsR.length : 0
  const lossesR = multiples.filter(m => m.type === 'loss').map(m => m.r)
  const avgLossR = lossesR.length > 0 ? Math.abs(lossesR.reduce((a, b) => a + b, 0) / lossesR.length) : 0

  return {
    baseRisk: risk,
    trades: multiples.length,
    multiples,
    histogram: bins,
    stats: {
      meanR,
      avgWinR,
      avgLossR,
      expectancyR: meanR,
      bestTrade: multiples[0]?.r || 0,
      worstTrade: multiples[multiples.length - 1]?.r || 0,
      winRate: wins.length / multiples.length,
      profitFactorR: avgLossR > 0 ? avgWinR / avgLossR : Infinity
    }
  }
}
