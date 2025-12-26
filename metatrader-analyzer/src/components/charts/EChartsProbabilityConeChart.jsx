import React, { useMemo } from 'react'
import { BaseEChart } from './BaseEChart'
import { formatCurrency } from '../../shared/config/format'

export default function EChartsProbabilityConeChart({ expectancy, stdDev, startBalance = 0, numTrades = 100 }) {
  const option = useMemo(() => {
    if (!expectancy || !stdDev) return null

    const data = []
    for (let i = 0; i <= numTrades; i += 5) {
      const expectedPnl = i * expectancy
      const sigma = Math.sqrt(i) * stdDev

      data.push({
        trade: i,
        mean: startBalance + expectedPnl,
        upper1: startBalance + expectedPnl + sigma,
        lower1: startBalance + expectedPnl - sigma,
        upper2: startBalance + expectedPnl + (2 * sigma),
        lower2: startBalance + expectedPnl - (2 * sigma),
      })
    }

    return {
      tooltip: {
        trigger: 'axis',
        formatter: (params) => {
          if (!params.length) return ''
          const item = params[0].data
          // params[0] is usually the first series defined (Mean), but we can access data object directly
          // Actually, in ECharts axis trigger, params is array of series data at that index.
          // Since all series share the same X (trade), we can grab the data from the first param.
          // But wait, the data in series is just [x, y]. We should use the original data array or pass full object.
          // Better: just format based on params values.
          
          let html = `<div style="font-weight:bold;margin-bottom:4px">Trade +${params[0].axisValue}</div>`
          
          // Sort params to show in logical order: Upper2, Upper1, Mean, Lower1, Lower2
          // But ECharts sorts by series definition usually.
          
          params.forEach(p => {
             const color = p.color
             const name = p.seriesName
             const val = p.value[1] // [x, y]
             html += `
               <div style="display:flex;justify-content:space-between;gap:12px;font-size:0.85rem">
                 <span style="color:${color}">${name}:</span>
                 <span style="font-weight:bold">${formatCurrency(val)}</span>
               </div>
             `
          })
          return html
        }
      },
      legend: {
        data: ['+2 SD (95%)', '+1 SD (68%)', 'Esperado', '-1 SD', '-2 SD'],
        textStyle: { color: '#ccc' },
        bottom: 0
      },
      grid: {
        left: 60,
        right: 30,
        top: 20,
        bottom: 60,
        containLabel: true
      },
      xAxis: {
        type: 'value',
        name: 'Trades Futuros',
        nameLocation: 'middle',
        nameGap: 30,
        splitLine: { show: false },
        axisLabel: { color: '#ccc' }
      },
      yAxis: {
        type: 'value',
        axisLabel: {
          formatter: (val) => formatCurrency(val, 0),
          color: '#ccc'
        },
        splitLine: {
          lineStyle: { type: 'dashed', opacity: 0.1 }
        }
      },
      series: [
        {
          name: '+2 SD (95%)',
          type: 'line',
          data: data.map(d => [d.trade, d.upper2]),
          smooth: true,
          showSymbol: false,
          lineStyle: { type: 'dashed', width: 1, color: '#8884d8' },
          itemStyle: { color: '#8884d8' }
        },
        {
          name: '+1 SD (68%)',
          type: 'line',
          data: data.map(d => [d.trade, d.upper1]),
          smooth: true,
          showSymbol: false,
          lineStyle: { type: 'dashed', width: 1, color: '#82ca9d' },
          itemStyle: { color: '#82ca9d' }
        },
        {
          name: 'Esperado',
          type: 'line',
          data: data.map(d => [d.trade, d.mean]),
          smooth: true,
          showSymbol: false,
          lineStyle: { width: 2, color: '#ffffff' },
          itemStyle: { color: '#ffffff' }
        },
        {
          name: '-1 SD',
          type: 'line',
          data: data.map(d => [d.trade, d.lower1]),
          smooth: true,
          showSymbol: false,
          lineStyle: { type: 'dashed', width: 1, color: '#82ca9d' },
          itemStyle: { color: '#82ca9d' }
        },
        {
          name: '-2 SD',
          type: 'line',
          data: data.map(d => [d.trade, d.lower2]),
          smooth: true,
          showSymbol: false,
          lineStyle: { type: 'dashed', width: 1, color: '#8884d8' },
          itemStyle: { color: '#8884d8' }
        }
      ]
    }
  }, [expectancy, stdDev, startBalance, numTrades])

  if (!expectancy || !stdDev) {
    return (
      <div style={{ height: 300, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'gray' }}>
        Faltan datos para proyectar (Esperanza/StdDev)
      </div>
    )
  }

  return <BaseEChart option={option} height="300px" />
}
