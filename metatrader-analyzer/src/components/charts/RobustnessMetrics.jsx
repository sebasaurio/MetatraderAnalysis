import React, { useMemo } from 'react'
import { SimpleGrid, Box, Text, VStack, HStack, Tooltip, Icon } from '@chakra-ui/react'
import { formatCurrency } from '../../shared/config/format'
import { FaInfoCircle } from 'react-icons/fa'

export default function RobustnessMetrics({ trades }) {
  const metrics = useMemo(() => {
    if (!trades || trades.length === 0) return null

    // 1. Basic PnL & Drawdown for Recovery Factor
    let peak = -Infinity
    let currentEquity = 0
    let maxDd = 0
    let totalNet = 0
    
    // Sort chronologically
    const sorted = [...trades].sort((a, b) => (a.closeTime || 0) - (b.closeTime || 0))
    
    // Daily Returns for Sharpe/Sortino
    const dailyReturns = {}
    
    for (const t of sorted) {
        const pnl = t.netProfit || 0
        totalNet += pnl
        currentEquity += pnl
        
        if (currentEquity > peak) peak = currentEquity
        const dd = peak - currentEquity
        if (dd > maxDd) maxDd = dd
        
        // Daily aggregation
        if (t.closeTime) {
            const dateStr = new Date(t.closeTime).toISOString().split('T')[0]
            dailyReturns[dateStr] = (dailyReturns[dateStr] || 0) + pnl
        }
    }

    const recoveryFactor = maxDd > 0 ? totalNet / maxDd : totalNet > 0 ? 100 : 0
    
    // 2. Sharpe & Sortino (Daily based)
    const days = Object.values(dailyReturns)
    const avgDailyReturn = days.reduce((a, b) => a + b, 0) / days.length
    const stdDevDaily = Math.sqrt(days.reduce((a, b) => a + Math.pow(b - avgDailyReturn, 2), 0) / days.length)
    
    // Annualized (Crypto 365, Forex 260. Let's assume 252 for standard trading)
    const sharpe = stdDevDaily > 0 ? (avgDailyReturn / stdDevDaily) * Math.sqrt(252) : 0
    
    const downsideReturns = days.filter(d => d < 0)
    const downsideStdDev = Math.sqrt(downsideReturns.reduce((a, b) => a + Math.pow(b, 2), 0) / days.length) // Sortino uses 0 as target
    const sortino = downsideStdDev > 0 ? (avgDailyReturn / downsideStdDev) * Math.sqrt(252) : 0

    // 3. K-Ratio (Slope / StdError)
    // Linear regression of equity curve
    // y = mx + c
    // We want the t-statistic of the slope
    // Simplified: Just use Sharpe as a proxy for now, or calculate full regression if needed.
    // Let's stick to Sharpe/Sortino/Recovery which are standard.
    
    // 4. AHPR (Average Holding Period Return) - Geometric Mean
    // Requires initial balance. If unknown, we can't calculate %.
    // We'll skip AHPR for now.

    return {
        recoveryFactor,
        sharpe,
        sortino,
        maxDd,
        totalNet,
        profitFactor: Math.abs(sorted.filter(t => t.netProfit < 0).reduce((a, b) => a + b.netProfit, 0)) > 0 
            ? sorted.filter(t => t.netProfit > 0).reduce((a, b) => a + b.netProfit, 0) / Math.abs(sorted.filter(t => t.netProfit < 0).reduce((a, b) => a + b.netProfit, 0)) 
            : 100
    }
  }, [trades])

  if (!metrics) return null

  const MetricCard = ({ label, value, subValue, tooltip, color }) => (
      <Box
          p={4}
          bg="blackAlpha.400"
          borderRadius="xl"
          border="1px solid"
          borderColor="gray.700"
          transition="all 0.2s"
          _hover={{ borderColor: 'purple.500', transform: 'translateY(-2px)' }}
      >
          <HStack justify="space-between" mb={3}>
              <Text fontSize="xs" color="gray.400" fontWeight="medium">{label}</Text>
              <Tooltip.Root>
                  <Tooltip.Trigger asChild>
                    <span><Icon as={FaInfoCircle} color="gray.500" boxSize={3} cursor="help" /></span>
                  </Tooltip.Trigger>
                  <Tooltip.Positioner>
                      <Tooltip.Content bg="gray.700" color="white" px={3} py={2} borderRadius="md" fontSize="xs" maxW="250px">
                        <Tooltip.Arrow />
                        {tooltip}
                      </Tooltip.Content>
                  </Tooltip.Positioner>
              </Tooltip.Root>
          </HStack>
          <Text fontSize="2xl" fontWeight="bold" color={color || 'white'} mb={1}>{value}</Text>
          {subValue && <Text fontSize="xs" color="gray.500">{subValue}</Text>}
      </Box>
  )

  return (
    <Box p={5} bg="var(--panel)" borderRadius="xl" border="1px solid" borderColor="var(--border)">
       <Text fontSize="lg" fontWeight="bold" mb={4} color="white">Métricas de Robustez</Text>
       <SimpleGrid columns={{ base: 2, lg: 4 }} gap={4}>
           <MetricCard 
               label="Recovery Factor" 
               value={metrics.recoveryFactor.toFixed(2)} 
               subValue={`Net / MaxDD`}
               tooltip="Net Profit dividido por el Máximo Drawdown. Indica qué tan rápido te recuperas de las pérdidas. > 3 es excelente."
               color={metrics.recoveryFactor > 6 ? 'green.300' : metrics.recoveryFactor > 3 ? 'green.100' : 'yellow.300'}
           />
           <MetricCard 
               label="Sharpe Ratio (Anual)" 
               value={metrics.sharpe.toFixed(2)} 
               subValue="Ajustado al Riesgo"
               tooltip="Retorno excedente por unidad de riesgo (volatilidad). > 1.5 es bueno, > 2 es excelente."
               color={metrics.sharpe > 2 ? 'green.300' : metrics.sharpe > 1 ? 'white' : 'red.300'}
           />
           <MetricCard 
               label="Sortino Ratio" 
               value={metrics.sortino.toFixed(2)} 
               subValue="Solo Volatilidad Mala"
               tooltip="Similar al Sharpe pero solo penaliza la volatilidad negativa (pérdidas). Más relevante para traders."
               color={metrics.sortino > 2 ? 'green.300' : 'white'}
           />
           <MetricCard 
               label="Profit Factor" 
               value={metrics.profitFactor.toFixed(2)} 
               subValue="Gross Win / Gross Loss"
               tooltip="Relación entre ganancias brutas y pérdidas brutas. > 1.5 es sostenible."
               color={metrics.profitFactor > 2 ? 'green.300' : metrics.profitFactor > 1.3 ? 'white' : 'red.300'}
           />
       </SimpleGrid>
    </Box>
  )
}
