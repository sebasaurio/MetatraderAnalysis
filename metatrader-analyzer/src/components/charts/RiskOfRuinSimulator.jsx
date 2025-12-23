import React, { useState, useEffect, useRef } from 'react'
import { Box, Text, VStack, HStack, SimpleGrid, Slider, Input, Flex, Button, Badge } from '@chakra-ui/react'
import { formatCurrency } from '../../shared/config/format'

export default function RiskOfRuinSimulator({ winRate, avgWin, avgLoss }) {
  const [riskPerTrade, setRiskPerTrade] = useState(2) // 2%
  const [capital, setCapital] = useState(10000)
  const [ruinLevel, setRuinLevel] = useState(50) // 50% drawdown considered ruin
  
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
        workerRef.current.terminate()
    }
  }, [])

  useEffect(() => {
      if (!workerRef.current) return

      workerRef.current.postMessage({
          type: 'RISK_OF_RUIN',
          payload: { winRate, avgWin, avgLoss, riskPerTrade, capital, ruinLevel }
      })
  }, [winRate, avgWin, avgLoss, riskPerTrade, capital, ruinLevel])

  return (
    <Box p={4} bg="var(--panel)" borderRadius="lg" border="1px solid" borderColor="var(--border)">
      <Text fontSize="md" fontWeight="bold" mb={4} textAlign="center">
        Simulador de Riesgo de Ruina (Monte Carlo)
      </Text>

      <SimpleGrid columns={{ base: 1, md: 2 }} spacing={8} mb={6}>
         <VStack align="stretch" spacing={2}>
            <Text fontSize="sm" color="gray.400">Riesgo por Trade (%)</Text>
            <HStack>
                <Slider.Root 
                    flex="1" 
                    min={0.1} 
                    max={10} 
                    step={0.1} 
                    value={[riskPerTrade]} 
                    onValueChange={(e) => setRiskPerTrade(e.value[0])}
                >
                    <Slider.Track bg="var(--border)">
                        <Slider.Range bg="red.400" />
                    </Slider.Track>
                    <Slider.Thumb index={0} boxSize={4} />
                </Slider.Root>
                <Text fontWeight="bold" minW="50px" textAlign="right">{riskPerTrade.toFixed(1)}%</Text>
            </HStack>
         </VStack>

         <VStack align="stretch" spacing={2}>
            <Text fontSize="sm" color="gray.400">Nivel de Ruina (% Drawdown)</Text>
            <HStack>
                <Slider.Root 
                    flex="1" 
                    min={10} 
                    max={100} 
                    step={5} 
                    value={[ruinLevel]} 
                    onValueChange={(e) => setRuinLevel(e.value[0])}
                >
                    <Slider.Track bg="var(--border)">
                        <Slider.Range bg="orange.400" />
                    </Slider.Track>
                    <Slider.Thumb index={0} boxSize={4} />
                </Slider.Root>
                <Text fontWeight="bold" minW="50px" textAlign="right">{ruinLevel}%</Text>
            </HStack>
         </VStack>
      </SimpleGrid>

      <Flex justify="center" align="center" direction="column" p={4} bg="gray.900" borderRadius="md" border="1px solid" borderColor={stats.ror > 1 ? 'red.500' : 'green.500'}>
         <Text fontSize="sm" color="gray.400" mb={1}>Probabilidad de Ruina Estimada</Text>
         <Text fontSize="3xl" fontWeight="bold" color={stats.ror > 50 ? 'red.500' : stats.ror > 1 ? 'orange.400' : 'green.400'}>
            {stats.ror.toFixed(2)}%
         </Text>
         <Text fontSize="xs" color="gray.500" mt={2} textAlign="center">
            Probabilidad de perder el {ruinLevel}% de la cuenta ({formatCurrency(capital)} → {formatCurrency(capital * (1 - ruinLevel/100))}) 
            arriesgando {riskPerTrade}% por operación.
         </Text>
      </Flex>
      
      {stats.expectancy < 0 && (
         <Badge colorScheme="red" mt={4} width="100%" justifyContent="center">
            ¡ALERTA! Esperanza negativa. La ruina es inevitable a largo plazo.
         </Badge>
      )}
    </Box>
  )
}
