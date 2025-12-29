import { WORKER_CONFIG } from '../config/workerConfig.js'

// --- K-Means Clustering Algorithm ---
export const calculateKMeans = ({ filteredData, k = WORKER_CONFIG.DEFAULTS.K_MEANS_CLUSTERS }) => {
    if (!filteredData || filteredData.length === 0) return { clusters: [], centroids: [] }

    // Features: [MAE, MFE]
    // Normalize data to 0-1 range to ensure equal weight
    const maxMae = Math.max(...filteredData.map(d => d.mae)) || 1
    const maxMfe = Math.max(...filteredData.map(d => d.mfe)) || 1

    const points = filteredData.map(d => ({
        ...d,
        x: d.mae / maxMae,
        y: d.mfe / maxMfe,
        originalMae: d.mae,
        originalMfe: d.mfe
    }))

    // Initialize centroids randomly
    let centroids = []
    for (let i = 0; i < k; i++) {
        centroids.push({
            x: Math.random(),
            y: Math.random()
        })
    }

    let iterations = 0
    let moved = true
    while (moved && iterations < WORKER_CONFIG.CLUSTERING.MAX_ITERATIONS) {
        moved = false
        iterations++

        // Assign points to clusters
        const clusters = Array(k).fill().map(() => [])
        
        points.forEach(p => {
            let minDist = Infinity
            let clusterIndex = 0
            
            centroids.forEach((c, i) => {
                const dist = Math.sqrt(Math.pow(p.x - c.x, 2) + Math.pow(p.y - c.y, 2))
                if (dist < minDist) {
                    minDist = dist
                    clusterIndex = i
                }
            })
            
            clusters[clusterIndex].push(p)
            p.cluster = clusterIndex
        })

        // Recalculate centroids
        centroids = centroids.map((c, i) => {
            const cluster = clusters[i]
            if (cluster.length === 0) return c // Keep old centroid if empty

            const avgX = cluster.reduce((sum, p) => sum + p.x, 0) / cluster.length
            const avgY = cluster.reduce((sum, p) => sum + p.y, 0) / cluster.length

            if (Math.abs(c.x - avgX) > WORKER_CONFIG.CLUSTERING.CONVERGENCE_THRESHOLD || Math.abs(c.y - avgY) > WORKER_CONFIG.CLUSTERING.CONVERGENCE_THRESHOLD) {
                moved = true
            }

            return { x: avgX, y: avgY }
        })
    }

    // Denormalize centroids for display
    const finalCentroids = centroids.map((c, i) => ({
        id: i,
        mae: c.x * maxMae,
        mfe: c.y * maxMfe,
        count: points.filter(p => p.cluster === i).length
    }))

    // Return points with cluster assignment
    return {
        points: points.map(p => ({
            mae: p.originalMae,
            mfe: p.originalMfe,
            profit: p.profit,
            ticket: p.ticket,
            cluster: p.cluster
        })),
        centroids: finalCentroids
    }
}
