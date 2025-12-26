import React, { useState, useEffect, useMemo } from 'react'
import { 
  Drawer, VStack, Button, Box, Text, Slider, SimpleGrid, Badge
} from '@chakra-ui/react'
import { FiX, FiAlertTriangle, FiTarget, FiTrendingUp } from 'react-icons/fi'
import { BaseEChart } from '../../components/charts/BaseEChart'
import { formatCurrency } from '../../shared/config/format'

export default function RiskSimulator({ isOpen, onClose, profile }) {
  const [winRate, setWinRate] = useState(50)
  const [riskReward, setRiskReward] = useState(2)
  const [tradesCount] = useState(100) // Increased to 100
  const [riskPerTradePct, setRiskPerTradePct] = useState(1) // Mutable state
  const [lossLimitPct, setLossLimitPct] = useState(10) // Drawdown limit for Ruin
  
  const [simulations, setSimulations] = useState([])
  const [ruinProb, setRuinProb] = useState(0)
  const [medianReturn, setMedianReturn] = useState(0)

  const initialBalance = profile ? Number(profile.balance) : 10000

  // Derived Metrics
  const kellyPct = useMemo(() => {
    const W = winRate / 100
    const R = riskReward
    // Kelly = W - (1-W)/R
    return (W - ((1 - W) / R)) * 100
  }, [winRate, riskReward])

  const expectancy = useMemo(() => {
     // Expectancy in R units = (WinRate * Reward) - (LossRate * Risk)
     // Risk is 1R. Reward is riskReward * R.
     return (winRate/100 * riskReward) - ((1 - winRate/100) * 1)
  }, [winRate, riskReward])

  const runSimulation = () => {
    // 1. Run rigorous stats (1000 sims) for Risk of Ruin
    let ruins = 0
    let finalBalances = []

    for(let s=0; s<1000; s++) {
        let balance = initialBalance
        let peak = initialBalance
        let busted = false

        for(let i=0; i<tradesCount; i++) {
            const isWin = Math.random() * 100 < winRate
            const riskAmount = balance * (riskPerTradePct / 100)
            
            if (isWin) balance += riskAmount * riskReward
            else balance -= riskAmount

            if (balance > peak) peak = balance
            const ddPct = ((peak - balance) / peak) * 100
            
            if (ddPct >= lossLimitPct) {
                busted = true
                break
            }
        }
        if (busted) ruins++
        if (!busted) finalBalances.push(balance)
    }

    setRuinProb((ruins / 1000) * 100)
    finalBalances.sort((a,b) => a-b)
    setMedianReturn(finalBalances.length > 0 ? ((finalBalances[Math.floor(finalBalances.length/2)] - initialBalance)/initialBalance)*100 : -100)

    // 2. Generate 10 random equity curves for Viz
    const newSims = []
    for(let s=0; s<10; s++) {
      let balance = initialBalance
      const data = [{ i: 0, balance }]
      let busted = false
      let peak = initialBalance
      
      for(let i=1; i<=tradesCount; i++) {
        if (busted) {
            data.push({ i, balance })
            continue
        }

        const isWin = Math.random() * 100 < winRate
        const riskAmount = balance * (riskPerTradePct / 100)
        
        if (isWin) {
          balance += riskAmount * riskReward
        } else {
          balance -= riskAmount
        }

        if (balance > peak) peak = balance
        const ddPct = ((peak - balance) / peak) * 100
        if (ddPct >= lossLimitPct) busted = true

        data.push({ i, balance, busted })
      }
      newSims.push(data)
    }
    setSimulations(newSims)
  }

  // Auto-run when profile opens or params change (debounced slightly via useEffect)
  useEffect(() => {
    if(isOpen && profile) {
        setRiskPerTradePct(profile ? Number(profile.riskPct) : 1)
        runSimulation()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, profile, winRate, riskReward, riskPerTradePct, lossLimitPct])

  if (!profile) return null

  return (
    <Drawer.Root open={isOpen} onOpenChange={(details) => !details.open && onClose()} size="xl" placement="right">
      <Drawer.Backdrop />
      <Drawer.Positioner>
        <Drawer.Content bg="gray.900" color="white">
            <Drawer.CloseTrigger />
            <Drawer.Header borderBottom="1px solid" borderColor="whiteAlpha.200">
              <Drawer.Title display="flex" alignItems="center" gap={2}>
                  <FiTrendingUp /> Simulador de Riesgo Avanzado: {profile.name}
              </Drawer.Title>
            </Drawer.Header>

            <Drawer.Body>
              <SimpleGrid columns={{base: 1, md: 2}} spacing={8} mb={6}>
                  {/* Controls */}
                  <VStack spacing={6} align="stretch" p={4} bg="whiteAlpha.50" borderRadius="lg">
                      <Box>
                        <Text mb={2} display="flex" justifyContent="space-between">
                            <span>Tasa de Acierto (Win Rate)</span>
                            <Badge colorScheme={winRate > 50 ? "green" : "orange"}>{winRate}%</Badge>
                        </Text>
                        <Slider.Root value={[winRate]} min={10} max={90} step={1} onValueChange={(val) => setWinRate(val.value[0])}>
                            <Slider.Track bg="gray.700"><Slider.Range bg="blue.500"/></Slider.Track>
                            <Slider.Thumb index={0} />
                        </Slider.Root>
                      </Box>

                      <Box>
                        <Text mb={2} display="flex" justifyContent="space-between">
                            <span>Ratio Riesgo:Beneficio (R:R)</span>
                            <Badge colorScheme="blue">1:{riskReward}</Badge>
                        </Text>
                        <Slider.Root value={[riskReward]} min={0.5} max={5} step={0.1} onValueChange={(val) => setRiskReward(val.value[0])}>
                            <Slider.Track bg="gray.700"><Slider.Range bg="green.500"/></Slider.Track>
                            <Slider.Thumb index={0} />
                        </Slider.Root>
                      </Box>

                      <Box>
                        <Text mb={2} display="flex" justifyContent="space-between">
                            <span>Riesgo por Trade</span>
                            <Badge colorScheme="red">{riskPerTradePct}%</Badge>
                        </Text>
                        <Slider.Root value={[riskPerTradePct]} min={0.1} max={5} step={0.1} onValueChange={(val) => setRiskPerTradePct(val.value[0])}>
                            <Slider.Track bg="gray.700"><Slider.Range bg="red.500"/></Slider.Track>
                            <Slider.Thumb index={0} />
                        </Slider.Root>
                      </Box>

                      <Box>
                        <Text mb={2} display="flex" justifyContent="space-between">
                            <span>Límite de Drawdown (Ruina)</span>
                            <Badge colorScheme="orange">-{lossLimitPct}%</Badge>
                        </Text>
                        <Slider.Root value={[lossLimitPct]} min={5} max={50} step={1} onValueChange={(val) => setLossLimitPct(val.value[0])}>
                            <Slider.Track bg="gray.700"><Slider.Range bg="orange.500"/></Slider.Track>
                            <Slider.Thumb index={0} />
                        </Slider.Root>
                        <Text fontSize="xs" color="gray.400" mt={1}>
                            Define qué % de caída se considera "quemar la cuenta" para el cálculo de Ruina.
                        </Text>
                      </Box>
                      
                      <Button colorScheme="blue" size="md" onClick={runSimulation} mt={4}>
                          <FiTarget style={{marginRight: '8px'}}/> Regenerar 1000 Simulaciones
                      </Button>
                  </VStack>

                  {/* Metrics */}
                  <VStack spacing={4} align="stretch">
                      <SimpleGrid columns={2} spacing={4}>
                          <Box bg="whiteAlpha.100" p={4} borderRadius="md" textAlign="center">
                              <Text color="gray.400" fontSize="sm">Esperanza (R)</Text>
                              <Text fontSize="2xl" fontWeight="bold" color={expectancy > 0 ? "green.400" : "red.400"}>
                                  {expectancy.toFixed(2)}R
                              </Text>
                          </Box>
                          <Box bg="whiteAlpha.100" p={4} borderRadius="md" textAlign="center">
                              <Text color="gray.400" fontSize="sm">Criterio Kelly</Text>
                              <Text fontSize="2xl" fontWeight="bold" color="purple.400">
                                  {kellyPct > 0 ? kellyPct.toFixed(1) + '%' : 'No Operar'}
                              </Text>
                              <Text fontSize="xs" color="gray.500">
                                  Sugiere arriesgar {kellyPct > 0 ? (kellyPct/2).toFixed(1) + '% (Half-Kelly)' : '0%'}
                              </Text>
                          </Box>
                          <Box bg={ruinProb > 5 ? "red.900" : "green.900"} p={4} borderRadius="md" textAlign="center" border="1px solid" borderColor={ruinProb > 5 ? "red.700" : "green.700"}>
                              <Text color="gray.300" fontSize="sm">Probabilidad de Ruina</Text>
                              <Text fontSize="2xl" fontWeight="bold" color={ruinProb > 5 ? "red.300" : "green.300"}>
                                  {ruinProb.toFixed(1)}%
                              </Text>
                              <Text fontSize="xs" color="gray.400">
                                  Probabilidad de tocar -{lossLimitPct}% en 100 trades
                              </Text>
                          </Box>
                          <Box bg="blue.900" p={4} borderRadius="md" textAlign="center" border="1px solid" borderColor="blue.700">
                              <Text color="gray.300" fontSize="sm">Retorno Mediano</Text>
                              <Text fontSize="2xl" fontWeight="bold" color="blue.300">
                                  +{medianReturn.toFixed(1)}%
                              </Text>
                              <Text fontSize="xs" color="gray.400">
                                  Resultado típico tras 100 trades
                              </Text>
                          </Box>
                      </SimpleGrid>

                      <Box flex={1} bg="gray.800" borderRadius="md" p={2} minH="250px">
                        <BaseEChart option={{
                            tooltip: {
                                trigger: 'axis',
                                backgroundColor: '#1A202C',
                                borderColor: '#4A5568',
                                textStyle: { color: '#fff' },
                                formatter: (params) => {
                                    if (!params.length) return '';
                                    const xVal = params[0].axisValue;
                                    let res = `<b>Trade ${xVal}</b><br/>`;
                                    params.forEach(p => {
                                        // Show formatted currency
                                        res += `${p.marker} ${p.seriesName}: ${formatCurrency(p.value[1])}<br/>`;
                                    });
                                    return res;
                                }
                            },
                            grid: { left: 50, right: 20, top: 20, bottom: 20, containLabel: true },
                            xAxis: { 
                                type: 'value', 
                                min: 0, 
                                max: tradesCount, 
                                splitLine: { show: false },
                                axisLabel: { color: '#666' }
                            },
                            yAxis: { 
                                type: 'value', 
                                axisLabel: { 
                                    color: '#666',
                                    formatter: (v) => `$${(v/1000).toFixed(1)}k` 
                                }, 
                                splitLine: { lineStyle: { color: '#333' } } 
                            },
                            series: simulations.map((s, idx) => {
                                const isBusted = s.some(p => p.busted)
                                return {
                                    name: `Sim ${idx}`,
                                    type: 'line',
                                    data: s.map(d => [d.i, d.balance]),
                                    symbol: 'none',
                                    lineStyle: {
                                        width: idx === 0 ? 3 : 1,
                                        color: isBusted ? '#FC8181' : (idx === 0 ? '#4299E1' : '#A0AEC0'),
                                        opacity: isBusted ? 0.6 : (idx === 0 ? 1 : 0.2)
                                    }
                                }
                            })
                        }} height="100%" />
                      </Box>
                  </VStack>
              </SimpleGrid>
            </Drawer.Body>
        </Drawer.Content>
      </Drawer.Positioner>
    </Drawer.Root>
  )
}
