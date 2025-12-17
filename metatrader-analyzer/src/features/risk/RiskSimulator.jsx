import React, { useState, useEffect } from 'react'
import { 
  Drawer, VStack, Button, Box, Text, Slider, IconButton
} from '@chakra-ui/react'
import { FiX } from 'react-icons/fi'
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'
import { formatCurrency } from '../../shared/config/format'

export default function RiskSimulator({ isOpen, onClose, profile }) {
  const [winRate, setWinRate] = useState(50)
  const [riskReward, setRiskReward] = useState(2)
  const [tradesCount] = useState(50) // Fixed to 50 for quick viz
  const [simulations, setSimulations] = useState([])

  const initialBalance = profile ? Number(profile.balance) : 10000
  const riskPerTradePct = profile ? Number(profile.riskPct) : 1

  const runSimulation = () => {
    // Generate 5 random equity curves
    const newSims = []
    for(let s=0; s<10; s++) {
      let balance = initialBalance
      const data = [{ i: 0, balance }]
      
      for(let i=1; i<=tradesCount; i++) {
        const isWin = Math.random() * 100 < winRate
        const riskAmount = balance * (riskPerTradePct / 100)
        
        if (isWin) {
          balance += riskAmount * riskReward
        } else {
          balance -= riskAmount
        }
        data.push({ i, balance })
      }
      newSims.push(data)
    }
    setSimulations(newSims)
  }

  // Auto-run when profile opens or params change
  useEffect(() => {
    if(isOpen && profile) runSimulation()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, profile, winRate, riskReward])

  if (!profile) return null

  return (
    <Drawer.Root open={isOpen} onOpenChange={(details) => !details.open && onClose()} size="lg" placement="right">
      <Drawer.Backdrop />
      <Drawer.Positioner>
        <Drawer.Content bg="gray.900" color="white">
            <Drawer.CloseTrigger />
            <Drawer.Header>
              <Drawer.Title>Simulador de Riesgo: {profile.name}</Drawer.Title>
            </Drawer.Header>

            <Drawer.Body>
              <VStack spacing={6} align="stretch">
                  <Box>
                  <Text mb={2}>Tasa de Acierto (Win Rate): <strong>{winRate}%</strong></Text>
                  <Slider.Root value={[winRate]} min={10} max={90} step={1} onValueChange={(val) => setWinRate(val.value[0])}>
                      <Slider.Track bg="gray.700"><Slider.Range bg="blue.500"/></Slider.Track>
                      <Slider.Thumb index={0} />
                  </Slider.Root>
                  </Box>

                  <Box>
                  <Text mb={2}>Ratio Riesgo:Beneficio (1:<strong>{riskReward}</strong>)</Text>
                  <Slider.Root value={[riskReward]} min={0.5} max={5} step={0.1} onValueChange={(val) => setRiskReward(val.value[0])}>
                      <Slider.Track bg="gray.700"><Slider.Range bg="green.500"/></Slider.Track>
                      <Slider.Thumb index={0} />
                  </Slider.Root>
                  </Box>
                  
                  <Button colorScheme="blue" size="sm" onClick={runSimulation}>Regenerar Simulación</Button>

                  <Box h="300px" w="100%" mt={4} bg="gray.800" borderRadius="md" p={2}>
                  <ResponsiveContainer width="100%" height="100%">
                      <LineChart>
                      <CartesianGrid strokeDasharray="3 3" stroke="#333" vertical={false} />
                      <XAxis dataKey="i" type="number" allowDuplicatedCategory={false} stroke="#666" />
                      <YAxis domain={['auto', 'auto']} stroke="#666" tickFormatter={(v) => `$${(v/1000).toFixed(1)}k`} />
                      <Tooltip 
                          formatter={(val) => formatCurrency(val)} 
                          labelFormatter={(l) => `Trade ${l}`} 
                          contentStyle={{ backgroundColor: '#1A202C', border: '1px solid #4A5568' }} 
                      />
                      {simulations.map((s, idx) => (
                          <Line 
                              key={idx} 
                              data={s} 
                              type="monotone" 
                              dataKey="balance" 
                              stroke={idx === 0 ? '#4299E1' : '#A0AEC0'} 
                              strokeOpacity={idx === 0 ? 1 : 0.2} 
                              dot={false} 
                              strokeWidth={idx===0 ? 3 : 1} 
                          />
                      ))}
                      </LineChart>
                  </ResponsiveContainer>
                  </Box>
              </VStack>
            </Drawer.Body>
        </Drawer.Content>
      </Drawer.Positioner>
    </Drawer.Root>
  )
}
