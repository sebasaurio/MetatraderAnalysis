import { calculateKMeans } from '../utils/clustering.js'

// --- Anomaly Detection (Outlier Analysis) ---
export const calculateAnomalyDetection = ({ filteredData }) => {
    if (!filteredData || filteredData.length === 0) return { anomalies: [], scatter: [], threshold: 0 }

    // 1. Run K-Means (or assume a single cluster if we want global outliers, 
    // but K-Means helps respect local density if there are multiple strategies)
    // Let's use K=3 to find main clusters.
    const kMeansResult = calculateKMeans({ filteredData, k: 3 })
    const { points, centroids } = kMeansResult

    // 2. Calculate distance of each point to its assigned centroid
    // Note: K-Means already calculated assignment, but we need the actual distance value for stats
    const distances = points.map(p => {
        const centroid = centroids[p.cluster]
        // Normalize again to be consistent with K-Means logic? 
        // K-Means used normalized 0-1 range. We should stick to that for "distance" metric validity.
        // We need to reconstruct the normalized values used in K-Means.
        // Or simpler: Just calculate Mahalanobis-like distance or Euclidean on raw if scales are similar.
        // MAE and MFE are usually same scale (pips/points). So raw Euclidean is okay-ish, 
        // but normalized is safer if one axis is much larger.
        // Let's re-normalize as in K-Means.
        
        const maxMae = Math.max(...points.map(d => d.mae)) || 1
        const maxMfe = Math.max(...points.map(d => d.mfe)) || 1
        
        const normX = p.mae / maxMae
        const normY = p.mfe / maxMfe
        const centX = centroid.mae / maxMae
        const centY = centroid.mfe / maxMfe
        
        const dist = Math.sqrt(Math.pow(normX - centX, 2) + Math.pow(normY - centY, 2))
        return { ...p, dist }
    })

    // 3. Calculate Stats on Distances
    const distValues = distances.map(d => d.dist)
    const meanDist = distValues.reduce((a, b) => a + b, 0) / distValues.length
    const stdDevDist = Math.sqrt(distValues.map(x => Math.pow(x - meanDist, 2)).reduce((a, b) => a + b, 0) / distValues.length)

    // 4. Identify Outliers (e.g., > Mean + 2*StdDev)
    // Using 2.5 sigma for "rare" events (approx top 1-2%)
    const threshold = meanDist + (2.5 * stdDevDist)

    const anomalies = distances.filter(d => d.dist > threshold)
    
    // Sort anomalies by severity (distance)
    anomalies.sort((a, b) => b.dist - a.dist)

    return {
        anomalies,
        scatter: distances, // Return all points with their distances for coloring
        threshold,
        stats: { meanDist, stdDevDist, count: anomalies.length }
    }
}
