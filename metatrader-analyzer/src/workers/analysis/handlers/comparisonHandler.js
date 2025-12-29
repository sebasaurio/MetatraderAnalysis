import { calculateMean, calculateVariance, performTTest, performZTest } from '../utils/math.js'

export const calculateComparison = ({ dataA, dataB }) => {
    if (!dataA || !dataB) throw new Error("Missing data for comparison")
    
    // Extract metrics
    const profitsA = dataA.map(d => d.profit)
    const profitsB = dataB.map(d => d.profit)
    
    const maeA = dataA.map(d => d.mae)
    const maeB = dataB.map(d => d.mae)
    
    // Win Rates
    const winsA = dataA.filter(d => d.profit > 0).length
    const winsB = dataB.filter(d => d.profit > 0).length
    const nA = dataA.length
    const nB = dataB.length
    
    const wrA = winsA / nA
    const wrB = winsB / nB
    
    // SQN Calculation (SQN = sqrt(N) * (AvgProfit / StdDevProfit))
    const calcSQN = (profits) => {
        if (!profits.length) return 0
        const mean = calculateMean(profits)
        const stdDev = Math.sqrt(calculateVariance(profits, mean))
        if (stdDev === 0) return 0
        return Math.sqrt(profits.length) * (mean / stdDev)
    }
    
    // Perform Tests
    const profitTest = performTTest(profitsA, profitsB)
    const maeTest = performTTest(maeA, maeB)
    const winRateTest = performZTest(wrA, nA, wrB, nB)
    
    return {
        metricsA: {
            avgProfit: profitTest.mean1,
            winRate: wrA * 100,
            sqn: calcSQN(profitsA),
            totalProfit: profitsA.reduce((a,b)=>a+b, 0)
        },
        metricsB: {
            avgProfit: profitTest.mean2,
            winRate: wrB * 100,
            sqn: calcSQN(profitsB),
            totalProfit: profitsB.reduce((a,b)=>a+b, 0)
        },
        tests: {
            profit: profitTest,
            mae: maeTest,
            winRate: winRateTest
        }
    }
}
