import React, { useMemo } from 'react'
import { BaseEChart } from './BaseEChart'
import { formatCurrency } from '../../shared/config/format'

export default function EChartsExpectancyRanking({ data }) {
  const option = useMemo(() => {
    if (!data || !data.length) return {}

    const chartData = data.slice(0, 15)
    const maxExp = Math.max(...chartData.map(d => Math.abs(d.expectancy)))

    return {
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        formatter: (params) => {
            if (!params.length) return ''
            const d = params[0]
            const item = chartData.find(x => x.strategy === d.name)
            const isPositive = d.value >= 0
            return `
                <div style="font-weight:bold;margin-bottom:8px;font-size:1rem;border-bottom:1px solid #444;padding-bottom:6px">
                    ${d.name}
                </div>
                <div style="display:grid;grid-template-columns:auto auto;gap:4px 20px;font-size:0.85rem">
                    <span style="color:#9ca3af">Esperanza:</span>
                    <span style="font-weight:bold;color:${isPositive ? '#4ade80' : '#f87171'}">${formatCurrency(d.value)}</span>
                    <span style="color:#9ca3af">Net Profit:</span>
                    <span style="font-weight:bold">${formatCurrency(item?.net || 0)}</span>
                    <span style="color:#9ca3af">Seleccionado:</span>
                    <span style="color:${item?.selected ? '#818cf8' : '#64748b'}">${item?.selected ? '✓ Sí' : 'No'}</span>
                </div>
            `
        },
        backgroundColor: 'rgba(15, 23, 42, 0.95)',
        borderColor: '#334155',
        textStyle: { color: '#e2e8f0' },
        padding: 12,
        extraCssText: 'box-shadow: 0 4px 20px rgba(0,0,0,0.4);border-radius:8px;'
      },
      grid: {
        left: 130,
        right: 60,
        top: 15,
        bottom: 15,
        containLabel: false
      },
      xAxis: {
        type: 'value',
        name: 'Esperanza ($/trade)',
        nameLocation: 'middle',
        nameGap: 30,
        axisLabel: {
            formatter: (val) => formatCurrency(val, 0),
            color: '#94a3b8',
            fontSize: 10
        },
        splitLine: {
          lineStyle: {
            type: 'dashed',
            opacity: 0.15
          }
        },
        axisLine: { lineStyle: { color: '#334155' }
        }
      },
      yAxis: {
        type: 'category',
        data: chartData.map(d => d.strategy),
        axisLabel: {
            color: '#94a3b8',
            fontSize: 10,
            width: 120,
            overflow: 'truncate'
        },
        inverse: true,
        axisLine: { lineStyle: { color: '#334155' } }
      },
      series: [
        {
          name: 'Esperanza',
          type: 'bar',
          data: chartData.map((d, index) => ({
             value: d.expectancy,
             itemStyle: {
                 color: {
                     type: 'linear',
                     x: 0, y: 0, x2: 1, y2: 0,
                     colorStops: d.expectancy >= 0
                         ? [
                             { offset: 0, color: 'rgba(34, 197, 94, 0.4)' },
                             { offset: 1, color: d.selected ? '#4ade80' : '#22c55e' }
                         ]
                         : [
                             { offset: 0, color: 'rgba(248, 113, 113, 0.4)' },
                             { offset: 1, color: '#f87171' }
                         ]
                 },
                 opacity: d.selected ? 1 : 0.6,
                 borderRadius: [0, 4, 4, 0]
             }
          })),
          barWidth: '60%',
          label: {
              show: true,
              position: 'right',
              formatter: (params) => formatCurrency(params.value),
              color: '#e2e8f0',
              fontSize: 10,
              fontWeight: 'bold'
          },
          emphasis: {
              itemStyle: {
                  shadowBlur: 10,
                  shadowColor: 'rgba(0, 0, 0, 0.3)'
              }
          }
        }
      ]
    }
  }, [data])

  return <BaseEChart option={option} height="400px" />
}
