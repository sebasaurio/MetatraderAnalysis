import React, { useMemo, useState } from 'react'
import { BaseEChart } from './BaseEChart'
import { getHours, getDay } from 'date-fns'
import { fmtCurrency } from '../calendar/utils'

const DAYS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']

export default function EChartsTimeDistribution({ trades = [] }) {
  const [mode, setMode] = useState('hourly') // 'hourly' | 'daily'

  const chartOption = useMemo(() => {
    let xData = []
    let seriesData = []

    if (mode === 'hourly') {
      const bins = Array(24).fill(0).map((_, i) => ({ label: `${i}h`, pnl: 0, count: 0 }))
      trades.forEach(t => {
        const d = t.openTime instanceof Date ? t.openTime : new Date(t.openTime)
        if (isNaN(d.getTime())) return
        const h = getHours(d)
        bins[h].pnl += Number(t.netProfit || 0)
        bins[h].count += 1
      })
      xData = bins.map(b => b.label)
      seriesData = bins.map(b => ({
        value: b.pnl,
        count: b.count,
        itemStyle: {
            color: b.pnl >= 0 ? '#10b981' : '#ef4444'
        }
      }))
    } else {
      const bins = Array(7).fill(0).map((_, i) => ({ label: DAYS[i], pnl: 0, count: 0 }))
      trades.forEach(t => {
        const d = t.openTime instanceof Date ? t.openTime : new Date(t.openTime)
        if (isNaN(d.getTime())) return
        const day = getDay(d) // 0=Sun
        bins[day].pnl += Number(t.netProfit || 0)
        bins[day].count += 1
      })
      // Reorder to start on Mon (1) to Sun (0)
      const sun = bins[0]
      const monToSat = bins.slice(1)
      const sortedBins = [...monToSat, sun]
      
      xData = sortedBins.map(b => b.label)
      seriesData = sortedBins.map(b => ({
        value: b.pnl,
        count: b.count,
        itemStyle: {
            color: b.pnl >= 0 ? '#10b981' : '#ef4444'
        }
      }))
    }

    return {
      tooltip: {
        trigger: 'axis',
        formatter: (params) => {
            const p = params[0];
            const val = fmtCurrency(p.value);
            const count = p.data.count;
            return `${p.name}<br/>P/L: <b>${val}</b><br/>Trades: ${count}`;
        },
        backgroundColor: 'var(--panel)',
        borderColor: 'var(--border)',
        textStyle: { color: 'var(--text)' }
      },
      grid: {
        top: 20,
        right: 20,
        bottom: 20,
        left: 60,
        containLabel: true
      },
      xAxis: {
        type: 'category',
        data: xData,
        axisLine: { lineStyle: { color: '#374151' } },
        axisLabel: { color: 'var(--muted)', interval: mode === 'hourly' ? 2 : 0 }
      },
      yAxis: {
        type: 'value',
        axisLabel: {
            formatter: (val) => fmtCurrency(val),
            color: 'var(--muted)'
        },
        splitLine: { lineStyle: { type: 'dashed', color: '#374151' } }
      },
      series: [
        {
          type: 'bar',
          data: seriesData,
          barMaxWidth: mode === 'hourly' ? 20 : 40
        }
      ]
    }
  }, [trades, mode])

  if (!trades.length) return (
      <div className="panel" style={{ height: 350, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--muted)' }}>
        Sin datos
      </div>
  )

  return (
    <div className="panel" style={{ height: 350, display: 'flex', flexDirection: 'column' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <h3 style={{ margin: 0, fontSize: '1rem' }}>Distribución Temporal (P/L)</h3>
        <div className="btn-group">
           <button 
             className={`btn small ${mode==='hourly'?'active':''}`} 
             style={{ opacity: mode==='hourly'?1:0.5 }}
             onClick={()=>setMode('hourly')}
           >
             Hora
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
      <div style={{ flex: 1, minHeight: 0 }}>
        <BaseEChart option={chartOption} height="100%" />
      </div>
    </div>
  )
}
