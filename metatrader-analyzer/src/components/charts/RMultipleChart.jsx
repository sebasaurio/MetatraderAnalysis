import React, { useMemo } from 'react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, ReferenceLine } from 'recharts'
import { Box, Text } from '@chakra-ui/react'
import Card from '../ui/Card'

export default function RMultipleChart({ trades }) {
    const { data, avgLoss } = useMemo(() => {
        if (!trades || trades.length === 0) return { data: [], avgLoss: 0 }

        // Calculate Average Loss (Absolute) to use as 1R
        const losses = trades.filter(t => (t.netProfit || 0) < 0)
        const avgL = losses.length > 0 
            ? Math.abs(losses.reduce((acc, t) => acc + (t.netProfit || 0), 0) / losses.length)
            : 0

        if (avgL === 0) return { data: [], avgLoss: 0 }

        // Bucket trades by R-Multiple
        const buckets = {}
        
        trades.forEach(t => {
            const pnl = t.netProfit || 0
            // If pnl is 0, it's 0R
            const r = pnl / avgL
            
            // Round to nearest 0.5R
            // e.g. 1.2 -> 1.0, 1.3 -> 1.5
            let bucket = Math.round(r * 2) / 2
            
            // Clamp for better visualization if outliers exist
            // But let's allow some range. If > 10R, group them? 
            // Let's clamp at +/- 10R for the chart X-axis, but maybe label them >10
            if (bucket > 10) bucket = 10
            if (bucket < -5) bucket = -5
            
            buckets[bucket] = (buckets[bucket] || 0) + 1
        })

        const chartData = Object.keys(buckets).map(k => ({
            r: Number(k),
            count: buckets[k]
        })).sort((a, b) => a.r - b.r)

        return { data: chartData, avgLoss: avgL }
    }, [trades])

    if (!data || data.length === 0) return null

    return (
        <Card title={`Distribución de R-Multiples (1R = $${avgLoss.toFixed(2)})`}>
             <Box h="300px" w="100%">
                <ResponsiveContainer>
                    <BarChart data={data} margin={{ top: 20, right: 30, left: 0, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                        <XAxis 
                            dataKey="r" 
                            label={{ value: 'R (Profit / Avg Loss)', position: 'bottom', offset: 0 }} 
                            tickFormatter={(val) => val === 10 ? '>10' : val === -5 ? '<-5' : val}
                        />
                        <YAxis label={{ value: 'Frecuencia', angle: -90, position: 'insideLeft' }} />
                        <Tooltip 
                            cursor={{ fill: 'rgba(255,255,255,0.05)' }}
                            contentStyle={{ backgroundColor: '#1A202C', border: '1px solid #4A5568', color: '#fff' }}
                            formatter={(value) => [value, 'Trades']}
                            labelFormatter={(label) => `${label}R`}
                        />
                        <ReferenceLine x={0} stroke="#666" />
                        <Bar dataKey="count" name="Trades">
                            {data.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={entry.r >= 0 ? '#48BB78' : '#F56565'} />
                            ))}
                        </Bar>
                    </BarChart>
                </ResponsiveContainer>
             </Box>
             <Text fontSize="xs" color="gray.500" mt={2} textAlign="center">
                Muestra la distribución de resultados normalizada por la pérdida promedio (1R).
                Ayuda a visualizar la asimetría (skew) de la estrategia. 
                Si hay muchas barras a la derecha de 2R, la estrategia deja correr ganancias.
             </Text>
        </Card>
    )
}
