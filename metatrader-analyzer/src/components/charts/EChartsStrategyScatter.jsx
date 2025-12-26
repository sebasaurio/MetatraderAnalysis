import React, { useMemo } from 'react'
import { BaseEChart } from './BaseEChart'
import { formatCurrency } from '../../shared/config/format'

export default function EChartsStrategyScatter({ stats = [] }) {
  const option = useMemo(() => {
    if (!stats || stats.length === 0) return {}

    const data = stats.map(s => {
      return [
        s.maxDdAbs || 0, // x: Riesgo
        s.totalNet || 0, // y: Retorno
        s.sqn || 0,      // size/color
        s.strategy,      // name
        s.profitFactor || 0,
        s.winRate || 0
      ]
    })

    const avgReturn = data.reduce((acc, p) => acc + p[1], 0) / (data.length || 1)
    const avgRisk = data.reduce((acc, p) => acc + p[0], 0) / (data.length || 1)

    return {
      tooltip: {
        trigger: 'item',
        formatter: (params) => {
          const [risk, ret, sqn, name, pf, wr] = params.data
          return `
            <div style="font-weight:bold; margin-bottom:4px">${name}</div>
            <div>Retorno: <span style="color:#34d399">${formatCurrency(ret)}</span></div>
            <div>Riesgo (MaxDD): <span style="color:#ef4444">${formatCurrency(risk)}</span></div>
            <div>SQN: <span style="color:#a78bfa">${sqn.toFixed(2)}</span></div>
            <div style="font-size:11px; color:#9ca3af; margin-top:4px">
              PF: ${pf.toFixed(2)} | WR: ${(wr * 100).toFixed(1)}%
            </div>
          `
        }
      },
      grid: {
        top: 30,
        right: 30,
        bottom: 30,
        left: 60
      },
      xAxis: {
        type: 'value',
        name: 'Riesgo (Max DD)',
        nameLocation: 'middle',
        nameGap: 25,
        splitLine: { lineStyle: { color: '#333' } },
        axisLabel: { formatter: (val) => `$${val}` }
      },
      yAxis: {
        type: 'value',
        name: 'Retorno (Net Profit)',
        nameLocation: 'middle',
        nameGap: 45,
        splitLine: { lineStyle: { color: '#333' } },
        axisLabel: { formatter: (val) => `$${val}` }
      },
      series: [
        {
          type: 'scatter',
          data: data,
          symbolSize: (val) => {
            // Scale SQN to size: min 10, max 30
            // Assuming SQN range roughly 0-10
            const size = Math.max(10, Math.min(30, val[2] * 5))
            return size
          },
          itemStyle: {
            color: (params) => {
               // Color based on SQN
               const sqn = params.data[2]
               if (sqn > 3) return '#34d399' // Green
               if (sqn > 1.5) return '#fbbf24' // Yellow
               return '#ef4444' // Red
            },
            shadowBlur: 10,
            shadowColor: 'rgba(0,0,0,0.5)'
          },
          markLine: {
            silent: true,
            symbol: 'none',
            lineStyle: { type: 'dashed', color: '#666' },
            data: [
              { xAxis: avgRisk, label: { formatter: 'Avg Risk' } },
              { yAxis: avgReturn, label: { formatter: 'Avg Return' } }
            ]
          }
        }
      ]
    }
  }, [stats])

  return <BaseEChart option={option} height="400px" />
}
