import React, { useMemo } from 'react'
import { BaseEChart } from './BaseEChart'
import { Box, Text } from '@chakra-ui/react'
import Card from '../ui/Card'
import { formatCurrency } from '../../shared/config/format'

export default function EChartsRollingPortfolioExpectancy({ trades, windowSize = 50 }) {
  const option = useMemo(() => {
    if (!trades || trades.length < windowSize) return null

    // Assumes trades are already sorted by time
    const data = []

    for (let i = windowSize; i <= trades.length; i++) {
        const windowTrades = trades.slice(i - windowSize, i)
        const windowNet = windowTrades.reduce((acc, t) => acc + (t.netProfit || 0), 0)
        const windowExpectancy = windowNet / windowSize
        data.push([i, windowExpectancy])
    }

    return {
        tooltip: {
            trigger: 'axis',
            formatter: (params) => {
                if (!params.length) return ''
                const d = params[0]
                return `
                    <div style="font-weight:bold">Trade #${d.value[0]}</div>
                    <div>Esperanza: ${formatCurrency(d.value[1])}</div>
                `
            }
        },
        grid: {
            left: 50,
            right: 20,
            top: 20,
            bottom: 30,
            containLabel: true
        },
        xAxis: {
            type: 'value',
            name: 'Trades (Secuencia Temporal)',
            nameLocation: 'middle',
            nameGap: 25,
            axisLabel: { color: '#ccc' },
            splitLine: { show: false }
        },
        yAxis: {
            type: 'value',
            axisLabel: { 
                formatter: (val) => formatCurrency(val, 0),
                color: '#ccc' 
            },
            splitLine: {
                lineStyle: { type: 'dashed', opacity: 0.1 }
            }
        },
        series: [
            {
                name: 'Esperanza',
                type: 'line',
                data: data,
                smooth: true,
                showSymbol: false,
                lineStyle: { width: 2, color: '#818cf8' }, // Accent color
                itemStyle: { color: '#818cf8' },
                markLine: {
                    data: [{ yAxis: 0 }],
                    lineStyle: { color: '#666', type: 'dashed' },
                    label: { show: false },
                    symbol: 'none'
                }
            }
        ]
    }
  }, [trades, windowSize])

  if (!trades || trades.length < windowSize) return null

  return (
    <Card title={`Evolución de la Esperanza (Rolling ${windowSize} trades)`}>
        <BaseEChart option={option} height="300px" />
        <Text fontSize="xs" color="gray.500" mt={2} textAlign="center">
            Muestra cómo cambia la esperanza matemática del portafolio seleccionado en una ventana móvil de {windowSize} operaciones. Una tendencia bajista indica degradación del sistema.
        </Text>
    </Card>
  )
}
