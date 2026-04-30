import React, { useMemo } from 'react'
import { Box, Text, NativeSelect, HStack } from '@chakra-ui/react'
import { BaseEChart } from './BaseEChart'
import { formatCurrency } from '../../shared/config/format'

export default function EChartsCalendarHeatmap({ trades }) {
  const [year, setYear] = React.useState('all')

  const { option, years } = useMemo(() => {
    if (!trades || trades.length === 0) return { option: null, years: [] }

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

    const data = Object.entries(dailyData).map(([date, val]) => [date, val])

    let min = 0, max = 0
    data.forEach(d => {
        if (d[1] < min) min = d[1]
        if (d[1] > max) max = d[1]
    })

    const limit = Math.max(Math.abs(min), Math.abs(max))

    const option = {
        backgroundColor: 'transparent',
        tooltip: {
            formatter: (params) => {
                const val = params.value[1]
                const sign = val >= 0 ? '+' : ''
                return `<div style="text-align:center">
                    <div style="font-size:11px;color:#94a3b8;margin-bottom:4px">${params.value[0]}</div>
                    <div style="font-size:16px;font-weight:800;color:${val >= 0 ? '#22c55e' : '#ef4444'}">${sign}${formatCurrency(val)}</div>
                </div>`
            }
        },
        visualMap: {
            min: -limit || -1,
            max: limit || 1,
            calculable: false,
            orient: 'horizontal',
            left: 'center',
            bottom: 0,
            inRange: {
                color: ['#7f1d1d', '#991b1b', '#1e293b', '#166534', '#15803d']
            },
            textStyle: { color: '#94a3b8', fontSize: 10, fontFamily: 'Inter, system-ui' },
            itemHeight: 100,
            itemWidth: 14
        },
        calendar: {
            top: 20,
            left: 30,
            right: 30,
            cellSize: ['auto', 18],
            range: selectedYear,
            itemStyle: { borderWidth: 0.5, borderColor: '#1e293b', borderRadius: 2 },
            yearLabel: { show: false },
            dayLabel: { color: '#64748b', fontSize: 10, fontFamily: 'Inter, system-ui', nameMap: ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'] },
            monthLabel: { color: '#64748b', fontSize: 10, fontFamily: 'Inter, system-ui', show: true },
            splitLine: { show: false }
        },
        series: {
            type: 'heatmap',
            coordinateSystem: 'calendar',
            data: data,
            label: { show: false },
            itemStyle: { borderColor: '#0f172a', borderWidth: 2, borderRadius: 2 },
            emphasis: { itemStyle: { shadowBlur: 10, shadowColor: 'rgba(99,102,241,0.5)' } }
        }
    }

    return { option, years: sortedYears }
  }, [trades, year])

  if (!option) return null

  return (
    <Box p={5} bg="var(--panel)" borderRadius="xl" border="1px solid var(--border-default)">
      <HStack justify="space-between" mb={4}>
         <Text fontSize="sm" fontWeight="600" color="gray.200">Heatmap de Rendimiento Diario</Text>
         <NativeSelect.Root size="sm" width="100px">
            <NativeSelect.Field
                value={year}
                onChange={(e) => setYear(e.target.value)}
                borderColor="var(--border-default)"
                bg="var(--surface)"
                color="var(--text)"
            >
                <option value="all">Todos</option>
                {years.map(y => (
                    <option key={y} value={y}>{y}</option>
                ))}
            </NativeSelect.Field>
            <NativeSelect.Indicator />
         </NativeSelect.Root>
      </HStack>

      <BaseEChart option={option} height="260px" />

      <Text fontSize="xs" color="#64748b" mt={3} textAlign="center">
          Verde = ganancias · Rojo = pérdidas · Intensidad = magnitud del resultado
      </Text>
    </Box>
  )
}
