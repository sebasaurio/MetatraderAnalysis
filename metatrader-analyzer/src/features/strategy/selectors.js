function sortByTime(arr) {
  return [...arr].sort((a, b) => {
    const ta = (a.closeTime || a.openTime || 0)
    const tb = (b.closeTime || b.openTime || 0)
    const taTime = ta && ta.getTime ? ta.getTime() : 0
    const tbTime = tb && tb.getTime ? tb.getTime() : 0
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
      const o = t.openTime, c = t.closeTime
      if (o && c && o.getTime && c.getTime) return Math.max(0, (c.getTime() - o.getTime()) / 3600000)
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

    const sharpeLike = stdDevProfit > 0 ? (expectancy / stdDevProfit) : Infinity
    const sortinoLike = downsideStd > 0 ? (expectancy / Math.abs(downsideStd)) : Infinity
    const calmarRatio = recoveryFactor // alias de recuperación (retorno acumulado / max drawdown)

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
    })
  }
  return items.sort((a, b) => (b.profitFactor === a.profitFactor ? b.totalNet - a.totalNet : (b.profitFactor - a.profitFactor)))
}

function assessProfitFactor(pf, TH) {
  if (!Number.isFinite(pf)) return 'ok'
  if (pf < TH.profitFactor.critical) return 'critical'
  if (pf < TH.profitFactor.warning) return 'warning'
  return 'ok'
}

function assessWinRate(wr, TH) {
  const pct = (wr || 0) * 100
  if (pct < TH.winRatePct.critical) return 'critical'
  if (pct < TH.winRatePct.warning) return 'warning'
  return 'ok'
}

function assessDrawdown(maxDdAbs, strategyTrades, TH) {
  const base = median(strategyTrades.map(t => Math.abs(Number(t.netProfit || 0))))
  const dd = Math.abs(Number(maxDdAbs || 0))
  if (dd >= base * TH.drawdownMultipleOfMedianProfitAbs.critical) return 'critical'
  if (dd >= base * TH.drawdownMultipleOfMedianProfitAbs.warning) return 'warning'
  return 'ok'
}

function levelScore(level) {
  if (level === 'critical') return 3
  if (level === 'warning') return 2
  return 1
}

export function computeScore(s, strategyTrades, TH, weights) {
  const wrPct = (s.winRate || 0) * 100
  const pf = s.profitFactor
  const ddLevel = assessDrawdown(s.maxDdAbs, strategyTrades, TH)
  const wrLevel = assessWinRate(s.winRate, TH)
  const pfLevel = assessProfitFactor(pf, TH)
  const maxLevel = [ddLevel, wrLevel, pfLevel].sort((a,b)=>levelScore(b)-levelScore(a))[0]

  const medAbs = median(strategyTrades.map(t => Math.abs(Number(t.netProfit || 0)))) || 1
  const ddMultiple = s.maxDdAbs > 0 ? (s.maxDdAbs / medAbs) : 0

  const pfScore = Number.isFinite(pf) ? Math.min(pf / TH.profitFactor.warning, 3) : 2.5
  const wrScore = Math.min(wrPct / TH.winRatePct.warning, 3)
  const recoveryScore = Number.isFinite(s.recoveryFactor) ? Math.min(s.recoveryFactor / 2, 3) : 2
  const expectancyScore = Math.max(0, s.expectancy) / medAbs
  const stabilityScore = 1 / (1 + (s.ulcerIndexPct || 0) / 10)
  const ddPenalty = 1 / (1 + ddMultiple)

  const w = weights || { pf: 0.35, wr: 0.25, recovery: 0.2, expectancy: 0.1, stability: 0.1 }
  const score = (
    w.pf * pfScore +
    w.wr * wrScore +
    w.recovery * recoveryScore +
    w.expectancy * expectancyScore +
    w.stability * stabilityScore
  ) * ddPenalty

  return { score, ddLevel, wrLevel, pfLevel, maxLevel, ddMultiple }
}
