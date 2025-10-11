import React, { useMemo } from 'react'
import { BarChart, Bar, CartesianGrid, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import { COLORS } from '../../shared/constants/colors'

const WEEKDAY = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']

function buildWeekday(trades, selectedStrategies) {
  const set = new Set(selectedStrategies)
  const by = new Map()
  for (let i = 0; i < 7; i++) by.set(i, { weekday: WEEKDAY[i] })
  for (const t of trades) {
    if (set.size && !set.has(t.strategy)) continue
    const d = (t.closeTime || t.openTime)
    if (!d || !d.getDay) continue
    const w = d.getDay()
    const row = by.get(w)
    row[t.strategy] = (row[t.strategy] || 0) + (t.netProfit || 0)
  }
  return Array.from(by.values())
}

function buildHour(trades, selectedStrategies) {
  const set = new Set(selectedStrategies)
  const by = new Map()
  for (let i = 0; i < 24; i++) by.set(i, { hour: i.toString().padStart(2, '0') })
  for (const t of trades) {
    if (set.size && !set.has(t.strategy)) continue
    const d = (t.closeTime || t.openTime)
    if (!d || !d.getHours) continue
    const h = d.getHours()
    const row = by.get(h)
    row[t.strategy] = (row[t.strategy] || 0) + (t.netProfit || 0)
  }
  return Array.from(by.values())
}

// colores compartidos

export default function WeekHourPerformance({ trades, selectedStrategies }) {
  const dataWeek = useMemo(() => buildWeekday(trades, selectedStrategies), [trades, selectedStrategies])
  const dataHour = useMemo(() => buildHour(trades, selectedStrategies), [trades, selectedStrategies])
  return (
    <section className="panel">
      <h2>Rendimiento por Día y Hora</h2>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 16 }}>
        <div style={{ width: '100%', height: '80vh' }}>
          <ResponsiveContainer>
            <BarChart data={dataWeek} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="weekday" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip />
              <Legend />
              {selectedStrategies.map((s, idx) => (
                <Bar key={s} dataKey={s} fill={COLORS[idx % COLORS.length]} />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div style={{ width: '100%', height: '80vh' }}>
          <ResponsiveContainer>
            <BarChart data={dataHour} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="hour" tick={{ fontSize: 10 }} interval={0} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip />
              <Legend />
              {selectedStrategies.map((s, idx) => (
                <Bar key={s} dataKey={s} fill={COLORS[idx % COLORS.length]} />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </section>
  )
}