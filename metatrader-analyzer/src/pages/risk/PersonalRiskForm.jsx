import React, { useMemo, useState, useEffect } from 'react'
import { Input, NativeSelect, Button, SimpleGrid, Text, Box, Flex } from '@chakra-ui/react'
import { FormControl, FormLabel } from '@chakra-ui/form-control'
import { NumberInput, NumberInputField } from '@chakra-ui/number-input'
import Card from '../../components/ui/Card'
import { formatCurrency } from '../../shared/config/format'
import { useRiskStore } from '../../store/useRiskStore'
import { INSTRUMENTS, getPipValuePerLot } from '../../shared/config/risk'
import { number, calcLotSizeStopBased, kellyFraction } from './utils'

export default function PersonalRiskForm() {
  const { personalProfiles, addPersonalProfile, deletePersonalProfile, selectedPersonalId, selectPersonalProfile } = useRiskStore()
  const [profileName, setProfileName] = useState('Mi Cuenta')

  const [instrument, setInstrument] = useState('EURUSD')
  const [balance, setBalance] = useState(10000)
  const [riskPct, setRiskPct] = useState(1)
  const [stopPips, setStopPips] = useState(50)
  const [pipValuePerLot, setPipValuePerLot] = useState(getPipValuePerLot(instrument))

  useEffect(() => {
    setPipValuePerLot(getPipValuePerLot(instrument))
  }, [instrument])

  const { riskAmount, lotSize } = useMemo(() => calcLotSizeStopBased({
    balance: number(balance),
    riskPct: number(riskPct),
    stopPips: number(stopPips),
    pipValuePerLot: number(pipValuePerLot),
  }), [balance, riskPct, stopPips, pipValuePerLot])

  // Kelly
  const [winRatePct, setWinRatePct] = useState(50)
  const [avgWin, setAvgWin] = useState(2)
  const [avgLoss, setAvgLoss] = useState(1)
  const kelly = useMemo(() => kellyFraction({ winRatePct, avgWin: number(avgWin), avgLoss: number(avgLoss) }), [winRatePct, avgWin, avgLoss])
  const halfKellyPct = (kelly * 50)
  const kellyPct = (kelly * 100)

  function handleSaveProfile() {
    const id = addPersonalProfile({
      name: profileName,
      instrument,
      balance: number(balance),
      riskPct: number(riskPct),
      stopPips: number(stopPips),
      pipValuePerLot: number(pipValuePerLot),
    })
    selectPersonalProfile(id)
  }

  function handleLoadProfile(id) {
    selectPersonalProfile(id)
    const p = personalProfiles.find(x => x.id === id)
    if (!p) return
    setProfileName(p.name || '')
    setInstrument(p.instrument || 'EURUSD')
    setBalance(p.balance ?? 10000)
    setRiskPct(p.riskPct ?? 1)
    setStopPips(p.stopPips ?? 50)
    setPipValuePerLot(p.pipValuePerLot ?? getPipValuePerLot(p.instrument || 'EURUSD'))
  }

  function handleDeleteProfile() {
    if (selectedPersonalId) deletePersonalProfile(selectedPersonalId)
  }

  return (
    <div className="panel">
      <Box>
        <Card title="Perfil">
          <SimpleGrid columns={2} spacing={6}>
            <FormControl>
              <FormLabel>Seleccionar perfil</FormLabel>
              <NativeSelect.Root>
                <NativeSelect.Field value={selectedPersonalId} onChange={(e) => handleLoadProfile(e.currentTarget.value)}>
                  <option value="">(ninguno)</option>
                  {(personalProfiles || []).map(p => (
                    <option key={p.id} value={p.id}>{p.name || 'Sin nombre'}</option>
                  ))}
                </NativeSelect.Field>
                <NativeSelect.Indicator />
              </NativeSelect.Root>
            </FormControl>
            <FormControl>
              <FormLabel>Nombre</FormLabel>
              <Input size="sm" value={profileName} onChange={e => setProfileName(e.target.value)} placeholder="Mi Cuenta" />
            </FormControl>
            <Flex gap={3} mt={2}>
              <Button variant="solid" onClick={handleSaveProfile}>Guardar como nuevo</Button>
              <Button variant="outline" onClick={handleDeleteProfile} isDisabled={!selectedPersonalId}>Eliminar seleccionado</Button>
            </Flex>
          </SimpleGrid>
        </Card>
      </Box>

      <Box mt={3}>
        <Card title="Instrumento">
          <SimpleGrid columns={2} spacing={6}>
            <FormControl>
              <FormLabel>Símbolo</FormLabel>
              <NativeSelect.Root>
                <NativeSelect.Field value={instrument} onChange={(e) => setInstrument(e.currentTarget.value)}>
                  {INSTRUMENTS.map(i => (
                    <option key={i.symbol} value={i.symbol}>{i.symbol}</option>
                  ))}
                </NativeSelect.Field>
                <NativeSelect.Indicator />
              </NativeSelect.Root>
            </FormControl>
            <FormControl>
              <FormLabel>Valor por pip (por 1 lote)</FormLabel>
              <NumberInput size="sm" value={pipValuePerLot} min={0} precision={2} step={0.01} onChange={(_, val)=> setPipValuePerLot(val)}>
                <NumberInputField />
              </NumberInput>
              <Text fontSize="sm" color="gray.400">Tip: cambia el símbolo para autocompletar el valor pip por 1 lote.</Text>
            </FormControl>
          </SimpleGrid>
        </Card>
      </Box>

      <Box mt={3}>
        <Card title="Parámetros de riesgo">
          <SimpleGrid columns={2} spacing={6}>
            <FormControl>
              <FormLabel>Balance</FormLabel>
              <NumberInput size="sm" value={balance} min={0} step={10} onChange={(_, val)=> setBalance(val)}>
                <NumberInputField />
              </NumberInput>
            </FormControl>
            <FormControl>
              <FormLabel>Riesgo por operación (%)</FormLabel>
              <NumberInput size="sm" value={riskPct} min={0} max={100} step={0.1} precision={2} onChange={(_, val)=> setRiskPct(val)}>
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
        <Card title="Riesgo por operación">
          <Text><strong>{formatCurrency(riskAmount)}</strong> ({riskPct}% del balance)</Text>
        </Card>
        <Card title="Tamaño de posición">
          <Text>
            Tamaño recomendado: <strong>{lotSize.toFixed(3)} lotes</strong>
          </Text>
          <Text fontSize="sm" color="gray.400">
            Fórmula: lotes = (balance × riesgo%)/(pips × valor pip por lote)
          </Text>
        </Card>
      </SimpleGrid>

      <Box mt={4}>
        <Card title="Kelly (orientativo)">
          <SimpleGrid columns={4} spacing={6}>
            <FormControl>
              <FormLabel>WinRate (%)</FormLabel>
              <NumberInput size="sm" value={winRatePct} min={0} max={100} precision={2} step={0.1} onChange={(_, val)=> setWinRatePct(val)}>
                <NumberInputField />
              </NumberInput>
            </FormControl>
            <FormControl>
              <FormLabel>Promedio ganancia</FormLabel>
              <NumberInput size="sm" value={avgWin} min={0} precision={2} step={0.01} onChange={(_, val)=> setAvgWin(val)}>
                <NumberInputField />
              </NumberInput>
            </FormControl>
            <FormControl>
              <FormLabel>Promedio pérdida</FormLabel>
              <NumberInput size="sm" value={avgLoss} min={0} precision={2} step={0.01} onChange={(_, val)=> setAvgLoss(val)}>
                <NumberInputField />
              </NumberInput>
            </FormControl>
            <FormControl>
              <FormLabel>Riesgo recomendado (½ Kelly)</FormLabel>
              <Input size="sm" value={`${halfKellyPct.toFixed(2)} %`} readOnly />
            </FormControl>
          </SimpleGrid>
          <Text fontSize="sm" color="gray.400" mt={2}>
            Kelly = p - (1-p)/b, con b = prom.ganancia / prom.pérdida. Se sugiere usar ½ Kelly por prudencia.
          </Text>
          <Text>
            Referencia: Kelly pleno ≈ <strong>{kellyPct.toFixed(2)}%</strong> del balance ({formatCurrency(number(balance) * (kellyPct / 100))}). ½ Kelly ≈ {formatCurrency(number(balance) * (halfKellyPct / 100))}.
          </Text>
        </Card>
      </Box>
    </div>
  )
}