
/**
 * Simulates a trade outcome based on SL, TP, and Break Even settings.
 * @param {Object} d - Trade data object containing profit, mae, mfe.
 * @param {number} sl - Stop Loss value (positive number representing loss magnitude).
 * @param {number} tp - Take Profit value.
 * @param {number} be - Break Even trigger value.
 * @returns {number} Simulated profit.
 */
export const simulateTrade = (d, sl, tp, be) => {
    let simProfit = d.profit
      
    // 1. Check SL (MAE)
    if (d.mae >= sl && sl > 0) {
        simProfit = -sl
    } 
    // 2. Check TP (MFE)
    else if (d.mfe >= tp && tp > 0) {
        simProfit = tp
    }
    // 3. Check Break Even
    else if (be > 0 && d.mfe >= be && d.profit < 0) {
           if (d.mae < sl || sl === 0) {
               simProfit = 0
           }
    }
    return simProfit
}
