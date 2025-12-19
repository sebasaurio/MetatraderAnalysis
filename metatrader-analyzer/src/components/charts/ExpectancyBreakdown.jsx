import React, { useMemo } from 'react'
import { SimpleGrid, Box, Text, VStack, HStack, Badge } from '@chakra-ui/react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, CartesianGrid, ReferenceLine } from 'recharts'
import Card from '../ui/Card'
import { formatCurrency } from '../../shared/config/format'

export default function ExpectancyBreakdown({ trades }) {
    const stats = useMemo(() => {
        if (!trades || !trades.length) return null

        // --- Long vs Short ---
        const longs = trades.filter(t => t.side === 'buy' || t.type === 'buy' || t.operationType === 'buy')
        const shorts = trades.filter(t => t.side === 'sell' || t.type === 'sell' || t.operationType === 'sell')

        const calc = (subset) => {
            if (!subset.length) return { count: 0, expectancy: 0, winRate: 0, net: 0 }
            const net = subset.reduce((a, b) => a + (b.netProfit || 0), 0)
            const wins = subset.filter(t => (t.netProfit || 0) > 0).length
            return {
                count: subset.length,
                expectancy: net / subset.length,
                winRate: (wins / subset.length) * 100,
                net
            }
        }

        const longStats = calc(longs)
        const shortStats = calc(shorts)

        // --- Day of Week ---
        const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
        const dayBuckets = {}
        
        trades.forEach(t => {
            if (!t.openTime) return
            const day = days[t.openTime.getDay()]
            if (!dayBuckets[day]) dayBuckets[day] = { count: 0, net: 0, wins: 0 }
            
            dayBuckets[day].count++
            dayBuckets[day].net += (t.netProfit || 0)
            if ((t.netProfit || 0) > 0) dayBuckets[day].wins++
        })

        const dayData = days.map(d => {
            const b = dayBuckets[d]
            if (!b) return null
            return {
                day: d,
                expectancy: b.net / b.count,
                count: b.count,
                winRate: (b.wins / b.count) * 100
            }
        }).filter(Boolean)

        return { longStats, shortStats, dayData }
    }, [trades])

    if (!stats) return null

    return (
        <SimpleGrid columns={{ base: 1, lg: 2 }} spacing={12}>
            {/* Long vs Short Card */}
            <Card title="Long vs Short">
                <VStack spacing={4} align="stretch">
                    <HStack justify="space-between" p={3} bg="rgba(0,0,0,0.2)" borderRadius="md" borderLeft="4px solid" borderLeftColor="green.400">
                        <Box>
                            <Text fontWeight="bold" color="green.300">Compras (Long)</Text>
                            <Text fontSize="xs" color="gray.400">{stats.longStats.count} trades</Text>
                        </Box>
                        <Box textAlign="right">
                            <Text fontWeight="bold" fontSize="lg" color={stats.longStats.expectancy >= 0 ? 'white' : 'red.300'}>
                                {formatCurrency(stats.longStats.expectancy)}
                            </Text>
                            <Text fontSize="xs" color="gray.400">Win Rate: {stats.longStats.winRate.toFixed(1)}%</Text>
                        </Box>
                    </HStack>

                    <HStack justify="space-between" p={3} bg="rgba(0,0,0,0.2)" borderRadius="md" borderLeft="4px solid" borderLeftColor="red.400">
                        <Box>
                            <Text fontWeight="bold" color="red.300">Ventas (Short)</Text>
                            <Text fontSize="xs" color="gray.400">{stats.shortStats.count} trades</Text>
                        </Box>
                        <Box textAlign="right">
                            <Text fontWeight="bold" fontSize="lg" color={stats.shortStats.expectancy >= 0 ? 'white' : 'red.300'}>
                                {formatCurrency(stats.shortStats.expectancy)}
                            </Text>
                            <Text fontSize="xs" color="gray.400">Win Rate: {stats.shortStats.winRate.toFixed(1)}%</Text>
                        </Box>
                    </HStack>
                    
                    <Text fontSize="xs" color="gray.500" mt={2}>
                        Identifica si tu sistema tiene un sesgo direccional. Una gran discrepancia sugiere sobreajuste o condiciones de mercado específicas.
                    </Text>
                </VStack>
            </Card>

            {/* Day of Week Card */}
            <Card title="Esperanza por Día">
                <Box h="200px" w="100%">
                    <ResponsiveContainer>
                        <BarChart data={stats.dayData} layout="vertical" margin={{ top: 5, right: 30, left: 40, bottom: 5 }}>
                            <CartesianGrid strokeDasharray="3 3" horizontal={false} opacity={0.2} />
                            <XAxis type="number" hide />
                            <YAxis dataKey="day" type="category" width={80} tick={{ fill: '#A0AEC0', fontSize: 12 }} />
                            <Tooltip 
                                cursor={{ fill: 'rgba(255,255,255,0.05)' }}
                                contentStyle={{ backgroundColor: '#1A202C', border: 'none' }}
                                formatter={(val) => formatCurrency(val)}
                            />
                            <ReferenceLine x={0} stroke="#666" />
                            <Bar dataKey="expectancy" name="Esperanza" radius={[0, 4, 4, 0]}>
                                {stats.dayData.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={entry.expectancy >= 0 ? '#48BB78' : '#F56565'} />
                                ))}
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                </Box>
            </Card>
        </SimpleGrid>
    )
}
