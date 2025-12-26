import React, { useMemo } from 'react'
import { BaseEChart } from './BaseEChart'

export default function EChartsStrategyRadar({ stats = [], selectedStrategies = [] }) {
  const option = useMemo(() => {
    // Filter selected strategies or top 3
    let targets = stats.filter(s => selectedStrategies.includes(s.strategy))
    if (targets.length === 0) {
       targets = stats.slice(0, 3)
    }
    
    if (targets.length === 0) return {}

    const indicators = [
      { name: 'Win Rate', max: 100 },
      { name: 'Profit Factor', max: 100 },
      { name: 'SQN', max: 100 },
      { name: 'Recovery', max: 100 },
      { name: 'Estabilidad', max: 100 }
    ]

    const seriesData = targets.map(s => {
        // Normalize metrics to 0-100
        const wr = Math.min(s.winRate * 100, 100)
        const pf = Math.min((s.profitFactor / 3) * 100, 100) // Assuming PF 3.0 is max
        const sqn = Math.min((s.sqn / 5) * 100, 100) // Assuming SQN 5.0 is max
        const rec = Math.min((s.recoveryFactor / 5) * 100, 100) // Assuming RF 5.0 is max
        const stab = Math.max(0, 100 - (s.ulcerIndexPct || 0) * 5)

        return {
            value: [wr, pf, sqn, rec, stab],
            name: s.strategy,
            // Store real values for tooltip
            realValues: {
                'Win Rate': (s.winRate * 100).toFixed(1) + '%',
                'Profit Factor': s.profitFactor.toFixed(2),
                'SQN': s.sqn.toFixed(2),
                'Recovery': s.recoveryFactor.toFixed(2),
                'Estabilidad': (s.ulcerIndexPct || 0).toFixed(2) + '%'
            }
        }
    })

    return {
      tooltip: {
        trigger: 'item',
        formatter: (params) => {
            const d = params.data
            let html = `<div style="font-weight:bold; margin-bottom:4px">${d.name}</div>`
            indicators.forEach((ind, idx) => {
                html += `<div>${ind.name}: ${d.realValues[ind.name]}</div>`
            })
            return html
        }
      },
      legend: {
        data: seriesData.map(d => d.name),
        bottom: 0,
        textStyle: { color: '#ccc' }
      },
      radar: {
        indicator: indicators,
        splitNumber: 4,
        axisName: {
            color: '#9ca3af'
        },
        splitLine: {
            lineStyle: {
                color: ['rgba(255, 255, 255, 0.1)', 'rgba(255, 255, 255, 0.2)']
            }
        },
        splitArea: {
            show: false
        },
        axisLine: {
            lineStyle: {
                color: 'rgba(255, 255, 255, 0.3)'
            }
        }
      },
      series: [
        {
          type: 'radar',
          data: seriesData,
          symbol: 'circle',
          symbolSize: 4,
          areaStyle: {
             opacity: 0.2
          }
        }
      ]
    }
  }, [stats, selectedStrategies])

  return <BaseEChart option={option} height="400px" />
}
