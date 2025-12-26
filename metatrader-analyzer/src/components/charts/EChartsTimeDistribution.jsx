import React, { useMemo, useState } from 'react'
import { BaseEChart } from './BaseEChart'
import { getHours, getDay } from 'date-fns'
import { fmtCurrency } from '../calendar/utils'

const DAYS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']

export default function EChartsTimeDistribution({ trades = [], title = "Distribución Temporal (P/L)" }) {
  const [mode, setMode] = useState('ranges') // 'ranges' | 'daily'
  const [metric, setMetric] = useState('pnl') // 'pnl' | 'count'

  const chartOption = useMemo(() => {
    let xData = []
    let series1Data = [] // Profits or Wins
    let series2Data = [] // Losses or Losses

    if (mode === 'ranges') {
        const ranges = [
            { label: '0h - 3h', min: 0, max: 3 },
            { label: '3h - 5h', min: 3, max: 5 },
            { label: '5h - 9h', min: 5, max: 9 },
            { label: '9h - 15h', min: 9, max: 15 },
            { label: '15h - 24h', min: 15, max: 24 }
        ]
        
        const buckets = ranges.map(r => ({ ...r, grossProfit: 0, grossLoss: 0, winCount: 0, lossCount: 0 }))

        trades.forEach(t => {
            const d = t.openTime instanceof Date ? t.openTime : new Date(t.openTime)
            if (isNaN(d.getTime())) return
            const h = getHours(d)
            const pnl = Number(t.netProfit ?? t.profit ?? 0)
            
            const bucket = buckets.find(b => h >= b.min && h < b.max)
            if (bucket) {
                if (pnl >= 0) {
                    bucket.grossProfit += pnl
                    bucket.winCount += 1
                } else {
                    bucket.grossLoss += pnl
                    bucket.lossCount += 1
                }
            }
        })

        xData = buckets.map(b => b.label)
        if (metric === 'pnl') {
            series1Data = buckets.map(b => b.grossProfit)
            series2Data = buckets.map(b => b.grossLoss)
        } else {
            series1Data = buckets.map(b => b.winCount)
            series2Data = buckets.map(b => b.lossCount)
        }
    } else if (mode === 'hourly') {
      const bins = Array(24).fill(0).map((_, i) => ({ label: `${i}h`, grossProfit: 0, grossLoss: 0, winCount: 0, lossCount: 0 }))
      trades.forEach(t => {
        const d = t.openTime instanceof Date ? t.openTime : new Date(t.openTime)
        if (isNaN(d.getTime())) return
        const h = getHours(d)
        const pnl = Number(t.netProfit ?? t.profit ?? 0)
        
        if (pnl >= 0) {
            bins[h].grossProfit += pnl
            bins[h].winCount += 1
        } else {
            bins[h].grossLoss += pnl
            bins[h].lossCount += 1
        }
      })
      xData = bins.map(b => b.label)
      if (metric === 'pnl') {
        series1Data = bins.map(b => b.grossProfit)
        series2Data = bins.map(b => b.grossLoss)
      } else {
        series1Data = bins.map(b => b.winCount)
        series2Data = bins.map(b => b.lossCount)
      }
    } else {
      const bins = Array(7).fill(0).map((_, i) => ({ label: DAYS[i], grossProfit: 0, grossLoss: 0, winCount: 0, lossCount: 0 }))
      trades.forEach(t => {
        const d = t.openTime instanceof Date ? t.openTime : new Date(t.openTime)
        if (isNaN(d.getTime())) return
        const day = getDay(d) // 0=Sun
        const pnl = Number(t.netProfit ?? t.profit ?? 0)

        if (pnl >= 0) {
            bins[day].grossProfit += pnl
            bins[day].winCount += 1
        } else {
            bins[day].grossLoss += pnl
            bins[day].lossCount += 1
        }
      })
      // Reorder to start on Mon (1) to Sun (0)
      const sun = bins[0]
      const monToSat = bins.slice(1)
      const sortedBins = [...monToSat, sun]
      
      xData = sortedBins.map(b => b.label)
      if (metric === 'pnl') {
        series1Data = sortedBins.map(b => b.grossProfit)
        series2Data = sortedBins.map(b => b.grossLoss)
      } else {
        series1Data = sortedBins.map(b => b.winCount)
        series2Data = sortedBins.map(b => b.lossCount)
      }
    }

    return {
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        formatter: (params) => {
            let tooltip = `${params[0].name}<br/>`;
            let total = 0;
            params.forEach(p => {
                const val = metric === 'pnl' ? fmtCurrency(p.value) : p.value;
                tooltip += `${p.seriesName}: <b>${val}</b><br/>`;
                total += p.value;
            });
            if (metric === 'pnl') {
                tooltip += `Net P/L: <b>${fmtCurrency(total)}</b>`;
            } else {
                tooltip += `Total Trades: <b>${total}</b>`;
            }
            return tooltip;
        },
        backgroundColor: 'var(--panel)',
        borderColor: 'var(--border)',
        textStyle: { color: 'var(--text)' }
      },
      legend: {
          data: metric === 'pnl' ? ['Gross Profit', 'Gross Loss'] : ['Wins', 'Losses'],
          textStyle: { color: 'white' },
          top: 0
      },
      grid: {
        top: 30,
        right: 20,
        bottom: 20,
        left: 60,
        containLabel: true
      },
      xAxis: {
        type: 'category',
        data: xData,
        axisLine: { lineStyle: { color: 'white' } },
        axisLabel: { color: 'white', interval: mode === 'hourly' ? 2 : 0 }
      },
      yAxis: {
        type: 'value',
        axisLine: { lineStyle: { color: 'white' } },
        axisLabel: {
            formatter: (val) => metric === 'pnl' ? fmtCurrency(val) : val,
            color: 'white'
        },
        splitLine: { lineStyle: { type: 'dashed', color: '#374151' } }
      },
      series: [
        {
          name: metric === 'pnl' ? 'Gross Profit' : 'Wins',
          type: 'bar',
          stack: 'total',
          data: series1Data,
          barMaxWidth: 40,
          itemStyle: { color: '#10b981' },
          label: {
              show: metric === 'count',
              position: 'inside',
              color: 'white',
              formatter: (p) => p.value > 0 ? p.value : ''
          }
        },
        {
          name: metric === 'pnl' ? 'Gross Loss' : 'Losses',
          type: 'bar',
          stack: 'total',
          data: series2Data,
          barMaxWidth: 40,
          itemStyle: { color: '#ef4444' },
          label: {
            show: metric === 'count',
            position: 'inside',
            color: 'white',
            formatter: (p) => p.value > 0 ? p.value : ''
        }
        }
      ]
    }
  }, [trades, mode, metric])

  if (!trades.length) return (
      <div className="panel" style={{ height: 350, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--muted)' }}>
        Sin datos
      </div>
  )

  return (
    <div className="panel" style={{ height: 350, display: 'flex', flexDirection: 'column' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <h3 style={{ margin: 0, fontSize: '1rem' }}>{title}</h3>
        <div style={{ display: 'flex', gap: '8px' }}>
             {/* Metric Selector */}
             <div className="btn-group" style={{ marginRight: '8px' }}>
                <button 
                    className={`btn small ${metric==='pnl'?'active':''}`} 
                    style={{ opacity: metric==='pnl'?1:0.5 }}
                    onClick={()=>setMetric('pnl')}
                >
                    P/L ($)
                </button>
                <button 
                    className={`btn small ${metric==='count'?'active':''}`} 
                    style={{ opacity: metric==='count'?1:0.5 }}
                    onClick={()=>setMetric('count')}
                >
                    Trades (#)
                </button>
            </div>

            {/* Mode Selector */}
            <div className="btn-group">
            <button 
                className={`btn small ${mode==='ranges'?'active':''}`} 
                style={{ opacity: mode==='ranges'?1:0.5 }}
                onClick={()=>setMode('ranges')}
            >
                Rangos
            </button>
            <button 
                className={`btn small ${mode==='daily'?'active':''}`} 
                style={{ opacity: mode==='daily'?1:0.5 }}
                onClick={()=>setMode('daily')}
            >
                Día
            </button>
            </div>
        </div>
      </div>
      <div style={{ flex: 1, minHeight: 0 }}>
        <BaseEChart option={chartOption} height="100%" />
      </div>
    </div>
  )
}
