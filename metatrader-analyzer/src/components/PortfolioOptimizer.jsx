import React, { useEffect } from 'react'
import { Box, Text, Slider, HStack, VStack, Badge, Button, SimpleGrid } from '@chakra-ui/react'
import Card from './ui/Card'
import { formatPercent } from '../shared/config/format'

export default function PortfolioOptimizer({ selectedStrategies, weights, setWeights }) {
    
    // Initialize equal weights if empty or mismatch
    useEffect(() => {
        if (selectedStrategies.length === 0) return
        
        // Check if all selected strategies are in weights
        const currentKeys = Object.keys(weights)
        const match = selectedStrategies.every(s => currentKeys.includes(s))
        
        // If mismatch or no weights, reset to equal
        if (!match || currentKeys.length === 0) {
            const w = {}
            const val = 1 / selectedStrategies.length
            selectedStrategies.forEach(s => w[s] = val)
            setWeights(w)
        }
    }, [selectedStrategies, setWeights]) // Check logic: if selection changes, we might want to preserve existing weights for kept strategies? 
    // For now, reset/fill missing is safer. But let's refine:
    // If I add a strategy, I probably want to keep others and add this one (maybe 0 weight or equal split).
    // Let's keep it simple: Reset if keys don't match fully? 
    // Actually, the simple logic above is "If any selected is missing from weights, reset ALL to equal".
    // This is a bit aggressive but ensures consistency.

    const handleSliderChange = (strategy, val) => {
        const newWeights = { ...weights, [strategy]: val }
        setWeights(newWeights)
    }

    const normalize = () => {
        const total = Object.values(weights).reduce((a,b) => a+b, 0)
        if (total === 0) return
        const newW = {}
        // Only normalize for currently selected strategies to keep it clean
        selectedStrategies.forEach(s => {
            const w = weights[s] || 0
            newW[s] = w / total
        })
        setWeights(newW)
    }

    const setEqual = () => {
        const w = {}
        const val = 1 / selectedStrategies.length
        selectedStrategies.forEach(s => w[s] = val)
        setWeights(w)
    }

    // Calculate total only for SELECTED strategies
    const totalWeight = selectedStrategies.reduce((sum, s) => sum + (weights[s] || 0), 0)

    if (selectedStrategies.length < 2) return null

    return (
        <Card title="Optimización de Portafolio (Asignación de Capital)">
            <VStack align="stretch" spacing={4}>
                <HStack justify="space-between" wrap="wrap" gap={4}>
                    <Text fontSize="sm" color="gray.400">
                        Ajusta el peso de cada estrategia para simular la asignación de capital.
                    </Text>
                    <HStack>
                        <Button size="xs" variant="outline" onClick={setEqual}>Igualar (Equal)</Button>
                        <Button size="xs" variant="outline" onClick={normalize} disabled={Math.abs(totalWeight - 1) < 0.01}>
                            Normalizar 100%
                        </Button>
                        <Badge colorScheme={Math.abs(totalWeight - 1) < 0.01 ? 'green' : totalWeight > 1 ? 'red' : 'yellow'} fontSize="0.9em" px={2}>
                            Total: {formatPercent(totalWeight)}
                        </Badge>
                    </HStack>
                </HStack>

                <SimpleGrid columns={{ base: 1, md: 2 }} gap={6}>
                    {selectedStrategies.map(strat => (
                        <Box key={strat}>
                            <HStack justify="space-between" mb={2}>
                                <Text fontSize="xs" fontWeight="bold" noOfLines={1} title={strat}>{strat}</Text>
                                <Text fontSize="xs" fontFamily="mono" color={weights[strat] > 0 ? "white" : "gray.600"}>
                                    {formatPercent(weights[strat] || 0)}
                                </Text>
                            </HStack>
                            <Slider.Root
                                value={[weights[strat] || 0]}
                                min={0}
                                max={1}
                                step={0.01}
                                onValueChange={(e) => handleSliderChange(strat, e.value[0])}
                            >
                                <Slider.Track bg="gray.700">
                                    <Slider.Range bg="blue.500" />
                                </Slider.Track>
                                <Slider.Thumb index={0} boxSize={4} bg="white" />
                            </Slider.Root>
                        </Box>
                    ))}
                </SimpleGrid>
            </VStack>
        </Card>
    )
}
