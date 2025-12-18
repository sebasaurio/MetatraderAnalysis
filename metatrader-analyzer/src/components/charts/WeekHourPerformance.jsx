import React, { useMemo } from 'react'
import { Box, SimpleGrid, Text, Flex, Tooltip, Heading } from '@chakra-ui/react'
import { formatCurrency } from '../../shared/config/format'

const WEEKDAYS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']
const HOURS = Array.from({ length: 24 }, (_, i) => i)

function getHeatmapColor(val, maxVal) {
  if (val === 0) return 'gray.800'
  const isWin = val > 0
  const intensity = Math.min(Math.abs(val) / (maxVal || 1), 1)
  
  // Green: 16, 185, 129
  // Red: 239, 68, 68
  const color = isWin ? '16, 185, 129' : '239, 68, 68'
  const alpha = 0.2 + (intensity * 0.8) // Min opacity 0.2
  
  return `rgba(${color}, ${alpha})`
}

export default function WeekHourPerformance({ trades, selectedStrategies }) {
  // 1. Aggregation
  const { gridData, maxAbsVal, totals } = useMemo(() => {
    const data = {} // key: "day-hour"
    let max = 0
    const set = new Set(selectedStrategies)

    trades.forEach(t => {
      if (set.size > 0 && !set.has(t.strategy)) return
      
      const rawDate = t.closeTime || t.openTime
      let d = rawDate
      if (typeof rawDate === 'string') {
        d = new Date(rawDate)
      }

      if (!d || isNaN(d.getTime())) return
      
      const day = d.getDay() // 0-6
      const hour = d.getHours() // 0-23
      const key = `${day}-${hour}`
      
      const curr = data[key] || 0
      const next = curr + (t.netProfit || 0)
      data[key] = next
      
      if (Math.abs(next) > max) max = Math.abs(next)
    })
    
    return { gridData: data, maxAbsVal: max }
  }, [trades, selectedStrategies])

  return (
    <Box overflowX="auto" bg="gray.900" p={6} borderRadius="xl" border="1px solid" borderColor="whiteAlpha.100">
      <Flex direction="column" minW="800px">
        {/* Header: Hours */}
        <Flex mb={2}>
            <Box w="100px" mr={2} /> {/* Row Label Placeholder */}
            {HOURS.map(h => (
                <Flex key={h} flex={1} justify="center">
                    <Text fontSize="xs" color="gray.500">{h}h</Text>
                </Flex>
            ))}
        </Flex>

        {/* Rows: Weekdays (Skip Sunday/Saturday if mostly empty? Let's keep all for now or filter) */}
        {WEEKDAYS.map((dayName, dayIdx) => {
            // Optional: Skip weekends if no data? Usually crypto trades 24/7, forex doesn't.
            // Let's keep standard 0-6.
            
            return (
                <Flex key={dayName} mb={1} h="32px" align="center">
                    {/* Row Label */}
                    <Box w="100px" mr={2}>
                        <Text fontSize="xs" fontWeight="bold" color="gray.400">{dayName}</Text>
                    </Box>
                    
                    {/* Cells */}
                    {HOURS.map(h => {
                        const key = `${dayIdx}-${h}`
                        const val = gridData[key] || 0
                        return (
                             <Tooltip.Root key={h} openDelay={0} closeDelay={0}>
                                <Tooltip.Trigger asChild>
                                    <Box 
                                        flex={1} 
                                        h="100%" 
                                        mx="1px" 
                                        bg={val !== 0 ? getHeatmapColor(val, maxAbsVal) : 'whiteAlpha.50'}
                                        borderRadius="sm"
                                        transition="all 0.2s"
                                        cursor="pointer"
                                        _hover={{ transform: 'scale(1.1)', zIndex: 2, border: '1px solid white', boxShadow: '0 0 8px rgba(0,0,0,0.5)' }}
                                        title={`${dayName} ${h}:00 - ${h}:59: ${formatCurrency(val)}`}
                                    />
                                </Tooltip.Trigger>
                                <Tooltip.Positioner>
                                    <Tooltip.Content bg="gray.900" color="white" px={3} py={2} borderRadius="md" fontSize="xs" border="1px solid" borderColor="whiteAlpha.300">
                                        <Tooltip.Arrow />
                                        <Box textAlign="center">
                                            <Text fontWeight="bold">{dayName} {h}:00 - {h}:59</Text>
                                            <Text color={val >= 0 ? 'green.300' : 'red.300'}>{formatCurrency(val)}</Text>
                                        </Box>
                                    </Tooltip.Content>
                                </Tooltip.Positioner>
                             </Tooltip.Root>
                        )
                    })}
                </Flex>
            )
        })}
      </Flex>
      
      <Flex mt={4} justify="flex-end" align="center" gap={4}>
          <Text fontSize="xs" color="gray.500">Intensidad del color basada en el PnL neto absoluto.</Text>
      </Flex>
    </Box>
  )
}
