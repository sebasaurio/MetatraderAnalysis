import { useMemo } from 'react'
import Card from './ui/Card'
import { LineChart, Line, BarChart, Bar, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer } from 'recharts'
import { formatCurrency } from '../shared/config/format'
import { buildEquitySeries, buildDailyPnl, computeMaxDrawdown, buildUnderwater } from '../shared/utils/series'
import { Box, SimpleGrid, Stat, Heading, Text, Flex } from '@chakra-ui/react'
import CalendarHeatmap from './charts/CalendarHeatmap'

function useOverall(trades) {
  return useMemo(() => {
    const total = trades.length
    const wins = trades.filter(t => (t.netProfit || 0) > 0)
    const losses = trades.filter(t => (t.netProfit || 0) < 0)
    const sumWins = wins.reduce((a, b) => a + (b.netProfit || 0), 0)
    const sumLosses = losses.reduce((a, b) => a + (b.netProfit || 0), 0)
    const totalNet = trades.reduce((a, b) => a + (b.netProfit || 0), 0)
    const winRate = total ? wins.length / total : 0
    const avgWin = wins.length ? sumWins / wins.length : 0
    const avgLoss = losses.length ? sumLosses / losses.length : 0
    const profitFactor = losses.length ? sumWins / Math.abs(sumLosses) : Infinity
    const expectancy = total ? totalNet / total : 0
    const payoffRatio = (avgLoss && avgLoss !== 0) ? (avgWin / Math.abs(avgLoss)) : Infinity
    
    // SQN Calculation
    const pnls = trades.map(t => t.netProfit || 0)
    const mean = expectancy
    const variance = total > 1 ? pnls.reduce((acc, val) => acc + Math.pow(val - mean, 2), 0) / (total - 1) : 0
    const stdDev = Math.sqrt(variance)
    const sqn = (stdDev > 0 && total > 0) ? (mean / stdDev) * Math.sqrt(total) : 0

    const sumDuration = trades.reduce((acc, t) => {
      const dh = Number(t.durationHours || 0)
      if (Number.isFinite(dh) && dh > 0) return acc + dh
      const o = t.openTime, c = t.closeTime
      const calc = (o && c && o.getTime && c.getTime) ? Math.max(0, (c.getTime() - o.getTime()) / 3600000) : 0
      return acc + calc
    }, 0)
    const avgDurationHours = trades.length ? (sumDuration / trades.length) : 0
    const totalFees = trades.reduce((a, b) => a + Number(b.commission || 0) + Number(b.swap || 0), 0)
    return { total, totalNet, winRate, profitFactor, expectancy, payoffRatio, avgDurationHours, totalFees, sqn }
  }, [trades])
}


function RecentlyClosed({ trades }) {
  const last = useMemo(() => trades.slice().sort((a,b)=>new Date(b.closeTime||b.openTime||0)-new Date(a.closeTime||a.openTime||0)).slice(0,8), [trades])
  return (
    <Box>
      <Box display="grid" gap={2}>
        {last.map((t, idx) => (
          <Flex key={t.ticket || idx} justify="space-between" align="center" p={2} bg="gray.900" borderRadius="md">
            <Flex direction="column">
              <Text fontWeight="bold" fontSize="sm">{t.symbol}</Text>
              <Text color="gray.500" fontSize="xs">{t.side || t.type || ''}</Text>
            </Flex>
            <Text color={Number(t.netProfit||0) >= 0 ? 'green.400' : 'red.400'} fontWeight="medium">
              {Number(t.netProfit||0).toFixed(2)}
            </Text>
          </Flex>
        ))}
      </Box>
    </Box>
  )
}

