import React, { useMemo } from 'react'
import { BaseEChart } from './BaseEChart'
import { Box, Text } from '@chakra-ui/react'
import Card from '../ui/Card'

export default function EChartsRMultipleChart({ trades }) {
  const { option, avgLoss } = useMemo(() => {
    if (!trades || trades.length === 0) return { option: {}, avgLoss: 0 }

    // Calculate Average Loss (Absolute) to use as 1R
    const losses = trades.filter(t => (t.netProfit || 0) < 0)
    const avgL = losses.length > 0 
        ? Math.abs(losses.reduce((acc, t) => acc + (t.netProfit || 0), 0) / losses.length)
        : 0

    if (avgL === 0) return { option: {}, avgLoss: 0 }

    // Bucket trades by R-Multiple
    const buckets = {}
    
    trades.forEach(t => {
        const pnl = t.netProfit || 0
        const r = pnl / avgL
        
        let bucket = Math.round(r * 2) / 2
        
        if (bucket > 10) bucket = 10
        if (bucket < -5) bucket = -5
        
        buckets[bucket] = (buckets[bucket] || 0) + 1
    })

    const chartData = Object.keys(buckets).map(k => ({
        r: Number(k),
        count: buckets[k]
    })).sort((a, b) => a.r - b.r)

    const chartOption = {
        tooltip: {
            trigger: 'axis',
            axisPointer: { type: 'shadow' },
            formatter: (params) => {
                if (!params.length) return ''
                const d = params[0]
                const rVal = d.name
                const count = d.value
                const label = rVal == 10 ? '>10' : rVal == -5 ? '<-5' : rVal
                return `
                    <div style="font-weight:bold">${label}R</div>
                    <div>Trades: ${count}</div>
                `
            }
        },
        grid: {
            left: 40,
            right: 20,
            top: 20,
            bottom: 30,
            containLabel: true
        },
        xAxis: {
            type: 'category',
            data: chartData.map(d => d.r),
            name: 'R (Profit / Avg Loss)',
            nameLocation: 'middle',
            nameGap: 25,
            axisLabel: { 
                formatter: (val) => val == 10 ? '>10' : val == -5 ? '<-5' : val,
                color: '#ccc' 
            }
        },
        yAxis: {
            type: 'value',
            name: 'Frecuencia',
            nameLocation: 'middle',
            nameGap: 30,
            axisLabel: { color: '#ccc' },
            splitLine: {
                lineStyle: { type: 'dashed', opacity: 0.1 }
            }
        },
        series: [
            {
                name: 'Trades',
                type: 'bar',
                data: chartData.map(d => ({
                    value: d.count,
                    itemStyle: {
                        color: d.r >= 0 ? '#48BB78' : '#F56565'
                    }
                }))
            }
        ]
    }

    return { option: chartOption, avgLoss: avgL }
  }, [trades])

  if (!trades || trades.length === 0) return null

  return (
    <Card title={`Distribución de R-Multiples (1R = $${avgLoss.toFixed(2)})`}>
        <BaseEChart option={option} height="300px" />
        <Text fontSize="xs" color="gray.500" mt={2} textAlign="center">
            Muestra la distribución de resultados normalizada por la pérdida promedio (1R).
            Ayuda a visualizar la asimetría (skew) de la estrategia. 
            Si hay muchas barras a la derecha de 2R, la estrategia deja correr ganancias.
        </Text>
    </Card>
  )
}
