import React, { useMemo } from 'react'
import { ScatterChart, Scatter, XAxis, YAxis, ZAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ReferenceLine } from 'recharts'
import { Box, Text } from '@chakra-ui/react'
import Card from '../ui/Card'

export default function StrategyScatterChart({ stats = [] }) {
  // const theme = useTheme()

  const { data, avgReturn, avgRisk } = useMemo(() => {
    const points = stats.map(s => ({
      x: s.maxDdAbs, // Riesgo
      y: s.totalNet, // Retorno
      z: s.sqn,      // Calidad (tamaño)
      name: s.strategy,
      pf: s.profitFactor,
      wr: s.winRate
    }))

    const avgRet = points.reduce((acc, p) => acc + p.y, 0) / (points.length || 1)
    const avgRsk = points.reduce((acc, p) => acc + p.x, 0) / (points.length || 1)

    return { data: points, avgReturn: avgRet, avgRisk: avgRsk }
  }, [stats])

  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const d = payload[0].payload
      return (
        <Box bg="gray.800" p={3} border="1px solid" borderColor="gray.600" borderRadius="md" boxShadow="xl">
          <Text fontWeight="bold" color="white" mb={1}>{d.name}</Text>
          <Text fontSize="xs" color="gray.300">Retorno (Net): <Text as="span" color="green.300">${d.y.toFixed(2)}</Text></Text>
          <Text fontSize="xs" color="gray.300">Riesgo (MaxDD): <Text as="span" color="red.300">${d.x.toFixed(2)}</Text></Text>
          <Text fontSize="xs" color="gray.300">SQN: <Text as="span" color="purple.300">{d.z.toFixed(2)}</Text></Text>
          <Text fontSize="xs" color="gray.400">PF: {d.pf.toFixed(2)} | WR: {(d.wr * 100).toFixed(1)}%</Text>
        </Box>
      )
    }
    return null
  }

  return (
    <Card title="Mapa de Riesgo vs Retorno (Frontera Eficiente)">
      <Box h="400px" w="100%">
        <ResponsiveContainer width="100%" height="100%">
          <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#333" />
            <XAxis type="number" dataKey="x" name="Riesgo (Max DD)" unit="$" stroke="#888" fontSize={12} label={{ value: 'Riesgo (Max Drawdown)', position: 'bottom', fill: '#666', offset: 0 }} />
            <YAxis type="number" dataKey="y" name="Retorno" unit="$" stroke="#888" fontSize={12} label={{ value: 'Retorno (Net Profit)', angle: -90, position: 'insideLeft', fill: '#666' }} />
            <ZAxis type="number" dataKey="z" range={[50, 400]} name="SQN" />
            <Tooltip content={<CustomTooltip />} cursor={{ strokeDasharray: '3 3' }} />
            
            {/* Quadrants */}
            <ReferenceLine x={avgRisk} stroke="#555" strokeDasharray="3 3" label={{ position: 'top', value: 'Avg Risk', fill: '#555', fontSize: 10 }} />
            <ReferenceLine y={avgReturn} stroke="#555" strokeDasharray="3 3" label={{ position: 'right', value: 'Avg Return', fill: '#555', fontSize: 10 }} />

            {/* Estrategias 'Buenas' (SQN > 2) */}
            <Scatter name="SQN > 2 (Excelentes)" data={data.filter(d => d.z >= 2)} fill="#48BB78" shape="circle" />
            {/* Estrategias 'Regulares' (1 < SQN < 2) */}
            <Scatter name="1 < SQN < 2 (Medias)" data={data.filter(d => d.z >= 1 && d.z < 2)} fill="#ECC94B" shape="triangle" />
            {/* Estrategias 'Pobres' (SQN < 1) */}
            <Scatter name="SQN < 1 (Pobres)" data={data.filter(d => d.z < 1)} fill="#F56565" shape="cross" />
            
            <Legend verticalAlign="top" height={36}/>
          </ScatterChart>
        </ResponsiveContainer>
      </Box>
      <Text fontSize="xs" color="gray.500" mt={2} textAlign="center">
        Buscamos estrategias en la esquina superior izquierda (Alto Retorno, Bajo Riesgo). El tamaño indica la calidad (SQN).
      </Text>
    </Card>
  )
}
