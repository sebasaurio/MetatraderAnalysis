import { simulateTrade } from '../utils/simulation.js'
import { createHistogram, createEfficiencyHistogram } from '../utils/math.js'

// Helper for heatmap logic
const generateHeatmapData = (trades) => {
  // Initialize 7x24 grid with objects
  const grid = Array(7).fill(null).map(() => 
    Array(24).fill(null).map(() => ({
      profit: 0,
      count: 0,
      wins: 0,
      losses: 0,
      grossProfit: 0,
      grossLoss: 0
    }))
  )
  
  trades.forEach(t => {
      if (!t.openTime) return
      const date = new Date(t.openTime)
      const day = date.getDay() // 0=Sun
      const hour = date.getHours()
      
      const cell = grid[day][hour]
      cell.profit += t.profit
      cell.count += 1
      if (t.profit > 0) {
          cell.wins += 1
          cell.grossProfit += t.profit
      } else {
          cell.losses += 1
          cell.grossLoss += t.profit
      }
  })
  
  return grid
}

// Simple Monte Carlo for Summary Stats
const runMonteCarloSummary = (trades, iterations = 1000) => {
    const results = []
    const pnls = trades.map(t => t.profit)
    
    for(let i=0; i<iterations; i++) {
        // Fisher-Yates Shuffle
        const shuffled = [...pnls]
        for(let j=shuffled.length-1; j>0; j--) {
            const k = Math.floor(Math.random() * (j+1));
            [shuffled[j], shuffled[k]] = [shuffled[k], shuffled[j]];
        }
        
        // Calculate Max DD and Final Profit for this iteration
        let simBalance = 0
        let simPeak = 0
        let simMaxDD = 0
        
        for(const p of shuffled) {
            simBalance += p
            if(simBalance > simPeak) simPeak = simBalance
            const dd = simPeak - simBalance
            if(dd > simMaxDD) simMaxDD = dd
        }
        
        results.push({ maxDD: simMaxDD, profit: simBalance })
    }
    
    // Sort to find percentiles (Worst Case = 95th percentile of DD)
    results.sort((a, b) => b.maxDD - a.maxDD) // Descending DD
    
    const worstCaseDD = results[Math.floor(iterations * 0.05)]?.maxDD || 0 // 5% worst (highest DD)
    const bestCaseDD = results[Math.floor(iterations * 0.95)]?.maxDD || 0
    const medianDD = results[Math.floor(iterations * 0.5)]?.maxDD || 0
    
    return {
        worstCaseDD,
        bestCaseDD,
        medianDD,
        iterations
    }
}

