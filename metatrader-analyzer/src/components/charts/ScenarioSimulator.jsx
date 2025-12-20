import React, { useMemo, useState } from 'react'
import { Box, Text, VStack, HStack, SimpleGrid, Slider, Switch, Badge, Table } from '@chakra-ui/react'
import { formatCurrency } from '../../shared/config/format'

export default function ScenarioSimulator({ trades }) {
  // Scenario States
  const [skipBestPct, setSkipBestPct] = useState(0) // Skip top N% trades
  const [extraSlippage, setExtraSlippage] = useState(0) // Extra cost per trade
  const [missedTradesPct, setMissedTradesPct] = useState(0) // Randomly miss % of trades
  
  const simulation = useMemo(() => {
    if (!trades || trades.length === 0) return null

    // Base processing
    let sorted = [...trades].sort((a, b) => (a.closeTime || 0) - (b.closeTime || 0))
    
    // 1. Skip Top Best Trades (Outlier Sensitivity)
    // We need to identify top trades by profit first
    const byProfit = [...trades].sort((a, b) => (b.netProfit || 0) - (a.netProfit || 0))
    const skipCount = Math.floor(trades.length * (skipBestPct / 100))
    const skippedIds = new Set(byProfit.slice(0, skipCount).map(t => t.id || t.ticket || Math.random())) // Fallback ID
    
    // 2. Randomly miss trades
    // We use a deterministic random seed based on trade properties to be consistent across renders unless params change
    // Actually, let's just use the index for stability or a simple hash
    const isMissed = (index) => {
        if (missedTradesPct === 0) return false
        // Simple pseudo-random
        const hash = Math.sin(index * 9999) * 10000
        return (hash - Math.floor(hash)) < (missedTradesPct / 100)
    }

    let originalNet = 0
    let simNet = 0
    let simWins = 0
    let simCount = 0
    
    // Process original for comparison
    originalNet = trades.reduce((a, b) => a + (b.netProfit || 0), 0)
    
    // Process Simulation
    sorted.forEach((t, i) => {
        // Apply Filters
        if (skippedIds.has(t.id || t.ticket)) return
        if (isMissed(i)) return
        
        // Apply Costs
        const adjustedProfit = (t.netProfit || 0) - extraSlippage
        
        simNet += adjustedProfit
        simCount++
        if (adjustedProfit > 0) simWins++
    })

    const originalAvg = trades.length > 0 ? originalNet / trades.length : 0
    const simAvg = simCount > 0 ? simNet / simCount : 0
    
    return {
        originalNet,
        simNet,
        originalAvg,
        simAvg,
        simCount,
        deltaNet: (simNet - originalNet) / Math.abs(originalNet || 1)
    }
  }, [trades, skipBestPct, extraSlippage, missedTradesPct])

  if (!simulation) return null

  return (
    <Box p={4} bg="var(--panel)" borderRadius="lg" border="1px solid" borderColor="var(--border)">
      <Text fontSize="md" fontWeight="bold" mb={4}>Simulador de Escenarios "What-If"</Text>
      <Text fontSize="xs" color="gray.500" mb={6}>
        Estresa tu estrategia simulando condiciones adversas operativas.
      </Text>

      <SimpleGrid columns={{ base: 1, md: 2 }} spacing={8}>
        {/* Controls */}
        <VStack align="stretch" spacing={6}>
            <Box>
                <HStack justify="space-between" mb={2}>
                    <Text fontSize="sm">Perder los Mejores Trades</Text>
                    <Badge colorScheme="red">-{skipBestPct}%</Badge>
                </HStack>
                <Slider.Root 
                    min={0} max={20} step={1} 
                    value={[skipBestPct]} 
                    onValueChange={(e) => setSkipBestPct(e.value[0])}
                >
                    <Slider.Track bg="var(--border)">
                        <Slider.Range bg="red.400" />
                    </Slider.Track>
                    <Slider.Thumb index={0} boxSize={4} />
                </Slider.Root>
                <Text fontSize="xs" color="gray.500" mt={1}>
                    Elimina el Top {skipBestPct}% de operaciones ganadoras.
                </Text>
            </Box>

            <Box>
                <HStack justify="space-between" mb={2}>
                    <Text fontSize="sm">Slippage Extra / Trade</Text>
                    <Badge colorScheme="orange">-${extraSlippage}</Badge>
                </HStack>
                <Slider.Root 
                    min={0} max={50} step={1} 
                    value={[extraSlippage]} 
                    onValueChange={(e) => setExtraSlippage(e.value[0])}
                >
                    <Slider.Track bg="var(--border)">
                        <Slider.Range bg="orange.400" />
                    </Slider.Track>
                    <Slider.Thumb index={0} boxSize={4} />
                </Slider.Root>
                 <Text fontSize="xs" color="gray.500" mt={1}>
                    Costo adicional por deslizamiento o comisiones.
                </Text>
            </Box>

            <Box>
                <HStack justify="space-between" mb={2}>
                    <Text fontSize="sm">Trades Perdidos (Random)</Text>
                    <Badge colorScheme="yellow">{missedTradesPct}%</Badge>
                </HStack>
                <Slider.Root 
                    min={0} max={30} step={5} 
                    value={[missedTradesPct]} 
                    onValueChange={(e) => setMissedTradesPct(e.value[0])}
                >
                    <Slider.Track bg="var(--border)">
                        <Slider.Range bg="yellow.400" />
                    </Slider.Track>
                    <Slider.Thumb index={0} boxSize={4} />
                </Slider.Root>
                 <Text fontSize="xs" color="gray.500" mt={1}>
                    Simula no tomar el {missedTradesPct}% de las señales aleatoriamente.
                </Text>
            </Box>
        </VStack>

        {/* Results */}
        <VStack align="stretch" justify="center" p={4} bg="var(--bg)" borderRadius="md">
            <Text fontSize="sm" fontWeight="bold" mb={4} textAlign="center">Impacto en Resultados</Text>
            
            <SimpleGrid columns={2} spacing={4}>
                <Box>
                    <Text fontSize="xs" color="gray.500">Net Profit Original</Text>
                    <Text fontWeight="bold">{formatCurrency(simulation.originalNet)}</Text>
                </Box>
                <Box>
                    <Text fontSize="xs" color="gray.500">Simulado</Text>
                    <Text fontWeight="bold" color={simulation.deltaNet < -0.5 ? 'red.400' : simulation.deltaNet < -0.2 ? 'yellow.400' : 'white'}>
                        {formatCurrency(simulation.simNet)}
                    </Text>
                </Box>
                
                <Box>
                    <Text fontSize="xs" color="gray.500">Esperanza Original</Text>
                    <Text fontWeight="bold">{formatCurrency(simulation.originalAvg)}</Text>
                </Box>
                <Box>
                    <Text fontSize="xs" color="gray.500">Simulada</Text>
                    <Text fontWeight="bold" color={simulation.simAvg < 0 ? 'red.500' : 'white'}>
                        {formatCurrency(simulation.simAvg)}
                    </Text>
                </Box>
            </SimpleGrid>

            <Box mt={4} pt={4} borderTop="1px solid" borderColor="var(--border)">
                <Text fontSize="sm" mb={1}>Caída de Rendimiento</Text>
                <HStack>
                    <Box flex="1" h="8px" bg="gray.700" borderRadius="full" overflow="hidden">
                        <Box h="100%" w={`${Math.min(100, Math.abs(simulation.deltaNet * 100))}%`} bg="red.500" />
                    </Box>
                    <Text fontSize="xs" fontWeight="bold" color="red.300">
                        {(simulation.deltaNet * 100).toFixed(1)}%
                    </Text>
                </HStack>
            </Box>
        </VStack>
      </SimpleGrid>
    </Box>
  )
}
