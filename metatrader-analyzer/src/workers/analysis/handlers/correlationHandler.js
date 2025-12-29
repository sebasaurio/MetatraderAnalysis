import { calculatePearsonCorrelation } from '../utils/math.js'

// --- Correlation Matrix Logic ---
export const calculateCorrelationMatrix = ({ trades, selectedStrategies }) => {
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
          const corr = calculatePearsonCorrelation(vectors[strategies[i]], vectors[strategies[j]])
          row.push(corr)
        }
      }
      matrix.push(row)
    }
    return { matrix, strategies }
}
