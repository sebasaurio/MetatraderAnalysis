// --- Smart Insights (Rule-Based Recommendations) ---
export const calculateSmartInsights = ({ filteredData }) => {
    if (!filteredData || filteredData.length === 0) return { insights: [] }

    const insights = []
    const winners = filteredData.filter(d => d.profit > 0)
    const losers = filteredData.filter(d => d.profit < 0)
    
    const count = filteredData.length
    const winRate = (winners.length / count) * 100

    // 1. Stop Loss Efficiency (Are stops too wide?)
    if (losers.length > 5) {
        const avgMaeLosers = losers.reduce((sum, d) => sum + d.mae, 0) / losers.length
        // If average MAE is much smaller than Max MAE (proxy for SL), it means many losers go way past where they "failed"
        // Or if we assume the user's SL is roughly the Max MAE observed (imperfect heuristic but useful)
        
        // Better: Check "Wasted Risk". If Avg MAE of losers is -10, but some losers go to -50.
        // Insight: "Your average losing trade goes against you by ${avgMaeLosers.toFixed(1)} pips. Consider tightening stops to around this level."
        insights.push({
            type: 'risk',
            title: 'Optimización de Stop Loss',
            description: `Tu MAE promedio en perdedoras es ${avgMaeLosers.toFixed(1)}. Si tus SL son mucho más amplios, estás regalando dinero.`,
            impact: 'High',
            score: 80
        })
    }

    // 2. Leaving Money on the Table (MFE vs Profit)
    if (winners.length > 5) {
        // const avgMfeWinners = winners.reduce((sum, d) => sum + d.mfe, 0) / winners.length
        // const avgProfitWinners = winners.reduce((sum, d) => sum + d.profit, 0) / winners.length // Note: Profit is currency, MFE is usually pips/points. 
        // We can't compare directly without conversion. 
        // Instead, let's look at "MFE Efficiency" if available in data, or assume Profit is proportional.
        // Let's stick to Pips if possible. If MFE is pips, we need Profit in Pips.
        // Assuming user data might not have "Profit in Pips".
        // Alternative: Look at "Retracement". MFE - EndProfit.
        
        // Heuristic: If we have MFE (positive excursion), did we capture it?
        // We don't know the "Close Price" vs "High Price" easily without pips.
        // But we can check if MFE is high but Profit is low (simulation).
    }

    // 3. Toxic Hours (Time of Day Analysis)
    const hours = {}
    filteredData.forEach(d => {
        if (!d.openTime) return
        const h = new Date(d.openTime).getHours()
        if (!hours[h]) hours[h] = { profit: 0, count: 0 }
        hours[h].profit += d.profit
        hours[h].count++
    })

    const toxicHours = Object.entries(hours)
        .filter(([, stats]) => stats.profit < 0 && stats.count > 3)
        .sort((a, b) => a[1].profit - b[1].profit) // Worst first

    if (toxicHours.length > 0) {
        const worstHour = toxicHours[0][0]
        insights.push({
            type: 'timing',
            title: 'Horas Tóxicas Detectadas',
            description: `Evita operar a las ${worstHour}:00. Has perdido ${toxicHours[0][1].profit.toFixed(2)} en esa hora acumulativamente.`,
            impact: 'Medium',
            score: 60
        })
    }

    // 4. Holding Time (Duration)
    const longTrades = filteredData.filter(d => d.duration > 240) // > 4 hours
    if (longTrades.length > 5) {
        const winRateLong = (longTrades.filter(d => d.profit > 0).length / longTrades.length) * 100
        if (winRateLong < winRate - 10) {
             insights.push({
                type: 'behavior',
                title: 'Fatiga en Trades Largos',
                description: `Tus trades de >4 horas tienen un Win Rate del ${winRateLong.toFixed(1)}%, inferior a tu promedio (${winRate.toFixed(1)}%). Considera cerrar antes.`,
                impact: 'Medium',
                score: 70
            })
        }
    }

    return { insights }
}
