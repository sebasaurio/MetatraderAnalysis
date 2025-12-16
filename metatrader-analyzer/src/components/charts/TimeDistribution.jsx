import React, { useMemo, useState } from 'react'
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell, CartesianGrid } from 'recharts'
import { getHours, getDay } from 'date-fns'
import { fmtCurrency } from '../calendar/utils'

const DAYS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']

export default function TimeDistribution({ trades = [] }) {
  const [mode, setMode] = useState('hourly') // 'hourly' | 'daily'

  const data = useMemo(() => {
    if (mode === 'hourly') {
      const bins = Array(24).fill(0).map((_, i) => ({ label: `${i}h`, pnl: 0, count: 0, idx: i }))
      trades.forEach(t => {
        const d = t.openTime // Use open time for "When do I trade"
        if (!d) return
        const h = getHours(d)
        bins[h].pnl += Number(t.netProfit || 0)
        bins[h].count += 1
      })
      return bins
    } else {
      const bins = Array(7).fill(0).map((_, i) => ({ label: DAYS[i], pnl: 0, count: 0, idx: i }))
      trades.forEach(t => {
        const d = t.openTime
        if (!d) return
        const day = getDay(d) // 0=Sun
        bins[day].pnl += Number(t.netProfit || 0)
        bins[day].count += 1
      })
      // Reorder to start on Mon (1) to Sun (0)
      const sun = bins[0]
      const monToSat = bins.slice(1)
      return [...monToSat, sun]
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
        <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
            <CartesianGrid strokeDasharray="3 3" opacity={0.1} vertical={false} />
            <XAxis dataKey="label" tick={{ fontSize: 11, fill: 'var(--muted)' }} interval={mode==='hourly' ? 2 : 0} />
            <YAxis tickFormatter={fmtCurrency} width={60} tick={{ fontSize: 11, fill: 'var(--muted)' }} />
            <Tooltip 
                formatter={(val, name, props) => [fmtCurrency(val), `P/L (${props.payload.count} trades)`]}
                contentStyle={{ backgroundColor: 'var(--panel)', borderColor: 'var(--border)', borderRadius: 8 }}
            />
            <Bar dataKey="pnl" radius={[2, 2, 0, 0]}>
                {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.pnl >= 0 ? '#10b981' : '#ef4444'} />
                ))}
            </Bar>
            </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
