import React, { useState, useMemo } from 'react'
import { Box, Text, VStack, HStack, SimpleGrid, Slider, Flex, Badge, CircularProgress, CircularProgressLabel } from '@chakra-ui/react'
import Card from '../ui/Card'
import { motion } from 'framer-motion'

const MotionBox = motion(Box)

export default function KellyCriterion({ winRate, riskRewardRatio }) {
  const [fraction, setFraction] = useState(0.5)

  // Kelly Formula: K% = W - [(1 - W) / R]
  const calculateKelly = (w, r) => {
    if (!r || r <= 0) return 0
    return w - ((1 - w) / r)
  }

  const fullKelly = calculateKelly(winRate, riskRewardRatio)
  const adjustedKelly = fullKelly * fraction

  const getRiskLabel = (k) => {
    if (k <= 0) return { label: 'No Operar', colorScheme: 'red', description: 'Sistema no rentable' }
    if (k < 0.05) return { label: 'Conservador', colorScheme: 'green', description: 'Baja exposición' }
    if (k < 0.15) return { label: 'Moderado', colorScheme: 'yellow', description: 'Buen balance' }
    if (k < 0.25) return { label: 'Agresivo', colorScheme: 'orange', description: 'Alta exposición' }
    return { label: 'Muy Arriesgado', colorScheme: 'red', description: 'Máxima exposición' }
  }

  const riskInfo = getRiskLabel(adjustedKelly)
  const fullKellyRiskInfo = getRiskLabel(fullKelly)

  // Calculate position on gauge (0-100)
  const gaugePercent = Math.min(100, Math.max(0, adjustedKelly * 500)) // Scale for display
  const fullKellyPercent = Math.min(100, Math.max(0, fullKelly * 500))

  const getGaugeColor = (k) => {
    if (k <= 0) return '#f87171'
    if (k < 0.05) return '#4ade80'
    if (k < 0.15) return '#fbbf24'
    if (k < 0.25) return '#fb923c'
    return '#f87171'
  }

  return (
    <Card>
      <VStack spacing={5} align="stretch">
        {/* Header */}
        <Box textAlign="center">
          <Text fontSize="lg" fontWeight="bold" color="white" mb={1}>
            Gestión Monetaria
          </Text>
          <Text fontSize="sm" color="gray.400">
            Criterio de Kelly
          </Text>
        </Box>

        {/* Main Display */}
        <SimpleGrid columns={2} spacing={4}>
          <VStack spacing={1}>
            <Text fontSize="xs" color="gray.400">Win Rate</Text>
            <Text fontSize="2xl" fontWeight="bold" color="white">
              {(winRate * 100).toFixed(1)}%
            </Text>
          </VStack>
          <VStack spacing={1}>
            <Text fontSize="xs" color="gray.400">Risk:Reward</Text>
            <Text fontSize="2xl" fontWeight="bold" color="white">
              {riskRewardRatio.toFixed(2)}:1
            </Text>
          </VStack>
        </SimpleGrid>

        {/* Kelly Gauge */}
        <Box position="relative" py={4}>
          <svg viewBox="0 0 200 100" style={{ width: '100%', height: '120px' }}>
            {/* Background arc */}
            <path
              d="M 20 100 A 80 80 0 0 1 180 100"
              fill="none"
              stroke="#334155"
              strokeWidth="12"
              strokeLinecap="round"
            />
            {/* Gradient segments */}
            <defs>
              <linearGradient id="kellyGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#4ade80" />
                <stop offset="40%" stopColor="#fbbf24" />
                <stop offset="70%" stopColor="#fb923c" />
                <stop offset="100%" stopColor="#f87171" />
              </linearGradient>
            </defs>
            {/* Colored arc */}
            <path
              d="M 20 100 A 80 80 0 0 1 180 100"
              fill="none"
              stroke="url(#kellyGradient)"
              strokeWidth="10"
              strokeLinecap="round"
              opacity="0.6"
            />
            {/* Full Kelly marker */}
            <circle
              cx={20 + (fullKellyPercent / 100) * 160}
              cy={100 - Math.sin((fullKellyPercent / 100) * Math.PI) * 80}
              r="6"
              fill="#818cf8"
              stroke="#1e293b"
              strokeWidth="2"
            />
            {/* Adjusted Kelly marker */}
            <circle
              cx={20 + (gaugePercent / 100) * 160}
              cy={100 - Math.sin((gaugePercent / 100) * Math.PI) * 80}
              r="10"
              fill={getGaugeColor(adjustedKelly)}
              stroke="#fff"
              strokeWidth="3"
              style={{ filter: `drop-shadow(0 0 6px ${getGaugeColor(adjustedKelly)})` }}
            />
            {/* Needle line */}
            <line
              x1="100"
              y1="100"
              x2={20 + (gaugePercent / 100) * 160}
              y2={100 - Math.sin((gaugePercent / 100) * Math.PI) * 80}
              stroke={getGaugeColor(adjustedKelly)}
              strokeWidth="2"
              opacity="0.5"
            />
          </svg>

          {/* Labels */}
          <Flex justify="space-between" px={2} mt={-2}>
            <Text fontSize="xs" color="gray.500">0%</Text>
            <Text fontSize="xs" color="gray.500">10%</Text>
            <Text fontSize="xs" color="gray.500">20%</Text>
          </Flex>

          {/* Center value display */}
          <Box position="absolute" top="50%" left="50%" transform="translate(-50%, -30%)" textAlign="center">
            <Text
              fontSize="3xl"
              fontWeight="bold"
              color={getGaugeColor(adjustedKelly)}
              lineHeight="1"
            >
              {(adjustedKelly * 100).toFixed(1)}%
            </Text>
            <Text fontSize="xs" color="gray.400">por trade</Text>
          </Box>
        </Box>

        {/* Fraction Slider */}
        <Box p={4} bg="blackAlpha.300" borderRadius="xl">
          <HStack justify="space-between" mb={2}>
            <Text fontSize="sm" color="gray.300">Fracción de Kelly</Text>
            <Badge
              colorScheme={fraction === 0.5 ? 'purple' : fraction === 0.25 ? 'blue' : 'gray'}
              variant="subtle"
              fontSize="xs"
            >
              {fraction === 1 ? 'Full' : fraction === 0.5 ? 'Half' : fraction === 0.25 ? 'Quarter' : `${fraction}x`}
            </Badge>
          </HStack>
          <Slider.Root
            value={[fraction]}
            min={0.1}
            max={1}
            step={0.05}
            onValueChange={(e) => setFraction(e.value[0])}
          >
            <Slider.Control>
              <Slider.Track bg="gray.700" h="6px" borderRadius="full">
                <Slider.Range bg="purple.400" borderRadius="full" />
              </Slider.Track>
              <Slider.Thumb
                index={0}
                boxSize="5"
                bg="purple.400"
                border="2px solid white"
                _focus={{ boxShadow: '0 0 0 3px rgba(129, 140, 248, 0.3)' }}
              />
            </Slider.Control>
          </Slider.Root>
          <Flex justify="space-between" mt={1}>
            <Text fontSize="xs" color="gray.500">Conservador</Text>
            <Text fontSize="xs" color="gray.500">Full Kelly</Text>
          </Flex>
        </Box>

        {/* Kelly Stats */}
        <SimpleGrid columns={2} spacing={3}>
          <Box textAlign="center" p={3} bg="blackAlpha.200" borderRadius="lg" border="1px solid" borderColor="gray.700">
            <Text fontSize="xs" color="gray.400" mb={1}>Kelly Teórico</Text>
            <Text fontSize="lg" fontWeight="bold" color="purple.300">
              {(fullKelly * 100).toFixed(1)}%
            </Text>
            <Badge colorScheme={fullKellyRiskInfo.colorScheme} variant="subtle" size="sm" mt={1}>
              {fullKellyRiskInfo.label}
            </Badge>
          </Box>
          <Box textAlign="center" p={3} bg="blackAlpha.200" borderRadius="lg" border="1px solid" borderColor={riskInfo.colorScheme + '.500'}>
            <Text fontSize="xs" color="gray.400" mb={1}>Riesgo Sugerido</Text>
            <Text fontSize="lg" fontWeight="bold" color={`${riskInfo.colorScheme}.300`}>
              {(adjustedKelly * 100).toFixed(1)}%
            </Text>
            <Badge colorScheme={riskInfo.colorScheme} size="sm" mt={1}>
              {riskInfo.label}
            </Badge>
          </Box>
        </SimpleGrid>

        {/* Warning */}
        {fullKelly > 0.25 && (
          <MotionBox
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            p={3}
            bg="red.900"
            bgOpacity={0.2}
            border="1px solid"
            borderColor="red.500"
            borderRadius="lg"
          >
            <Text fontSize="xs" color="red.300" textAlign="center">
              Kelly alto indica sistema rentable pero muy agresivo. Considera usar Half o Quarter Kelly.
            </Text>
          </MotionBox>
        )}

        {adjustedKelly <= 0 && (
          <MotionBox
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            p={3}
            bg="red.900"
            bgOpacity={0.2}
            border="1px solid"
            borderColor="red.500"
            borderRadius="lg"
          >
            <Text fontSize="xs" color="red.300" textAlign="center">
              La combinación actual de Win Rate y R:R no es rentable. Se necesita revisar el sistema.
            </Text>
          </MotionBox>
        )}

        <Text fontSize="xs" color="gray.500" textAlign="center">
          El Kelly sugiere el % de capital a arriesgar por operación para maximizar crecimiento geométrico.
        </Text>
      </VStack>
    </Card>
  )
}
