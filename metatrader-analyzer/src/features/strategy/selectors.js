const safeGetTime = (val) => {
  if (!val) return 0
  if (typeof val.getTime === 'function') return val.getTime()
  const d = new Date(val)
  return isNaN(d.getTime()) ? 0 : d.getTime()
}

function sortByTime(arr) {
  return [...arr].sort((a, b) => {
    const ta = (a.closeTime || a.openTime || 0)
    const tb = (b.closeTime || b.openTime || 0)
    const taTime = safeGetTime(ta)
    const tbTime = safeGetTime(tb)
    return taTime - tbTime
  })
}

function median(values = []) {
  const arr = [...values].filter(v => Number.isFinite(v)).sort((a, b) => a - b)
  const n = arr.length
  if (!n) return 0
  const mid = Math.floor(n / 2)
  return n % 2 === 0 ? (arr[mid - 1] + arr[mid]) / 2 : arr[mid]
}

function stdDev(values = []) {
  const n = values.length
  if (!n) return 0
  const mean = values.reduce((acc, v) => acc + v, 0) / n
  const variance = values.reduce((acc, v) => acc + Math.pow(v - mean, 2), 0) / n
  return Math.sqrt(variance)
}

function downsideStdDev(values = []) {
  const downs = values.filter(v => Number.isFinite(v) && v < 0)
  if (!downs.length) return 0
  const mean = downs.reduce((acc, v) => acc + v, 0) / downs.length
  const variance = downs.reduce((acc, v) => acc + Math.pow(v - mean, 2), 0) / downs.length
  return Math.sqrt(variance)
}

function maxStreak(arr, predicate) {
  let max = 0
  let cur = 0
  for (const t of arr) {
    if (predicate(t)) {
      cur += 1
      if (cur > max) max = cur
    } else {
      cur = 0
    }
  }
  return max
}

function maxDrawdownAbs(arr) {
  let peak = 0
  let equity = 0
  let maxDd = 0
  for (const t of arr) {
    equity += (t.netProfit || 0)
    if (equity > peak) peak = equity
    const dd = peak - equity
    if (dd > maxDd) maxDd = dd
  }
  return maxDd
}

function ulcerIndexPct(arr) {
  // Ulcer Index usando drawdown en porcentaje respecto al pico de equity
  let peak = 0
  let equity = 0
  const ddsPct = []
  for (const t of arr) {
    equity += (t.netProfit || 0)
    if (equity > peak) peak = equity
    const ddAbs = peak - equity
    const pct = peak > 0 ? (ddAbs / peak) * 100 : 0
    ddsPct.push(pct)
  }
  if (!ddsPct.length) return 0
  const meanSq = ddsPct.reduce((acc, v) => acc + v * v, 0) / ddsPct.length
  return Math.sqrt(meanSq)
}

