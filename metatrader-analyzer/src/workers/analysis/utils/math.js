
/**
 * Calculates the mean of an array of numbers.
 * @param {number[]} arr 
 * @returns {number}
 */
export const calculateMean = (arr) => arr.reduce((a, b) => a + b, 0) / arr.length

/**
 * Calculates the variance of an array of numbers.
 * @param {number[]} arr 
 * @param {number} mean 
 * @returns {number}
 */
export const calculateVariance = (arr, mean) => {
    return arr.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / (arr.length - 1)
}

/**
 * Performs a Welch's t-test (unequal variances).
 * @param {number[]} sample1 
 * @param {number[]} sample2 
 * @returns {Object}
 */
export const performTTest = (sample1, sample2) => {
    if (!sample1.length || !sample2.length) return { tScore: 0, pValue: 1, significant: false }
    
    const n1 = sample1.length
    const n2 = sample2.length
    const m1 = calculateMean(sample1)
    const m2 = calculateMean(sample2)
    const v1 = calculateVariance(sample1, m1)
    const v2 = calculateVariance(sample2, m2)
    
    // Welch's t-test (unequal variances)
    const se = Math.sqrt((v1 / n1) + (v2 / n2))
    
    if (se === 0) return { tScore: 0, pValue: 1, significant: false, mean1: m1, mean2: m2, diff: 0 }
    
    const tScore = (m1 - m2) / se
    
    // Degrees of freedom (Welch-Satterthwaite equation)
    const dfNum = Math.pow((v1/n1 + v2/n2), 2)
    const dfDen = (Math.pow(v1/n1, 2)/(n1-1)) + (Math.pow(v2/n2, 2)/(n2-1))
    const df = dfNum / dfDen
    
    // Critical value for 95% confidence (approx 1.96 for large N)
    const criticalValue = 1.96 
    const significant = Math.abs(tScore) > criticalValue
    
    return { mean1: m1, mean2: m2, diff: m1 - m2, tScore, df, significant }
}

/**
 * Performs a two-proportion Z-test.
 * @param {number} p1 - Proportion 1
 * @param {number} n1 - Sample size 1
 * @param {number} p2 - Proportion 2
 * @param {number} n2 - Sample size 2
 * @returns {Object}
 */
export const performZTest = (p1, n1, p2, n2) => {
    if (n1 === 0 || n2 === 0) return { zScore: 0, significant: false, diff: 0 }
    
    const pCombined = (p1 * n1 + p2 * n2) / (n1 + n2)
    const se = Math.sqrt(pCombined * (1 - pCombined) * (1/n1 + 1/n2))
    
    if (se === 0) return { zScore: 0, significant: false, diff: 0 }
    
    const zScore = (p1 - p2) / se
    const significant = Math.abs(zScore) > 1.96 // 95% confidence
    
    return { zScore, significant, diff: p1 - p2 }
}

/**
 * Creates histogram bins from an array of values.
 * @param {number[]} values 
 * @param {number} binCount 
 * @returns {Array}
 */
export const createHistogram = (values, binCount = 10) => {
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

/**
 * Creates an efficiency histogram (fixed 0-100% bins).
 * @param {number[]} values 
 * @returns {Array}
 */
export const createEfficiencyHistogram = (values) => {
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

/**
 * Calculates Pearson Correlation Coefficient.
 * @param {number[]} x 
 * @param {number[]} y 
 * @returns {number}
 */
export const calculatePearsonCorrelation = (x, y) => {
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
