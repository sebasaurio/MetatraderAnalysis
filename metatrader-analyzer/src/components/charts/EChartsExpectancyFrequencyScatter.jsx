import React, { useMemo } from 'react'
import { BaseEChart } from './BaseEChart'
import { formatCurrency } from '../../shared/config/format'

export default function EChartsExpectancyFrequencyScatter({ data }) {
  const option = useMemo(() => {
    if (!data || !data.length) return {}

    // Separate positive and negative expectancy for color coding
    const positiveExp = data.filter(d => d.expectancy >= 0)
    const negativeExp = data.filter(d => d.expectancy < 0)

    const getSymbolSize = (value) => {
      const minSize = 10
      const maxSize = 50
      const total = data.map(d => d.total)
      const minTotal = Math.min(...total)
      const maxTotal = Math.max(...total)
      const range = maxTotal - minTotal || 1
      return minSize + ((value - minTotal) / range) * (maxSize - minSize)
    }

    return {
      tooltip: {
        trigger: 'item',
        formatter: (params) => {
          const d = params.data
          const size = d.value[2]
          return `
            <div style="font-weight:bold;margin-bottom:6px;font-size:1rem;border-bottom:1px solid #444;padding-bottom:6px">
              ${d.name}
            </div>
            <div style="display:grid;grid-template-columns:auto auto;gap:4px 16px;font-size:0.85rem">
              <span style="color:#9ca3af">Esperanza:</span>
              <span style="font-weight:bold;color:${d.expectancy >= 0 ? '#4ade80' : '#f87171'}">${formatCurrency(d.expectancy)}</span>
              <span style="color:#9ca3af">Frecuencia:</span>
              <span style="font-weight:bold">${d.total} trades</span>
              <span style="color:#9ca3af">Profit Factor:</span>
              <span style="font-weight:bold">${d.profitFactor?.toFixed(2) || 'N/A'}</span>
              <span style="color:#9ca3af">Net Profit:</span>
              <span style="font-weight:bold;color:${d.net >= 0 ? '#4ade80' : '#f87171'}">${formatCurrency(d.net)}</span>
              <span style="color:#9ca3af">Win Rate:</span>
              <span style="font-weight:bold">${((d.winRate || 0) * 100).toFixed(1)}%</span>
            </div>
          `
        },
        backgroundColor: 'rgba(15, 23, 42, 0.95)',
        borderColor: '#334155',
        borderWidth: 1,
        textStyle: { color: '#e2e8f0' },
        padding: 12,
        extraCssText: 'box-shadow: 0 4px 20px rgba(0,0,0,0.4);border-radius:8px;'
      },
      grid: {
        left: 60,
        right: 40,
        top: 30,
        bottom: 50,
        containLabel: false
      },
      xAxis: {
        type: 'value',
        name: 'Frecuencia (Número de Trades)',
        nameLocation: 'middle',
        nameGap: 35,
        splitLine: {
          lineStyle: {
            type: 'dashed',
            opacity: 0.15
          }
        },
        axisLabel: {
          color: '#94a3b8',
          fontSize: 11
        },
        axisLine: { lineStyle: { color: '#334155' } }
      },
      yAxis: {
        type: 'value',
        name: 'Esperanza ($/trade)',
        nameLocation: 'middle',
        nameGap: 45,
        splitLine: {
          lineStyle: {
            type: 'dashed',
            opacity: 0.15
          }
        },
        axisLabel: {
          formatter: (val) => formatCurrency(val, 0),
          color: '#94a3b8',
          fontSize: 11
        },
        axisLine: { lineStyle: { color: '#334155' } }
      },
      series: [
        // Negative expectancy strategies
        {
          type: 'scatter',
          name: 'Negativo',
          data: negativeExp.map(d => ({
            name: d.name,
            value: [d.total, d.expectancy, d.total],
            expectancy: d.expectancy,
            net: d.net,
            profitFactor: d.profitFactor,
            winRate: d.winRate,
            total: d.total,
            itemStyle: {
              color: {
                type: 'radial',
                x: 0.5,
                y: 0.5,
                r: 0.5,
                colorStops: [
                  { offset: 0, color: 'rgba(239, 68, 68, 0.9)' },
                  { offset: 1, color: 'rgba(239, 68, 68, 0.4)' }
                ]
              },
              borderColor: '#f87171',
              borderWidth: 1
            }
          })),
          symbolSize: (val) => getSymbolSize(val[2]),
          label: {
            show: false
          }
        },
        // Positive expectancy strategies
        {
          type: 'scatter',
          name: 'Positivo',
          data: positiveExp.map(d => ({
            name: d.name,
            value: [d.total, d.expectancy, d.total],
            expectancy: d.expectancy,
            net: d.net,
            profitFactor: d.profitFactor,
            winRate: d.winRate,
            total: d.total,
            itemStyle: {
              color: {
                type: 'radial',
                x: 0.5,
                y: 0.5,
                r: 0.5,
                colorStops: [
                  { offset: 0, color: 'rgba(74, 222, 128, 0.9)' },
                  { offset: 1, color: 'rgba(74, 222, 128, 0.4)' }
                ]
              },
              borderColor: '#4ade80',
              borderWidth: 1
            }
          })),
          symbolSize: (val) => getSymbolSize(val[2]),
          label: {
            show: false
          }
        },
        // Zero line
        {
          type: 'line',
          data: [[0, 0], [Math.max(...data.map(d => d.total)) * 1.1, 0]],
          showSymbol: false,
          lineStyle: {
            type: 'dashed',
            color: '#64748b',
            width: 1.5,
            opacity: 0.6
          },
          tooltip: { show: false }
        }
      ]
    }
  }, [data])

  return <BaseEChart option={option} height="400px" />
}
