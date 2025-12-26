import React from 'react'
import ReactECharts from 'echarts-for-react'
import * as echarts from 'echarts'
import { Box } from '@chakra-ui/react'

export const EChartsEquityCurve = ({ data, isMini = false, height = '300px', color = '#60a5fa' }) => {
  const textColor = 'gray.400'
  const lineColor = color
  const areaColor = color

  if (!data || data.length === 0) return null

  const option = {
    tooltip: isMini ? { show: false } : {
      trigger: 'axis',
      backgroundColor: 'rgba(255, 255, 255, 0.9)',
      borderColor: '#ccc',
      borderWidth: 1,
      textStyle: {
        color: '#333'
      },
      formatter: (params) => {
        const p = params[0]
        if (!p || p.dataIndex === undefined || !data[p.dataIndex]) return ''
        const item = data[p.dataIndex]
        const balance = item.balance !== undefined ? item.balance.toFixed(2) : '0.00'
        const profit = item.profit !== undefined ? item.profit.toFixed(2) : '0.00'
        return `
          <div style="font-weight: bold; margin-bottom: 5px;">Trade #${item.trade}</div>
          <div>Balance: $${balance}</div>
          <div>Profit: $${profit}</div>
          ${item.time > 0 ? `<div style="font-size: 0.8em; color: #666;">${new Date(item.time).toLocaleString()}</div>` : ''}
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
      bottom: '15%',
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
        color: 'white',
        interval: 'auto'
      }
    },
    yAxis: {
      type: 'value',
      show: !isMini,
      splitLine: {
        show: !isMini,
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
    dataZoom: isMini ? [] : [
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
          color: lineColor
        },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            {
              offset: 0,
              color: lineColor // simpler for now, or use rgba
            },
            {
              offset: 1,
              color: 'rgba(0,0,0,0)'
            }
          ])
        },
        data: data.map(d => d.balance)
      }
    ]
  }

  return <ReactECharts option={option} style={{ height, width: '100%' }} />
}
