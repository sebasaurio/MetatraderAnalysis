import { WORKER_CONFIG } from '../config/workerConfig.js'

// --- Optimization Matrix (2D Grid Search) ---
export const calculateOptimizationMatrix = ({ filteredData, rangeSL, rangeTP, steps = WORKER_CONFIG.OPTIMIZATION.DEFAULT_STEPS }) => {
    if (!filteredData || filteredData.length === 0 || !rangeSL || !rangeTP) {
        return { matrix: [], maxProfit: 0, bestSL: 0, bestTP: 0 }
    }

    const stepSL = (rangeSL.max - rangeSL.min) / steps
    const stepTP = (rangeTP.max - rangeTP.min) / steps

    let bestSL = 0
    let bestTP = 0
    let maxProfit = -Infinity

    // Create a 2D matrix: X=TP, Y=SL, Value=Profit
    // Format for ECharts Heatmap: [x_index, y_index, value] or [TP, SL, Profit]
    const matrix = []
    
    // We want discrete values for axes
    const slValues = []
    const tpValues = []

    for (let i = 0; i <= steps; i++) {
        slValues.push(parseFloat((rangeSL.min + i * stepSL).toFixed(1)))
        tpValues.push(parseFloat((rangeTP.min + i * stepTP).toFixed(1)))
    }

    for (let i = 0; i < slValues.length; i++) { // Y-axis (SL)
        const currentSL = slValues[i]
        
        for (let j = 0; j < tpValues.length; j++) { // X-axis (TP)
            const currentTP = tpValues[j]
            
            let currentProfit = 0
            
            // Fast simulation loop
            for (let k = 0; k < filteredData.length; k++) {
                const d = filteredData[k]
                // Inline simulation logic for speed (avoid function call overhead)
                let tradeProfit = d.profit
                if (d.mae >= currentSL && currentSL > 0) {
                    tradeProfit = -currentSL
                } else if (d.mfe >= currentTP && currentTP > 0) {
                    tradeProfit = currentTP
                }
                currentProfit += tradeProfit
            }

            // Store result: [X_Index(TP), Y_Index(SL), Value(Profit)]
            // We store indices to map back to axis arrays later, or raw values if using continuous axis
            // For ECharts Heatmap Cartesian: [X_Value, Y_Value, Z_Value]
            matrix.push([j, i, parseFloat(currentProfit.toFixed(2))])

            if (currentProfit > maxProfit) {
                maxProfit = currentProfit
                bestSL = currentSL
                bestTP = currentTP
            }
        }
    }

    return { 
        matrix, 
        maxProfit, 
        bestSL, 
        bestTP,
        xAxis: tpValues,
        yAxis: slValues
    }
}
