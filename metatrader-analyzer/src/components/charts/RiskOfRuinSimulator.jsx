import React, { useState, useEffect, useRef, useMemo } from 'react'
import { Box, Text, VStack, HStack, SimpleGrid, Slider, Flex, Badge } from '@chakra-ui/react'
import { formatCurrency } from '../../shared/config/format'
import Card from '../ui/Card'
import { motion } from 'framer-motion'

const MotionBox = motion(Box)

export default function RiskOfRuinSimulator({ winRate, avgWin, avgLoss }) {
  const [riskPerTrade, setRiskPerTrade] = useState(2)
  const [capital, setCapital] = useState(10000)
  const [ruinLevel, setRuinLevel] = useState(50)

  const [stats, setStats] = useState({ ror: 0, safe: true })
  const workerRef = useRef(null)

  useEffect(() => {
    workerRef.current = new Worker(new URL('../../workers/analysis.worker.js', import.meta.url))

    workerRef.current.onmessage = (e) => {
        if (e.data.type === 'RISK_OF_RUIN') {
            setStats(e.data.result)
        }
    }

    return () => {
        if (workerRef.current) workerRef.current.terminate()
    }
  }, [])

  useEffect(() => {
      if (!workerRef.current) return

      workerRef.current.postMessage({
          type: 'RISK_OF_RUIN',
          payload: { winRate, avgWin, avgLoss, riskPerTrade, capital, ruinLevel }
      })
  }, [winRate, avgWin, avgLoss, riskPerTrade, capital, ruinLevel])

  const riskColor = useMemo(() => {
    if (stats.ror > 20) return 'red'
    if (stats.ror > 5) return 'orange'
    if (stats.ror > 1) return 'yellow'
    return 'green'
  }, [stats.ror])

  const isPositive = avgWin > 0 && avgLoss > 0

  return (
    <Card>
      <VStack spacing={5} align="stretch">
        {/* Header */}
        <Box textAlign="center">
          <Text fontSize="lg" fontWeight="bold" color="white" mb={1}>
            Riesgo de Ruina
          </Text>
          <Text fontSize="sm" color="gray.400">
            Simulación Monte Carlo
          </Text>
        </Box>

        {/* Main Display - Gauge */}
        <Flex justify="center" py={4}>
          <Box position="relative">
            <svg viewBox="0 0 120 120" style={{ width: '160px', height: '160px' }}>
              {/* Background circle */}
              <circle
                cx="60"
                cy="60"
                r="50"
                fill="none"
                stroke="#334155"
                strokeWidth="12"
              />
              {/* Progress arc */}
              <circle
                cx="60"
                cy="60"
                r="50"
                fill="none"
                stroke={riskColor === 'green' ? '#4ade80' : riskColor === 'yellow' ? '#fbbf24' : riskColor === 'orange' ? '#fb923c' : '#f87171'}
                strokeWidth="10"
                strokeDasharray={`${2 * Math.PI * 50 * Math.min(stats.ror, 100) / 100} ${2 * Math.PI * 50}`}
                strokeLinecap="round"
                transform="rotate(-90 60 60)"
              />
              {/* Center text */}
              <text
                x="60"
                y="55"
                textAnchor="middle"
                fill={riskColor === 'green' ? '#9fdb9d' : riskColor === 'yellow' ? '#fcd34d' : riskColor === 'orange' ? '#fdba74' : '#fca5a5'}
                fontSize="22"
                fontWeight="bold"
              >
                {stats.ror.toFixed(1)}%
              </text>
              <text x="60" y="72" textAnchor="middle" fill="#94a3b8" fontSize="9">
                Prob. Ruina
              </text>
            </svg>
          </Box>
        </Flex>

        {/* Risk Assessment */}
        <Box
          p={3}
          bg={`${riskColor}.900`}
          bgOpacity={0.2}
          border="1px solid"
          borderColor={`${riskColor}.500`}
          borderRadius="xl"
          textAlign="center"
        >
          {stats.ror <= 1 ? (
            <Text color="green.300" fontWeight="bold">
              ✓ Sistema Seguro - Baja probabilidad de ruina
            </Text>
          ) : stats.ror <= 5 ? (
            <Text color="yellow.300" fontWeight="bold">
              ⚠ Riesgo Moderado - Considera reducir posición
            </Text>
          ) : stats.ror <= 20 ? (
            <Text color="orange.300" fontWeight="bold">
              ⚠ Alto Riesgo - Se recomienda reducir significativamente
            </Text>
          ) : (
            <Text color="red.300" fontWeight="bold">
              ✗ Riesgo Crítico - Muy probable la pérdida total
            </Text>
          )}
        </Box>

        {/* Controls */}
        <SimpleGrid columns={1} spacing={4}>
          <Box p={3} bg="blackAlpha.300" borderRadius="lg">
            <HStack justify="space-between" mb={2}>
              <Text fontSize="sm" color="gray.300">Riesgo por Trade</Text>
              <Badge colorScheme="red" variant="subtle">{riskPerTrade.toFixed(1)}%</Badge>
            </HStack>
            <Slider.Root
              value={[riskPerTrade]}
              min={0.1}
              max={10}
              step={0.1}
              onValueChange={(e) => setRiskPerTrade(e.value[0])}
            >
              <Slider.Control>
                <Slider.Track bg="gray.700" h="8px" borderRadius="full">
                  <Slider.Range bg="red.400" borderRadius="full" />
                </Slider.Track>
                <Slider.Thumb
                  index={0}
                  boxSize="5"
                  bg="red.400"
                  border="2px solid white"
                />
              </Slider.Control>
            </Slider.Root>
            <Flex justify="space-between" mt={1}>
              <Text fontSize="xs" color="gray.500">0.1%</Text>
              <Text fontSize="xs" color="gray.500">10%</Text>
            </Flex>
          </Box>

          <Box p={3} bg="blackAlpha.300" borderRadius="lg">
            <HStack justify="space-between" mb={2}>
              <Text fontSize="sm" color="gray.300">Nivel de Ruina</Text>
              <Badge colorScheme="orange" variant="subtle">{ruinLevel}% DD</Badge>
            </HStack>
            <Slider.Root
              value={[ruinLevel]}
              min={10}
              max={100}
              step={5}
              onValueChange={(e) => setRuinLevel(e.value[0])}
            >
              <Slider.Control>
                <Slider.Track bg="gray.700" h="8px" borderRadius="full">
                  <Slider.Range bg="orange.400" borderRadius="full" />
                </Slider.Track>
                <Slider.Thumb
                  index={0}
                  boxSize="5"
                  bg="orange.400"
                  border="2px solid white"
                />
              </Slider.Control>
            </Slider.Root>
            <Flex justify="space-between" mt={1}>
              <Text fontSize="xs" color="gray.500">10%</Text>
              <Text fontSize="xs" color="gray.500">100%</Text>
            </Flex>
          </Box>
        </SimpleGrid>

        {/* Info */}
        <SimpleGrid columns={2} spacing={3} pt={2}>
          <Box textAlign="center" p={2} bg="blackAlpha.200" borderRadius="md">
            <Text fontSize="xs" color="gray.400">Capital Inicial</Text>
            <Text fontWeight="bold" color="white">{formatCurrency(capital)}</Text>
          </Box>
          <Box textAlign="center" p={2} bg="blackAlpha.200" borderRadius="md">
            <Text fontSize="xs" color="gray.400">Nivel de Mín.</Text>
            <Text fontWeight="bold" color="red.300">{formatCurrency(capital * (1 - ruinLevel/100))}</Text>
          </Box>
        </SimpleGrid>

        {/* Warning */}
        {(!isPositive || stats.expectancy < 0) && (
          <MotionBox
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            p={3}
            bg="red.900"
            bgOpacity={0.3}
            border="1px solid"
            borderColor="red.500"
            borderRadius="lg"
          >
            <Text fontSize="xs" color="red.300" textAlign="center">
              {!isPositive ? 'Datos de avgWin/avgLoss inválidos.' : 'Esperanza negativa detectada. La ruina es inevitable.'}
            </Text>
          </MotionBox>
        )}
      </VStack>
    </Card>
  )
}
