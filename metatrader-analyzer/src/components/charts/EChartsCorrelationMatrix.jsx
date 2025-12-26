import React, { useMemo } from 'react'
import { Box, Text } from '@chakra-ui/react'
import { BaseEChart } from './BaseEChart'

export default function EChartsCorrelationMatrix({ trades, selectedStrategies }) {
  const { option, matrixSize } = useMemo(() => {
    if (!trades || trades.length === 0 || !selectedStrategies || selectedStrategies.length < 2) {
        return { option: null, matrixSize: 0 }
    }

    // 1. Organize data: Daily returns per strategy
    // We need to align them by time (e.g. Day)
    const strategyReturns = {}
    const dates = new Set()

    selectedStrategies.forEach(strat => {
        strategyReturns[strat] = {}
    })

    trades.forEach(t => {
        if (!selectedStrategies.includes(t.strategy)) return
        const date = new Date(t.closeTime).toISOString().split('T')[0]
        dates.add(date)
        
        if (!strategyReturns[t.strategy][date]) strategyReturns[t.strategy][date] = 0
        strategyReturns[t.strategy][date] += (t.netProfit || 0)
    })

    const sortedDates = Array.from(dates).sort()
    
    // 2. Build vectors for each strategy aligned by date
    const vectors = {}
    selectedStrategies.forEach(strat => {
        vectors[strat] = sortedDates.map(d => strategyReturns[strat][d] || 0)
    })

    // 3. Calculate Correlation Matrix
    // Pearson Correlation
    const calcCorrelation = (vecA, vecB) => {
        const n = vecA.length
        if (n === 0) return 0
        
        const meanA = vecA.reduce((a,b) => a+b, 0) / n
        const meanB = vecB.reduce((a,b) => a+b, 0) / n
        
        let num = 0
        let denA = 0
        let denB = 0
        
        for(let i=0; i<n; i++) {
            const diffA = vecA[i] - meanA
            const diffB = vecB[i] - meanB
            num += diffA * diffB
            denA += diffA * diffA
            denB += diffB * diffB
        }
        
        if (denA === 0 || denB === 0) return 0 // Constant return (variance 0) -> correlation undefined (or 0)
        
        return num / (Math.sqrt(denA) * Math.sqrt(denB))
    }

    const data = []
    
    selectedStrategies.forEach((stratA, i) => {
        selectedStrategies.forEach((stratB, j) => {
            const corr = calcCorrelation(vectors[stratA], vectors[stratB])
            data.push([j, i, corr.toFixed(2)]) // x, y, value
        })
    })

    const option = {
        tooltip: {
            position: 'top',
            formatter: (params) => {
                const s1 = selectedStrategies[params.value[1]] // Y
                const s2 = selectedStrategies[params.value[0]] // X
                return `
                    <div style="font-weight:bold">${s1} vs ${s2}</div>
                    <div>Correlación: ${params.value[2]}</div>
                `
            }
        },
        grid: {
            height: '80%',
            top: '10%',
            right: '10%'
        },
        xAxis: {
            type: 'category',
            data: selectedStrategies,
            splitArea: { show: true },
            axisLabel: { 
                interval: 0, 
                rotate: 45,
                color: '#ccc',
                fontSize: 10
            }
        },
        yAxis: {
            type: 'category',
            data: selectedStrategies,
            splitArea: { show: true },
            axisLabel: { 
                interval: 0,
                color: '#ccc',
                fontSize: 10
            }
        },
        visualMap: {
            min: -1,
            max: 1,
            calculable: true,
            orient: 'vertical',
            right: '0%',
            top: 'center',
            inRange: {
                color: ['#3182ce', '#edf2f7', '#e53e3e'] // Blue (Negative), White (Zero), Red (Positive)
            },
            textStyle: { color: '#ccc' }
        },
        series: [{
            name: 'Correlación',
            type: 'heatmap',
            data: data,
            label: {
                show: true,
                color: '#000',
                fontSize: 10
            },
            itemStyle: {
                borderColor: '#fff',
                borderWidth: 1
            }
        }]
    }

    return { option, matrixSize: selectedStrategies.length }
  }, [trades, selectedStrategies])

  if (!option) return <Text color="gray.500">Selecciona al menos 2 estrategias para ver correlación.</Text>

  // Dynamic height based on matrix size
  const height = Math.max(300, matrixSize * 50) + 'px'

  return (
    <Box width="100%">
        <BaseEChart option={option} height={height} />
    </Box>
  )
}
