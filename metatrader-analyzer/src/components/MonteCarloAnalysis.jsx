import React, { useMemo, useState, useEffect } from 'react'
import { Box, Button, Heading, Text, SimpleGrid, VStack, HStack, Spinner, Badge, Flex, Input } from '@chakra-ui/react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts'
import Card from './ui/Card'

function shuffle(array) {
  let currentIndex = array.length, randomIndex;
  const arr = [...array];
  while (currentIndex != 0) {
    randomIndex = Math.floor(Math.random() * currentIndex);
    currentIndex--;
    [arr[currentIndex], arr[randomIndex]] = [arr[randomIndex], arr[currentIndex]];
  }
  return arr;
}

function computeEquity(pnls) {
  let equity = 0
  let peak = 0
  let maxDd = 0
  const curve = [0]
  for (const p of pnls) {
    equity += p
    if (equity > peak) peak = equity
    const dd = peak - equity
    if (dd > maxDd) maxDd = dd
    curve.push(equity)
  }
  return { curve, maxDd, final: equity }
}

export default function MonteCarloAnalysis({ trades = [] }) {
  const [simulations, setSimulations] = useState(null)
  const [running, setRunning] = useState(false)
  const [numSims, setNumSims] = useState(500) // 500 simulaciones por defecto

  const originalPnLs = useMemo(() => trades.map(t => Number(t.netProfit || 0)), [trades])

  const runSimulation = () => {
    setRunning(true)
    setTimeout(() => {
      const results = []
      const curves = []
      
      // Original
      const originalRes = computeEquity(originalPnLs)
      
      for (let i = 0; i < numSims; i++) {
        const shuffled = shuffle(originalPnLs)
        const res = computeEquity(shuffled)
        results.push({ maxDd: res.maxDd, final: res.final })
        // Guardamos solo algunas curvas para no saturar memoria/grafica
        if (i < 50) curves.push(res.curve) 
      }

      // Calcular percentiles de MaxDD y Final Profit
      results.sort((a, b) => a.maxDd - b.maxDd)
      const p95Dd = results[Math.floor(results.length * 0.95)].maxDd
      const medianDd = results[Math.floor(results.length * 0.5)].maxDd
      const p05Dd = results[Math.floor(results.length * 0.05)].maxDd

      results.sort((a, b) => a.final - b.final)
      const p05Profit = results[Math.floor(results.length * 0.05)].final
      const medianProfit = results[Math.floor(results.length * 0.5)].final
      const p95Profit = results[Math.floor(results.length * 0.95)].final

      // Generar datos para el gráfico de cono (percentiles paso a paso)
      // Esto es costoso, así que haremos una simplificación: 
      // Graficaremos las primeras 20 simulaciones + original
      const chartData = []
      const len = originalRes.curve.length
      for (let i = 0; i < len; i++) {
        const point = { index: i, original: originalRes.curve[i] }
        curves.slice(0, 20).forEach((c, idx) => {
           point[`sim${idx}`] = c[i]
        })
        chartData.push(point)
      }

      setSimulations({
        stats: {
          original: originalRes,
          p95Dd, medianDd, p05Dd,
          p05Profit, medianProfit, p95Profit
        },
        chartData
      })
      setRunning(false)
    }, 100)
  }

  if (!trades.length) return null

  return (
    <Card title="Análisis de Monte Carlo">
      <VStack align="stretch" gap={6}>
        <Flex justify="space-between" align="center" wrap="wrap" gap={4}>
          <Box flex="1">
            <Text fontSize="sm" color="gray.400" mb={2}>
              Simulaciones
            </Text>
            <Input 
              type="number" 
              value={numSims} 
              onChange={(e) => setNumSims(Number(e.target.value))}
              min={100} 
              max={10000} 
              step={100}
              placeholder="Ej: 500"
            />
            <Text fontSize="xs" color="gray.500" mt={1}>
                Reordenamientos aleatorios para estimar robustez y riesgo (100 - 10000).
            </Text>
          </Box>
          <Button 
            size="sm" 
            colorScheme="blue" 
            onClick={runSimulation} 
            isLoading={running}
            loadingText="Simulando..."
            minW="150px"
          >
            Ejecutar Simulación
          </Button>
        </Flex>

        {simulations && (
          <>
            <SimpleGrid columns={{ base: 1, md: 3 }} gap={4}>
              <Box p={4} bg="whiteAlpha.50" borderRadius="md">
                <Text fontSize="xs" color="gray.400">Max Drawdown (Original)</Text>
                <Text fontSize="lg" fontWeight="bold" color="red.300">
                  {simulations.stats.original.maxDd.toFixed(2)}
                </Text>
              </Box>
              <Box p={4} bg="whiteAlpha.50" borderRadius="md">
                <Text fontSize="xs" color="gray.400">Max Drawdown (95% Confianza)</Text>
                <Text fontSize="lg" fontWeight="bold" color="red.400">
                  {simulations.stats.p95Dd.toFixed(2)}
                </Text>
                <Text fontSize="xs" color="gray.500">
                  El 95% de los casos tienen un DD menor a esto.
                </Text>
              </Box>
              <Box p={4} bg="whiteAlpha.50" borderRadius="md">
                <Text fontSize="xs" color="gray.400">Beneficio Esperado (Mediana)</Text>
                <Text fontSize="lg" fontWeight="bold" color="green.300">
                  {simulations.stats.medianProfit.toFixed(2)}
                </Text>
              </Box>
            </SimpleGrid>

            <Box height="300px" width="100%">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={simulations.chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                  <XAxis dataKey="index" hide />
                  <YAxis stroke="#666" fontSize={12} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#1A202C', border: 'none' }}
                    labelStyle={{ color: '#A0AEC0' }}
                    formatter={(val) => val.toFixed(2)}
                  />
                  {/* Simulaciones en gris muy tenue */}
                  {Array.from({ length: 20 }).map((_, i) => (
                    <Line 
                      key={i} 
                      type="monotone" 
                      dataKey={`sim${i}`} 
                      stroke="#FFFFFF" 
                      strokeOpacity={0.05} 
                      dot={false} 
                      strokeWidth={1}
                    />
                  ))}
                  {/* Original en azul brillante */}
                  <Line 
                    type="monotone" 
                    dataKey="original" 
                    stroke="#3182CE" 
                    strokeWidth={2} 
                    dot={false} 
                  />
                </LineChart>
              </ResponsiveContainer>
            </Box>

            <SimpleGrid columns={2} gap={4} fontSize="sm">
              <Box>
                 <Text fontWeight="bold" mb={2}>Escenarios de Drawdown</Text>
                 <HStack justify="space-between">
                   <Text color="gray.400">Optimista (5%):</Text>
                   <Text>{simulations.stats.p05Dd.toFixed(2)}</Text>
                 </HStack>
                 <HStack justify="space-between">
                   <Text color="gray.400">Medio (50%):</Text>
                   <Text>{simulations.stats.medianDd.toFixed(2)}</Text>
                 </HStack>
                 <HStack justify="space-between">
                   <Text color="gray.400">Pesimista (95%):</Text>
                   <Text color="red.300">{simulations.stats.p95Dd.toFixed(2)}</Text>
                 </HStack>
              </Box>
              <Box>
                 <Text fontWeight="bold" mb={2}>Escenarios de Beneficio</Text>
                 <HStack justify="space-between">
                   <Text color="gray.400">Pesimista (5%):</Text>
                   <Text>{simulations.stats.p05Profit.toFixed(2)}</Text>
                 </HStack>
                 <HStack justify="space-between">
                   <Text color="gray.400">Medio (50%):</Text>
                   <Text>{simulations.stats.medianProfit.toFixed(2)}</Text>
                 </HStack>
                 <HStack justify="space-between">
                   <Text color="gray.400">Optimista (95%):</Text>
                   <Text color="green.300">{simulations.stats.p95Profit.toFixed(2)}</Text>
                 </HStack>
              </Box>
            </SimpleGrid>
          </>
        )}
      </VStack>
    </Card>
  )
}
