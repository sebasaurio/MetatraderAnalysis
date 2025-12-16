import { useMemo } from 'react'
import { BarChart, Bar, CartesianGrid, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import { SimpleGrid, Box } from '@chakra-ui/react'
import Card from '../ui/Card'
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

export default function WeekHourPerformance({ trades, selectedStrategies }) {
  const dataWeek = useMemo(() => buildWeekday(trades, selectedStrategies), [trades, selectedStrategies])
  const dataHour = useMemo(() => buildHour(trades, selectedStrategies), [trades, selectedStrategies])
  
  return (
    <SimpleGrid columns={{ base: 1, xl: 2 }} gap={8}>
      <Box h="400px" w="100%">
        <ResponsiveContainer>
          <BarChart data={dataWeek} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#4A5568" />
            <XAxis dataKey="weekday" tick={{ fontSize: 12, fill: '#A0AEC0' }} axisLine={{ stroke: '#4A5568' }} tickLine={{ stroke: '#4A5568' }} />
            <YAxis tick={{ fontSize: 12, fill: '#A0AEC0' }} axisLine={{ stroke: '#4A5568' }} tickLine={{ stroke: '#4A5568' }} />
            <Tooltip 
              contentStyle={{ backgroundColor: '#1A202C', borderColor: '#4A5568', color: '#E2E8F0' }}
              itemStyle={{ color: '#E2E8F0' }}
            />
            <Legend />
            {selectedStrategies.map((s, idx) => (
              <Bar key={s} dataKey={s} fill={COLORS[idx % COLORS.length]} stackId="a" />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </Box>
      <Box h="400px" w="100%">
        <ResponsiveContainer>
          <BarChart data={dataHour} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#4A5568" />
            <XAxis dataKey="hour" tick={{ fontSize: 10, fill: '#A0AEC0' }} interval={0} axisLine={{ stroke: '#4A5568' }} tickLine={{ stroke: '#4A5568' }} />
            <YAxis tick={{ fontSize: 12, fill: '#A0AEC0' }} axisLine={{ stroke: '#4A5568' }} tickLine={{ stroke: '#4A5568' }} />
            <Tooltip 
              contentStyle={{ backgroundColor: '#1A202C', borderColor: '#4A5568', color: '#E2E8F0' }}
              itemStyle={{ color: '#E2E8F0' }}
            />
            <Legend />
            {selectedStrategies.map((s, idx) => (
              <Bar key={s} dataKey={s} fill={COLORS[idx % COLORS.length]} stackId="a" />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </Box>
    </SimpleGrid>
  )
}