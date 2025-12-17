import React, { useMemo, useState, useEffect } from 'react'
import { Input, Checkbox, Button, SimpleGrid, Text, Box, Flex, Stack, NativeSelect } from '@chakra-ui/react'
import { NumberInput, NumberInputField, NumberInputStepper, NumberIncrementStepper, NumberDecrementStepper } from '@chakra-ui/number-input'

import Card from '../../components/ui/Card'
import { formatCurrency } from '../../shared/config/format'
import { useRiskStore } from '../../store/useRiskStore'
import { INSTRUMENTS, FUNDED_PRESETS, getPipValuePerLot } from '../../shared/config/risk'
import { number, calcLotSizeStopBased } from './utils'

export default function FundedAccountForm({ onClose }) {
  const { fundedProfiles, addFundedProfile, updateFundedProfile, deleteFundedProfile, selectedFundedId, selectFundedProfile } = useRiskStore()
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

  // Sync with store
  useEffect(() => {
    if (selectedFundedId) {
        const p = fundedProfiles.find(x => x.id === selectedFundedId)
        if (p) {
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
    } else {
        // Reset defaults
        setProfileName('Mi Fondeo')
        setInstrument('EURUSD')
        setBalance(10000)
        setDailyLossPct(5)
        setTotalDdPct(10)
        setTradesPerDay(3)
        setRiskPct(1)
        setStopPips(50)
    }
  }, [selectedFundedId, fundedProfiles])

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
    const data = {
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
    }

    if (selectedFundedId) {
        updateFundedProfile(selectedFundedId, data)
    } else {
        const id = addFundedProfile(data)
        selectFundedProfile(id)
    }
    if (onClose) onClose()
  }

  function handleLoadProfile(id) {
    selectFundedProfile(id)
    // useEffect handles sync
  }

  function handleDeleteProfile() {
    if (selectedFundedId) deleteFundedProfile(selectedFundedId)
  }

  return (
    <div className="panel">
      <h2>Cuenta de Fondeo</h2>

      <SimpleGrid columns={{ base: 1, md: 2 }} gap={6}>
        <Card title="Perfil de Fondeo">
          <SimpleGrid columns={2} gap={6}>
            <Box>
              <Text fontSize="sm" fontWeight="medium" mb={1}>Seleccionar perfil</Text>
              <NativeSelect.Root>
                <NativeSelect.Field value={selectedFundedId} onChange={(e) => handleLoadProfile(e.currentTarget.value)}>
                  <option value="">(ninguno)</option>
                  {(fundedProfiles || []).map(p => (
                    <option key={p.id} value={p.id}>{p.name || 'Sin nombre'}</option>
                  ))}
                </NativeSelect.Field>
                <NativeSelect.Indicator />
              </NativeSelect.Root>
            </Box>
            <Box>
              <Text fontSize="sm" fontWeight="medium" mb={1}>Nombre</Text>
              <Input size="sm" value={profileName} onChange={e => setProfileName(e.target.value)} placeholder="Ej. FTMO 100k" />
            </Box>
          </SimpleGrid>
          <Flex gap={2} mt={2}>
            <Button colorScheme="purple" onClick={handleSaveProfile}>Guardar</Button>
            <Button variant="outline" onClick={handleDeleteProfile} isDisabled={!selectedFundedId}>Eliminar seleccionado</Button>
          </Flex>
        </Card>

        <Card title="Instrumento">
          <SimpleGrid columns={2} gap={6}>
            <Box>
              <Text fontSize="sm" fontWeight="medium" mb={1}>Símbolo</Text>
              <NativeSelect.Root>
                <NativeSelect.Field value={instrument} onChange={(e) => setInstrument(e.currentTarget.value)}>
                  {INSTRUMENTS.map(i => <option key={i.symbol} value={i.symbol}>{i.symbol}</option>)}
                </NativeSelect.Field>
                <NativeSelect.Indicator />
              </NativeSelect.Root>
            </Box>
            <Box>
              <Text fontSize="sm" fontWeight="medium" mb={1}>Valor por pip (por 1 lote)</Text>
              <NumberInput size="sm" value={pipValuePerLot} min={0} step={0.01} onChange={(val)=> setPipValuePerLot(val)}>
                <NumberInputField />
                <NumberInputStepper>
                  <NumberIncrementStepper />
                  <NumberDecrementStepper />
                </NumberInputStepper>
              </NumberInput>
            </Box>
          </SimpleGrid>
          <Text fontSize="sm" color="gray.400" mt={2}>
            Tip: cambia el símbolo para autocompletar el valor pip por 1 lote.
          </Text>
        </Card>
      </SimpleGrid>

      <Box mt={3}>
        <Card title="Presets de reglas">
          <SimpleGrid columns={3} gap={6}>
            <Box>
              <Text fontSize="sm" fontWeight="medium" mb={1}>Preset</Text>
              <NativeSelect.Root>
                <NativeSelect.Field value={presetId} onChange={(e) => setPresetId(e.currentTarget.value)}>
                  {FUNDED_PRESETS.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </NativeSelect.Field>
                <NativeSelect.Indicator />
              </NativeSelect.Root>
            </Box>
            <Box display="flex" alignItems="center">
              <Checkbox.Root checked={isTrailing} onCheckedChange={(e) => setIsTrailing(e.checked === true)} mr={2}>
                <Checkbox.HiddenInput />
                <Checkbox.Control />
                <Checkbox.Label>¿Trailing drawdown?</Checkbox.Label>
              </Checkbox.Root>
            </Box>
            <Box>
              <Text fontSize="sm" fontWeight="medium" mb={1}>Tipo de operación</Text>
              <NativeSelect.Root>
                <NativeSelect.Field value={operationType} onChange={(e) => setOperationType(e.currentTarget.value)}>
                  <option value="all">Todos</option>
                  <option value="buy">Compra</option>
                  <option value="sell">Venta</option>
                </NativeSelect.Field>
                <NativeSelect.Indicator />
              </NativeSelect.Root>
            </Box>
          </SimpleGrid>
        </Card>
      </Box>

      <Box mt={3}>
        <Card title="Parámetros de riesgo">
          <SimpleGrid columns={2} spacing={6}>
            <Box>
              <Text fontSize="sm" fontWeight="medium" mb={1}>Balance de la cuenta</Text>
              <NumberInput size="sm" value={balance} min={0} step={10} onChange={(val)=> setBalance(val)}>
                <NumberInputField />
                <NumberInputStepper>
                  <NumberIncrementStepper />
                  <NumberDecrementStepper />
                </NumberInputStepper>
              </NumberInput>
            </Box>
            <Box>
              <Text fontSize="sm" fontWeight="medium" mb={1}>Pérdida diaria máxima (%)</Text>
              <NumberInput size="sm" value={dailyLossPct} min={0} max={100} step={0.1} onChange={(val)=> setDailyLossPct(val)}>
                <NumberInputField />
                <NumberInputStepper>
                  <NumberIncrementStepper />
                  <NumberDecrementStepper />
                </NumberInputStepper>
              </NumberInput>
            </Box>
            <Box>
              <Text fontSize="sm" fontWeight="medium" mb={1}>Drawdown total máximo (%)</Text>
              <NumberInput size="sm" value={totalDdPct} min={0} max={100} step={0.1} onChange={(val)=> setTotalDdPct(val)}>
                <NumberInputField />
                <NumberInputStepper>
                  <NumberIncrementStepper />
                  <NumberDecrementStepper />
                </NumberInputStepper>
              </NumberInput>
            </Box>
            <Box>
              <Text fontSize="sm" fontWeight="medium" mb={1}>Operaciones planificadas por día</Text>
              <NumberInput size="sm" value={tradesPerDay} min={1} step={1} onChange={(val)=> setTradesPerDay(val)}>
                <NumberInputField />
                <NumberInputStepper>
                  <NumberIncrementStepper />
                  <NumberDecrementStepper />
                </NumberInputStepper>
              </NumberInput>
            </Box>
            <Box>
              <Text fontSize="sm" fontWeight="medium" mb={1}>Riesgo por operación planificado (%)</Text>
              <NumberInput size="sm" value={riskPct} min={0} max={100} step={0.1} onChange={(val)=> setRiskPct(val)}>
                <NumberInputField />
                <NumberInputStepper>
                  <NumberIncrementStepper />
                  <NumberDecrementStepper />
                </NumberInputStepper>
              </NumberInput>
            </Box>
            <Box>
              <Text fontSize="sm" fontWeight="medium" mb={1}>Stop Loss (pips)</Text>
              <NumberInput size="sm" value={stopPips} min={0} step={1} onChange={(val)=> setStopPips(val)}>
                <NumberInputField />
                <NumberInputStepper>
                  <NumberIncrementStepper />
                  <NumberDecrementStepper />
                </NumberInputStepper>
              </NumberInput>
            </Box>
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
