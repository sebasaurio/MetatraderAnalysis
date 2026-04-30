import React, { useMemo } from 'react'
import ReactECharts from 'echarts-for-react'
import * as echarts from 'echarts'
import { formatCurrency } from '../../shared/config/format'
import { format } from 'date-fns'

export const EChartsDrawdownChart = ({ data, height = '300px' }) => {
  // data is equityCurve array: { trade, balance, profit, time, drawdown }
  if (!data || data.length === 0) return null

  const { equityData, peakData, ddData, maxDD, maxDDTrade } = useMemo(() => {
    if (!data || data.length === 0) return {}

    let peak = 0
    let maxDD = 0
    let maxDDTrade = 0
    const equityData = []
    const peakData = []
    const ddData = []

    data.forEach((item, idx) => {
      if (item.balance > peak) peak = item.balance
      const dd = peak - item.balance
      if (dd > maxDD) {
        maxDD = dd
        maxDDTrade = item.trade
      }
      equityData.push([item.time || idx, item.balance])
      peakData.push([item.time || idx, peak])
      ddData.push([item.time || idx, -dd])
    })

    return { equityData, peakData, ddData, maxDD, maxDDTrade }
  }, [data])

  const option = useMemo(() => ({
    backgroundColor: 'transparent',
    tooltip: {
      trigger: 'axis',
      backgroundColor: '#0f172a',
      borderColor: '#1e293b',
      borderWidth: 1,
      textStyle: { color: '#f1f5f9', fontSize: 12, fontFamily: 'Inter, system-ui' },
      padding: [10, 14],
      formatter: (params) => {
        if (!params?.length) return ''
        const equity = params.find(p => p.seriesName === 'Equity')
        const peak = params.find(p => p.seriesName === 'Peak')
        const dd = params.find(p => p.seriesName === 'Drawdown')

        const date = equity?.axisValue ? format(new Date(equity.axisValue), 'dd MMM yyyy') : ''
        const eqVal = equity?.value?.[1] ?? 0
        const pkVal = peak?.value?.[1] ?? 0
        const ddVal = Math.abs(dd?.value?.[1] ?? 0)
        const ddPct = pkVal > 0 ? ((ddVal / pkVal) * 100).toFixed(1) : '0.0'

        return `<div style="font-size:11px;color:#94a3b8;margin-bottom:8px">${date}</div>
            <div style="display:grid;grid-template-columns:auto auto;gap:4px 24px;font-size:12px">
                <span style="color:#64748b">Equity</span><span style="font-weight:700;color:#e2e8f0">${formatCurrency(eqVal)}</span>
                <span style="color:#64748b">Peak</span><span style="font-weight:600;color:#4ade80">${formatCurrency(pkVal)}</span>
                <span style="color:#64748b">Drawdown</span><span style="font-weight:700;color:#ef4444">-${formatCurrency(ddVal)} (${ddPct}%)</span>
            </div>`
      }
    },
    legend: {
      data: ['Equity', 'Peak', 'Drawdown'],
      textStyle: { color: '#94a3b8', fontSize: 11, fontFamily: 'Inter, system-ui' },
      bottom: 10,
      icon: 'rect',
      itemWidth: 16,
      itemHeight: 3,
      itemGap: 20
    },
    grid: { top: 20, right: 30, bottom: 55, left: 70 },
    xAxis: {
      type: 'time',
      axisLabel: {
        formatter: (value) => format(new Date(value), 'MMM yy'),
        color: '#64748b',
        fontSize: 10,
        fontFamily: 'Inter, system-ui'
      },
      axisLine: { lineStyle: { color: '#1e293b' } },
      splitLine: { show: false }
    },
    yAxis: {
      type: 'value',
      name: 'Balance ($)',
      nameLocation: 'middle',
      nameGap: 50,
      nameTextStyle: { color: '#64748b', fontSize: 11, fontFamily: 'Inter, system-ui' },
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
      splitLine: { lineStyle: { type: 'solid', color: '#1e293b' } },
      axisLine: { show: false }
    },
    dataZoom: [
      { type: 'inside', start: 0, end: 100 },
      {
        start: 0, end: 100,
        height: 18,
        bottom: 5,
        handleIcon: 'path://M10.7,11.9v-1.3H9.3v1.3c-4.9,0.3-8.8,4.4-8.8,9.4c0,5,3.9,9.1,8.8,9.4v1.3h1.3v-1.3c4.9-0.3,8.8-4.4,8.8-9.4C19.5,16.3,15.6,12.2,10.7,11.9z',
        handleSize: '80%',
        handleStyle: { color: '#475569', shadowBlur: 3 },
        textStyle: { color: '#64748b', fontSize: 10 },
        dataBackground: { lineStyle: { color: '#334155' }, areaStyle: { color: '#1e293b' } }
      }
    ],
    series: [
      {
        name: 'Equity',
        type: 'line',
        data: equityData,
        showSymbol: false,
        smooth: 0.2,
        lineStyle: { width: 2.5, color: '#3b82f6' },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: 'rgba(59,130,246,0.4)' },
            { offset: 1, color: 'rgba(59,130,246,0.03)' }
          ])
        },
        emphasis: { lineStyle: { width: 3 } }
      },
      {
        name: 'Peak',
        type: 'line',
        data: peakData,
        showSymbol: false,
        smooth: 0.1,
        lineStyle: { width: 1.5, color: '#4ade80', type: 'dashed', opacity: 0.6 },
        emphasis: { lineStyle: { width: 2 } }
      },
      {
        name: 'Drawdown',
        type: 'line',
        data: ddData,
        showSymbol: false,
        smooth: 0.2,
        lineStyle: { width: 1.5, color: '#ef4444' },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: 'rgba(239,68,68,0.5)' },
            { offset: 1, color: 'rgba(239,68,68,0.05)' }
          ])
        },
        emphasis: { lineStyle: { width: 2 } }
      }
    ]
  }), [equityData, peakData, ddData])

  return <ReactECharts option={option} style={{ height, width: '100%' }} theme="dark" />
}
