import React, { useMemo } from 'react'
import ReactECharts from 'echarts-for-react'
import * as echarts from 'echarts'
import { formatCurrency } from '../../shared/config/format'
import { format } from 'date-fns'

export const EChartsEquityCurve = ({ data, isMini = false, height = '300px', color = '#3b82f6' }) => {
  if (!data || data.length === 0) return null

  const option = useMemo(() => ({
    backgroundColor: 'transparent',
    tooltip: isMini ? { show: false } : {
      trigger: 'axis',
      backgroundColor: '#0f172a',
      borderColor: '#1e293b',
      borderWidth: 1,
      textStyle: { color: '#f1f5f9', fontSize: 12, fontFamily: 'Inter, system-ui' },
      padding: [10, 14],
      formatter: (params) => {
        const p = params[0]
        if (!p || p.dataIndex === undefined || !data[p.dataIndex]) return ''
        const item = data[p.dataIndex]
        const sign = item.profit >= 0 ? '+' : ''
        return `<div style="font-size:11px;color:#94a3b8;margin-bottom:8px">Trade #${item.trade} · ${format(new Date(item.time), 'dd MMM yyyy')}</div>
            <div style="display:grid;grid-template-columns:auto auto;gap:4px 24px;font-size:12px">
                <span style="color:#64748b">Balance</span><span style="font-weight:700;color:#e2e8f0">${formatCurrency(item.balance)}</span>
                <span style="color:#64748b">PnL</span><span style="font-weight:700;color:${item.profit >= 0 ? '#22c55e' : '#ef4444'}">${sign}${formatCurrency(item.profit)}</span>
            </div>`
      }
    },
    grid: isMini ? { left: 0, right: 0, bottom: 0, top: 0 } : { top: 20, right: 30, bottom: 60, left: 70 },
    xAxis: {
      type: 'category',
      data: data.map(d => d.trade),
      boundaryGap: false,
      show: !isMini,
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { color: '#64748b', fontSize: 10, fontFamily: 'Inter, system-ui', interval: Math.floor(data.length / 8) }
    },
    yAxis: {
      type: 'value',
      show: !isMini,
      splitLine: { lineStyle: { type: 'solid', color: '#1e293b' } },
      axisLabel: {
        formatter: (v) => {
          if (Math.abs(v) >= 1000000) return `${(v/1000000).toFixed(1)}M`
          if (Math.abs(v) >= 1000) return `${(v/1000).toFixed(0)}k`
          return `$${v}`
        },
        color: '#64748b',
        fontSize: 10,
        fontFamily: 'Inter, system-ui'
      },
      axisLine: { show: false }
    },
    dataZoom: isMini ? [] : [
      { type: 'inside', start: 0, end: 100 },
      {
        start: 0, end: 100,
        height: 18,
        bottom: 5,
        handleIcon: 'path://M10.7,11.9v-1.3H9.3v1.3c-4.9,0.3-8.8,4.4-8.8,9.4c0,5,3.9,9.1,8.8,9.4v1.3h1.3v-1.3c4.9-0.3,8.8-4.4,8.8-9.4C19.5,16.3,15.6,12.2,10.7,11.9z M13.3,24.4H6.7V23h6.6V24.4z M13.3,19.6H6.7v-1.4h6.6V19.6z',
        handleSize: '80%',
        handleStyle: { color: '#475569', shadowBlur: 3, shadowColor: 'rgba(0,0,0,0.4)' },
        textStyle: { color: '#64748b', fontSize: 10 },
        dataBackground: { lineStyle: { color: '#334155' }, areaStyle: { color: '#1e293b' } },
        selectedDataBackground: { lineStyle: { color: '#3b82f6' }, areaStyle: { color: '#3b82f620' } }
      }
    ],
    series: [{
      name: 'Equity',
      type: 'line',
      symbol: 'none',
      sampling: 'lttb',
      smooth: 0.2,
      lineStyle: { width: 2.5, color },
      areaStyle: {
        color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
          { offset: 0, color: color + '60' },
          { offset: 1, color: color + '03' }
        ])
      },
      emphasis: { lineStyle: { width: 3 } },
      data: data.map(d => d.balance)
    }]
  }), [data, isMini, color])

  return <ReactECharts option={option} style={{ height, width: '100%' }} theme="dark" />
}
