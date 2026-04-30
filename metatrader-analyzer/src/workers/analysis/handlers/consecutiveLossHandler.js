/**
 * Consecutive Loss Analysis Handler
 * Distribution of loss streaks, tail risk metrics
 */
export const calculateConsecutiveLossAnalysis = ({ trades }) => {
  if (!trades || trades.length === 0) {
    return {
      maxConsecutiveLosses: 0,
      currentLossStreak: 0,
      distribution: [],
      expectedLongestStreak: 0,
      probabilityOfN: [],
      trades: 0
    }
  }

  // Sort by closeTime
  const sorted = [...trades].sort((a, b) => {
    const ta = a.closeTime ? new Date(a.closeTime).getTime() : 0
    const tb = b.closeTime ? new Date(b.closeTime).getTime() : 0
    return ta - tb
  })

  // Count streaks
  let currentLossStreak = 0
  let currentWinStreak = 0
  let maxLossStreak = 0
  let maxWinStreak = 0
  const lossStreaks = []

  for (const t of sorted) {
    const pnl = Number(t.netProfit || 0)
    if (pnl < 0) {
      currentLossStreak++
      currentWinStreak = 0
      if (currentLossStreak > maxLossStreak) maxLossStreak = currentLossStreak
    } else if (pnl > 0) {
      if (currentLossStreak > 0) lossStreaks.push(currentLossStreak)
      currentWinStreak++
      currentLossStreak = 0
      if (currentWinStreak > maxWinStreak) maxWinStreak = currentWinStreak
    }
  }
  // Capture final streak if still in loss
  if (currentLossStreak > 0) lossStreaks.push(currentLossStreak)

  // Win rate
  const wins = sorted.filter(t => (t.netProfit || 0) > 0).length
  const winRate = sorted.length > 0 ? wins / sorted.length : 0
  const lossRate = 1 - winRate

  // Distribution of loss streak lengths
  const maxStreak = Math.max(...lossStreaks, 0)
  const distribution = []
  for (let i = 1; i <= Math.max(maxStreak, 5); i++) {
    const count = lossStreaks.filter(s => s === i).length
    if (count > 0 || i <= 5) {
      distribution.push({
        length: i,
        count,
        probability: lossStreaks.length > 0 ? count / lossStreaks.length : 0,
        cumulative: lossStreaks.filter(s => s >= i).length / lossStreaks.length
      })
    }
  }

  // Probability of N consecutive losses: P(N) = lossRate^N
  // Expected longest streak in N trades: approx log(1 - confidence) / log(1 - lossRate)
  const N = sorted.length
  const expectedLongestStreak = lossRate > 0 && lossRate < 1
    ? Math.log(N) / Math.log(1 / lossRate)
    : 0

  // Probability of N consecutive losses for various N
  const probabilityOfN = [1, 2, 3, 4, 5].map(n => ({
    n,
    probability: Math.pow(lossRate, n),
    expectedOccurrenceInN: Math.pow(lossRate, n) * (N - n + 1)
  }))

  // Current streak (still open - last N trades all loss)
  let currentStreak = 0
  for (let i = sorted.length - 1; i >= 0; i--) {
    if ((sorted[i].netProfit || 0) < 0) currentStreak++
    else break
  }

  return {
    maxConsecutiveLosses: maxLossStreak,
    maxConsecutiveWins: maxWinStreak,
    currentLossStreak: currentStreak,
    distribution,
    expectedLongestStreak,
    probabilityOfN,
    totalTrades: sorted.length,
    totalLossStreaks: lossStreaks.length,
    avgLossStreak: lossStreaks.length > 0
      ? lossStreaks.reduce((a, b) => a + b, 0) / lossStreaks.length
      : 0
  }
}
