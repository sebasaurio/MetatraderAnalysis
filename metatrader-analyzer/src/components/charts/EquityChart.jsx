import React, { useMemo } from 'react'
import { LineChart, Line, CartesianGrid, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import { COLORS } from '../../shared/constants/colors'
import { DASHES } from '../../shared/constants/dashes'
import { buildEquitySeriesByStrategy } from '../../shared/utils/series'

// colores y patrones compartidos

export default function EquityChart({ trades, selectedStrategies }) {
  const data = useMemo(() => buildEquitySeriesByStrategy(trades, selectedStrategies), [trades, selectedStrategies])
  return (
    <section className="panel">
      <h2>Equity por Estrategia</h2>
      <div style={{ width: '100%', height: '80vh' }}>
        <ResponsiveContainer>
          <LineChart data={data} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="time" tick={{ fontSize: 12 }} />
            <YAxis tick={{ fontSize: 12 }} />
            <Tooltip />
            <Legend />
            {selectedStrategies.map((s, idx) => (
              <Line
                key={s}
                type="monotone"
                dataKey={s}
                stroke={COLORS[idx % COLORS.length]}
                strokeWidth={2}
                strokeDasharray={DASHES[idx % DASHES.length]}
                dot={false}
                isAnimationActive={false}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </section>
  )
}