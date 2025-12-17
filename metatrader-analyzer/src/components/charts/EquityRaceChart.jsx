import React, { useMemo } from 'react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import { Box, Text } from '@chakra-ui/react'
import Card from '../ui/Card'
import { COLORS } from '../../shared/constants/colors'
import { parse } from 'date-fns'

export default function EquityRaceChart({ trades = [], selectedStrategies = [] }) {
  
  const data = useMemo(() => {
    if (!selectedStrategies.length) return []

    // 1. Separar trades por estrategia
    const byStrat = {}
    selectedStrategies.forEach(s => byStrat[s] = [])
    
    // Filtrar y asignar
    trades.forEach(t => {
      if (selectedStrategies.includes(t.strategy)) {
        byStrat[t.strategy].push(t)
      }
    })

    // 2. Recolectar todos los timestamps únicos
    const timestamps = new Set()
    Object.values(byStrat).forEach(list => {
      list.forEach(t => {
        const d = t.closeTime || t.openTime
        if (d) timestamps.add(d.getTime())
      })
    })
    const sortedTimes = Array.from(timestamps).sort((a, b) => a - b)

    // 3. Construir la serie temporal unificada (Forward Fill)
    const result = []
    // Estado actual de profit acumulado por estrategia
    const currentEquity = {}
    selectedStrategies.forEach(s => currentEquity[s] = 0)

    // Índice auxiliar para recorrer los trades de cada estrategia
    const stratIndices = {}
    selectedStrategies.forEach(s => {
        // Ordenar trades por fecha
        byStrat[s].sort((a,b) => (a.closeTime || a.openTime) - (b.closeTime || b.openTime))
        stratIndices[s] = 0
    })

    sortedTimes.forEach(time => {
      const point = { time, date: new Date(time).toLocaleDateString() }
      
      // Actualizar equity si hay trades en este timestamp
      selectedStrategies.forEach(s => {
        let idx = stratIndices[s]
        const list = byStrat[s]
        
        // Procesar todos los trades que ocurrieron en este instante (o antes si hubo gap, pero timestamps son exactos)
        // Nota: timestamps vienen de los trades, así que habrá match exacto.
        while (idx < list.length) {
           const t = list[idx]
           const tTime = (t.closeTime || t.openTime).getTime()
           
           if (tTime === time) {
             currentEquity[s] += (t.netProfit || 0)
             idx++
           } else if (tTime < time) {
             // Esto no debería pasar si sortedTimes es correcto, pero por seguridad
             idx++ 
           } else {
             break // Futuro
           }
        }
        stratIndices[s] = idx
        point[s] = currentEquity[s]
      })
      
      result.push(point)
    })

    return result
  }, [trades, selectedStrategies])

  if (!selectedStrategies.length) {
    return (
      <Card title="Carrera de Equities">
         <Text color="gray.500" fontSize="sm">Selecciona estrategias en la tabla para comparar sus curvas.</Text>
      </Card>
    )
  }

  return (
    <Card title="Carrera de Equities (Comparativa)">
      <Box h="400px" w="100%">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="#333" />
            <XAxis 
              dataKey="date" 
              stroke="#888" 
              fontSize={11} 
              tickFormatter={(val, idx) => idx % Math.ceil(data.length/5) === 0 ? val : ''}
            />
            <YAxis stroke="#888" fontSize={11} />
            <Tooltip 
               contentStyle={{ backgroundColor: '#1A202C', border: 'none' }}
               labelStyle={{ color: '#A0AEC0' }}
            />
            <Legend />
            {selectedStrategies.map((s, idx) => (
              <Line 
                key={s} 
                type="stepAfter" 
                dataKey={s} 
                stroke={COLORS[idx % COLORS.length]} 
                dot={false} 
                strokeWidth={2}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </Box>
    </Card>
  )
}
