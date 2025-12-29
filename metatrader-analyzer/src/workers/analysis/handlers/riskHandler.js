import { WORKER_CONFIG } from '../config/workerConfig.js'

// --- Risk of Ruin Logic ---
export const calculateRiskOfRuin = ({ winRate, avgWin, avgLoss, riskPerTrade, capital, ruinLevel }) => {
    // Safety check
    if (!avgWin || !avgLoss || avgLoss === 0) return { ror: 0, safe: true }

    const simulations = WORKER_CONFIG.RISK_SIMULATION.ITERATIONS
    const tradesPerSim = WORKER_CONFIG.RISK_SIMULATION.TRADES_PER_SIM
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
