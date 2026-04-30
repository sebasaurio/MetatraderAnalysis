import React, { useState, useEffect, useRef } from 'react'
import { Box, Button, Text, SimpleGrid, VStack, HStack, Spinner, Badge, Flex, Input } from '@chakra-ui/react'
import { BaseEChart } from './charts/BaseEChart'
import Card from './ui/Card'
import { formatCurrency } from '../shared/config/format'
import { motion } from 'framer-motion'

const MotionBox = motion(Box)

export default function MonteCarloAnalysis({ trades = [] }) {
  const [simulations, setSimulations] = useState(null)
  const [running, setRunning] = useState(false)
  const [numSims, setNumSims] = useState(500)
  const workerRef = useRef(null)

  useEffect(() => {
    workerRef.current = new Worker(new URL('../workers/analysis.worker.js', import.meta.url), { type: 'module' })

    workerRef.current.onmessage = (e) => {
        if (e.data.type === 'MONTE_CARLO') {
            setSimulations(e.data.result)
            setRunning(false)
        }
    }

    return () => {
        if (workerRef.current) workerRef.current.terminate()
    }
  }, [])

  const runSimulation = () => {
    if (!trades.length) return
    setRunning(true)
    setSimulations(null)

    workerRef.current.postMessage({
        type: 'MONTE_CARLO',
        payload: { trades, numSims }
    })
  }

  if (!trades.length) return null

  const StatCard = ({ label, value, subValue, color = 'white', badge }) => (
    <Box p={4} bg="blackAlpha.400" borderRadius="xl" border="1px solid" borderColor="gray.700" textAlign="center">
      <Text fontSize="xs" color="gray.400" mb={2}>{label}</Text>
      <Text fontSize="2xl" fontWeight="bold" color={color}>
        {typeof value === 'number' ? value.toFixed(2) : value}
      </Text>
      {subValue && (
        <Text fontSize="xs" color="gray.500" mt={1}>{subValue}</Text>
      )}
      {badge && (
        <Badge mt={2} colorScheme={badge.color} variant="subtle" fontSize="xs">
          {badge.text}
        </Badge>
      )}
    </Box>
  )

  return (
    <Card>
      <VStack spacing={6} align="stretch">
        {/* Header */}
        <Flex justify="space-between" align="center" wrap="wrap" gap={4}>
          <Box>
            <Text fontWeight="bold" fontSize="lg" color="white">
              Análisis Monte Carlo
            </Text>
            <Text fontSize="xs" color="gray.400" mt={1}>
              Reordenamientos aleatorios para estimar robustez
            </Text>
          </Box>
          <Button
            size="md"
            colorScheme="purple"
            onClick={runSimulation}
            isLoading={running}
            loadingText="Simulando..."
            minW="160px"
            borderRadius="xl"
          >
            {simulations ? 'Nueva Simulación' : 'Ejecutar'}
          </Button>
        </Flex>

        {/* Simulation Count */}
        <Box p={3} bg="blackAlpha.300" borderRadius="xl">
          <HStack justify="space-between">
            <Text fontSize="sm" color="gray.300">Número de Simulaciones</Text>
            <HStack>
              <Input
                type="number"
                value={numSims}
                onChange={(e) => setNumSims(Number(e.target.value))}
                min={100}
                max={10000}
                step={100}
                size="sm"
                w="100px"
                bg="gray.900"
                borderColor="gray.600"
              />
            </HStack>
          </HStack>
        </Box>

        {running && (
          <Flex justify="center" align="center" py={10} direction="column" gap={4}>
            <Spinner size="xl" color="purple.400" thickness="4px" />
            <Text color="gray.400">Ejecutando {numSims} simulaciones...</Text>
          </Flex>
        )}

        {simulations && !running && (
          <MotionBox
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
          >
            {/* Key Stats */}
            <SimpleGrid columns={{ base: 1, md: 3 }} spacing={4} mb={6}>
              <StatCard
                label="Max Drawdown Original"
                value={simulations.stats.original.maxDd}
                color="red.300"
              />
              <StatCard
                label="Max Drawdown (95% IC)"
                value={simulations.stats.p95Dd}
                subValue="95% de los casos por debajo"
                color="orange.300"
              />
              <StatCard
                label="Beneficio Esperado (Mediana)"
                value={simulations.stats.medianProfit}
                color="green.300"
              />
            </SimpleGrid>

            {/* Chart */}
            <Box
              height="300px"
              width="100%"
              bg="blackAlpha.300"
              borderRadius="xl"
              p={4}
              border="1px solid"
              borderColor="gray.700"
            >
              <BaseEChart option={{
                tooltip: {
                    trigger: 'axis',
                    axisPointer: { type: 'cross' },
                    backgroundColor: 'rgba(15, 23, 42, 0.95)',
                    borderColor: '#334155',
                    textStyle: { color: '#e2e8f0' },
                    padding: 10
                },
                legend: {
                    data: ['Original', 'Simulaciones'],
                    textStyle: { color: '#94a3b8' },
                    top: 0
                },
                grid: { left: 50, right: 20, top: 40, bottom: 30 },
                xAxis: {
                    type: 'category',
                    data: simulations.chartData.map(d => d.index),
                    show: false
                },
                yAxis: {
                    type: 'value',
                    splitLine: { lineStyle: { color: '#1e293b', type: 'dashed' } },
                    axisLabel: { color: '#64748b' }
                },
                series: [
                    // Simulations (first 20 for visibility)
                    ...Array.from({ length: Math.min(20, numSims) }).map((_, i) => ({
                        name: `Sim ${i + 1}`,
                        type: 'line',
                        data: simulations.chartData.map(d => d[`sim${i}`]),
                        lineStyle: { width: 1, opacity: 0.08, color: '#818cf8' },
                        symbol: 'none'
                    })),
                    // Original equity curve
                    {
                        name: 'Original',
                        type: 'line',
                        data: simulations.chartData.map(d => d.original),
                        lineStyle: { width: 3, color: '#4ade80' },
                        symbol: 'none',
                        emphasis: { lineStyle: { width: 4 } }
                    },
                    // Median
                    {
                        name: 'Mediana',
                        type: 'line',
                        data: simulations.chartData.map(d => d.median),
                        lineStyle: { width: 2, color: '#fbbf24', type: 'dashed' },
                        symbol: 'none'
                    }
                ]
              }} height="100%" />
            </Box>

            {/* Percentile Breakdown */}
            <SimpleGrid columns={{ base: 2, md: 4 }} spacing={3} mt={6}>
              <Box p={3} bg="blackAlpha.200" borderRadius="lg" textAlign="center">
                <Text fontSize="xs" color="gray.400">DD Pesimista (95%)</Text>
                <Text fontSize="lg" fontWeight="bold" color="red.300">
                  {simulations.stats.p95Dd.toFixed(2)}
                </Text>
              </Box>
              <Box p={3} bg="blackAlpha.200" borderRadius="lg" textAlign="center">
                <Text fontSize="xs" color="gray.400">DD Medio (50%)</Text>
                <Text fontSize="lg" fontWeight="bold" color="orange.300">
                  {simulations.stats.medianDd.toFixed(2)}
                </Text>
              </Box>
              <Box p={3} bg="blackAlpha.200" borderRadius="lg" textAlign="center">
                <Text fontSize="xs" color="gray.400">DD Optimista (5%)</Text>
                <Text fontSize="lg" fontWeight="bold" color="green.300">
                  {simulations.stats.p05Dd.toFixed(2)}
                </Text>
              </Box>
              <Box p={3} bg="blackAlpha.200" borderRadius="lg" textAlign="center">
                <Text fontSize="xs" color="gray.400">Sharpe Simulado</Text>
                <Text fontSize="lg" fontWeight="bold" color="purple.300">
                  {simulations.stats.sharpe?.toFixed(2) || 'N/A'}
                </Text>
              </Box>
            </SimpleGrid>
          </MotionBox>
        )}

        {!simulations && !running && (
          <Flex
            justify="center"
            align="center"
            direction="column"
            py={12}
            px={6}
            bg="blackAlpha.200"
            borderRadius="2xl"
            border="2px dashed"
            borderColor="gray.700"
          >
            <Text fontSize="lg" fontWeight="bold" color="gray.400" mb={2}>
              Sin datos de simulación
            </Text>
            <Text fontSize="sm" color="gray.500" textAlign="center" maxW="300px">
              Presiona "Ejecutar" para generar {numSims} simulaciones Monte Carlo y analizar la robustez de tu estrategia.
            </Text>
          </Flex>
        )}
      </VStack>
    </Card>
  )
}
