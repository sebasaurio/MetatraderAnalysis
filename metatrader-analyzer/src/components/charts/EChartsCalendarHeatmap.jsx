import React, { useMemo } from 'react'
import { Box, Text, NativeSelect, HStack } from '@chakra-ui/react'
import { BaseEChart } from './BaseEChart'
import { formatCurrency } from '../../shared/config/format'

export default function EChartsCalendarHeatmap({ trades }) {
  const [year, setYear] = React.useState('all')

  const { option, years } = useMemo(() => {
    if (!trades || trades.length === 0) return { option: null, years: [] }

    // 1. Aggregate by Day
    const dailyData = {}
    const yearsSet = new Set()

    trades.forEach(t => {
        if (!t.closeTime) return
        const date = new Date(t.closeTime)
        const dayStr = date.toISOString().split('T')[0]
        const yearStr = date.getFullYear().toString()
        
        yearsSet.add(yearStr)
        
        if (!dailyData[dayStr]) dailyData[dayStr] = 0
        dailyData[dayStr] += (t.netProfit || 0)
    })

    const sortedYears = Array.from(yearsSet).sort().reverse()
    const selectedYear = year === 'all' ? sortedYears[0] : year

    // 2. Format for ECharts
    const data = Object.entries(dailyData).map(([date, val]) => [date, val])

    // Find min/max for visual map
    let min = 0
    let max = 0
    data.forEach(d => {
        if (d[1] < min) min = d[1]
        if (d[1] > max) max = d[1]
    })
    
    // Symmetric scale for better color visualization around 0
    const limit = Math.max(Math.abs(min), Math.abs(max))

    const option = {
        tooltip: {
            formatter: (params) => {
                return `
                    <div style="font-weight:bold">${params.value[0]}</div>
                    <div>PnL: ${formatCurrency(params.value[1])}</div>
                `
            }
        },
        visualMap: {
            min: -limit,
            max: limit,
            calculable: true,
            orient: 'horizontal',
            left: 'center',
            bottom: 20,
            inRange: {
                color: ['#e53e3e', '#fff5f5', '#c6f6d5', '#48bb78']
            },
            textStyle: { color: '#ccc' }
        },
        calendar: {
            top: 40,
            left: 30,
            right: 30,
            cellSize: ['auto', 20],
            range: selectedYear,
            itemStyle: {
                borderWidth: 0.5
            },
            yearLabel: { show: false },
            dayLabel: { color: '#ccc' },
            monthLabel: { color: '#ccc' },
            splitLine: { show: false }
        },
        series: {
            type: 'heatmap',
            coordinateSystem: 'calendar',
            data: data
        }
    }

    return { option, years: sortedYears }
  }, [trades, year])

  if (!option) return null

  return (
    <Box p={4} bg="var(--panel)" borderRadius="lg" border="1px solid" borderColor="var(--border)">
      <HStack justify="space-between" mb={4}>
         <Text fontSize="md" fontWeight="bold">Mapa de Calor de Rendimiento Diario</Text>
         <NativeSelect.Root size="sm" width="120px">
            <NativeSelect.Field 
                value={year} 
                onChange={(e) => setYear(e.target.value)}
                borderColor="var(--border)"
            >
                {years.map(y => (
                    <option key={y} value={y}>{y}</option>
                ))}
            </NativeSelect.Field>
            <NativeSelect.Indicator />
         </NativeSelect.Root>
      </HStack>
      
      <BaseEChart option={option} height="280px" />
      
      <Text fontSize="xs" color="gray.500" mt={2} textAlign="center">
          Visualización de días ganadores (verde) y perdedores (rojo). La intensidad del color indica la magnitud del resultado.
      </Text>
    </Box>
  )
}