export default function Overview({ trades }) {
  const overall = useOverall(trades)
  const equitySeries = useMemo(() => buildEquitySeries(trades), [trades])
  const daily = useMemo(() => buildDailyPnl(trades), [trades])
  const underwaterSeries = useMemo(() => buildUnderwater(trades), [trades])
  const maxDD = useMemo(() => computeMaxDrawdown(equitySeries), [equitySeries])

  const getSQNColor = (s) => {
    if (s < 1.6) return 'red.400'
    if (s < 2.0) return 'orange.400'
    if (s < 2.5) return 'yellow.400'
    if (s < 3.0) return 'green.400'
    if (s < 5.0) return 'green.300'
    return 'purple.400' // Holy Grail
  }

  return (
    <Box id="overview" mt={10}>
      <Heading size="md" mb={6} color="gray.200">Resumen de Portfolio</Heading>
      
      <SimpleGrid columns={{ base: 1, md: 2, lg: 4 }} gap={6} mb={10}>
        <Card title="PNL Realizado">
          <Stat.Root>
            <Stat.Label color="gray.400">PNL</Stat.Label>
            <Stat.ValueText color={overall.totalNet >= 0 ? 'green.400' : 'red.400'}>
              {formatCurrency(overall.totalNet)}
            </Stat.ValueText>
          </Stat.Root>
        </Card>
        <Card title="Win rate">
          <Stat.Root>
            <Stat.Label color="gray.400">Ganadores</Stat.Label>
            <Stat.ValueText>{(overall.winRate*100).toFixed(2)}%</Stat.ValueText>
          </Stat.Root>
        </Card>
        <Card title="Profit factor">
          <Stat.Root>
            <Stat.Label color="gray.400">PF</Stat.Label>
            <Stat.ValueText>{Number.isFinite(overall.profitFactor) ? overall.profitFactor.toFixed(2) : '∞'}</Stat.ValueText>
          </Stat.Root>
        </Card>
        <Card title="Expectancy">
          <Stat.Root>
            <Stat.Label color="gray.400">Por trade</Stat.Label>
            <Stat.ValueText color={overall.expectancy >= 0 ? 'green.400' : 'red.400'}>
              {formatCurrency(overall.expectancy)}
            </Stat.ValueText>
          </Stat.Root>
        </Card>
        
        {/* Row 2 */}
        <Card title="SQN Score">
          <Stat.Root>
            <Stat.Label color="gray.400">System Quality</Stat.Label>
            <Stat.ValueText color={getSQNColor(overall.sqn)}>
                {overall.sqn.toFixed(2)}
            </Stat.ValueText>
            <Stat.HelpText fontSize="xs" color="gray.500">
                {overall.sqn > 3 ? "Excelente" : overall.sqn > 2 ? "Bueno" : overall.sqn > 1.6 ? "Promedio" : "Pobre"}
            </Stat.HelpText>
          </Stat.Root>
        </Card>
        <Card title="Max Drawdown">
          <Stat.Root>
            <Stat.Label color="gray.400">Caída Máxima</Stat.Label>
            <Stat.ValueText color="red.400">
               {formatCurrency(-maxDD)}
            </Stat.ValueText>
          </Stat.Root>
        </Card>
        <Card title="Average RR">
          <Stat.Root>
            <Stat.Label color="gray.400">Payoff ratio</Stat.Label>
            <Stat.ValueText>{Number.isFinite(overall.payoffRatio) ? overall.payoffRatio.toFixed(2) : '∞'}</Stat.ValueText>
          </Stat.Root>
        </Card>
        <Card title="Duración media">
          <Stat.Root>
            <Stat.Label color="gray.400">Horas</Stat.Label>
            <Stat.ValueText>{(overall.avgDurationHours || 0).toFixed(2)}</Stat.ValueText>
          </Stat.Root>
        </Card>
      </SimpleGrid>

      <SimpleGrid columns={{ base: 1, lg: 3 }} gap={8} mb={10}>
        <Box gridColumn={{ lg: "span 2" }}>
            <Card title="Curva de Equity">
                <Box h="300px">
                    <ResponsiveContainer>
                    <AreaChart data={equitySeries} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                        <defs>
                            <linearGradient id="colorEquity" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#34d399" stopOpacity={0.3}/>
                                <stop offset="95%" stopColor="#34d399" stopOpacity={0}/>
                            </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                        <XAxis dataKey="time" tick={{ fontSize: 12, fill: '#9CA3AF' }} hide />
                        <YAxis tick={{ fontSize: 12, fill: '#9CA3AF' }} width={60} />
                        <Tooltip 
                        contentStyle={{ backgroundColor: '#1f2937', borderColor: '#374151', color: '#f3f4f6' }}
                        itemStyle={{ color: '#f3f4f6' }}
                        formatter={(val) => formatCurrency(val)}
                        />
                        <Area type="monotone" dataKey="equity" stroke="#34d399" fillOpacity={1} fill="url(#colorEquity)" strokeWidth={2} isAnimationActive={false} />
                    </AreaChart>
                    </ResponsiveContainer>
                </Box>
            </Card>
        </Box>
        <Box>
            <Card title="Recently Closed">
                <RecentlyClosed trades={trades} />
            </Card>
        </Box>
      </SimpleGrid>

      <SimpleGrid columns={{ base: 1, lg: 2 }} gap={8} mb={10}>
        <Card title="Drawdown (Underwater)">
            <Box h="250px">
                <ResponsiveContainer>
                    <AreaChart data={underwaterSeries} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                        <defs>
                            <linearGradient id="colorUnderwater" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#ef4444" stopOpacity={0.5}/>
                                <stop offset="95%" stopColor="#ef4444" stopOpacity={0}/>
                            </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#374151" opacity={0.5} />
                        <XAxis dataKey="time" tick={{ fontSize: 10, fill: '#9CA3AF' }} minTickGap={50} />
                        <YAxis tick={{ fontSize: 10, fill: '#9CA3AF' }} width={60} />
                        <Tooltip 
                            contentStyle={{ backgroundColor: '#1f2937', borderColor: '#374151', color: '#f3f4f6' }}
                            itemStyle={{ color: '#ef4444' }}
                            formatter={(val) => formatCurrency(val)}
                            labelStyle={{ color: '#9CA3AF' }}
                        />
                        <Area type="stepAfter" dataKey="drawdown" stroke="#ef4444" fill="url(#colorUnderwater)" strokeWidth={1} isAnimationActive={false} />
                    </AreaChart>
                </ResponsiveContainer>
            </Box>
        </Card>

        <Card title="Daily PNL Distribution">
          <Box h="250px">
            <ResponsiveContainer>
              <BarChart data={daily} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#9CA3AF' }} />
                <YAxis tick={{ fontSize: 12, fill: '#9CA3AF' }} width={60} />
                <Tooltip 
                   contentStyle={{ backgroundColor: '#1f2937', borderColor: '#374151', color: '#f3f4f6' }}
                   itemStyle={{ color: '#f3f4f6' }}
                   formatter={(val) => formatCurrency(val)}
                />
                <Bar dataKey="pnl" barSize={10} fill="#22c55e" />
              </BarChart>
            </ResponsiveContainer>
          </Box>
        </Card>
      </SimpleGrid>

      <Card title="Mapa de Calor (PnL Diario)">
        <CalendarHeatmap trades={trades} />
      </Card>
    </Box>
  )
}
