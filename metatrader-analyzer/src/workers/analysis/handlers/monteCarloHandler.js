import { WORKER_CONFIG } from '../config/workerConfig.js'

// --- Monte Carlo Logic ---
export const calculateMonteCarlo = ({ trades, numSims }) => {
  const originalPnLs = trades.map(t => Number(t.netProfit || 0))
  
  const shuffle = (array) => {
    let currentIndex = array.length, randomIndex;
    const arr = [...array];
    while (currentIndex != 0) {
      randomIndex = Math.floor(Math.random() * currentIndex);
      currentIndex--;
      [arr[currentIndex], arr[randomIndex]] = [arr[randomIndex], arr[currentIndex]];
    }
    return arr;
  }

  const computeEquity = (pnls) => {
    let equity = 0
    let peak = 0
    let maxDd = 0
    const curve = [0]
    for (const p of pnls) {
      equity += p
      if (equity > peak) peak = equity
      const dd = peak - equity
      if (dd > maxDd) maxDd = dd
      curve.push(equity)
    }
    return { curve, maxDd, final: equity }
  }

  const results = []
  const curves = []
  
  // Original
  const originalRes = computeEquity(originalPnLs)
  
  for (let i = 0; i < numSims; i++) {
    const shuffled = shuffle(originalPnLs)
    const res = computeEquity(shuffled)
    results.push({ maxDd: res.maxDd, final: res.final })
    // Guardamos solo algunas curvas para no saturar memoria/grafica
    if (i < WORKER_CONFIG.MONTE_CARLO.MAX_CURVES_STORED) curves.push(res.curve) 
  }

  // Calcular percentiles de MaxDD y Final Profit
  results.sort((a, b) => a.maxDd - b.maxDd)
  const p95Dd = results[Math.floor(results.length * 0.95)].maxDd
  const medianDd = results[Math.floor(results.length * 0.5)].maxDd
  const p05Dd = results[Math.floor(results.length * 0.05)].maxDd

  results.sort((a, b) => a.final - b.final)
  const p05Profit = results[Math.floor(results.length * 0.05)].final
  const medianProfit = results[Math.floor(results.length * 0.5)].final
  const p95Profit = results[Math.floor(results.length * 0.95)].final

  // Generar datos para el gráfico de cono (percentiles paso a paso)
  // Graficaremos las primeras 20 simulaciones + original
  const chartData = []
  const len = originalRes.curve.length
  for (let i = 0; i < len; i++) {
    const point = { index: i, original: originalRes.curve[i] }
    curves.slice(0, WORKER_CONFIG.MONTE_CARLO.CHART_CURVES).forEach((c, idx) => {
       point[`sim${idx}`] = c[i]
    })
    chartData.push(point)
  }

  return {
    stats: {
      original: originalRes,
      p95Dd, medianDd, p05Dd,
      p05Profit, medianProfit, p95Profit
    },
    chartData
  }
}
