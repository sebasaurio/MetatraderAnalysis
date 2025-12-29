import React from 'react'
import { Box, Text, VStack, HStack, Progress, Tooltip, Badge } from '@chakra-ui/react'
import Card from './ui/Card'
import { formatCurrency } from '../shared/config/format'

const ConfidenceIntervalCard = ({ 
    expectancy, 
    ciLower, 
    ciUpper, 
    iterations, 
    robustExpectancy 
}) => {
    // Calculate position percentages for the bar
    // We need a range that covers all values
    const minVal = Math.min(ciLower, robustExpectancy, expectancy) * 0.9
    const maxVal = Math.max(ciUpper, robustExpectancy, expectancy) * 1.1
    const range = maxVal - minVal

    const getPos = (val) => ((val - minVal) / range) * 100

    const posExp = getPos(expectancy)
    const posLower = getPos(ciLower)
    const posUpper = getPos(ciUpper)
    const posRobust = getPos(robustExpectancy)

    return (
        <Card title="Intervalo de Confianza (Bootstrapping)">
            <VStack align="stretch" spacing={6} p={2}>
                <Box>
                    <HStack justify="space-between" mb={2}>
                        <Text fontSize="sm" color="gray.400">Rango Probable (95%)</Text>
                        <Badge colorScheme="purple">{iterations} Iteraciones</Badge>
                    </HStack>
                    
                    <Box position="relative" h="40px" mt={6}>
                        {/* Background Line */}
                        <Box position="absolute" top="50%" left="0" right="0" h="2px" bg="gray.700" />
                        
                        {/* Confidence Interval Bar */}
                        <Box 
                            position="absolute" 
                            top="50%" 
                            left={`${posLower}%`} 
                            width={`${posUpper - posLower}%`} 
                            h="8px" 
                            bg="blue.500" 
                            opacity={0.3}
                            transform="translateY(-50%)"
                            borderRadius="full"
                        />

                        {/* Lower Bound Tick */}
                        <Box position="absolute" left={`${posLower}%`} top="100%" transform="translateX(-50%)" mt={1}>
                            <Text fontSize="xs" color="gray.500">{formatCurrency(ciLower)}</Text>
                        </Box>

                        {/* Upper Bound Tick */}
                        <Box position="absolute" left={`${posUpper}%`} top="100%" transform="translateX(-50%)" mt={1}>
                            <Text fontSize="xs" color="gray.500">{formatCurrency(ciUpper)}</Text>
                        </Box>

                        {/* Mean Marker */}
                        <Tooltip.Root>
                            <Tooltip.Trigger asChild>
                                <Box 
                                    position="absolute" 
                                    left={`${posExp}%`} 
                                    top="50%" 
                                    transform="translate(-50%, -50%)" 
                                    w="12px" h="12px" 
                                    bg="blue.400" 
                                    borderRadius="full" 
                                    border="2px solid white"
                                    zIndex={2}
                                />
                            </Tooltip.Trigger>
                            <Tooltip.Positioner>
                                <Tooltip.Content bg="gray.700" color="white" px={2} py={1} borderRadius="sm" fontSize="xs">
                                    <Tooltip.Arrow />
                                    Esperanza Actual: {formatCurrency(expectancy)}
                                </Tooltip.Content>
                            </Tooltip.Positioner>
                        </Tooltip.Root>

                        {/* Robust Marker */}
                        <Tooltip.Root>
                            <Tooltip.Trigger asChild>
                                <Box 
                                    position="absolute" 
                                    left={`${posRobust}%`} 
                                    top="50%" 
                                    transform="translate(-50%, -50%)" 
                                    w="0" h="0" 
                                    borderLeft="6px solid transparent"
                                    borderRight="6px solid transparent"
                                    borderBottom="10px solid #48BB78"
                                    zIndex={3}
                                />
                            </Tooltip.Trigger>
                            <Tooltip.Positioner>
                                <Tooltip.Content bg="gray.700" color="white" px={2} py={1} borderRadius="sm" fontSize="xs">
                                    <Tooltip.Arrow />
                                    Esperanza Robusta (Trimmed 5%): {formatCurrency(robustExpectancy)}
                                </Tooltip.Content>
                            </Tooltip.Positioner>
                        </Tooltip.Root>
                    </Box>
                </Box>

                <HStack spacing={4} pt={4} fontSize="sm">
                    <HStack>
                        <Box w="12px" h="12px" bg="blue.400" borderRadius="full" border="2px solid white" />
                        <Text color="gray.400">Media Actual</Text>
                    </HStack>
                    <HStack>
                        <Box w="0" h="0" borderLeft="6px solid transparent" borderRight="6px solid transparent" borderBottom="10px solid #48BB78" />
                        <Text color="gray.400">Media Robusta</Text>
                    </HStack>
                    <HStack>
                        <Box w="12px" h="8px" bg="blue.500" opacity={0.3} />
                        <Text color="gray.400">Intervalo 95%</Text>
                    </HStack>
                </HStack>
            </VStack>
        </Card>
    )
}

export default ConfidenceIntervalCard
