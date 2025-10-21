export function number(v, d = 0) {
  const n = Number(v)
  return Number.isFinite(n) ? n : d
}

export function calcLotSizeStopBased({ balance, riskPct, stopPips, pipValuePerLot }) {
  const riskAmount = balance * (riskPct / 100)
  const denom = stopPips * pipValuePerLot
  const lotSize = denom > 0 ? (riskAmount / denom) : 0
  return { riskAmount, lotSize }
}

export function kellyFraction({ winRatePct, avgWin, avgLoss }) {
  const p = Math.max(0, Math.min(1, number(winRatePct) / 100))
  const q = 1 - p
  const b = avgLoss > 0 ? (avgWin / avgLoss) : 0
  const f = b > 0 ? (p - (q / b)) : 0
  return Math.max(0, f)
}