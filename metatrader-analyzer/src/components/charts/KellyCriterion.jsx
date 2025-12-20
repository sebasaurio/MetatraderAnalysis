import React, { useState } from 'react'
import { Box, Text, VStack, HStack, SimpleGrid, Slider, Flex, Badge } from '@chakra-ui/react'

export default function KellyCriterion({ winRate, riskRewardRatio }) {
  const [fraction, setFraction] = useState(0.5) // Default to Half Kelly (0.5)

  // Kelly Formula: K% = W - [(1 - W) / R]
  // W = Win Probability
  // R = Win/Loss Ratio
  
  const calculateKelly = (w, r) => {
    if (!r || r <= 0) return 0
    return w - ((1 - w) / r)
  }

  const fullKelly = calculateKelly(winRate, riskRewardRatio)
  const adjustedKelly = fullKelly * fraction

  const getRiskLabel = (k) => {
    if (k <= 0) return { label: 'No Operar', color: 'red' }
    if (k < 0.05) return { label: 'Conservador', color: 'green' }
    if (k < 0.15) return { label: 'Moderado', color: 'yellow' }
    if (k < 0.25) return { label: 'Agresivo', color: 'orange' }
    return { label: 'Muy Arriesgado', color: 'red' }
  }

  const riskInfo = getRiskLabel(adjustedKelly)

  return (
    <Box p={4} bg="var(--panel)" borderRadius="lg" border="1px solid" borderColor="var(--border)">
      <Text fontSize="md" fontWeight="bold" mb={4} textAlign="center">
        Calculadora de Gestión Monetaria (Criterio de Kelly)
      </Text>

      <SimpleGrid columns={{ base: 1, md: 2 }} spacing={8} mb={6}>
        <VStack align="start" spacing={1}>
          <Text fontSize="sm" color="gray.400">Win Rate (W)</Text>
          <Text fontSize="xl" fontWeight="bold">{(winRate * 100).toFixed(1)}%</Text>
        </VStack>
        <VStack align="start" spacing={1}>
          <Text fontSize="sm" color="gray.400">Risk:Reward (R)</Text>
          <Text fontSize="xl" fontWeight="bold">{riskRewardRatio.toFixed(2)}</Text>
        </VStack>
      </SimpleGrid>

      <Box mb={6} p={4} bg="whiteAlpha.50" borderRadius="md">
        <Text fontSize="sm" mb={2}>Ajuste de Fracción ({fraction === 1 ? 'Full Kelly' : fraction === 0.5 ? 'Half Kelly' : fraction === 0.25 ? 'Quarter Kelly' : `${fraction}x Kelly`})</Text>
        <Slider.Root 
          value={[fraction]} 
          min={0.1} 
          max={1} 
          step={0.05} 
          onValueChange={(e) => setFraction(e.value[0])}
          width="100%"
        >
          <Slider.Track bg="var(--border)">
             <Slider.Range bg="blue.400" />
          </Slider.Track>
          <Slider.Thumb index={0} boxSize={4} />
        </Slider.Root>
        <Flex justify="space-between" mt={1}>
          <Text fontSize="xs" color="gray.500">Conservador (0.1)</Text>
          <Text fontSize="xs" color="gray.500">Agresivo (1.0)</Text>
        </Flex>
      </Box>

      <SimpleGrid columns={2} spacing={4}>
        <Box textAlign="center" p={3} bg="gray.900" borderRadius="md" border="1px solid" borderColor="whiteAlpha.100">
          <Text fontSize="xs" color="gray.400" mb={1}>Kelly Completo (Teórico)</Text>
          <Text fontSize="lg" fontWeight="bold" color={fullKelly > 0 ? 'blue.300' : 'red.300'}>
            {(fullKelly * 100).toFixed(2)}%
          </Text>
        </Box>
        <Box textAlign="center" p={3} bg="gray.900" borderRadius="md" border="1px solid" borderColor={adjustedKelly > 0 ? 'green.500' : 'red.500'}>
          <Text fontSize="xs" color="gray.400" mb={1}>Riesgo Sugerido ({fraction}x)</Text>
          <Text fontSize="2xl" fontWeight="bold" color={riskInfo.color + '.300'}>
            {(adjustedKelly * 100).toFixed(2)}%
          </Text>
          <Badge colorScheme={riskInfo.color} variant="solid" size="sm" mt={1}>
            {riskInfo.label}
          </Badge>
        </Box>
      </SimpleGrid>

      <Text fontSize="xs" color="gray.500" mt={4} textAlign="center">
        * El % sugiere cuánto capital arriesgar por operación para maximizar el crecimiento geométrico. 
        Generalmente se recomienda usar "Half Kelly" (0.5) o menos para reducir volatilidad y riesgo de ruina.
      </Text>
    </Box>
  )
}
