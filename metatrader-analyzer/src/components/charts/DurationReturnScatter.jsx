import { useMemo } from 'react'
import { ScatterChart, Scatter, CartesianGrid, XAxis, YAxis, ZAxis, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import { Box } from '@chakra-ui/react'
import Card from '../ui/Card'
import { COLORS } from '../../shared/constants/colors'

function buildScatter(trades, selectedStrategies) {
  const set = new Set(selectedStrategies)
  const by = new Map()
  for (const s of selectedStrategies) by.set(s, [])
  for (const t of trades) {
    if (set.size && !set.has(t.strategy)) continue
    let arr = by.get(t.strategy)
    if (!arr) {
        arr = []
        by.set(t.strategy, arr)
    }
    arr.push({ x: t.durationHours || 0, y: t.netProfit || 0, z: t.lots || 0, strategy: t.strategy })
  }
  return by
}

export default function DurationReturnScatter({ trades, selectedStrategies }) {
  const data = useMemo(() => buildScatter(trades, selectedStrategies), [trades, selectedStrategies])
  const entries = Array.from(data.entries())
  return (
    <Card title="Duración vs Retorno (Scatter)">
      <Box h="400px" w="100%">
        <ResponsiveContainer>
          <ScatterChart margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#4A5568" />
            <XAxis type="number" dataKey="x" name="Duración (h)" tick={{ fontSize: 12, fill: '#A0AEC0' }} />
            <YAxis type="number" dataKey="y" name="Retorno" tick={{ fontSize: 12, fill: '#A0AEC0' }} />
            <ZAxis type="number" dataKey="z" range={[60, 180]} name="Lotes" />
            <Tooltip 
              cursor={{ strokeDasharray: '3 3' }} 
              contentStyle={{ backgroundColor: '#1A202C', borderColor: '#4A5568', color: '#E2E8F0' }}
              itemStyle={{ color: '#E2E8F0' }}
            />
            <Legend />
            {entries.map(([s, arr], idx) => (
              <Scatter key={s} name={s} data={arr} fill={COLORS[idx % COLORS.length]} />
            ))}
          </ScatterChart>
        </ResponsiveContainer>
      </Box>
    </Card>
  )
}