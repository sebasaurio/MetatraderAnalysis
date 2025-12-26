import React, { useMemo } from 'react'
import { BaseEChart } from './BaseEChart'
import { formatCurrency } from '../../shared/config/format'

export default function EChartsEquityRace({ trades = [], selectedStrategies = [] }) {
  const option = useMemo(() => {
    if (!selectedStrategies.length || !trades.length) return {}

    // 1. Group trades by strategy
    const byStrat = {}
    selectedStrategies.forEach(s => byStrat[s] = [])
    trades.forEach(t => {
      if (selectedStrategies.includes(t.strategy)) {
        byStrat[t.strategy].push(t)
      }
    })

    // 2. Collect all unique timestamps
    const timestamps = new Set()
    Object.values(byStrat).forEach(list => {
      list.forEach(t => {
        const d = t.closeTime || t.openTime
        if (d) timestamps.add(new Date(d).getTime())
      })
    })
    const sortedTimes = Array.from(timestamps).sort((a, b) => a - b)

    if (sortedTimes.length === 0) return {}

    // 3. Build series data (Forward Fill)
    const series = []
    
    // Initial equity state for each strategy
    const currentEquity = {}
    selectedStrategies.forEach(s => currentEquity[s] = 0)

    // Helper to find trades for a strategy at or before a time
    // Optimization: Since sortedTimes is sorted, and trades can be sorted, we can iterate efficiently.
    // But for simplicity and robustness with small datasets, let's map.
    
    // Pre-sort trades by time for each strategy
    Object.keys(byStrat).forEach(s => {
        byStrat[s].sort((a,b) => new Date(a.closeTime || a.openTime) - new Date(b.closeTime || b.openTime))
    })

    // Create a map of time -> trade for each strategy to quick lookup? 
    // Or just iterate.
    
    // Let's create data arrays for ECharts: [timestamp, value]
    // But ECharts needs aligned data for stack or just independent lines. 
    // Independent lines don't strictly need aligned x-axis points if we use time axis, 
    // but forward fill makes it look like a "race".
    
    // Let's generate points for every timestamp for every strategy
    const strategyPoints = {}
    selectedStrategies.forEach(s => strategyPoints[s] = [])

    // Track index in trade list
    const tradeIndices = {}
    selectedStrategies.forEach(s => tradeIndices[s] = 0)

    sortedTimes.forEach(time => {
        selectedStrategies.forEach(s => {
            const stratTrades = byStrat[s]
            let idx = tradeIndices[s]
            
            // Process all trades that happened exactly at this time (or before, if we missed any?)
            // Actually timestamps are from the trades themselves.
            
            while(idx < stratTrades.length) {
                const t = stratTrades[idx]
                const tTime = new Date(t.closeTime || t.openTime).getTime()
                
                if (tTime <= time) {
                    currentEquity[s] += (t.netProfit || 0)
                    idx++
                } else {
                    break
                }
            }
            tradeIndices[s] = idx
            
            strategyPoints[s].push([time, currentEquity[s]])
        })
    })

    selectedStrategies.forEach(s => {
        series.push({
            name: s,
            type: 'line',
            showSymbol: false,
            data: strategyPoints[s],
            emphasis: { focus: 'series' },
            endLabel: { show: true, formatter: '{a}' },
            lineStyle: { width: 2 }
        })
    })

    return {
      tooltip: {
        trigger: 'axis',
        formatter: (params) => {
            let html = `<div>${params[0].axisValueLabel}</div>`
            // Sort by value desc
            const sorted = [...params].sort((a,b) => b.value[1] - a.value[1])
            sorted.forEach(p => {
                html += `
                <div style="display:flex; justify-content:space-between; gap:10px">
                    <span style="color:${p.color}">${p.seriesName}</span>
                    <span style="font-weight:bold">${formatCurrency(p.value[1])}</span>
                </div>`
            })
            return html
        }
      },
      legend: {
        show: true,
        type: 'scroll',
        bottom: 0,
        textStyle: { color: '#ccc' }
      },
      grid: {
        left: '3%',
        right: '4%',
        bottom: '10%',
        containLabel: true
      },
      xAxis: {
        type: 'time',
        splitLine: { show: false },
        axisLabel: { color: '#9ca3af' }
      },
      yAxis: {
        type: 'value',
        splitLine: { lineStyle: { color: '#333' } },
        axisLabel: { color: '#9ca3af', formatter: (val) => `$${val}` }
      },
      series: series
    }
  }, [trades, selectedStrategies])

  return <BaseEChart option={option} height="400px" />
}
