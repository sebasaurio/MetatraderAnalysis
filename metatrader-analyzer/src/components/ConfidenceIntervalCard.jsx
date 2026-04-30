import { Box, Text, VStack, HStack, Badge } from '@chakra-ui/react'
import Card from './ui/Card'
import { formatCurrency } from '../shared/config/format'
import { motion } from 'framer-motion'

const MotionBox = motion(Box)

export default function ConfidenceIntervalCard({
    expectancy,
    ciLower,
    ciUpper,
    iterations,
    robustExpectancy
}) {
    // Calculate expanded range with padding
    const allValues = [ciLower, ciUpper, expectancy, robustExpectancy].filter(v => v != null && !isNaN(v))
    if (allValues.length < 4) return null

    const minVal = Math.min(...allValues)
    const maxVal = Math.max(...allValues)
    const padding = (maxVal - minVal) * 0.2 || Math.abs(minVal) * 0.2 || 10
    const displayMin = minVal - padding
    const displayMax = maxVal + padding
    const range = displayMax - displayMin

    const getPos = (val) => Math.max(0, Math.min(100, ((val - displayMin) / range) * 100))

    const posExp = getPos(expectancy)
    const posLower = getPos(ciLower)
    const posUpper = getPos(ciUpper)
    const posRobust = getPos(robustExpectancy)

    const intervalWidth = posUpper - posLower
    const isPositiveExp = expectancy >= 0

    return (
        <Card>
            <VStack align="stretch" spacing={5}>
                {/* Header */}
                <HStack justify="space-between" align="center">
                    <VStack align="start" spacing={0}>
                        <Text fontSize="lg" fontWeight="bold" color="white">
                            Esperanza Matemática
                        </Text>
                        <Text fontSize="sm" color="gray.400">
                            Intervalo de Confianza (Bootstrapping 95%)
                        </Text>
                    </VStack>
                    <Badge
                        colorScheme="purple"
                        variant="subtle"
                        px={3}
                        py={1}
                        borderRadius="full"
                        fontSize="xs"
                    >
                        {iterations?.toLocaleString()} iteraciones
                    </Badge>
                </HStack>

                {/* Main Expectancy Display */}
                <Box textAlign="center" py={2}>
                    <Text
                        fontSize="4xl"
                        fontWeight="bold"
                        color={isPositiveExp ? '#4ade80' : '#f87171'}
                        lineHeight="1"
                    >
                        {formatCurrency(expectancy)}
                    </Text>
                    <Text fontSize="sm" color="gray.400" mt={1}>
                        por trade
                    </Text>
                </Box>

                {/* Confidence Interval Visualization */}
                <Box position="relative" h="60px" mx={4}>
                    {/* Background track */}
                    <Box
                        position="absolute"
                        top="50%"
                        left="0"
                        right="0"
                        h="6px"
                        bg="gray.800"
                        transform="translateY(-50%)"
                        borderRadius="full"
                    />

                    {/* Zero line */}
                    <Box
                        position="absolute"
                        top="50%"
                        left={`${getPos(0)}%`}
                        w="2px"
                        h="20px"
                        bg="gray.500"
                        transform="translate(-50%, -50%)"
                        zIndex={1}
                    />

                    {/* Confidence Interval Bar */}
                    <MotionBox
                        position="absolute"
                        top="50%"
                        left={`${posLower}%`}
                        width={`${intervalWidth}%`}
                        h="12px"
                        bg={isPositiveExp
                            ? "linear-gradient(90deg, rgba(74, 222, 128, 0.3), rgba(74, 222, 128, 0.6))"
                            : "linear-gradient(90deg, rgba(248, 113, 113, 0.6), rgba(248, 113, 113, 0.3))"
                        }
                        transform="translateY(-50%)"
                        borderRadius="full"
                        initial={{ scaleX: 0, originX: 0 }}
                        animate={{ scaleX: 1 }}
                        transition={{ duration: 0.8, ease: "easeOut" }}
                        border="1px solid"
                        borderColor={isPositiveExp ? "green.400" : "red.400"}
                        borderOpacity={0.5}
                    />

                    {/* Lower Bound */}
                    <Box
                        position="absolute"
                        left={`${posLower}%`}
                        top="50%"
                        transform="translate(-50%, -50%)"
                    >
                        <Box w="3px" h="24px" bg="#60a5fa" borderRadius="full" />
                    </Box>
                    <Text
                        position="absolute"
                        left={`${posLower}%`}
                        top="100%"
                        transform="translateX(-50%)"
                        mt={2}
                        fontSize="xs"
                        color="blue.300"
                        fontWeight="medium"
                    >
                        {formatCurrency(ciLower)}
                    </Text>

                    {/* Upper Bound */}
                    <Box
                        position="absolute"
                        left={`${posUpper}%`}
                        top="50%"
                        transform="translate(-50%, -50%)"
                    >
                        <Box w="3px" h="24px" bg="#60a5fa" borderRadius="full" />
                    </Box>
                    <Text
                        position="absolute"
                        left={`${posUpper}%`}
                        top="100%"
                        transform="translateX(-50%)"
                        mt={2}
                        fontSize="xs"
                        color="blue.300"
                        fontWeight="medium"
                    >
                        {formatCurrency(ciUpper)}
                    </Text>

                    {/* Mean Marker */}
                    <Box
                        position="absolute"
                        left={`${posExp}%`}
                        top="50%"
                        transform="translate(-50%, -50%)"
                        zIndex={5}
                    >
                        <Box
                            w="16px"
                            h="16px"
                            bg={isPositiveExp ? '#4ade80' : '#f87171'}
                            borderRadius="full"
                            border="3px solid white"
                            boxShadow={`0 0 10px ${isPositiveExp ? 'rgba(74, 222, 128, 0.5)' : 'rgba(248, 113, 113, 0.5)'}`}
                        />
                    </Box>

                    {/* Robust Mean Marker */}
                    <Box
                        position="absolute"
                        left={`${posRobust}%`}
                        top="50%"
                        transform="translate(-50%, -50%)"
                        zIndex={4}
                    >
                        <Box
                            w="0"
                            h="0"
                            borderLeft="6px solid transparent"
                            borderRight="6px solid transparent"
                            borderBottom="12px solid #a78bfa"
                        />
                    </Box>
                </Box>

                {/* Legend */}
                <HStack justify="center" spacing={6} pt={2}>
                    <HStack spacing={2}>
                        <Box w="12px" h="12px" bg={isPositiveExp ? '#4ade80' : '#f87171'} borderRadius="full" border="2px solid white" />
                        <Text color="gray.300" fontSize="xs">Media</Text>
                    </HStack>
                    <HStack spacing={2}>
                        <Box w="0" h="0" borderLeft="5px solid transparent" borderRight="5px solid transparent" borderBottom="10px solid #a78bfa" />
                        <Text color="gray.300" fontSize="xs">Robusta (5%)</Text>
                    </HStack>
                    <HStack spacing={2}>
                        <Box w="16px" h="6px" bg="blue.400" opacity={0.5} borderRadius="full" />
                        <Text color="gray.300" fontSize="xs">IC 95%</Text>
                    </HStack>
                </HStack>

                {/* Key Stats Row */}
                <HStack justify="space-between" bg="blackAlpha.300" p={3} borderRadius="lg" mt={2}>
                    <VStack spacing={0} align="start">
                        <Text fontSize="xs" color="gray.400">Límite Inferior</Text>
                        <Text fontSize="sm" fontWeight="bold" color={ciLower >= 0 ? 'green.300' : 'red.300'}>
                            {formatCurrency(ciLower)}
                        </Text>
                    </VStack>
                    <VStack spacing={0} align="center">
                        <Text fontSize="xs" color="gray.400">Rango</Text>
                        <Text fontSize="sm" fontWeight="bold" color="gray.200">
                            {formatCurrency(ciUpper - ciLower)}
                        </Text>
                    </VStack>
                    <VStack spacing={0} align="end">
                        <Text fontSize="xs" color="gray.400">Límite Superior</Text>
                        <Text fontSize="sm" fontWeight="bold" color={ciUpper >= 0 ? 'green.300' : 'red.300'}>
                            {formatCurrency(ciUpper)}
                        </Text>
                    </VStack>
                </HStack>
            </VStack>
        </Card>
    )
}
