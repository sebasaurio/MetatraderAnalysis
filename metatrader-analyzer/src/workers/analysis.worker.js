// Web Worker for Heavy Analysis Calculations

// --- MAE/MFE Analysis Logic ---
const calculateMaeMfe = ({ filteredData, isSimulating, simulatedSL, simulatedTP, simulatedBE }) => {
  if (!filteredData || filteredData.length === 0) {
    return {
      stats: null,
      histograms: { mae: [], mfe: [], efficiency: [] },
      scatterData: { winners: [], losers: [], profitable: [] },
      simulation: null,
      diagnostics: { missedOpps: [], dangerousWinners: [] }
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

  return {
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
  }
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


self.onmessage = (e) => {
  const data = e.data
  
  // Handle old format (backward compatibility) or new format with type
  const type = data.type || 'MAE_MFE_ANALYSIS'
  const payload = data.payload || data
  const id = data.id // To match response with request if needed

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
        default:
            // Fallback for old calls that might just pass the object
            if (data.filteredData) {
                result = calculateMaeMfe(data)
            }
            break;
      }
      self.postMessage({ type, id, result, success: true })
  } catch (error) {
      console.error("Worker Error:", error)
      self.postMessage({ type, id, error: error.message, success: false })
  }
}
