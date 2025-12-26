import React from 'react'
import ReactECharts from 'echarts-for-react'
import * as echarts from 'echarts'
import { Box } from '@chakra-ui/react'

export const EChartsEquityCurve = ({ data }) => {
  const textColor = 'gray.400'
  const lineColor = '#60a5fa'
  const areaColor = '#1e3a8a'

  if (!data || data.length === 0) return null

  const option = {
    tooltip: {
      trigger: 'axis',
      backgroundColor: 'rgba(255, 255, 255, 0.9)',
      borderColor: '#ccc',
      borderWidth: 1,
      textStyle: {
        color: '#333'
      },
      formatter: (params) => {
        const p = params[0]
        const item = data[p.dataIndex]
        return `
          <div style="font-weight: bold; margin-bottom: 5px;">Trade #${item.trade}</div>
          <div>Balance: $${item.balance.toFixed(2)}</div>
          <div>Profit: $${item.profit.toFixed(2)}</div>
          ${item.time > 0 ? `<div style="font-size: 0.8em; color: #666;">${new Date(item.time).toLocaleString()}</div>` : ''}
        `
      }
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '15%',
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
        color: 'white',
        interval: 'auto'
      }
    },
    yAxis: {
      type: 'value',
      splitLine: {
        lineStyle: {
          color: '#374151',
          type: 'dashed'
        }
      },
      axisLabel: {
        color: 'white',
        formatter: (value) => `$${value}`
      }
    },
    dataZoom: [
      {
        type: 'inside',
        start: 0,
        end: 100
      },
      {
        start: 0,
        end: 100,
        height: 20,
        bottom: 0,
        handleIcon: 'path://M10.7,11.9v-1.3H9.3v1.3c-4.9,0.3-8.8,4.4-8.8,9.4c0,5,3.9,9.1,8.8,9.4v1.3h1.3v-1.3c4.9-0.3,8.8-4.4,8.8-9.4C19.5,16.3,15.6,12.2,10.7,11.9z M13.3,24.4H6.7V23h6.6V24.4z M13.3,19.6H6.7v-1.4h6.6V19.6z',
        handleSize: '80%',
        handleStyle: {
          color: '#fff',
          shadowBlur: 3,
          shadowColor: 'rgba(0, 0, 0, 0.6)',
          shadowOffsetX: 2,
          shadowOffsetY: 2
        }
      }
    ],
    series: [
      {
        name: 'Equity',
        type: 'line',
        symbol: 'none',
        sampling: 'lttb',
        itemStyle: {
          color: '#10b981'
        },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            {
              offset: 0,
              color: 'rgba(16, 185, 129, 0.5)'
            },
            {
              offset: 1,
              color: 'rgba(16, 185, 129, 0.05)'
            }
          ])
        },
        data: data.map(d => d.balance)
      }
    ]
  }

  return <ReactECharts option={option} style={{ height: '300px', width: '100%' }} />
}
