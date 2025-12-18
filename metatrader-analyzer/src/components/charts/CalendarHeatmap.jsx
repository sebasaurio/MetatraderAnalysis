import React, { useMemo } from 'react'
import { Box, SimpleGrid, Tooltip, Text, Flex, Heading } from '@chakra-ui/react'
import { formatCurrency } from '../../shared/config/format'

const MONTHS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']

export default function CalendarHeatmap({ trades }) {
  const { years, yearData, maxAbsVal } = useMemo(() => {
    const map = new Map() // Key: "YYYY-M-D" -> PnL
    let maxAbs = 0
    const yearsSet = new Set()

    if (!trades || !Array.isArray(trades)) return { years: [], yearData: map, maxAbsVal: 0 }

    trades.forEach(t => {
      // Robust date parsing
      const rawDate = t.closeTime || t.openTime
      let d = rawDate
      if (typeof rawDate === 'string') {
        d = new Date(rawDate)
      }
      
      if (!d || isNaN(d.getTime())) return

      const y = d.getFullYear()
      const m = d.getMonth() // 0-11
      const day = d.getDate() // 1-31
      const key = `${y}-${m}-${day}`
      
      const current = map.get(key) || 0
      const next = current + (t.netProfit || 0)
      map.set(key, next)
      
      if (Math.abs(next) > maxAbs) maxAbs = Math.abs(next)
      yearsSet.add(y)
    })

    return {
      years: Array.from(yearsSet).sort((a,b) => b-a),
      yearData: map,
      maxAbsVal: maxAbs
    }
  }, [trades])

  const getColor = (pnl) => {
    if (pnl === 0 || pnl === undefined) return 'gray.800'
    const intensity = Math.min(Math.abs(pnl) / (maxAbsVal || 1), 1)
    // Simple Green/Red scale
    // We can use opacity or lightness. Let's use opacity on base colors.
    // Green: 16, 185, 129 (#10b981)
    // Red: 239, 68, 68 (#ef4444)
    const baseColor = pnl > 0 ? '16, 185, 129' : '239, 68, 68'
    // Minimum opacity 0.3 so it's visible
    const alpha = 0.3 + (intensity * 0.7)
    return `rgba(${baseColor}, ${alpha})`
  }

  if (!trades || trades.length === 0 || years.length === 0) {
    return (
      <Flex justify="center" align="center" h="100px" bg="gray.900" borderRadius="md">
        <Text color="gray.500">No hay datos de trading disponibles para el mapa de calor.</Text>
      </Flex>
    )
  }

  return (
    <Box>
      {years.map(year => (
        <Box key={year} mb={6} bg="gray.900" p={4} borderRadius="xl" border="1px solid" borderColor="whiteAlpha.100">
          <Text fontSize="lg" fontWeight="bold" mb={3} color="gray.400">{year}</Text>
          <Box overflowX="auto">
            <Box minW="800px">
              {/* Header Days */}
              <Flex mb={1}>
                <Box w="40px" />
                {Array.from({length: 31}, (_, i) => (
                  <Box key={i} flex={1} textAlign="center">
                    <Text fontSize="xs" color="gray.600">{i+1}</Text>
                  </Box>
                ))}
              </Flex>
              
              {/* Month Rows */}
              {MONTHS.map((monthName, mIdx) => (
                <Flex key={mIdx} mb={1} alignItems="center">
                  <Box w="40px">
                    <Text fontSize="xs" color="gray.500">{monthName}</Text>
                  </Box>
                  {Array.from({length: 31}, (_, dIdx) => {
                    const day = dIdx + 1
                    const key = `${year}-${mIdx}-${day}`
                    const pnl = yearData.get(key)
                    
                    // Check if day exists in month
                    const dateCheck = new Date(year, mIdx, day)
                    const isValidDay = dateCheck.getMonth() === mIdx

                    if (!isValidDay) {
                        return <Box key={day} flex={1} m="1px" bg="transparent" />
                    }

                    return (
                      <Tooltip.Root key={day} openDelay={0} closeDelay={0}>
                        <Tooltip.Trigger asChild>
                          <Box 
                            flex={1} 
                            h="20px" 
                            m="1px" 
                            borderRadius="sm"
                            bg={pnl !== undefined ? getColor(pnl) : 'whiteAlpha.50'}
                            cursor="pointer"
                            transition="all 0.2s"
                            _hover={{ transform: 'scale(1.2)', zIndex: 10, boxShadow: '0 0 8px rgba(0,0,0,0.5)' }}
                            title={`${day} ${monthName} ${year}: ${pnl !== undefined ? formatCurrency(pnl) : 'Sin trades'}`}
                          />
                        </Tooltip.Trigger>
                        <Tooltip.Positioner>
                          <Tooltip.Content bg="gray.900" color="white" px={3} py={2} borderRadius="md" fontSize="xs" border="1px solid" borderColor="whiteAlpha.300">
                            <Tooltip.Arrow />
                            {`${day} ${monthName} ${year}: ${pnl !== undefined ? formatCurrency(pnl) : 'Sin trades'}`}
                          </Tooltip.Content>
                        </Tooltip.Positioner>
                      </Tooltip.Root>
                    )
                  })}
                </Flex>
              ))}
            </Box>
          </Box>
        </Box>
      ))}
      
      {/* Legend */}
      <Flex mt={4} justify="flex-end" align="center" gap={3}>
         <Text fontSize="xs" color="gray.400">Pérdida (Rojo)</Text>
         <Box w="100px" h="8px" borderRadius="full" background="linear-gradient(to right, #ef4444, transparent, #10b981)" />
         <Text fontSize="xs" color="gray.400">Ganancia (Verde)</Text>
      </Flex>
    </Box>
  )
}
