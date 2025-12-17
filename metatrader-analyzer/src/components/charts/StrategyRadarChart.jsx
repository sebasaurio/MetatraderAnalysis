import React, { useMemo } from 'react'
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer, Legend, Tooltip } from 'recharts'
import { Box, Text } from '@chakra-ui/react'
import Card from '../ui/Card'
import { COLORS } from '../../shared/constants/colors'

export default function StrategyRadarChart({ stats = [], selectedStrategies = [] }) {
  
  const processedData = useMemo(() => {
    // Filtrar solo estrategias seleccionadas, o top 3 si no hay selección
    let targets = stats.filter(s => selectedStrategies.includes(s.strategy))
    if (targets.length === 0) {
       // Si no hay seleccionadas, mostrar las 3 mejores por Score o SQN (asumiendo que stats viene ordenado)
       targets = stats.slice(0, 3)
    }

    return targets.map(s => {
      // Normalizar métricas a escala 0-100 para el gráfico
      // Guardar valor real para tooltip
      return {
        strategy: s.strategy,
        metrics: [
          { subject: 'Win Rate', A: Math.min(s.winRate * 100, 100), fullMark: 100, real: (s.winRate * 100).toFixed(1) + '%' },
          { subject: 'Profit Factor', A: Math.min((s.profitFactor / 3) * 100, 100), fullMark: 100, real: s.profitFactor.toFixed(2) },
          { subject: 'SQN', A: Math.min((s.sqn / 5) * 100, 100), fullMark: 100, real: s.sqn.toFixed(2) },
          { subject: 'Recovery', A: Math.min((s.recoveryFactor / 5) * 100, 100), fullMark: 100, real: s.recoveryFactor.toFixed(2) },
          { subject: 'Estabilidad', A: Math.max(0, 100 - (s.ulcerIndexPct || 0) * 5), fullMark: 100, real: (s.ulcerIndexPct || 0).toFixed(2) + '%' },
        ]
      }
    })
  }, [stats, selectedStrategies])

  if (!processedData.length) return null

  // Recharts Radar necesita estructura: [{ subject: 'WinRate', Strat1: 80, Strat2: 50 }, ...]
  const chartData = [
    { subject: 'Win Rate', fullMark: 100 },
    { subject: 'Profit Factor', fullMark: 100 },
    { subject: 'SQN (Calidad)', fullMark: 100 },
    { subject: 'Recovery', fullMark: 100 },
    { subject: 'Estabilidad', fullMark: 100 },
  ]

  processedData.forEach(d => {
    d.metrics.forEach((m, i) => {
      chartData[i][d.strategy] = m.A
      chartData[i][`real_${d.strategy}`] = m.real
    })
  })

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <Box bg="gray.800" p={3} borderRadius="md" border="1px solid" borderColor="gray.600">
          <Text fontWeight="bold" color="white" mb={2}>{label}</Text>
          {payload.map((p, idx) => (
            <Text key={idx} fontSize="xs" color={p.color}>
              {p.name}: {p.payload[`real_${p.name}`]} (Score: {p.value.toFixed(0)})
            </Text>
          ))}
        </Box>
      )
    }
    return null
  }

  return (
    <Card title="Perfil de Estrategia (Radar)">
      <Box h="400px" w="100%">
        <ResponsiveContainer width="100%" height="100%">
          <RadarChart outerRadius={120} data={chartData}>
            <PolarGrid stroke="#444" />
            <PolarAngleAxis dataKey="subject" tick={{ fill: '#ccc', fontSize: 11 }} />
            <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
            
            {processedData.map((d, idx) => (
              <Radar
                key={d.strategy}
                name={d.strategy}
                dataKey={d.strategy}
                stroke={COLORS[idx % COLORS.length]}
                fill={COLORS[idx % COLORS.length]}
                fillOpacity={0.3}
              />
            ))}
            
            <Legend />
            <Tooltip content={<CustomTooltip />} />
          </RadarChart>
        </ResponsiveContainer>
      </Box>
      <Text fontSize="xs" color="gray.500" mt={2} textAlign="center">
        Compara el perfil "multidimensional". Selecciona estrategias en la tabla para comparar.
      </Text>
    </Card>
  )
}
