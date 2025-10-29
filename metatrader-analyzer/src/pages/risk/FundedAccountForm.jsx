import React, { useMemo, useState, useEffect } from 'react'
import { Input, NativeSelect, Checkbox, Button, SimpleGrid, Text, Box, Flex, Stack } from '@chakra-ui/react'
import { FormControl, FormLabel } from '@chakra-ui/form-control'
import { NumberInput, NumberInputField } from '@chakra-ui/number-input'
import { Radio, RadioGroup } from '@chakra-ui/radio'

import Card from '../../components/ui/Card'
import { formatCurrency } from '../../shared/config/format'
import { useRiskStore } from '../../store/useRiskStore'
import { INSTRUMENTS, FUNDED_PRESETS, getPipValuePerLot } from '../../shared/config/risk'
import { number, calcLotSizeStopBased } from './utils'

export default function FundedAccountForm() {
  const { fundedProfiles, addFundedProfile, deleteFundedProfile, selectedFundedId, selectFundedProfile } = useRiskStore()
  const [profileName, setProfileName] = useState('Mi Fondeo')

  const [instrument, setInstrument] = useState('EURUSD')
  const [balance, setBalance] = useState(10000)
  const [dailyLossPct, setDailyLossPct] = useState(5) // típico 4–5%
  const [totalDdPct, setTotalDdPct] = useState(10) // típico 8–12%
  const [tradesPerDay, setTradesPerDay] = useState(3)
  const [riskPct, setRiskPct] = useState(1)
  const [stopPips, setStopPips] = useState(50)
  const [pipValuePerLot, setPipValuePerLot] = useState(getPipValuePerLot(instrument))
  const [isTrailing, setIsTrailing] = useState(false)
  const [operationType, setOperationType] = useState('all') // 'all', 'buy', 'sell'

  const [presetId, setPresetId] = useState('preset-ftmo')

  useEffect(() => {
    setPipValuePerLot(getPipValuePerLot(instrument))
  }, [instrument])

  useEffect(() => {
    const preset = FUNDED_PRESETS.find(p => p.id === presetId)
    if (preset) {
      setDailyLossPct(preset.dailyLossPct)
      setTotalDdPct(preset.totalDdPct)
      setIsTrailing(!!preset.trailing)
    }
  }, [presetId])

  const numbers = {
    balance: number(balance),
    dailyLossPct: number(dailyLossPct),
    totalDdPct: number(totalDdPct),
    tradesPerDay: Math.max(1, number(tradesPerDay, 1)),
    riskPct: number(riskPct),
    stopPips: number(stopPips),
    pipValuePerLot: number(pipValuePerLot),
  }

  const dailyLossAmount = useMemo(() => numbers.balance * (numbers.dailyLossPct / 100), [numbers.balance, numbers.dailyLossPct])
  const totalDdAmount = useMemo(() => numbers.balance * (numbers.totalDdPct / 100), [numbers.balance, numbers.totalDdPct])
  const riskAmount = useMemo(() => numbers.balance * (numbers.riskPct / 100), [numbers.balance, numbers.riskPct])
  const maxOpsBeforeDailyHit = useMemo(() => Math.floor(dailyLossAmount / (riskAmount || 1)), [dailyLossAmount, riskAmount])
  const perTradeSafePct = useMemo(() => Math.min(numbers.riskPct, numbers.dailyLossPct / numbers.tradesPerDay), [numbers.riskPct, numbers.dailyLossPct, numbers.tradesPerDay])
  const perTradeSafeAmount = useMemo(() => numbers.balance * (perTradeSafePct / 100), [numbers.balance, perTradeSafePct])

  const { lotSize: lotSizePlanned } = useMemo(() => calcLotSizeStopBased({
    balance: numbers.balance,
    riskPct: numbers.riskPct,
    stopPips: numbers.stopPips,
    pipValuePerLot: numbers.pipValuePerLot,
  }), [numbers.balance, numbers.riskPct, numbers.stopPips, numbers.pipValuePerLot])

  const { lotSize: lotSizeSafe } = useMemo(() => calcLotSizeStopBased({
    balance: numbers.balance,
    riskPct: perTradeSafePct,
    stopPips: numbers.stopPips,
    pipValuePerLot: numbers.pipValuePerLot,
  }), [numbers.balance, perTradeSafePct, numbers.stopPips, numbers.pipValuePerLot])

  const ddSharePerTrade = useMemo(() => (riskAmount / (totalDdAmount || 1)) * 100, [riskAmount, totalDdAmount])
  const warns = []
  if (riskAmount > (dailyLossAmount / numbers.tradesPerDay)) {
    warns.push('El riesgo por operación supera el límite diario distribuido por número de operaciones.')
  }
  if (ddSharePerTrade > 50) {
    warns.push('Advertencia: una operación consume más del 50% del drawdown total permitido.')
  }

  function handleSaveProfile() {
    const id = addFundedProfile({
      name: profileName,
      instrument,
      balance: numbers.balance,
      dailyLossPct: numbers.dailyLossPct,
      totalDdPct: numbers.totalDdPct,
      tradesPerDay: numbers.tradesPerDay,
      riskPct: numbers.riskPct,
      stopPips: numbers.stopPips,
      pipValuePerLot: numbers.pipValuePerLot,
      isTrailing,
      operationType,
    })
    selectFundedProfile(id)
  }

  function handleLoadProfile(id) {
    selectFundedProfile(id)
    const p = fundedProfiles.find(x => x.id === id)
    if (!p) return
    setProfileName(p.name || '')
    setInstrument(p.instrument || 'EURUSD')
    setBalance(p.balance ?? 10000)
    setDailyLossPct(p.dailyLossPct ?? 5)
    setTotalDdPct(p.totalDdPct ?? 10)
    setTradesPerDay(p.tradesPerDay ?? 3)
    setRiskPct(p.riskPct ?? 1)
    setStopPips(p.stopPips ?? 50)
    setPipValuePerLot(p.pipValuePerLot ?? getPipValuePerLot(p.instrument || 'EURUSD'))
    setIsTrailing(!!p.isTrailing)
    setOperationType(p.operationType || 'all')
  }

  function handleDeleteProfile() {
    if (selectedFundedId) deleteFundedProfile(selectedFundedId)
  }

  return (
    <div className="panel">
      <h2>Cuenta de Fondeo</h2>

      <SimpleGrid columns={{ base: 1, md: 2 }} spacing={6}>
        <Card title="Perfil">
          <SimpleGrid columns={2} spacing={6}>
            <FormControl>
              <FormLabel>Seleccionar perfil</FormLabel>
              <NativeSelect.Root>
                <NativeSelect.Field value={selectedFundedId} onChange={(e) => handleLoadProfile(e.currentTarget.value)}>
                  <option value="">(ninguno)</option>
                  {fundedProfiles.map(p => (
                    <option key={p.id} value={p.id}>{p.name || p.id}</option>
                  ))}
                </NativeSelect.Field>
                <NativeSelect.Indicator />
              </NativeSelect.Root>
            </FormControl>
            <FormControl>
              <FormLabel>Nombre</FormLabel>
              <Input size="sm" value={profileName} onChange={e => setProfileName(e.target.value)} placeholder="Mi Fondeo" />
            </FormControl>
          </SimpleGrid>
          <Flex gap={2} mt={2}>
            <Button colorScheme="purple" onClick={handleSaveProfile}>Guardar como nuevo</Button>
            <Button variant="outline" onClick={handleDeleteProfile} isDisabled={!selectedFundedId}>Eliminar seleccionado</Button>
          </Flex>
        </Card>

        <Card title="Instrumento">
          <SimpleGrid columns={2} spacing={6}>
            <FormControl>
              <FormLabel>Símbolo</FormLabel>
              <NativeSelect.Root>
                <NativeSelect.Field value={instrument} onChange={(e) => setInstrument(e.currentTarget.value)}>
                  {INSTRUMENTS.map(i => <option key={i.symbol} value={i.symbol}>{i.symbol}</option>)}
                </NativeSelect.Field>
                <NativeSelect.Indicator />
              </NativeSelect.Root>
            </FormControl>
            <FormControl>
              <FormLabel>Valor por pip (por 1 lote)</FormLabel>
              <NumberInput size="sm" value={pipValuePerLot} min={0} precision={2} step={0.01} onChange={(_, val)=> setPipValuePerLot(val)}>
                <NumberInputField />
              </NumberInput>
            </FormControl>
          </SimpleGrid>
          <Text fontSize="sm" color="gray.400" mt={2}>
            Tip: cambia el símbolo para autocompletar el valor pip por 1 lote.
          </Text>
        </Card>
      </SimpleGrid>

      <Box mt={3}>
        <Card title="Presets de reglas">
          <SimpleGrid columns={3} spacing={6}>
            <FormControl>
              <FormLabel>Preset</FormLabel>
              <NativeSelect.Root>
                <NativeSelect.Field value={presetId} onChange={(e) => setPresetId(e.currentTarget.value)}>
                  {FUNDED_PRESETS.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </NativeSelect.Field>
                <NativeSelect.Indicator />
              </NativeSelect.Root>
            </FormControl>
            <FormControl display="flex" alignItems="center">
              <Checkbox.Root checked={isTrailing} onCheckedChange={(details) => setIsTrailing(details.checked === true)} mr={2}>
                <Checkbox.HiddenInput />
                <Checkbox.Control />
                <Checkbox.Label>¿Trailing drawdown?</Checkbox.Label>
              </Checkbox.Root>
            </FormControl>
            <FormControl>
              <FormLabel>Tipo de operación</FormLabel>
              <RadioGroup onChange={(val) => setOperationType(val)} value={operationType}>
                <Stack direction="row">
                  <Radio value="all">Todos</Radio>
                  <Radio value="buy">Compra</Radio>
                  <Radio value="sell">Venta</Radio>
                </Stack>
              </RadioGroup>
            </FormControl>
          </SimpleGrid>
        </Card>
      </Box>

      <Box mt={3}>
        <Card title="Parámetros de riesgo">
          <SimpleGrid columns={2} spacing={6}>
            <FormControl>
              <FormLabel>Balance de la cuenta</FormLabel>
              <NumberInput size="sm" value={balance} min={0} step={10} onChange={(_, val)=> setBalance(val)}>
                <NumberInputField />
              </NumberInput>
            </FormControl>
            <FormControl>
              <FormLabel>Pérdida diaria máxima (%)</FormLabel>
              <NumberInput size="sm" value={dailyLossPct} min={0} max={100} precision={2} step={0.1} onChange={(_, val)=> setDailyLossPct(val)}>
                <NumberInputField />
              </NumberInput>
            </FormControl>
            <FormControl>
              <FormLabel>Drawdown total máximo (%)</FormLabel>
              <NumberInput size="sm" value={totalDdPct} min={0} max={100} precision={2} step={0.1} onChange={(_, val)=> setTotalDdPct(val)}>
                <NumberInputField />
              </NumberInput>
            </FormControl>
            <FormControl>
              <FormLabel>Operaciones planificadas por día</FormLabel>
              <NumberInput size="sm" value={tradesPerDay} min={1} step={1} onChange={(_, val)=> setTradesPerDay(val)}>
                <NumberInputField />
              </NumberInput>
            </FormControl>
            <FormControl>
              <FormLabel>Riesgo por operación planificado (%)</FormLabel>
              <NumberInput size="sm" value={riskPct} min={0} max={100} precision={2} step={0.1} onChange={(_, val)=> setRiskPct(val)}>
                <NumberInputField />
              </NumberInput>
            </FormControl>
            <FormControl>
              <FormLabel>Stop Loss (pips)</FormLabel>
              <NumberInput size="sm" value={stopPips} min={0} step={1} onChange={(_, val)=> setStopPips(val)}>
                <NumberInputField />
              </NumberInput>
            </FormControl>
          </SimpleGrid>
        </Card>
      </Box>

      <SimpleGrid columns={{ base: 1, md: 2 }} spacing={6} mt={4}>
        <Card title="Límites y distribución diaria">
          <p>Pérdida diaria máxima: <strong>{formatCurrency(dailyLossAmount)}</strong> ({dailyLossPct}%)</p>
          <p>Drawdown total máximo: <strong>{formatCurrency(totalDdAmount)}</strong> ({totalDdPct}%)</p>
          <p>Riesgo planificado por operación: <strong>{formatCurrency(riskAmount)}</strong> ({riskPct}%)</p>
          <p>Operaciones máximas antes de alcanzar el límite diario: <strong>{maxOpsBeforeDailyHit}</strong></p>
          <p>Consumo de DD total por operación: <strong>{ddSharePerTrade.toFixed(1)}%</strong></p>
        </Card>
        <Card title="Tamaño de posición">
          <p>Tamaño con riesgo planificado: <strong>{lotSizePlanned.toFixed(3)} lotes</strong></p>
          <p>Tamaño seguro (distribución diaria): <strong>{lotSizeSafe.toFixed(3)} lotes</strong></p>
          <p style={{ fontSize: '0.85rem', color: 'var(--muted)' }}>
            Seguro = min(riesgo%, pérdida diaria%/operaciones) → recalculado en lotes.
          </p>
        </Card>
      </SimpleGrid>

      {warns.length > 0 && (
        <div className="panel" style={{ marginTop: 16, borderColor: 'var(--accent)' }}>
          <h3>Alertas</h3>
          <ul>
            {warns.map((w, i) => <li key={i}>{w}</li>)}
          </ul>
          {isTrailing && (
            <p style={{ fontSize: '0.85rem', color: 'var(--muted)' }}>
              Nota: el trailing drawdown se basa en el máximo de equity alcanzado; considera ajustar el riesgo cuando la cuenta suba para no acercarte al límite dinámico.
            </p>
          )}
        </div>
      )}
    </div>
  )
}