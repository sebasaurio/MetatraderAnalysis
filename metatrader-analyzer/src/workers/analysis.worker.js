
// Web Worker for Heavy Analysis Calculations

self.onmessage = (e) => {
  const { filteredData, isSimulating, simulatedSL, simulatedTP, simulatedBE } = e.data

  if (!filteredData || filteredData.length === 0) {
    self.postMessage({
      stats: null,
      histograms: { mae: [], mfe: [], efficiency: [] },
      scatterData: { winners: [], losers: [], profitable: [] },
      simulation: null,
      diagnostics: { missedOpps: [], dangerousWinners: [] }
    })
    return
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
    } else {
      losers.push(d)
      sumMaeLosers += d.mae
    }

    // Simulation Logic
    if (isSimulating) {
      let simProfit = d.profit
      
      // 1. Check SL (MAE)
      if (d.mae >= simulatedSL && simulatedSL > 0) {
          simProfit = -simulatedSL
      } 
      // 2. Check TP (MFE)
      else if (d.mfe >= simulatedTP && simulatedTP > 0) {
          simProfit = simulatedTP
      }
      // 3. Check Break Even
      else if (simulatedBE > 0 && d.mfe >= simulatedBE && d.profit < 0) {
           if (d.mae < simulatedSL || simulatedSL === 0) {
               simProfit = 0
           }
      }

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

  // Helper for histogram creation
  const createHistogram = (values, binCount = 10) => {
    if (values.length === 0) return []
    const min = Math.min(...values)
    const max = Math.max(...values)
    const range = max - min
    const binSize = range / binCount || 1

    const bins = Array.from({ length: binCount }, (_, i) => ({
      range: `${(min + i * binSize).toFixed(1)} - ${(min + (i + 1) * binSize).toFixed(1)}`,
      count: 0,
      min: min + i * binSize,
      max: min + (i + 1) * binSize
    }))

    values.forEach(v => {
      const binIndex = Math.min(
        Math.floor((v - min) / binSize),
        binCount - 1
      )
      if (binIndex >= 0) bins[binIndex].count++
    })

    return bins
  }
  
  // Entry Efficiency Histogram (0-100%)
  const createEfficiencyHistogram = (values) => {
      const bins = [
          { range: '0-20% (Muy Mala)', min: 0, max: 20, count: 0, fill: '#ef4444' },
          { range: '20-40% (Mala)', min: 20, max: 40, count: 0, fill: '#f87171' },
          { range: '40-60% (Neutral)', min: 40, max: 60, count: 0, fill: '#9ca3af' },
          { range: '60-80% (Buena)', min: 60, max: 80, count: 0, fill: '#4ade80' },
          { range: '80-100% (Sniper)', min: 80, max: 100, count: 0, fill: '#22c55e' },
      ]
      
      values.forEach(v => {
          const bin = bins.find(b => v >= b.min && v < b.max) || bins[4]
          bin.count++
      })
      return bins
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
    winRate: (winnersCount / count) * 100
  }

  self.postMessage({
    stats,
    histograms: {
      mae: createHistogram(maeValues),
      mfe: createHistogram(mfeValues),
      efficiency: createEfficiencyHistogram(efficiencyValues)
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
    } : null
  })
}
