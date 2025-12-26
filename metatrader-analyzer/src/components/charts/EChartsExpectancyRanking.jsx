import React, { useMemo } from 'react'
import { BaseEChart } from './BaseEChart'
import { formatCurrency } from '../../shared/config/format'

export default function EChartsExpectancyRanking({ data }) {
  const option = useMemo(() => {
    if (!data) return {}

    // Take top 15
    const chartData = data.slice(0, 15)

    return {
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        formatter: (params) => {
            if (!params.length) return ''
            const d = params[0]
            const val = d.value
            return `
                <div style="font-weight:bold;margin-bottom:4px">${d.name}</div>
                <div>Esperanza: ${formatCurrency(val)}</div>
            `
        }
      },
      grid: {
        left: 20,
        right: 40,
        top: 20,
        bottom: 20,
        containLabel: true
      },
      xAxis: {
        type: 'value',
        axisLabel: { 
            formatter: (val) => `$${val}`,
            color: '#ccc' 
        },
        splitLine: { show: false }
      },
      yAxis: {
        type: 'category',
        data: chartData.map(d => d.strategy),
        axisLabel: { 
            color: '#ccc',
            width: 100,
            overflow: 'truncate'
        },
        inverse: true
      },
      series: [
        {
          name: 'Esperanza',
          type: 'bar',
          data: chartData.map(d => ({
             value: d.expectancy,
             itemStyle: {
                 color: d.expectancy >= 0 ? (d.selected ? '#4ade80' : '#22c55e') : '#f87171',
                 opacity: d.selected ? 1 : 0.5,
                 borderRadius: [0, 4, 4, 0]
             }
          })),
          label: {
              show: true,
              position: 'right',
              formatter: (params) => formatCurrency(params.value),
              color: '#fff'
          }
        }
      ]
    }
  }, [data])

  return <BaseEChart option={option} height="400px" />
}
