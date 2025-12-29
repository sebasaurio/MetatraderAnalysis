import { simulateTrade } from '../utils/simulation.js'

// --- RR Simulation Logic ---
export const calculateRRSimulation = ({ filteredData, simulatedSL }) => {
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
