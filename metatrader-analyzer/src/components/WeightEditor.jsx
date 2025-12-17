import React from 'react'
import { Box, VStack, HStack, Text, Slider, Badge, SimpleGrid } from '@chakra-ui/react'
import Card from './ui/Card'

export const DEFAULT_WEIGHTS = {
  pf: 35,
  wr: 25,
  recovery: 20,
  expectancy: 10,
  stability: 10,
  sqn: 0, // Nuevo, por defecto 0 para compatibilidad, pero configurable
}

export default function WeightEditor({ weights, onChange }) {
  
  const handleChange = (key, val) => {
    onChange({ ...weights, [key]: val })
  }

  const sliders = [
    { key: 'pf', label: 'Profit Factor', color: 'blue' },
    { key: 'wr', label: 'Win Rate', color: 'green' },
    { key: 'sqn', label: 'SQN (Calidad)', color: 'purple' },
    { key: 'recovery', label: 'Recovery Factor', color: 'orange' },
    { key: 'expectancy', label: 'Expectancy', color: 'cyan' },
    { key: 'stability', label: 'Estabilidad', color: 'teal' },
  ]

  const total = Object.values(weights).reduce((a, b) => a + b, 0)

  return (
    <Card title="Criterios de Puntuación (Pesos)">
      <VStack align="stretch" spacing={4}>
        <HStack justify="space-between">
            <Text fontSize="sm" color="gray.400">Define qué métricas son más importantes para tu ranking.</Text>
            <Badge colorScheme={total === 100 ? 'green' : 'yellow'}>Total: {total}%</Badge>
        </HStack>
        
        <SimpleGrid columns={{ base: 1, md: 2, lg: 3 }} spacing={6}>
          {sliders.map(({ key, label, color }) => (
            <Box key={key}>
              <HStack justify="space-between" mb={2}>
                <Text fontSize="xs" fontWeight="bold" color={`${color}.300`}>{label}</Text>
                <Text fontSize="xs" color="gray.400">{weights[key]}%</Text>
              </HStack>
              <Slider.Root 
                aria-label={label} 
                value={[weights[key]]} 
                min={0} 
                max={100} 
                step={5}
                onValueChange={(v) => handleChange(key, v.value[0])}
              >
                <Slider.Track bg="gray.700">
                  <Slider.Range bg={`${color}.500`} />
                </Slider.Track>
                <Slider.Thumb index={0} boxSize={3} bg="white" />
              </Slider.Root>
            </Box>
          ))}
        </SimpleGrid>
      </VStack>
    </Card>
  )
}
