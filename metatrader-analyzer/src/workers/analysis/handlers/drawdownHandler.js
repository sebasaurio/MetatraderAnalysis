/**
 * Drawdown Analytics Handler
 * Computes: MaxDD, duration, recovery time, drawdown sequences
 */
export const calculateDrawdownAnalytics = ({ trades }) => {
  if (!trades || trades.length === 0) {
    return {
      maxDd: 0,
      maxDdDurationTrades: 0,
      maxDdDurationDays: 0,
      avgRecoveryDays: 0,
      currentDd: 0,
      currentDdStreak: 0,
      sequences: [],
      recoveryFactor: 0
    }
  }

  // Sort by closeTime
  const sorted = [...trades].sort((a, b) => {
    const ta = a.closeTime ? new Date(a.closeTime).getTime() : 0
    const tb = b.closeTime ? new Date(b.closeTime).getTime() : 0
    return ta - tb
  })

  // Build equity curve
  let peak = 0
  let equity = 0
  let maxDd = 0
  const points = []

  for (const t of sorted) {
    equity += Number(t.netProfit || 0)
    if (equity > peak) peak = equity
    const dd = peak - equity
    if (dd > maxDd) maxDd = dd
    points.push({
      time: t.closeTime || t.openTime,
      equity,
      peak,
      drawdown: dd
    })
  }

  // Find drawdown sequences (periods from peak to recovery)
  const sequences = []
  let inDrawdown = false
  let seqStart = null
  let seqPeak = 0
  let seqTrough = 0
  let seqTroughIndex = 0

  for (let i = 0; i < points.length; i++) {
    const p = points[i]
    if (!inDrawdown && p.drawdown > 0) {
      inDrawdown = true
      seqStart = p.time
      seqPeak = p.peak
      seqTrough = p.drawdown
      seqTroughIndex = i
    } else if (inDrawdown) {
      if (p.drawdown > seqTrough) {
        seqTrough = p.drawdown
        seqTroughIndex = i
      }
      if (p.drawdown === 0) {
        // Recovered
        inDrawdown = false
        sequences.push({
          start: seqStart,
          troughTime: points[seqTroughIndex].time,
          end: p.time,
          peak: seqPeak,
          trough: seqTrough,
          durationTrades: i - (seqTroughIndex - 1),
          recoveryTrades: i - seqTroughIndex
        })
      }
    }
  }

  // Current drawdown
  const currentDd = points.length > 0 ? points[points.length - 1].drawdown : 0
  let currentDdStreak = 0
  if (currentDd > 0) {
    for (let i = points.length - 1; i >= 0; i--) {
      if (points[i].drawdown > 0) currentDdStreak++
      else break
    }
  }

  // Max duration (in trades)
  let maxDdDurationTrades = 0
  let maxDdSeq = null
  for (const seq of sequences) {
    if (seq.durationTrades > maxDdDurationTrades) {
      maxDdDurationTrades = seq.durationTrades
      maxDdSeq = seq
    }
  }

  // Max duration in calendar days
  let maxDdDurationDays = 0
  if (maxDdSeq) {
    const start = new Date(maxDdSeq.start).getTime()
    const end = new Date(maxDdSeq.end).getTime()
    maxDdDurationDays = Math.ceil((end - start) / (1000 * 60 * 60 * 24))
  }

  // Avg recovery days
  const recoveryDays = sequences.map(s => {
    const start = new Date(s.start).getTime()
    const end = new Date(s.end).getTime()
    return Math.ceil((end - start) / (1000 * 60 * 60 * 24))
  })
  const avgRecoveryDays = recoveryDays.length > 0
    ? recoveryDays.reduce((a, b) => a + b, 0) / recoveryDays.length
    : 0

  // Recovery Factor = Total Net / MaxDD
  const totalNet = equity
  const recoveryFactor = maxDd > 0 ? totalNet / maxDd : totalNet > 0 ? 999 : 0

  return {
    maxDd,
    maxDdDurationTrades,
    maxDdDurationDays,
    avgRecoveryDays,
    currentDd,
    currentDdStreak,
    sequences: sequences.slice(-10), // last 10 sequences
    recoveryFactor,
    totalNet
  }
}
