import React from 'react'
import ReactECharts from 'echarts-for-react'
import { Box } from '@chakra-ui/react'

export const EChartsHeatmap = ({ data }) => {
  // data is a 7x24 matrix: data[day][hour] = { profit, count, wins, losses }
  
  if (!data) return null

  const days = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']
  const hours = Array.from({ length: 24 }, (_, i) => `${i}:00`)

  // Convert matrix to ECharts data format: [yIndex, xIndex, value]
  const chartData = []
  let maxVal = 0
  let minVal = 0

  // Check if data is in the correct 7x24 format (array of arrays)
  // If not (e.g. flat array from old worker), return null or try to adapt?
  // Better to just return null to avoid crashing if data is stale
  if (!Array.isArray(data) || !Array.isArray(data[0])) return null

  data.forEach((dayRow, dayIndex) => {
    // Ensure dayRow is an array before iterating
    if (!Array.isArray(dayRow)) return

    dayRow.forEach((hourCell, hourIndex) => {
      // We map dayIndex to Y (rows) and hourIndex to X (cols)
      // ECharts Heatmap: [x, y, value]
      // We want to visualize Profit.
      const val = hourCell?.profit || 0
      chartData.push([hourIndex, dayIndex, val, hourCell || { profit: 0, count: 0, wins: 0, losses: 0 }]) // Store full cell data for tooltip
      
      if (val > maxVal) maxVal = val
      if (val < minVal) minVal = val
    })
  })

  // Normalize max/min for symmetric color scale around 0
  const absMax = Math.max(Math.abs(maxVal), Math.abs(minVal)) || 100 // Default to 100 to avoid 0 range
  
  const option = {
    tooltip: {
      position: 'top',
      backgroundColor: 'rgba(23, 25, 35, 0.95)',
      borderColor: '#4a5568',
      textStyle: {
        color: '#fff'
      },
      formatter: (params) => {
        const cell = params.data[3] // The full object passed above
        if (!cell || cell.count === 0) return 'Sin Trades'
        
        const winRate = ((cell.wins / cell.count) * 100).toFixed(1)
        const avgTrade = (cell.profit / cell.count).toFixed(2)
        const grossProfit = cell.grossProfit || 0
        const grossLoss = cell.grossLoss || 0
        const profitFactor = grossLoss !== 0 
            ? (Math.abs(grossProfit) / Math.abs(grossLoss)).toFixed(2) 
            : (grossProfit > 0 ? '∞' : '0.00')

        return `
          <div style="font-weight: bold; margin-bottom: 8px; border-bottom: 1px solid #4a5568; padding-bottom: 4px;">
            ${days[params.data[1]]} ${hours[params.data[0]]}
          </div>
          <div style="display: flex; justify-content: space-between; gap: 15px; margin-bottom: 4px;">
            <span style="color: #a0aec0">Profit Neto:</span> 
            <span style="font-weight: bold; color: ${cell.profit >= 0 ? '#48bb78' : '#f56565'}">
                $${cell.profit.toFixed(2)}
            </span>
          </div>
          <div style="display: flex; justify-content: space-between; gap: 15px; margin-bottom: 4px;">
            <span style="color: #a0aec0">Trades:</span> 
            <span>${cell.count} <span style="color: #718096; font-size: 0.9em">(W:${cell.wins} / L:${cell.losses})</span></span>
          </div>
          <div style="display: flex; justify-content: space-between; gap: 15px; margin-bottom: 4px;">
            <span style="color: #a0aec0">Win Rate:</span> 
            <span style="color: ${winRate >= 50 ? '#48bb78' : '#f56565'}">${winRate}%</span>
          </div>
          <div style="display: flex; justify-content: space-between; gap: 15px; margin-bottom: 4px;">
            <span style="color: #a0aec0">Avg Trade:</span> 
            <span style="color: ${avgTrade >= 0 ? '#48bb78' : '#f56565'}">$${avgTrade}</span>
          </div>
           <div style="display: flex; justify-content: space-between; gap: 15px;">
            <span style="color: #a0aec0">Profit Factor:</span> 
            <span style="color: ${profitFactor >= 1.5 ? '#48bb78' : profitFactor >= 1 ? '#ecc94b' : '#f56565'}">${profitFactor}</span>
          </div>
        `
      }
    },
    grid: {
      height: '80%',
      top: '5%',
      left: '10%',
      right: '5%'
    },
    xAxis: {
      type: 'category',
      data: hours,
      splitArea: {
        show: false
      },
      axisLabel: {
        color: 'gray'
      },
      axisLine: {
        lineStyle: {
            color: '#333'
        }
      }
    },
    yAxis: {
      type: 'category',
      data: days,
      splitArea: {
        show: false
      },
      axisLabel: {
        color: 'gray'
      },
      axisLine: {
        lineStyle: {
            color: '#333'
        }
      }
    },
    visualMap: {
      min: -absMax,
      max: absMax,
      calculable: true,
      orient: 'horizontal',
      left: 'center',
      bottom: '0%',
      inRange: {
        // Red (Loss) -> Dark Gray (Neutral) -> Green (Profit)
        // Adjusted neutral color to be visible on dark background
        color: ['#f56565', '#2d3748', '#48bb78'] 
      },
      textStyle: {
        color: 'gray'
      }
    },
    series: [
      {
        name: 'Performance Heatmap',
        type: 'heatmap',
        data: chartData,
        label: {
          show: true,
          fontSize: 11,
          formatter: (params) => {
            const cell = params.data[3]
            if (!cell || cell.count === 0) return ''
            const val = cell.profit
            const style = val >= 0 ? 'p' : 'n'
            return `{${style}|$${Math.round(val)}}`
          },
          rich: {
            p: {
              backgroundColor: 'rgba(72, 187, 120, 0.9)', // Green
              color: '#fff',
              padding: [2, 4],
              borderRadius: 3,
              fontSize: 10,
              fontWeight: 'bold'
            },
            n: {
              backgroundColor: 'rgba(245, 101, 101, 0.9)', // Red
              color: '#fff',
              padding: [2, 4],
              borderRadius: 3,
              fontSize: 10,
              fontWeight: 'bold'
            }
          }
        },
        itemStyle: {
          borderColor: '#4a5568', // Lighter border to define grid
          borderWidth: 1
        },
        emphasis: {
            itemStyle: {
                shadowBlur: 10,
                shadowColor: 'rgba(0, 0, 0, 0.5)',
                borderColor: '#fff',
                borderWidth: 2
            },
            label: {
                show: true
            }
        }
      }
    ]
  }

  return <ReactECharts option={option} style={{ height: '350px', width: '100%' }} />
}