export function computeStats(trades) {
  const by = new Map()
  for (const t of trades) {
    const key = t.strategy || 'Unknown'
    const arr = by.get(key) || []
    arr.push(t)
    by.set(key, arr)
  }
  const items = []
  for (const [strategy, arr] of by.entries()) {
    const total = arr.length
    const wins = arr.filter(t => (t.netProfit || 0) > 0)
    const losses = arr.filter(t => (t.netProfit || 0) < 0)
    const sumWins = wins.reduce((a, b) => a + (b.netProfit || 0), 0)
    const sumLosses = losses.reduce((a, b) => a + (b.netProfit || 0), 0)
    const totalNet = arr.reduce((a, b) => a + (b.netProfit || 0), 0)
    const winRate = total ? wins.length / total : 0
    const avgWin = wins.length ? sumWins / wins.length : 0
    const avgLoss = losses.length ? sumLosses / losses.length : 0
    const profitFactor = losses.length ? sumWins / Math.abs(sumLosses) : Infinity
    const expectancy = total ? totalNet / total : 0

    const payoffRatio = (avgLoss && avgLoss !== 0) ? (avgWin / Math.abs(avgLoss)) : Infinity
    const totalPips = arr.reduce((acc, t) => acc + (t.pips || 0), 0)
    const avgPips = total ? totalPips / total : 0
    const totalCommission = arr.reduce((acc, t) => acc + (t.commission || 0), 0)
    const avgCommission = total ? totalCommission / total : 0
    const totalSwap = arr.reduce((acc, t) => acc + (t.swap || 0), 0)
    const avgSwap = total ? totalSwap / total : 0
    const durations = arr.map(t => {
      const dh = Number(t.durationHours || 0)
      if (Number.isFinite(dh) && dh > 0) return dh
      const oTime = safeGetTime(t.openTime)
      const cTime = safeGetTime(t.closeTime)
      if (oTime && cTime) return Math.max(0, (cTime - oTime) / 3600000)
      return 0
    })
    const avgDurationHours = durations.length ? (durations.reduce((a, b) => a + b, 0) / durations.length) : 0
    const medianDurationHours = median(durations)

    const ordered = sortByTime(arr)
    const maxWinStreak = maxStreak(ordered, t => (t.netProfit || 0) > 0)
    const maxLossStreak = maxStreak(ordered, t => (t.netProfit || 0) < 0)
    const profits = arr.map(t => Number(t.netProfit || 0))
    const stdDevProfit = stdDev(profits)
    const downsideStd = downsideStdDev(profits)
    const maxDdAbs = maxDrawdownAbs(ordered)
    const recoveryFactor = maxDdAbs > 0 ? (totalNet / maxDdAbs) : Infinity
    const uiPct = ulcerIndexPct(ordered)

    // Stagnation calculation
    let peakEquity = 0
    let currentEquity = 0
    let peakTime = ordered.length > 0 ? safeGetTime(ordered[0].openTime) : 0
    const lastItem = ordered.length > 0 ? ordered[ordered.length - 1] : null
    const lastTime = lastItem ? (safeGetTime(lastItem.closeTime) || safeGetTime(lastItem.openTime)) : 0

    for (const t of ordered) {
        currentEquity += (t.netProfit || 0)
        if (currentEquity >= peakEquity) {
            peakEquity = currentEquity
            peakTime = safeGetTime(t.closeTime) || safeGetTime(t.openTime)
        }
    }
    
    const daysSinceHigh = (lastTime && peakTime) ? (lastTime - peakTime) / (1000 * 3600 * 24) : 0

    const sharpeLike = stdDevProfit > 0 ? (expectancy / stdDevProfit) : Infinity
    const sortinoLike = downsideStd > 0 ? (expectancy / Math.abs(downsideStd)) : Infinity
    const calmarRatio = recoveryFactor // alias de recuperación (retorno acumulado / max drawdown)

    // Annualized Sharpe (252 trading days)
    const tradesPerYear = total // Approx — would need date range for exact
    const sharpeAnnualized = stdDevProfit > 0 ? sharpeLike * Math.sqrt(252 / Math.max(tradesPerYear, 1)) : 0
    const sortinoAnnualized = downsideStd > 0 ? sortinoLike * Math.sqrt(252 / Math.max(tradesPerYear, 1)) : 0

    // Skewness and Kurtosis
    const skewness = profits.length > 2
      ? (profits.reduce((sum, p) => sum + Math.pow((p - expectancy) / (stdDevProfit || 1), 3), 0) / total)
      : 0
    const kurtosis = profits.length > 3
      ? (profits.reduce((sum, p) => sum + Math.pow((p - expectancy) / (stdDevProfit || 1), 4), 0) / total) - 3
      : 0

    // SQN (System Quality Number) - Van Tharp
    // SQN = (Expectancy / StdDev) * Sqrt(N)
    const sqn = (stdDevProfit > 0 && total > 0) 
      ? (expectancy / stdDevProfit) * Math.sqrt(total) 
      : 0

    // Kelly Criterion % (Full Kelly)
    // K = W - (1-W)/R
    // R = AvgWin / AvgLoss
    const kellyPct = (payoffRatio > 0 && Number.isFinite(payoffRatio))
      ? (winRate - (1 - winRate) / payoffRatio)
      : 0

    items.push({
      strategy,
      total,
      winRate,
      avgWin,
      avgLoss,
      totalNet,
      profitFactor,
      expectancy,
      payoffRatio,
      totalPips,
      avgPips,
      totalCommission,
      avgCommission,
      totalSwap,
      avgSwap,
      avgDurationHours,
      medianDurationHours,
      maxWinStreak,
      maxLossStreak,
      stdDevProfit,
      downsideStd,
      maxDdAbs,
      recoveryFactor,
      ulcerIndexPct: uiPct,
      sharpeLike,
      sortinoLike,
      calmarRatio,
      sharpeAnnualized,
      sortinoAnnualized,
      skewness,
      kurtosis,
      daysSinceHigh,
      sqn,
      kellyPct
    })
  }
  return items.sort((a, b) => (b.profitFactor === a.profitFactor ? b.totalNet - a.totalNet : (b.profitFactor - a.profitFactor)))
}