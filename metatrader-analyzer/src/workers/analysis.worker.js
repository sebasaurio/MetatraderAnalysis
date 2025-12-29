// Web Worker for Heavy Analysis Calculations

// Helper for simulation logic
const simulateTrade = (d, sl, tp, be) => {
    let simProfit = d.profit
      
    // 1. Check SL (MAE)
    if (d.mae >= sl && sl > 0) {
        simProfit = -sl
    } 
    // 2. Check TP (MFE)
    else if (d.mfe >= tp && tp > 0) {
        simProfit = tp
    }
    // 3. Check Break Even
    else if (be > 0 && d.mfe >= be && d.profit < 0) {
           if (d.mae < sl || sl === 0) {
               simProfit = 0
           }
    }
    return simProfit
}

// --- RR Simulation Logic ---
const calculateRRSimulation = ({ filteredData, simulatedSL }) => {
    if (!filteredData || filteredData.length === 0) {
        return { scenarios: [], baseSL: 0 }
    }

    let effectiveSL = simulatedSL

    // If no manual SL is set (or 0), derive a default from data
    if (!effectiveSL || effectiveSL <= 0) {
        const losers = filteredData.filter(d => d.profit < 0)
        if (losers.length > 0) {
            // Use Average MAE of losers as the "Base Risk"
            const sumMaeLosers = losers.reduce((acc, d) => acc + d.mae, 0)
            effectiveSL = sumMaeLosers / losers.length
        } else {
             // Fallback if no losers: Use Average MAE of all trades
             const sumMae = filteredData.reduce((acc, d) => acc + d.mae, 0)
             effectiveSL = sumMae / filteredData.length || 10
        }
    }

    if (effectiveSL <= 0) return { scenarios: [], baseSL: 0 }

    const ratios = [0.5, 1, 1.5, 2, 2.5, 3, 4, 5, 10]
    const results = []

    ratios.forEach(rr => {
        const simulatedTP = effectiveSL * rr
        let totalProfit = 0
        let wins = 0
        let losses = 0
        let count = 0

        filteredData.forEach(d => {
            const pnl = simulateTrade(d, effectiveSL, simulatedTP, 0) // No BE for pure RR test
            totalProfit += pnl
            if (pnl > 0) wins++
            if (pnl < 0) losses++
            count++
        })

        results.push({
            rr,
            tp: simulatedTP,
            totalProfit,
            winRate: count > 0 ? (wins / count) * 100 : 0,
            trades: count,
            wins,
            losses
        })
    })

    return { scenarios: results, baseSL: effectiveSL }
}

