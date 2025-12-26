import React, { useMemo } from 'react'
import { Box, Text } from '@chakra-ui/react'
import { BaseEChart } from './BaseEChart'
import { formatCurrency } from '../../shared/config/format'

export default function EChartsExpectancyMatrix({ currentWinRate, currentRR }) {
  const { option, currentStats } = useMemo(() => {
    const winRates = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9]
    const rrs = [0.5, 1, 1.5, 2, 2.5, 3, 3.5]
    
    // Y-Axis: Win Rates (0.1 to 0.9)
    // X-Axis: R:R (0.5 to 3.5)
    
    const data = []
    
    winRates.forEach((wr, yIndex) => {
        rrs.forEach((rr, xIndex) => {
            // Exp = (Win% * Reward) - (Loss% * Risk)
            // Assuming Risk = 1
            const exp = (wr * rr) - ((1 - wr) * 1)
            data.push([xIndex, yIndex, exp.toFixed(2)])
        })
    })

    // Find closest cell for current stats
    let markPointData = []
    if (currentWinRate != null && currentRR != null) {
        // Find closest WR index
        let closestWrIndex = 0
        let minWrDiff = Infinity
        winRates.forEach((wr, i) => {
            const diff = Math.abs(wr - currentWinRate)
            if (diff < minWrDiff) {
                minWrDiff = diff
                closestWrIndex = i
            }
        })

        // Find closest RR index
        let closestRrIndex = 0
        let minRrDiff = Infinity
        rrs.forEach((rr, i) => {
            const diff = Math.abs(rr - currentRR)
            if (diff < minRrDiff) {
                minRrDiff = diff
                closestRrIndex = i
            }
        })

        markPointData.push({
            coord: [closestRrIndex, closestWrIndex],
            value: 'TÚ',
            itemStyle: { color: '#fff', borderColor: '#000', borderWidth: 1 }
        })
    }

    const option = {
        tooltip: {
            position: 'top',
            formatter: (params) => {
                const rr = rrs[params.value[0]]
                const wr = winRates[params.value[1]]
                const exp = params.value[2]
                return `
                    <div style="font-weight:bold">Esperanza: ${exp}R</div>
                    <div>Win Rate: ${(wr * 100).toFixed(0)}%</div>
                    <div>R:R: ${rr}:1</div>
                `
            }
        },
        grid: {
            height: '70%',
            top: '10%',
            left: '15%',
            right: '5%'
        },
        xAxis: {
            type: 'category',
            data: rrs.map(r => r.toString()),
            name: 'Riesgo : Beneficio',
            nameLocation: 'middle',
            nameGap: 30,
            splitArea: { show: true },
            axisLabel: { color: '#ccc' }
        },
        yAxis: {
            type: 'category',
            data: winRates.map(w => (w * 100).toFixed(0) + '%'),
            name: 'Win Rate',
            nameLocation: 'middle',
            nameGap: 50,
            splitArea: { show: true },
            axisLabel: { color: '#ccc' }
        },
        visualMap: {
            min: -1,
            max: 2,
            calculable: true,
            orient: 'horizontal',
            left: 'center',
            bottom: '0%',
            inRange: {
                color: ['#f56565', '#fbd38d', '#9ae6b4', '#48bb78']
            },
            textStyle: { color: '#ccc' }
        },
        series: [{
            name: 'Esperanza',
            type: 'heatmap',
            data: data,
            label: {
                show: true,
                color: '#000',
                formatter: (p) => p.value[2]
            },
            itemStyle: {
                borderColor: '#fff',
                borderWidth: 1
            },
            markPoint: {
                data: markPointData,
                symbol: 'pin',
                symbolSize: 40,
                label: { color: '#000', fontWeight: 'bold' }
            }
        }]
    }

    return { option }
  }, [currentWinRate, currentRR])

  return (
    <Box p={4} bg="var(--panel)" borderRadius="lg" border="1px solid" borderColor="var(--border)">
      <Text fontSize="md" fontWeight="bold" mb={4} textAlign="center">Matriz de Esperanza Matemática</Text>
      <BaseEChart option={option} height="400px" />
      
      {currentWinRate != null && currentRR != null && (
        <Text fontSize="xs" color="gray.500" mt={2} textAlign="center">
            Tu sistema actual (marcado) tiene un Win Rate de {(currentWinRate * 100).toFixed(1)}% y un R:R de {currentRR.toFixed(2)}.
        </Text>
      )}
    </Box>
  )
}
