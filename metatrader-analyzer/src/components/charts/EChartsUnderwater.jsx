import React from 'react'
import ReactECharts from 'echarts-for-react'
import * as echarts from 'echarts'

export const EChartsUnderwater = ({ data, isMini = false, height = '250px' }) => {
  // data is equityCurve array: { trade, balance, profit, time, drawdown }
  
  if (!data || data.length === 0) return null

  const option = {
    tooltip: isMini ? { show: false } : {
      trigger: 'axis',
      formatter: (params) => {
        const p = params[0]
        if (!p || p.dataIndex === undefined || !data[p.dataIndex]) return ''
        const item = data[p.dataIndex]
        const drawdown = item.drawdown !== undefined ? item.drawdown.toFixed(2) : '0.00'
        const balance = item.balance !== undefined ? item.balance.toFixed(2) : '0.00'
        return `
          <div style="font-weight: bold;">Trade #${item.trade}</div>
          <div>Drawdown: <span style="color: #ef4444;">-${drawdown}%</span></div>
          <div style="font-size: 0.8em; color: #aaa;">Balance: $${balance}</div>
        `
      }
    },
    grid: isMini ? {
      left: 0,
      right: 0,
      bottom: 0,
      top: 0
    } : {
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
      show: !isMini,
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: {
        color: 'white'
      }
    },
    yAxis: {
      type: 'value',
      show: !isMini,
      axisLabel: {
        color: 'white',
        formatter: (value) => `-${value}%`
      },
      splitLine: {
        show: !isMini,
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

  return <ReactECharts option={option} style={{ height, width: '100%' }} />
}
