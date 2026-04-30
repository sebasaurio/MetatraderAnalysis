import { calculateMaeMfe } from './analysis/handlers/maeMfeHandler.js'
import { calculateRiskOfRuin } from './analysis/handlers/riskHandler.js'
import { calculateMonteCarlo } from './analysis/handlers/monteCarloHandler.js'
import { calculateCorrelationMatrix } from './analysis/handlers/correlationHandler.js'
import { calculateRRSimulation } from './analysis/handlers/rrSimulationHandler.js'
import { calculateOptimizationMatrix } from './analysis/handlers/optimizationHandler.js'
import { calculateKMeans } from './analysis/handlers/clusteringHandler.js'
import { calculateDurationAnalysis } from './analysis/handlers/durationHandler.js'
import { calculateSmartInsights } from './analysis/handlers/insightsHandler.js'
import { calculateAnomalyDetection } from './analysis/handlers/anomalyHandler.js'
import { calculateComparison } from './analysis/handlers/comparisonHandler.js'
import { calculateAdvancedExpectancy, calculateEfficientFrontier } from './analysis/handlers/expectancyHandler.js'
import { calculateDrawdownAnalytics } from './analysis/handlers/drawdownHandler.js'
import { calculateTailRisk } from './analysis/handlers/tailRiskHandler.js'
import { calculateConsecutiveLossAnalysis } from './analysis/handlers/consecutiveLossHandler.js'
import { calculateRMultiple } from './analysis/handlers/rMultipleHandler.js'
import { calculateRollingMetrics } from './analysis/handlers/rollingMetricsHandler.js'

self.onmessage = (e) => {
  const data = e.data
  const payload = data.payload || data
  const type = data.type || (payload.filteredData ? 'MAE_MFE_ANALYSIS' : 'UNKNOWN')
  const id = data.id

  const handlers = {
      'RUN_ADVANCED_EXPECTANCY': { fn: calculateAdvancedExpectancy, resType: 'ADVANCED_EXPECTANCY_RESULT' },
      'RUN_EFFICIENT_FRONTIER': { fn: calculateEfficientFrontier, resType: 'EFFICIENT_FRONTIER_RESULT' },
      'RUN_OPTIMIZATION_MATRIX': { fn: calculateOptimizationMatrix, resType: 'OPTIMIZATION_MATRIX_RESULT' },
      'RUN_KMEANS_CLUSTERING': { fn: calculateKMeans, resType: 'KMEANS_RESULT' },
      'RUN_DURATION_ANALYSIS': { fn: calculateDurationAnalysis, resType: 'DURATION_ANALYSIS_RESULT' },
      'RUN_SMART_INSIGHTS': { fn: calculateSmartInsights, resType: 'SMART_INSIGHTS_RESULT' },
      'RUN_ANOMALY_DETECTION': { fn: calculateAnomalyDetection, resType: 'ANOMALY_DETECTION_RESULT' },
      'RUN_COMPARISON_ANALYSIS': { fn: calculateComparison, resType: 'COMPARISON_ANALYSIS_RESULT' },
      'RUN_DRAWDOWN_ANALYTICS': { fn: calculateDrawdownAnalytics, resType: 'DRAWDOWN_ANALYTICS_RESULT' },
      'RUN_TAIL_RISK': { fn: calculateTailRisk, resType: 'TAIL_RISK_RESULT' },
      'RUN_CONSECUTIVE_LOSS': { fn: calculateConsecutiveLossAnalysis, resType: 'CONSECUTIVE_LOSS_RESULT' },
      'RUN_R_MULTIPLE': { fn: calculateRMultiple, resType: 'R_MULTIPLE_RESULT' },
      'RUN_ROLLING_METRICS': { fn: calculateRollingMetrics, resType: 'ROLLING_METRICS_RESULT' },
      'MAE_MFE_ANALYSIS': { fn: calculateMaeMfe },
      'RISK_OF_RUIN': { fn: calculateRiskOfRuin },
      'MONTE_CARLO': { fn: calculateMonteCarlo },
      'CORRELATION_MATRIX': { fn: calculateCorrelationMatrix },
      'RR_SIMULATION': { fn: calculateRRSimulation }
  }

  try {
      if (handlers[type]) {
          const { fn, resType } = handlers[type]
          const result = fn(payload)
          
          if (resType) {
              // Specific response type (usually without ID in original code, but we can add it if needed, 
              // original didn't for these specific ones)
              self.postMessage({ type: resType, result, success: true })
          } else {
              // Standard response with ID matching request
              self.postMessage({ type, id, result, success: true })
          }
      } else {
          // Fallback for old calls that might just pass the object
          if (payload.filteredData) {
              const result = calculateMaeMfe(payload)
              self.postMessage({ type: 'MAE_MFE_ANALYSIS', id, result, success: true })
          } else {
              // console.warn(`Unknown message type: ${type}`)
              // Don't throw to avoid crashing on random messages, but maybe log
          }
      }
  } catch (error) {
      console.error("Worker Error:", error)
      const resType = handlers[type]?.resType || type
      self.postMessage({ type: resType, id, error: error.message, success: false })
  }
}
