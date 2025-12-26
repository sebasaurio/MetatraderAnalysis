import React from 'react'
import ReactECharts from 'echarts-for-react'
import * as echarts from 'echarts'

export const EChartsUnderwater = ({ data }) => {
  // data is equityCurve array: { trade, balance, profit, time, drawdown }
  
  if (!data || data.length === 0) return null

  const option = {
    tooltip: {
      trigger: 'axis',
      formatter: (params) => {
        const p = params[0]
        const item = data[p.dataIndex]
        return `
          <div style="font-weight: bold;">Trade #${item.trade}</div>
          <div>Drawdown: <span style="color: #ef4444;">-${item.drawdown.toFixed(2)}%</span></div>
          <div style="font-size: 0.8em; color: #aaa;">Balance: $${item.balance.toFixed(2)}</div>
        `
      }
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '10%',
      top: '5%',
      containLabel: true
    },
    xAxis: {
      type: 'category',
      data: data.map(d => d.trade),
      boundaryGap: false,
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: {
        color: 'white'
      }
    },
    yAxis: {
      type: 'value',
      axisLabel: {
        color: 'white',
        formatter: (value) => `-${value}%`
      },
      splitLine: {
        lineStyle: {
          color: '#374151',
          type: 'dashed'
        }
      }
    },
    series: [
      {
        name: 'Drawdown',
        type: 'line',
        symbol: 'none',
        sampling: 'lttb',
        itemStyle: {
          color: '#ef4444'
        },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            {
              offset: 0,
              color: 'rgba(239, 68, 68, 0.8)'
            },
            {
              offset: 1,
              color: 'rgba(239, 68, 68, 0.1)'
            }
          ])
        },
        data: data.map(d => d.drawdown) // We show positive values as "Drawdown %" but visually it's a fill
      }
    ]
  }

  return <ReactECharts option={option} style={{ height: '250px', width: '100%' }} />
}
