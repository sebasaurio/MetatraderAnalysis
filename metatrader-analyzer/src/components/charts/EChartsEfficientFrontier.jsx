import React, { useMemo } from 'react'
import { BaseEChart } from './BaseEChart'
import { formatCurrency } from '../../shared/config/format'

const EChartsEfficientFrontier = ({ data = [], height = "350px" }) => {
  const option = useMemo(() => {
    if (!data || data.length === 0) return {}

    // Sort by risk to see the frontier shape
    const sorted = [...data].sort((a, b) => a.risk - b.risk)

    // Scatter data with sharpe for color coding
    const scatterData = data.map(p => [p.risk, p.return, p.sharpe, p.weights])

    // Find max sharpe portfolio
    const maxSharpeIdx = data.reduce((maxIdx, p, i, arr) =>
      p.sharpe > arr[maxIdx].sharpe ? i : maxIdx, 0)
    const maxSharpePortfolio = data[maxSharpeIdx]

    // Find min risk portfolio
    const minRiskIdx = data.reduce((minIdx, p, i, arr) =>
      p.risk < arr[minIdx].risk ? i : minIdx, 0)
    const minRiskPortfolio = data[minRiskIdx]

    // Color by sharpe: red (low) -> yellow -> green (high)
    const getColor = (sharpe) => {
      const minS = Math.min(...data.map(p => p.sharpe))
      const maxS = Math.max(...data.map(p => p.sharpe))
      const range = maxS - minS || 1
      const t = (sharpe - minS) / range
      if (t < 0.5) {
        const r = Math.round(239 + (251 - 239) * (t * 2))
        const g = Math.round(68 + (175 - 68) * (t * 2))
        const b = Math.round(68 + (68 - 68) * (t * 2))
        return `rgb(${r},${g},${b})`
      } else {
        const r = Math.round(251 - (251 - 52) * ((t - 0.5) * 2))
        const g = Math.round(175 - (175 - 211) * ((t - 0.5) * 2))
        const b = Math.round(68 + (180 - 68) * ((t - 0.5) * 2))
        return `rgb(${r},${g},${b})`
      }
    }

    return {
      tooltip: {
        trigger: 'item',
        formatter: (params) => {
          const [risk, ret, sharpe, weights] = params.data
          const topWeights = Object.entries(weights)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 3)
            .map(([s, w]) => `${s}: ${(w * 100).toFixed(1)}%`)
            .join('<br/>')
          return `
            <div style="font-weight:bold; margin-bottom:6px">Portfolio</div>
            <div>Retorno: <strong style="color:#34d399">${formatCurrency(ret)}</strong></div>
            <div>Riesgo: <strong style="color:#ef4444">${formatCurrency(risk)}</strong></div>
            <div>Sharpe: <strong style="color:#a78bfa">${sharpe.toFixed(3)}</strong></div>
            <div style="font-size:11px; color:#9ca3af; margin-top:6px; border-top:1px solid #374151; padding-top:6px">
              <strong>Top pesos:</strong><br/>${topWeights}
            </div>
          `
        }
      },
      grid: {
        top: 30,
        right: 30,
        bottom: 40,
        left: 70
      },
      xAxis: {
        type: 'value',
        name: 'Riesgo (Desv. Est.)',
        nameLocation: 'middle',
        nameGap: 30,
        splitLine: { lineStyle: { color: '#333', type: 'dashed' } },
        axisLabel: { formatter: (val) => `$${val.toFixed(0)}` }
      },
      yAxis: {
        type: 'value',
        name: 'Retorno',
        nameLocation: 'middle',
        nameGap: 50,
        splitLine: { lineStyle: { color: '#333', type: 'dashed' } },
        axisLabel: { formatter: (val) => `$${val.toFixed(0)}` }
      },
      series: [
        {
          type: 'scatter',
          data: scatterData,
          symbolSize: (val) => {
            const minS = Math.min(...data.map(p => p.sharpe))
            const maxS = Math.max(...data.map(p => p.sharpe))
            const range = maxS - minS || 1
            const t = (val[2] - minS) / range
            return 6 + t * 14
          },
          itemStyle: {
            color: (params) => getColor(params.data[2]),
            borderColor: 'rgba(255,255,255,0.15)',
            borderWidth: 1,
            shadowBlur: 8,
            shadowColor: 'rgba(0,0,0,0.4)'
          }
        },
        // Efficient frontier line (sorted by risk)
        {
          type: 'line',
          data: sorted.map(p => [p.risk, p.return]),
          smooth: false,
          symbol: 'none',
          lineStyle: {
            color: '#60a5fa',
            width: 2,
            type: 'dashed',
            opacity: 0.6
          },
          z: 10
        },
        // Mark max sharpe
        {
          type: 'scatter',
          data: [[maxSharpePortfolio.risk, maxSharpePortfolio.return, maxSharpePortfolio.sharpe, maxSharpePortfolio.weights]],
          symbolSize: 14,
          itemStyle: {
            color: '#34d399',
            borderColor: '#fff',
            borderWidth: 2
          },
          markPoint: {
            symbol: 'circle',
            label: { formatter: 'Max Sharpe', position: 'top', color: '#34d399', fontSize: 11 },
            data: [{ coord: [maxSharpePortfolio.risk, maxSharpePortfolio.return] }]
          }
        }
      ]
    }
  }, [data])

  return <BaseEChart option={option} height={height} />
}

export default EChartsEfficientFrontier