export const calculateMaeMfe = ({ filteredData, isSimulating, simulatedSL, simulatedTP, simulatedBE }) => {
  if (!filteredData || filteredData.length === 0) {
    return {
      stats: null,
      histograms: { mae: [], mfe: [], efficiency: [] },
      scatterData: { winners: [], losers: [], profitable: [] },
      simulation: null,
      equityCurve: [],
      durationStats: null,
      monteCarlo: null,
      heatmap: null,
      diagnostics: { missedOpps: [], dangerousWinners: [] },
      advanced: { optimizationCurve: [], mfeProbability: [] }
    }
  }

  let sumMae = 0
  let sumMfe = 0
  let sumMaeWinners = 0
  let sumMaeLosers = 0
  let sumMfeWinners = 0
  let maxMfe = 0
  let maxMae = 0
  let totalProfit = 0
  
  const winners = []
  const losers = []
  
  // Arrays for histogram calculation
  const maeValues = []
  const mfeValues = []
  const efficiencyValues = [] // Entry Efficiency

  // Simulation accumulators
  let simTotalProfit = 0
  let simWins = 0
  let simLosses = 0

  // Duration Stats
  let sumDurationWinners = 0
  let countDurationWinners = 0
  let sumDurationLosers = 0
  let countDurationLosers = 0

  // Calculate Average Time Between Trades
  // Sort by time to calculate time between trades
  const sortedByTime = [...filteredData].filter(d => d.openTime > 0).sort((a, b) => a.openTime - b.openTime)
  
  let totalTimeDiff = 0
  let timeDiffCount = 0
  const timeDiffs = []
  
  if (sortedByTime.length > 1) {
      for (let i = 1; i < sortedByTime.length; i++) {
          const diff = sortedByTime[i].openTime - sortedByTime[i-1].openTime
          if (diff >= 0) { // Ensure non-negative difference
              totalTimeDiff += diff
              timeDiffCount++
              timeDiffs.push(diff)
          }
      }
  }
  
  const avgTimeBetweenTrades = timeDiffCount > 0 ? totalTimeDiff / timeDiffCount : 0

  // Time Distribution Histogram
  const timeDistribution = [
      { label: '< 1h', max: 3600 * 1000, count: 0, fill: '#60a5fa' },
      { label: '1h-4h', max: 4 * 3600 * 1000, count: 0, fill: '#3b82f6' },
      { label: '4h-12h', max: 12 * 3600 * 1000, count: 0, fill: '#2563eb' },
      { label: '12h-24h', max: 24 * 3600 * 1000, count: 0, fill: '#1d4ed8' },
      { label: '1d-3d', max: 3 * 24 * 3600 * 1000, count: 0, fill: '#1e40af' },
      { label: '> 3d', max: Infinity, count: 0, fill: '#1e3a8a' }
  ]

  timeDiffs.forEach(diff => {
      const bucket = timeDistribution.find(b => diff < b.max) || timeDistribution[timeDistribution.length - 1]
      bucket.count++
  })

  // Single pass for basic stats and data separation
  filteredData.forEach(d => {
    // Accumulate totals
    sumMae += d.mae
    sumMfe += d.mfe
    maxMfe = Math.max(maxMfe, d.mfe)
    maxMae = Math.max(maxMae, d.mae)
    totalProfit += d.profit
    
    maeValues.push(d.mae)
    mfeValues.push(d.mfe)

    // Entry Efficiency: MFE / (MAE + MFE)
    const range = d.mae + d.mfe
    const eff = range > 0 ? (d.mfe / range) * 100 : 0
    efficiencyValues.push(eff)

    if (d.profit > 0) {
      winners.push(d)
      sumMaeWinners += d.mae
      sumMfeWinners += d.mfe
      if (d.duration > 0) {
          sumDurationWinners += d.duration
          countDurationWinners++
      }
    } else {
      losers.push(d)
      sumMaeLosers += d.mae
      if (d.duration > 0) {
          sumDurationLosers += d.duration
          countDurationLosers++
      }
    }

    // Simulation Logic
    if (isSimulating) {
      const simProfit = simulateTrade(d, simulatedSL, simulatedTP, simulatedBE)
      simTotalProfit += simProfit
      if (simProfit > 0) simWins++
      if (simProfit < 0) simLosses++
    }
  })

  const count = filteredData.length
  const winnersCount = winners.length
  const losersCount = losers.length

  // Diagnostics Lists
  const missedOpps = [...losers]
    .sort((a, b) => b.mfe - a.mfe)
    .slice(0, 5)

  const dangerousWinners = [...winners]
    .sort((a, b) => b.mae - a.mae)
    .slice(0, 5)

  // --- Equity Curve & SQN ---
  let runningBalance = 0
  let peakBalance = 0
  const equityCurve = sortedByTime.map((d, i) => {
      runningBalance += d.profit
      if (runningBalance > peakBalance) peakBalance = runningBalance
      
      let drawdown = 0
      if (peakBalance > 0) {
          drawdown = ((peakBalance - runningBalance) / peakBalance) * 100
      }
      
      return {
          trade: i + 1,
          balance: runningBalance,
          profit: d.profit,
          time: d.openTime,
          drawdown: Math.max(0, drawdown) // Ensure no negative drawdown
      }
  })

  const monteCarloStats = runMonteCarloSummary(filteredData)

  const avgDurationWinners = countDurationWinners > 0 ? sumDurationWinners / countDurationWinners : 0
  const avgDurationLosers = countDurationLosers > 0 ? sumDurationLosers / countDurationLosers : 0
  const durationStats = {
      avgDurationWinners,
      avgDurationLosers,
      hasDuration: avgDurationWinners > 0 || avgDurationLosers > 0
  }

  const stats = {
    count,
    totalProfit,
    avgMae: sumMae / count,
    avgMfe: sumMfe / count,
    avgMaeWinners: winnersCount ? sumMaeWinners / winnersCount : 0,
    avgMaeLosers: losersCount ? sumMaeLosers / losersCount : 0,
    avgMfeWinners: winnersCount ? sumMfeWinners / winnersCount : 0,
    maxMfe,
    maxMae,
    captureRatio: sumMfe > 0 ? (totalProfit / sumMfe) * 100 : 0,
    winRate: (winnersCount / count) * 100,
    avgTimeBetweenTrades
  }

  // --- Deep Analysis: SL Optimization Curve ---
  const optimizationCurve = []
  const steps = 50
  const stepSize = maxMae / steps || 1
  
  for (let i = 0; i <= steps; i++) {
      const currentSL = i * stepSize
      if (currentSL === 0) continue // Skip 0 SL

      let simulatedProfit = 0
      filteredData.forEach(d => {
          // If trade touched SL, it's a loss of SL amount
          if (d.mae >= currentSL) {
              simulatedProfit -= currentSL
          } else {
              // Otherwise keeps original profit (or loss if it didn't touch SL)
              simulatedProfit += d.profit
          }
      })
      
      optimizationCurve.push({
          sl: parseFloat(currentSL.toFixed(2)),
          profit: simulatedProfit
      })
  }

  // --- Deep Analysis: MFE Probability (Survival Curve) ---
  const mfeProbability = []
  const sortedMfe = filteredData.map(d => d.mfe).sort((a, b) => a - b)
  const totalTrades = sortedMfe.length
  
  const mfeSteps = 50
  const mfeStepSize = maxMfe / mfeSteps || 1

  for (let i = 0; i <= mfeSteps; i++) {
      const targetMfe = i * mfeStepSize
      if (targetMfe === 0) continue

      // Count how many trades reached at least this MFE
      const reachedCount = sortedMfe.filter(m => m >= targetMfe).length
      const probability = (reachedCount / totalTrades) * 100
      
      if (probability < 1) break // Stop if probability is negligible

      mfeProbability.push({
          mfe: parseFloat(targetMfe.toFixed(2)),
          probability: parseFloat(probability.toFixed(1))
      })
  }

  return {
    stats,
    histograms: {
      mae: createHistogram(maeValues),
      mfe: createHistogram(mfeValues),
      efficiency: createEfficiencyHistogram(efficiencyValues),
      timeDistribution
    },
    advanced: {
        optimizationCurve,
        mfeProbability
    },
    diagnostics: {
      missedOpps,
      dangerousWinners
    },
    scatterData: {
      winners,
      losers,
      profitable: winners
    },
    simulation: isSimulating ? {
      totalProfit: simTotalProfit,
      winRate: (simWins / count) * 100,
      count,
      wins: simWins,
      losses: simLosses,
      improvement: simTotalProfit - totalProfit
    } : null,
    equityCurve,
     durationStats,
     monteCarlo: monteCarloStats,
     heatmap: generateHeatmapData(filteredData)
  }
}
