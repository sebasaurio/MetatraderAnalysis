import { calculatePearsonCorrelation } from '../utils/math.js'

// --- Duration Analysis ---
export const calculateDurationAnalysis = ({ filteredData }) => {
    if (!filteredData || filteredData.length === 0) return { scatter: [], buckets: [], correlations: {} }

    // Prepare Scatter Data
    const scatter = filteredData.map(d => ({
        duration: d.duration || 0, // minutes
        mae: d.mae,
        profit: d.profit,
        ticket: d.ticket
    })).filter(d => d.duration > 0)

    const durations = scatter.map(d => d.duration)
    const maes = scatter.map(d => d.mae)
    const profits = scatter.map(d => d.profit)

    const durationVsMae = calculatePearsonCorrelation(durations, maes)
    const durationVsProfit = calculatePearsonCorrelation(durations, profits)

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