// --- MAE/MFE Analysis Logic ---
const calculateMaeMfe = ({ filteredData, isSimulating, simulatedSL, simulatedTP, simulatedBE }) => {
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

  // --- Equity Curve & SQN ---
  let runningBalance = 0
  let peakBalance = 0
  const equityCurve = sortedByTime.map((d, i) => {
      runningBalance += d.profit
      if (runningBalance > peakBalance) peakBalance = runningBalance
      
      // Calculate Drawdown %
      // Drawdown is calculated from the highest peak
      // If balance is positive: (Peak - Current) / Peak
      // If balance starts at 0 and goes negative, Peak remains 0 or becomes positive later.
      // Standard practice: Drawdown from Peak Equity.
      // If Peak is 0 (all losses), Drawdown is not well defined in %, usually absolute.
      // Let's assume starting balance 0.
      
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

  // --- Monte Carlo Simulation ---
  // Run 1000 simulations
  const runMonteCarlo = (trades, iterations = 1000) => {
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

  const monteCarloStats = runMonteCarlo(filteredData)

  // SQN Calculation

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
  // Calculates net profit for every possible SL from 0 to MaxMae in 50 steps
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
  // "What % of trades reach at least X MFE?"
  const mfeProbability = []
  const sortedMfe = filteredData.map(d => d.mfe).sort((a, b) => a - b)
  const totalTrades = sortedMfe.length
  
  // Create buckets for MFE probability
  const mfeSteps = 50
  const mfeStepSize = maxMfe / mfeSteps || 1

  for (let i = 0; i <= mfeSteps; i++) {
      const targetMfe = i * mfeStepSize
      if (targetMfe === 0) continue

      // Count how many trades reached at least this MFE
      // Since array is sorted, we can find index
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

// --- Heatmap Logic ---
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

// --- Risk of Ruin Logic ---
const calculateRiskOfRuin = ({ winRate, avgWin, avgLoss, riskPerTrade, capital, ruinLevel }) => {
    // Safety check
    if (!avgWin || !avgLoss || avgLoss === 0) return { ror: 0, safe: true }

    const simulations = 10000 // Increased for better accuracy in worker
    const tradesPerSim = 1000
    let ruinedCount = 0
    
    // Risk Amount
    const riskAmount = capital * (riskPerTrade / 100)
    
    // Normalized payoff
    const reward = avgWin
    const risk = Math.abs(avgLoss)
    
    // If we have negative expectancy, RoR is 100% in long run
    const expectancy = (winRate * reward) - ((1 - winRate) * risk)
    if (expectancy < 0) return { ror: 100, safe: false, expectancy }

    // Simulation
    for (let i = 0; i < simulations; i++) {
        let currentBalance = capital
        const ruinThreshold = capital * (1 - (ruinLevel / 100))
        
        for (let t = 0; t < tradesPerSim; t++) {
            // Determine outcome
            const isWin = Math.random() < winRate
            const pnl = isWin ? (riskAmount * (reward/risk)) : -riskAmount
            
            currentBalance += pnl
            
            if (currentBalance <= ruinThreshold) {
                ruinedCount++
                break
            }
        }
    }

    return {
        ror: (ruinedCount / simulations) * 100,
        expectancy
    }
}

// --- Monte Carlo Logic ---
const calculateMonteCarlo = ({ trades, numSims }) => {
  const originalPnLs = trades.map(t => Number(t.netProfit || 0))
  
  const shuffle = (array) => {
    let currentIndex = array.length, randomIndex;
    const arr = [...array];
    while (currentIndex != 0) {
      randomIndex = Math.floor(Math.random() * currentIndex);
      currentIndex--;
      [arr[currentIndex], arr[randomIndex]] = [arr[randomIndex], arr[currentIndex]];
    }
    return arr;
  }

  const computeEquity = (pnls) => {
    let equity = 0
    let peak = 0
    let maxDd = 0
    const curve = [0]
    for (const p of pnls) {
      equity += p
      if (equity > peak) peak = equity
      const dd = peak - equity
      if (dd > maxDd) maxDd = dd
      curve.push(equity)
    }
    return { curve, maxDd, final: equity }
  }

  const results = []
  const curves = []
  
  // Original
  const originalRes = computeEquity(originalPnLs)
  
  for (let i = 0; i < numSims; i++) {
    const shuffled = shuffle(originalPnLs)
    const res = computeEquity(shuffled)
    results.push({ maxDd: res.maxDd, final: res.final })
    // Guardamos solo algunas curvas para no saturar memoria/grafica
    if (i < 50) curves.push(res.curve) 
  }

  // Calcular percentiles de MaxDD y Final Profit
  results.sort((a, b) => a.maxDd - b.maxDd)
  const p95Dd = results[Math.floor(results.length * 0.95)].maxDd
  const medianDd = results[Math.floor(results.length * 0.5)].maxDd
  const p05Dd = results[Math.floor(results.length * 0.05)].maxDd

  results.sort((a, b) => a.final - b.final)
  const p05Profit = results[Math.floor(results.length * 0.05)].final
  const medianProfit = results[Math.floor(results.length * 0.5)].final
  const p95Profit = results[Math.floor(results.length * 0.95)].final

  // Generar datos para el gráfico de cono (percentiles paso a paso)
  // Graficaremos las primeras 20 simulaciones + original
  const chartData = []
  const len = originalRes.curve.length
  for (let i = 0; i < len; i++) {
    const point = { index: i, original: originalRes.curve[i] }
    curves.slice(0, 20).forEach((c, idx) => {
       point[`sim${idx}`] = c[i]
    })
    chartData.push(point)
  }

  return {
    stats: {
      original: originalRes,
      p95Dd, medianDd, p05Dd,
      p05Profit, medianProfit, p95Profit
    },
    chartData
  }
}

// --- Correlation Matrix Logic ---
const calculateCorrelationMatrix = ({ trades, selectedStrategies }) => {
    // 1. Group trades by strategy
    const strategies = (() => {
        if (selectedStrategies && selectedStrategies.length > 0) {
          return selectedStrategies
        }
        const set = new Set()
        trades.forEach(t => { if(t.strategy) set.add(t.strategy) })
        return Array.from(set).sort()
    })()

    if (strategies.length < 2) return null

    const getDayKey = (dateStr) => {
        if (!dateStr) return null
        const d = new Date(dateStr)
        if (isNaN(d.getTime())) return null
        return d.toISOString().split('T')[0]
    }

    // 2. Build Daily PnL Map for each strategy
    const strategyDailyPnL = {} 
    const allDates = new Set()

    strategies.forEach(strat => {
      strategyDailyPnL[strat] = new Map()
    })

    trades.forEach(t => {
      if (!strategies.includes(t.strategy)) return
      const day = getDayKey(t.closeTime || t.openTime)
      if (!day) return
      allDates.add(day)
      
      const current = strategyDailyPnL[t.strategy].get(day) || 0
      strategyDailyPnL[t.strategy].set(day, current + (t.netProfit || 0))
    })

    const sortedDates = Array.from(allDates).sort()
    if (sortedDates.length === 0) return null

    // 3. Create aligned vectors
    const vectors = {}
    strategies.forEach(strat => {
      vectors[strat] = sortedDates.map(date => strategyDailyPnL[strat].get(date) || 0)
    })

    const calculateCorrelation = (vecA, vecB) => {
        const n = vecA.length
        if (n < 2) return 0
        
        const meanA = vecA.reduce((a, b) => a + b, 0) / n
        const meanB = vecB.reduce((a, b) => a + b, 0) / n
        
        let num = 0
        let denA = 0
        let denB = 0
        
        for (let i = 0; i < n; i++) {
            const da = vecA[i] - meanA
            const db = vecB[i] - meanB
            num += da * db
            denA += da * da
            denB += db * db
        }
        
        if (denA === 0 || denB === 0) return 0
        return num / Math.sqrt(denA * denB)
    }

    // 4. Calculate Correlation Matrix
    const matrix = []
    for (let i = 0; i < strategies.length; i++) {
      const row = []
      for (let j = 0; j < strategies.length; j++) {
        if (i === j) {
          row.push(1)
        } else if (j < i) {
          // Symmetric
          row.push(matrix[j][i])
        } else {
          const corr = calculateCorrelation(vectors[strategies[i]], vectors[strategies[j]])
          row.push(corr)
        }
      }
      matrix.push(row)
    }
    return { matrix, strategies }
}


// --- Optimization Matrix (2D Grid Search) ---
const calculateOptimizationMatrix = ({ filteredData, rangeSL, rangeTP, steps = 20 }) => {
    if (!filteredData || filteredData.length === 0 || !rangeSL || !rangeTP) {
        return { matrix: [], maxProfit: 0, bestSL: 0, bestTP: 0 }
    }

    const stepSL = (rangeSL.max - rangeSL.min) / steps
    const stepTP = (rangeTP.max - rangeTP.min) / steps

    let bestSL = 0
    let bestTP = 0
    let maxProfit = -Infinity

    // Create a 2D matrix: X=TP, Y=SL, Value=Profit
    // Format for ECharts Heatmap: [x_index, y_index, value] or [TP, SL, Profit]
    const matrix = []
    
    // We want discrete values for axes
    const slValues = []
    const tpValues = []

    for (let i = 0; i <= steps; i++) {
        slValues.push(parseFloat((rangeSL.min + i * stepSL).toFixed(1)))
        tpValues.push(parseFloat((rangeTP.min + i * stepTP).toFixed(1)))
    }

    for (let i = 0; i < slValues.length; i++) { // Y-axis (SL)
        const currentSL = slValues[i]
        
        for (let j = 0; j < tpValues.length; j++) { // X-axis (TP)
            const currentTP = tpValues[j]
            
            let currentProfit = 0
            
            // Fast simulation loop
            for (let k = 0; k < filteredData.length; k++) {
                const d = filteredData[k]
                // Inline simulation logic for speed (avoid function call overhead)
                let tradeProfit = d.profit
                if (d.mae >= currentSL && currentSL > 0) {
                    tradeProfit = -currentSL
                } else if (d.mfe >= currentTP && currentTP > 0) {
                    tradeProfit = currentTP
                }
                currentProfit += tradeProfit
            }

            // Store result: [X_Index(TP), Y_Index(SL), Value(Profit)]
            // We store indices to map back to axis arrays later, or raw values if using continuous axis
            // For ECharts Heatmap Cartesian: [X_Value, Y_Value, Z_Value]
            matrix.push([j, i, parseFloat(currentProfit.toFixed(2))])

            if (currentProfit > maxProfit) {
                maxProfit = currentProfit
                bestSL = currentSL
                bestTP = currentTP
            }
        }
    }

    return { 
        matrix, 
        maxProfit, 
        bestSL, 
        bestTP,
        xAxis: tpValues,
        yAxis: slValues
    }
}

// --- K-Means Clustering ---
const calculateKMeans = ({ filteredData, k = 4 }) => {
    if (!filteredData || filteredData.length === 0) return { clusters: [], centroids: [] }

    // Features: [MAE, MFE]
    // Normalize data to 0-1 range to ensure equal weight
    const maxMae = Math.max(...filteredData.map(d => d.mae)) || 1
    const maxMfe = Math.max(...filteredData.map(d => d.mfe)) || 1

    const points = filteredData.map(d => ({
        ...d,
        x: d.mae / maxMae,
        y: d.mfe / maxMfe,
        originalMae: d.mae,
        originalMfe: d.mfe
    }))

    // Initialize centroids randomly
    let centroids = []
    for (let i = 0; i < k; i++) {
        centroids.push({
            x: Math.random(),
            y: Math.random()
        })
    }

    let iterations = 0
    let moved = true
    while (moved && iterations < 50) {
        moved = false
        iterations++

        // Assign points to clusters
        const clusters = Array(k).fill().map(() => [])
        
        points.forEach(p => {
            let minDist = Infinity
            let clusterIndex = 0
            
            centroids.forEach((c, i) => {
                const dist = Math.sqrt(Math.pow(p.x - c.x, 2) + Math.pow(p.y - c.y, 2))
                if (dist < minDist) {
                    minDist = dist
                    clusterIndex = i
                }
            })
            
            clusters[clusterIndex].push(p)
            p.cluster = clusterIndex
        })

        // Recalculate centroids
        centroids = centroids.map((c, i) => {
            const cluster = clusters[i]
            if (cluster.length === 0) return c // Keep old centroid if empty

            const avgX = cluster.reduce((sum, p) => sum + p.x, 0) / cluster.length
            const avgY = cluster.reduce((sum, p) => sum + p.y, 0) / cluster.length

            if (Math.abs(c.x - avgX) > 0.001 || Math.abs(c.y - avgY) > 0.001) {
                moved = true
            }

            return { x: avgX, y: avgY }
        })
    }

    // Denormalize centroids for display
    const finalCentroids = centroids.map((c, i) => ({
        id: i,
        mae: c.x * maxMae,
        mfe: c.y * maxMfe,
        count: points.filter(p => p.cluster === i).length
    }))

    // Return points with cluster assignment
    return {
        points: points.map(p => ({
            mae: p.originalMae,
            mfe: p.originalMfe,
            profit: p.profit,
            ticket: p.ticket,
            cluster: p.cluster
        })),
        centroids: finalCentroids
    }
}

// --- Duration Analysis ---
const calculateDurationAnalysis = ({ filteredData }) => {
    if (!filteredData || filteredData.length === 0) return { scatter: [], buckets: [], correlations: {} }

    // Prepare Scatter Data
    const scatter = filteredData.map(d => ({
        duration: d.duration || 0, // minutes
        mae: d.mae,
        profit: d.profit,
        ticket: d.ticket
    })).filter(d => d.duration > 0)

    // Calculate Correlations (Pearson)
    const calculateCorrelation = (x, y) => {
        const n = x.length
        if (n === 0) return 0
        const sumX = x.reduce((a, b) => a + b, 0)
        const sumY = y.reduce((a, b) => a + b, 0)
        const sumXY = x.reduce((sum, xi, i) => sum + xi * y[i], 0)
        const sumX2 = x.reduce((sum, xi) => sum + xi * xi, 0)
        const sumY2 = y.reduce((sum, yi) => sum + yi * yi, 0)

        const numerator = n * sumXY - sumX * sumY
        const denominator = Math.sqrt((n * sumX2 - sumX * sumX) * (n * sumY2 - sumY * sumY))
        return denominator === 0 ? 0 : numerator / denominator
    }

    const durations = scatter.map(d => d.duration)
    const maes = scatter.map(d => d.mae)
    const profits = scatter.map(d => d.profit)

    const durationVsMae = calculateCorrelation(durations, maes)
    const durationVsProfit = calculateCorrelation(durations, profits)

    // Duration Buckets Analysis
    // Buckets: < 5min, 5-30min, 30min-1h, 1h-4h, 4h-24h, > 24h
    const buckets = [
        { label: '< 5m', min: 0, max: 5 },
        { label: '5m-30m', min: 5, max: 30 },
        { label: '30m-1h', min: 30, max: 60 },
        { label: '1h-4h', min: 60, max: 240 },
        { label: '4h-24h', min: 240, max: 1440 },
        { label: '> 24h', min: 1440, max: Infinity }
    ]

    const bucketResults = buckets.map(b => {
        const trades = scatter.filter(d => d.duration >= b.min && d.duration < b.max)
        const count = trades.length
        if (count === 0) return { ...b, count: 0, avgMae: 0, avgProfit: 0, winRate: 0 }

        const avgMae = trades.reduce((sum, t) => sum + t.mae, 0) / count
        const avgProfit = trades.reduce((sum, t) => sum + t.profit, 0) / count
        const wins = trades.filter(t => t.profit > 0).length
        const winRate = (wins / count) * 100

        return {
            ...b,
            count,
            avgMae,
            avgProfit,
            winRate
        }
    })

    return {
        scatter,
        buckets: bucketResults,
        correlations: {
            durationVsMae,
            durationVsProfit
        }
    }
}

self.onmessage = (e) => {
  const data = e.data
  // Handle old format (backward compatibility) or new format with type
  const type = data.type || 'MAE_MFE_ANALYSIS'
  const payload = data.payload || data
  const id = data.id // To match response with request if needed

  if (type === 'RUN_OPTIMIZATION_MATRIX') {
      try {
          const result = calculateOptimizationMatrix(payload)
          self.postMessage({ type: 'OPTIMIZATION_MATRIX_RESULT', result, success: true })
      } catch (err) {
          self.postMessage({ type: 'OPTIMIZATION_MATRIX_RESULT', error: err.message, success: false })
      }
      return
  }
  
  if (type === 'RUN_KMEANS_CLUSTERING') {
      try {
          const result = calculateKMeans(payload)
          self.postMessage({ type: 'KMEANS_RESULT', result, success: true })
      } catch (err) {
          self.postMessage({ type: 'KMEANS_RESULT', error: err.message, success: false })
      }
      return
  }

  if (type === 'RUN_DURATION_ANALYSIS') {
      try {
          const result = calculateDurationAnalysis(payload)
          self.postMessage({ type: 'DURATION_ANALYSIS_RESULT', result, success: true })
      } catch (err) {
          self.postMessage({ type: 'DURATION_ANALYSIS_RESULT', error: err.message, success: false })
      }
      return
  }

  let result;
  
  try {
      switch (type) {
        case 'MAE_MFE_ANALYSIS':
            result = calculateMaeMfe(payload)
            break;
        case 'RISK_OF_RUIN':
            result = calculateRiskOfRuin(payload)
            break;
        case 'MONTE_CARLO':
            result = calculateMonteCarlo(payload)
            break;
        case 'CORRELATION_MATRIX':
            result = calculateCorrelationMatrix(payload)
            break;
        case 'RR_SIMULATION':
            result = calculateRRSimulation(payload)
            break;
        default:
            // Fallback for old calls that might just pass the object
            if (payload.filteredData) {
                result = calculateMaeMfe(payload)
            }
            break;
      }
      self.postMessage({ type, id, result, success: true })
  } catch (error) {
      console.error("Worker Error:", error)
      self.postMessage({ type, id, error: error.message, success: false })
  }
}
