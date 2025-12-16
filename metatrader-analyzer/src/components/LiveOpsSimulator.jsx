import React, { useMemo, useState } from 'react'
import { 
  Box, Flex, Text, Table, Badge, Input, Checkbox, 
  HStack, VStack, SimpleGrid
} from '@chakra-ui/react'
import TooltipIcon from './ui/TooltipIcon'
import Card from './ui/Card'

function toDateKey(d) {
  if (!d) return 'Unknown'
  const date = d instanceof Date ? d : new Date(d)
  return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`
}

function toWeekKey(d) {
  if (!d) return 'Unknown'
  const date = d instanceof Date ? d : new Date(d)
  const onejan = new Date(date.getFullYear(), 0, 1)
  const millis = (date - onejan + (onejan.getTimezoneOffset() - date.getTimezoneOffset())*60000)
  const week = Math.floor(millis / (7 * 24 * 3600000)) + 1
  return `${date.getFullYear()}-W${String(week).padStart(2,'0')}`
}

export default function LiveOpsSimulator({ trades = [], selectedStrategies = [] }) {
  const [dailyLimit, setDailyLimit] = useState(200)
  const [weeklyLimit, setWeeklyLimit] = useState(800)
  const [lossStreak, setLossStreak] = useState(3)
  const [pauseTrades, setPauseTrades] = useState(5)
  const [applyGlobal, setApplyGlobal] = useState(true) // true: global por todas estrategias; false: por estrategia
  const [sustainedThreshold, setSustainedThreshold] = useState(3)

  const ordered = useMemo(() => trades.slice().sort((a,b)=>{
    const ta = (a.closeTime || a.openTime || 0).getTime?.() || 0
    const tb = (b.closeTime || b.openTime || 0).getTime?.() || 0
    return ta - tb
  }), [trades])

  const originalPnL = useMemo(() => ordered.reduce((acc,t)=>acc + Number(t.netProfit || 0), 0), [ordered])

  const dailySim = useMemo(() => {
    let simPnL = 0
    let triggers = 0
    let lastKey = ''
    let cumDay = 0
    let stopped = false
    let dayTriggered = false
    let currConsec = 0
    let maxConsec = 0
    for (const t of ordered) {
      const key = toDateKey(t.closeTime || t.openTime)
      if (key !== lastKey) {
        // finaliza día anterior
        if (lastKey !== '') {
          if (dayTriggered) currConsec += 1
          else currConsec = 0
          if (currConsec > maxConsec) maxConsec = currConsec
        }
        lastKey = key
        cumDay = 0
        stopped = false
        dayTriggered = false
      }
      const pnl = Number(t.netProfit || 0)
      if (!stopped) {
        const next = cumDay + pnl
        if (next <= -Math.abs(dailyLimit)) {
          triggers += 1
          stopped = true
          dayTriggered = true
          cumDay = next
          continue
        } else {
          cumDay = next
          simPnL += pnl
        }
      }
    }
    // finaliza último día
    if (lastKey !== '') {
      if (dayTriggered) currConsec += 1
      else currConsec = 0
      if (currConsec > maxConsec) maxConsec = currConsec
    }
    return { simPnL, triggers, maxConsec }
  }, [ordered, dailyLimit])

  const weeklySim = useMemo(() => {
    let simPnL = 0
    let triggers = 0
    let lastKey = ''
    let cumWeek = 0
    let stopped = false
    let weekTriggered = false
    let currConsec = 0
    let maxConsec = 0
    for (const t of ordered) {
      const key = toWeekKey(t.closeTime || t.openTime)
      if (key !== lastKey) {
        if (lastKey !== '') {
          if (weekTriggered) currConsec += 1
          else currConsec = 0
          if (currConsec > maxConsec) maxConsec = currConsec
        }
        lastKey = key
        cumWeek = 0
        stopped = false
        weekTriggered = false
      }
      const pnl = Number(t.netProfit || 0)
      if (!stopped) {
        const next = cumWeek + pnl
        if (next <= -Math.abs(weeklyLimit)) {
          triggers += 1
          stopped = true
          weekTriggered = true
          cumWeek = next
          continue
        } else {
          cumWeek = next
          simPnL += pnl
        }
      }
    }
    if (lastKey !== '') {
      if (weekTriggered) currConsec += 1
      else currConsec = 0
      if (currConsec > maxConsec) maxConsec = currConsec
    }
    return { simPnL, triggers, maxConsec }
  }, [ordered, weeklyLimit])

  const streakSim = useMemo(() => {
    let simPnL = 0
    let triggers = 0
    const pausedLeft = new Map() // estrategia -> trades restantes en pausa
    const lossStreaks = new Map()
    const selectedSet = new Set(selectedStrategies || [])
    for (const t of ordered) {
      const strat = t.strategy || 'Unknown'
      if (selectedSet.size && !selectedSet.has(strat)) continue
      const currPaused = pausedLeft.get(applyGlobal ? 'GLOBAL' : strat) || 0
      if (currPaused > 0) {
        pausedLeft.set(applyGlobal ? 'GLOBAL' : strat, currPaused - 1)
        continue
      }
      const pnl = Number(t.netProfit || 0)
      const prevStreak = lossStreaks.get(applyGlobal ? 'GLOBAL' : strat) || 0
      const nextStreak = (pnl < 0) ? prevStreak + 1 : 0
      lossStreaks.set(applyGlobal ? 'GLOBAL' : strat, nextStreak)
      if (nextStreak >= Math.max(1, lossStreak)) {
        triggers += 1
        pausedLeft.set(applyGlobal ? 'GLOBAL' : strat, Math.max(0, pauseTrades))
        // no sumamos este trade (se asume que el trigger se activa al cierre del trade)
        continue
      }
      simPnL += pnl
    }
    return { simPnL, triggers }
  }, [ordered, selectedStrategies, lossStreak, pauseTrades, applyGlobal])

  return (
    <Card title="Simulación Operativa (no backtest)">
       <Flex gap={4} wrap="wrap" align="center" mb={6}>
          <HStack gap={2}>
             <Text fontSize="sm" color="gray.400">Daily DD:</Text>
             <Input size="sm" width="80px" type="number" value={dailyLimit} onChange={(e)=>setDailyLimit(Number(e.target.value))} borderColor="gray.700" />
          </HStack>
          <HStack gap={2}>
             <Text fontSize="sm" color="gray.400">Weekly DD:</Text>
             <Input size="sm" width="80px" type="number" value={weeklyLimit} onChange={(e)=>setWeeklyLimit(Number(e.target.value))} borderColor="gray.700" />
          </HStack>
          <HStack gap={2}>
             <Text fontSize="sm" color="gray.400">Racha:</Text>
             <Input size="sm" width="60px" type="number" value={lossStreak} onChange={(e)=>setLossStreak(Number(e.target.value))} borderColor="gray.700" />
          </HStack>
          <HStack gap={2}>
             <Text fontSize="sm" color="gray.400">Pausar:</Text>
             <Input size="sm" width="60px" type="number" value={pauseTrades} onChange={(e)=>setPauseTrades(Number(e.target.value))} borderColor="gray.700" />
          </HStack>
          <HStack gap={2}>
             <Text fontSize="sm" color="gray.400">Sostenidos:</Text>
             <Input size="sm" width="60px" type="number" value={sustainedThreshold} onChange={(e)=>setSustainedThreshold(Number(e.target.value))} borderColor="gray.700" />
          </HStack>
          
          <Checkbox.Root checked={applyGlobal} onCheckedChange={(e)=>setApplyGlobal(e.checked === true)}>
             <Checkbox.HiddenInput />
             <Checkbox.Control />
             <Checkbox.Label fontSize="sm" color="gray.300">Aplicar global</Checkbox.Label>
          </Checkbox.Root>
       </Flex>

       <Box overflowX="auto">
          <Table.Root size="sm" variant="outline" interactive>
             <Table.Header>
                <Table.Row bg="gray.900">
                   <Table.ColumnHeader color="gray.400">Escenario</Table.ColumnHeader>
                   <Table.ColumnHeader color="gray.400" numeric>PNL original</Table.ColumnHeader>
                   <Table.ColumnHeader color="gray.400" numeric>PNL simulado</Table.ColumnHeader>
                   <Table.ColumnHeader color="gray.400" numeric>Triggers</Table.ColumnHeader>
                   <Table.ColumnHeader color="gray.400" numeric>Sostenidos máx.</Table.ColumnHeader>
                   <Table.ColumnHeader color="gray.400" numeric>Δ PNL</Table.ColumnHeader>
                </Table.Row>
             </Table.Header>
             <Table.Body>
                <Table.Row _hover={{ bg: 'whiteAlpha.100' }}>
                   <Table.Cell>Daily stop</Table.Cell>
                   <Table.Cell numeric>{originalPnL.toFixed(2)}</Table.Cell>
                   <Table.Cell numeric>{dailySim.simPnL.toFixed(2)}</Table.Cell>
                   <Table.Cell numeric>{dailySim.triggers}</Table.Cell>
                   <Table.Cell numeric>
                      <HStack justify="flex-end" gap={2}>
                         <Text>{dailySim.maxConsec}</Text>
                         {dailySim.maxConsec >= sustainedThreshold && (
                            <Badge colorScheme="red">alerta</Badge>
                         )}
                         <TooltipIcon text="Máximo de días consecutivos con stop diario por DD." />
                      </HStack>
                   </Table.Cell>
                   <Table.Cell numeric color={(dailySim.simPnL - originalPnL) >= 0 ? 'green.400' : 'red.400'}>
                      {(dailySim.simPnL - originalPnL).toFixed(2)}
                   </Table.Cell>
                </Table.Row>
                <Table.Row _hover={{ bg: 'whiteAlpha.100' }}>
                   <Table.Cell>Weekly stop</Table.Cell>
                   <Table.Cell numeric>{originalPnL.toFixed(2)}</Table.Cell>
                   <Table.Cell numeric>{weeklySim.simPnL.toFixed(2)}</Table.Cell>
                   <Table.Cell numeric>{weeklySim.triggers}</Table.Cell>
                   <Table.Cell numeric>
                      <HStack justify="flex-end" gap={2}>
                         <Text>{weeklySim.maxConsec}</Text>
                         {weeklySim.maxConsec >= sustainedThreshold && (
                            <Badge colorScheme="yellow">alerta</Badge>
                         )}
                         <TooltipIcon text="Máximo de semanas consecutivas con stop semanal por DD." />
                      </HStack>
                   </Table.Cell>
                   <Table.Cell numeric color={(weeklySim.simPnL - originalPnL) >= 0 ? 'green.400' : 'red.400'}>
                      {(weeklySim.simPnL - originalPnL).toFixed(2)}
                   </Table.Cell>
                </Table.Row>
                <Table.Row _hover={{ bg: 'whiteAlpha.100' }}>
                   <Table.Cell>Pausa por racha pérdidas</Table.Cell>
                   <Table.Cell numeric>{originalPnL.toFixed(2)}</Table.Cell>
                   <Table.Cell numeric>{streakSim.simPnL.toFixed(2)}</Table.Cell>
                   <Table.Cell numeric>{streakSim.triggers}</Table.Cell>
                   <Table.Cell numeric>-</Table.Cell>
                   <Table.Cell numeric color={(streakSim.simPnL - originalPnL) >= 0 ? 'green.400' : 'red.400'}>
                      {(streakSim.simPnL - originalPnL).toFixed(2)}
                   </Table.Cell>
                </Table.Row>
             </Table.Body>
          </Table.Root>
       </Box>
       <Text fontSize="xs" color="gray.500" mt={4}>
          Esto aplica sobre los trades ejecutados; no re-optimiza ni cambia la estrategia, sólo estima el impacto de stops y pausas operativas.
       </Text>
    </Card>
  )
}
