import { calculateKMeans as kMeansAlgo } from '../utils/clustering.js'

// --- K-Means Clustering Handler ---
export const calculateKMeans = (payload) => {
    return kMeansAlgo(payload)
}
