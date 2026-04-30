import React, { useMemo } from 'react'
import { BaseEChart } from './BaseEChart'
import { Box, Text } from '@chakra-ui/react'
import Card from '../ui/Card'

export default function EChartsStreakDistributionChart({ trades }) {
  const { option, winRate } = useMemo(() => {
    if (!trades || trades.length === 0) return { option: {}, winRate: 0 }

    // 1. Calculate Streaks (Logic copied from original)
    const winStreaks = {}
    const lossStreaks = {}
    
    const sorted = [...trades].sort((a, b) => {
      const ta = a.closeTime ? new Date(a.closeTime).getTime() : 0
      const tb = b.closeTime ? new Date(b.closeTime).getTime() : 0
      return ta - tb
    })
    
    let currentStreak = 0
    let type = 0 
    let wins = 0
    let total = 0

    sorted.forEach(t => {
        const pnl = t.netProfit || 0
        if (pnl === 0) return 

        total++
        if (pnl > 0) wins++

        if (pnl > 0) {
            if (type === 1) {
                currentStreak++
            } else {
                if (type === -1) {
                    lossStreaks[currentStreak] = (lossStreaks[currentStreak] || 0) + 1
                }
                type = 1
                currentStreak = 1
            }
        } else {
            if (type === -1) {
                currentStreak++
            } else {
                if (type === 1) {
                    winStreaks[currentStreak] = (winStreaks[currentStreak] || 0) + 1
                }
                type = -1
                currentStreak = 1
            }
        }
    })
    if (type === 1) winStreaks[currentStreak] = (winStreaks[currentStreak] || 0) + 1
    if (type === -1) lossStreaks[currentStreak] = (lossStreaks[currentStreak] || 0) + 1

    const calculatedWinRate = total > 0 ? wins / total : 0
    const lossRate = 1 - calculatedWinRate

    const maxWin = Math.max(0, ...Object.keys(winStreaks).map(Number))
    const maxLoss = Math.max(0, ...Object.keys(lossStreaks).map(Number))
    const maxStreak = Math.max(maxWin, maxLoss, 5) 

    const categories = []
    const seriesData = {
        actualWin: [],
        expWin: [],
        actualLoss: [],
        expLoss: []
    }
    
    for (let k = 1; k <= maxStreak; k++) {
        categories.push(k)
        const actualWin = winStreaks[k] || 0
        const actualLoss = lossStreaks[k] || 0
        
        const expWin = total * Math.pow(calculatedWinRate, k) * Math.pow(1 - calculatedWinRate, 2)
        const expLoss = total * Math.pow(lossRate, k) * Math.pow(1 - lossRate, 2)

        seriesData.actualWin.push(actualWin)
        seriesData.expWin.push(Math.round(expWin * 10) / 10)
        seriesData.actualLoss.push(actualLoss)
        seriesData.expLoss.push(Math.round(expLoss * 10) / 10)
    }

    const chartOption = {
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' }
      },
      legend: {
        data: ['Racha Ganadora (Real)', 'Racha Ganadora (Teórica)', 'Racha Perdedora (Real)', 'Racha Perdedora (Teórica)'],
        top: 0,
        textStyle: { color: '#ccc', fontSize: 10 },
        itemWidth: 15,
        itemHeight: 10
      },
      grid: {
        left: 40,
        right: 20,
        top: 40,
        bottom: 30,
        containLabel: true
      },
      xAxis: {
        type: 'category',
        data: categories,
        name: 'Longitud de Racha',
        nameLocation: 'middle',
        nameGap: 25,
        axisLabel: { color: '#ccc' }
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
            name: 'Racha Ganadora (Real)',
            type: 'bar',
            data: seriesData.actualWin,
            itemStyle: { color: '#48BB78' },
            barGap: 0
        },
        {
            name: 'Racha Ganadora (Teórica)',
            type: 'bar',
            data: seriesData.expWin,
            itemStyle: { color: '#2F855A', opacity: 0.5 },
            barGap: 0
        },
        {
            name: 'Racha Perdedora (Real)',
            type: 'bar',
            data: seriesData.actualLoss,
            itemStyle: { color: '#F56565' },
            barGap: 0
        },
        {
            name: 'Racha Perdedora (Teórica)',
            type: 'bar',
            data: seriesData.expLoss,
            itemStyle: { color: '#9B2C2C', opacity: 0.5 },
            barGap: 0
        }
      ]
    }

    return { option: chartOption, winRate: calculatedWinRate }
  }, [trades])

  if (!trades || trades.length === 0) return null

  return (
    <Card title="Distribución de Rachas (Real vs Teórico)">
      <BaseEChart option={option} height="300px" />
      <Text fontSize="xs" color="gray.500" mt={2} textAlign="center">
        Compara la frecuencia de rachas reales con lo esperado estadísticamente (Teórico). 
        Si las barras "Reales" superan significativamente a las "Teóricas" en rachas largas, indica dependencia (clusters) en los resultados.
      </Text>
    </Card>
  )
}
