import React, { useMemo } from 'react'
import { BaseEChart } from './BaseEChart'
import { Box, Text, SimpleGrid } from '@chakra-ui/react'
import Card from '../ui/Card'

export default function EChartsStagnationAnalysis({ trades }) {
  const stats = useMemo(() => {
    if (!trades || trades.length === 0) return null

    // Sort by close time
    const sorted = [...trades].sort((a, b) => (a.closeTime || 0) - (b.closeTime || 0))
    
    let peakEquity = 0
    let currentEquity = 0
    let peakDate = sorted[0].closeTime
    
    const stagnationPeriods = []
    let currentStagnationStart = null

    for (const t of sorted) {
        currentEquity += (t.netProfit || 0)
        
        if (currentEquity >= peakEquity) {
            // New High
            if (currentStagnationStart && peakDate) {
                const duration = (t.closeTime - peakDate) / (1000 * 60 * 60 * 24) // Days
                if (duration > 1) {
                    stagnationPeriods.push({
                        start: peakDate,
                        end: t.closeTime,
                        duration,
                    })
                }
            }
            peakEquity = currentEquity
            peakDate = t.closeTime
            currentStagnationStart = null
        } else {
            // Below peak
            if (!currentStagnationStart) currentStagnationStart = t.closeTime
        }
    }

    // Check if currently in stagnation
    if (currentEquity < peakEquity && peakDate) {
         const now = sorted[sorted.length-1].closeTime
         const duration = (now - peakDate) / (1000 * 60 * 60 * 24)
         if (duration > 1) {
            stagnationPeriods.push({
                start: peakDate,
                end: now,
                duration,
                isCurrent: true
            })
         }
    }

    if (stagnationPeriods.length === 0) return { maxDuration: 0, avgDuration: 0, buckets: [], chartOption: {} }

    const maxDuration = Math.max(...stagnationPeriods.map(p => p.duration))
    const avgDuration = stagnationPeriods.reduce((a, b) => a + b.duration, 0) / stagnationPeriods.length

    // Buckets for histogram
    const buckets = [
        { label: '< 1 Sem', max: 7, count: 0 },
        { label: '1-4 Sem', max: 30, count: 0 },
        { label: '1-3 Meses', max: 90, count: 0 },
        { label: '3-6 Meses', max: 180, count: 0 },
        { label: '> 6 Meses', max: 9999, count: 0 },
    ]

    stagnationPeriods.forEach(p => {
        const d = p.duration
        if (d <= 7) buckets[0].count++
        else if (d <= 30) buckets[1].count++
        else if (d <= 90) buckets[2].count++
        else if (d <= 180) buckets[3].count++
        else buckets[4].count++
    })

    const chartOption = {
        tooltip: {
            trigger: 'axis',
            axisPointer: { type: 'shadow' }
        },
        grid: {
            left: 30,
            right: 20,
            top: 20,
            bottom: 30,
            containLabel: true
        },
        xAxis: {
            type: 'category',
            data: buckets.map(b => b.label),
            axisLabel: { color: '#ccc', fontSize: 11 }
        },
        yAxis: {
            type: 'value',
            splitLine: { lineStyle: { type: 'dashed', opacity: 0.1 } },
            axisLabel: { color: '#ccc' }
        },
        series: [
            {
                name: 'Periodos',
                type: 'bar',
                data: buckets.map(b => ({
                    value: b.count,
                    itemStyle: {
                        color: b.count > 0 ? '#63b3ed' : '#2d3748',
                        borderRadius: [4, 4, 0, 0]
                    }
                })),
                barWidth: '60%'
            }
        ]
    }

    return { maxDuration, avgDuration, buckets, count: stagnationPeriods.length, chartOption }
  }, [trades])

  if (!stats) return null

  return (
    <Box p={4} bg="var(--panel)" borderRadius="lg" border="1px solid" borderColor="var(--border)">
      <Text fontSize="md" fontWeight="bold" mb={4}>Análisis de Estancamiento (Time in Drawdown)</Text>
      
      <SimpleGrid columns={3} spacing={4} mb={6}>
          <Box>
              <Text fontSize="xs" color="gray.500">Máx. Días Estancado</Text>
              <Text fontSize="xl" fontWeight="bold" color={stats.maxDuration > 180 ? 'red.400' : 'white'}>
                  {stats.maxDuration.toFixed(0)} días
              </Text>
          </Box>
          <Box>
              <Text fontSize="xs" color="gray.500">Promedio Estancamiento</Text>
              <Text fontSize="xl" fontWeight="bold">
                  {stats.avgDuration.toFixed(0)} días
              </Text>
          </Box>
           <Box>
              <Text fontSize="xs" color="gray.500">Periodos de DD</Text>
              <Text fontSize="xl" fontWeight="bold">
                  {stats.count}
              </Text>
          </Box>
      </SimpleGrid>

      <BaseEChart option={stats.chartOption} height="200px" />

      <Text fontSize="xs" color="gray.500" mt={2} textAlign="center">
          Distribución de la duración de los periodos sin hacer nuevos máximos de equity.
      </Text>
    </Box>
  )
}
