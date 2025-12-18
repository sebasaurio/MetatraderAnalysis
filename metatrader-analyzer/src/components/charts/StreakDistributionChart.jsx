import React, { useMemo } from 'react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import { Box, Text, Flex } from '@chakra-ui/react'
import Card from '../ui/Card'

export default function StreakDistributionChart({ trades }) {
  const { data, winRate } = useMemo(() => {
    if (!trades || trades.length === 0) return { data: [], winRate: 0 }

    // 1. Calculate Streaks
    const winStreaks = {}
    const lossStreaks = {}
    
    // Sort by time
    const sorted = [...trades].sort((a, b) => (a.closeTime?.getTime() || 0) - (b.closeTime?.getTime() || 0))
    
    let currentStreak = 0
    let type = 0 // 1 for win, -1 for loss
    let wins = 0
    let total = 0

    sorted.forEach(t => {
        const pnl = t.netProfit || 0
        if (pnl === 0) return // Ignore break-even? or treat as... ? let's ignore

        total++
        if (pnl > 0) wins++

        if (pnl > 0) {
            if (type === 1) {
                currentStreak++
            } else {
                // End of loss streak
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
                // End of win streak
                if (type === 1) {
                    winStreaks[currentStreak] = (winStreaks[currentStreak] || 0) + 1
                }
                type = -1
                currentStreak = 1
            }
        }
    })
    // Push last streak
    if (type === 1) winStreaks[currentStreak] = (winStreaks[currentStreak] || 0) + 1
    if (type === -1) lossStreaks[currentStreak] = (lossStreaks[currentStreak] || 0) + 1

    const calculatedWinRate = total > 0 ? wins / total : 0
    const lossRate = 1 - calculatedWinRate

    // 2. Prepare Chart Data
    // Find max streak to define x-axis
    const maxWin = Math.max(0, ...Object.keys(winStreaks).map(Number))
    const maxLoss = Math.max(0, ...Object.keys(lossStreaks).map(Number))
    const maxStreak = Math.max(maxWin, maxLoss, 5) // Min 5

    const chartData = []
    
    // Theoretical Approximation: E(k) = TotalStreaks * (p^k * (1-p)) roughly?
    // Better: Expected number of runs of length k in n trials is approx n * p^k * (1-p)^2
    // Let's use that.
    
    for (let k = 1; k <= maxStreak; k++) {
        const actualWin = winStreaks[k] || 0
        const actualLoss = lossStreaks[k] || 0
        
        // Theoretical
        // Expected Win Runs of length k
        const expWin = total * Math.pow(calculatedWinRate, k) * Math.pow(1 - calculatedWinRate, 2)
        // Expected Loss Runs of length k
        const expLoss = total * Math.pow(lossRate, k) * Math.pow(1 - lossRate, 2)

        chartData.push({
            streak: k,
            actualWin,
            actualLoss,
            expWin: Math.round(expWin * 10) / 10, // Round to 1 decimal
            expLoss: Math.round(expLoss * 10) / 10
        })
    }

    return { data: chartData, winRate: calculatedWinRate }
  }, [trades])

  if (!trades || trades.length === 0) return null

  return (
    <Card title="Distribución de Rachas (Real vs Teórico)">
      <Box h="300px" w="100%">
        <ResponsiveContainer>
            <BarChart data={data} margin={{ top: 20, right: 30, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis dataKey="streak" label={{ value: 'Longitud de Racha', position: 'bottom', offset: 0 }} />
                <YAxis label={{ value: 'Frecuencia', angle: -90, position: 'insideLeft' }} />
                <Tooltip 
                    cursor={{ fill: 'rgba(255,255,255,0.05)' }}
                    contentStyle={{ backgroundColor: '#1A202C', border: '1px solid #4A5568', color: '#fff' }}
                />
                <Legend verticalAlign="top" height={36}/>
                <Bar dataKey="actualWin" name="Racha Ganadora (Real)" fill="#48BB78" barSize={20} />
                <Bar dataKey="expWin" name="Racha Ganadora (Teórica)" fill="#2F855A" opacity={0.5} barSize={20} />
                <Bar dataKey="actualLoss" name="Racha Perdedora (Real)" fill="#F56565" barSize={20} />
                <Bar dataKey="expLoss" name="Racha Perdedora (Teórica)" fill="#9B2C2C" opacity={0.5} barSize={20} />
            </BarChart>
        </ResponsiveContainer>
      </Box>
      <Text fontSize="xs" color="gray.500" mt={2} textAlign="center">
        Compara la frecuencia de rachas reales con lo esperado estadísticamente (Teórico). 
        Si las barras "Reales" superan significativamente a las "Teóricas" en rachas largas, indica dependencia (clusters) en los resultados.
      </Text>
    </Card>
  )
}
