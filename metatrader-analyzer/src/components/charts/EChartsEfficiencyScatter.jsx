import React, { useMemo } from 'react'
import { BaseEChart } from './BaseEChart'
import { formatCurrency } from '../../shared/config/format'

export default function EChartsEfficiencyScatter({ data }) {
  const option = useMemo(() => {
    if (!data) return {}

    return {
      tooltip: {
        trigger: 'item',
        formatter: (params) => {
          const d = params.data
          return `
            <div style="font-weight:bold;margin-bottom:4px;border-bottom:1px solid #eee;padding-bottom:4px">
              ${d.name}
            </div>
            <div style="display:grid;grid-template-columns:auto auto;gap:4px 12px;font-size:0.85rem">
              <span style="color:gray">Esperanza:</span> 
              <span style="color:${d.value[1] >= 0 ? '#4ade80' : '#f87171'};font-weight:bold">
                ${formatCurrency(d.value[1])}
              </span>
              <span style="color:gray">Trades:</span> <span>${d.value[0]}</span>
              <span style="color:gray">Profit Factor:</span> <span>${(d.pf || 0).toFixed(2)}</span>
              <span style="color:gray">Neto:</span> <span>${formatCurrency(d.net)}</span>
            </div>
          `
        }
      },
      grid: {
        left: 50,
        right: 50,
        top: 30,
        bottom: 50,
        containLabel: true
      },
      xAxis: {
        type: 'value',
        name: 'Cantidad de Trades',
        nameLocation: 'middle',
        nameGap: 30,
        splitLine: {
          lineStyle: {
            type: 'dashed',
            opacity: 0.2
          }
        },
        axisLabel: { color: '#ccc' }
      },
      yAxis: {
        type: 'value',
        name: 'Esperanza ($)',
        nameLocation: 'middle',
        nameGap: 50,
        splitLine: {
          lineStyle: {
            type: 'dashed',
            opacity: 0.2
          }
        },
        axisLabel: {
          formatter: (val) => formatCurrency(val, 0),
          color: '#ccc'
        }
      },
      series: [
        {
          type: 'scatter',
          symbolSize: (data) => {
             // Map PF 0-5 to size 10-50
             const pf = data[2]
             return Math.max(10, Math.min(50, pf * 10))
          },
          data: data.map(d => ({
            name: d.name,
            value: [d.x, d.y, d.z], // x, y, size
            pf: d.z,
            net: d.net,
            itemStyle: {
              color: d.selected ? '#818cf8' : '#4b5563',
              opacity: d.selected ? 1 : 0.6,
              borderColor: d.selected ? '#fff' : 'transparent',
              borderWidth: d.selected ? 1 : 0
            }
          })),
          markLine: {
            data: [{ yAxis: 0 }],
            lineStyle: { color: '#666', type: 'dashed' },
            symbol: 'none',
            label: { show: false }
          }
        }
      ]
    }
  }, [data])

  return <BaseEChart option={option} height="400px" />
}
