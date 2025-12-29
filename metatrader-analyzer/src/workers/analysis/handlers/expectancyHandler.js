import { calculateMean, calculateVariance } from '../utils/math.js';
import { WORKER_CONFIG } from '../config/workerConfig.js';

/**
 * Calculates advanced expectancy metrics using Bootstrapping and Robustness checks.
 * @param {Object} params
 * @param {Array} params.trades - List of trades
 * @param {number} params.iterations - Number of bootstrap iterations
 * @returns {Object}
 */
export const calculateAdvancedExpectancy = ({ trades, iterations = 1000 }) => {
    if (!trades || trades.length === 0) return null;

    const profits = trades.map(t => t.netProfit || 0);
    const totalTrades = profits.length;
    const baseExpectancy = calculateMean(profits);
    const baseVariance = calculateVariance(profits, baseExpectancy);
    const baseStdDev = Math.sqrt(baseVariance);

    // 1. Bootstrapping for Confidence Intervals
    const bootstrapMeans = [];
    for (let i = 0; i < iterations; i++) {
        let sum = 0;
        for (let j = 0; j < totalTrades; j++) {
            const randomIndex = Math.floor(Math.random() * totalTrades);
            sum += profits[randomIndex];
        }
        bootstrapMeans.push(sum / totalTrades);
    }

    bootstrapMeans.sort((a, b) => a - b);
    const ci95Lower = bootstrapMeans[Math.floor(iterations * 0.025)];
    const ci95Upper = bootstrapMeans[Math.floor(iterations * 0.975)];

    // 2. Robustness Analysis (Outlier Removal)
    // Remove top 5% winners and bottom 5% losers to see core performance
    const sortedProfits = [...profits].sort((a, b) => a - b);
    const trimCount = Math.floor(totalTrades * 0.05);
    
    // Trimmed Mean (removing top/bottom 5%)
    let trimmedSum = 0;
    let trimmedCount = 0;
    if (totalTrades > 20) { // Only trim if we have enough data
        for (let i = trimCount; i < totalTrades - trimCount; i++) {
            trimmedSum += sortedProfits[i];
            trimmedCount++;
        }
    } else {
        trimmedSum = profits.reduce((a, b) => a + b, 0);
        trimmedCount = totalTrades;
    }
    const robustExpectancy = trimmedCount > 0 ? trimmedSum / trimmedCount : 0;

    // 3. SQN Calculation
    const sqn = baseStdDev > 0 ? (baseExpectancy / baseStdDev) * Math.sqrt(totalTrades) : 0;

    // 4. Kelly Criterion (Full & Half)
    const wins = profits.filter(p => p > 0);
    const losses = profits.filter(p => p < 0); // these are negative values
    const avgWin = wins.length > 0 ? calculateMean(wins) : 0;
    const avgLoss = losses.length > 0 ? Math.abs(calculateMean(losses)) : 0;
    const winRate = wins.length / totalTrades;
    
    let kelly = 0;
    if (avgLoss > 0) {
        const R = avgWin / avgLoss;
        kelly = winRate - ((1 - winRate) / R);
    }

    return {
        baseExpectancy,
        baseStdDev,
        ci95Lower,
        ci95Upper,
        robustExpectancy,
        sqn,
        kelly,
        iterations
    };
};

/**
 * Simulates random portfolio weights to generate an Efficient Frontier.
 * @param {Object} params
 * @param {Array} params.trades - All trades with strategy property
 * @param {Array} params.strategies - List of strategy names to include
 * @returns {Array} - Array of portfolio simulations { return, risk, weights }
 */
export const calculateEfficientFrontier = ({ trades, strategies }) => {
    if (!strategies || strategies.length < 2) return [];

    const simulations = 1000; // Number of random portfolios
    const results = [];

    // Group trades by strategy
    const strategyReturns = {};
    strategies.forEach(s => {
        strategyReturns[s] = trades.filter(t => t.strategy === s).map(t => t.netProfit || 0);
    });

    // Pre-calculate means and variances for performance
    const stats = {};
    strategies.forEach(s => {
        const rets = strategyReturns[s];
        const mean = calculateMean(rets);
        const variance = calculateVariance(rets, mean);
        stats[s] = { mean, variance, rets };
    });

    // Covariance Matrix (simplified: we just sum weighted variances if we assume 0 correlation, 
    // but for accuracy we should calculate covariance. Let's do simple weighted sum for now to be fast,
    // or better: compute daily PnL vectors and correlate them).
    
    // Better approach: Synchronize returns by time (e.g. Daily) to compute portfolio volatility correctly.
    // However, trades are irregular. We will treat them as a "bag of trades" for this estimation 
    // or just sum the weighted variances if we assume independence (which is a strong assumption).
    // Let's assume independence for this MVP version to show the concept.
    
    for (let i = 0; i < simulations; i++) {
        // Generate random weights that sum to 1
        let weights = strategies.map(() => Math.random());
        const sumWeights = weights.reduce((a, b) => a + b, 0);
        weights = weights.map(w => w / sumWeights);

        // Calculate Portfolio Return
        let portReturn = 0;
        strategies.forEach((s, idx) => {
            portReturn += stats[s].mean * weights[idx];
        });

        // Calculate Portfolio Risk (assuming independence: Variance_p = sum(w_i^2 * Var_i))
        // Note: This ignores correlation! 
        // TODO: Implement correlation matrix for real Markowitz.
        let portVar = 0;
        strategies.forEach((s, idx) => {
            portVar += Math.pow(weights[idx], 2) * stats[s].variance;
        });
        const portRisk = Math.sqrt(portVar);

        results.push({
            return: portReturn,
            risk: portRisk,
            sharpe: portRisk > 0 ? portReturn / portRisk : 0,
            weights: strategies.reduce((acc, s, idx) => ({ ...acc, [s]: weights[idx] }), {})
        });
    }

    return results;
};
