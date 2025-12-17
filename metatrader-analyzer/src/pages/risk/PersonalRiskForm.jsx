import React, { useMemo, useState, useEffect } from 'react'
import { Input, NativeSelect, Button, SimpleGrid, Text, Box, Flex } from '@chakra-ui/react'
import { NumberInput, NumberInputField, NumberInputStepper, NumberIncrementStepper, NumberDecrementStepper } from '@chakra-ui/number-input'
import Card from '../../components/ui/Card'
import { formatCurrency } from '../../shared/config/format'
import { useRiskStore } from '../../store/useRiskStore'
import { INSTRUMENTS, getPipValuePerLot } from '../../shared/config/risk'
import { number, calcLotSizeStopBased, kellyFraction } from './utils'

export default function PersonalRiskForm({ onClose }) {
  const { personalProfiles, addPersonalProfile, updatePersonalProfile, deletePersonalProfile, selectedPersonalId, selectPersonalProfile } = useRiskStore()
  const [profileName, setProfileName] = useState('Mi Cuenta')

  const [instrument, setInstrument] = useState('EURUSD')
  const [balance, setBalance] = useState(10000)
  const [riskPct, setRiskPct] = useState(1)
  const [stopPips, setStopPips] = useState(50)
  const [pipValuePerLot, setPipValuePerLot] = useState(getPipValuePerLot(instrument))

  useEffect(() => {
    setPipValuePerLot(getPipValuePerLot(instrument))
  }, [instrument])

  // Sync with store selection
  useEffect(() => {
    if (selectedPersonalId) {
        const p = personalProfiles.find(x => x.id === selectedPersonalId)
        if (p) {
            setProfileName(p.name || '')
            setInstrument(p.instrument || 'EURUSD')
            setBalance(p.balance ?? 10000)
            setRiskPct(p.riskPct ?? 1)
            setStopPips(p.stopPips ?? 50)
            setPipValuePerLot(p.pipValuePerLot ?? getPipValuePerLot(p.instrument || 'EURUSD'))
        }
    } else {
        // Reset to defaults if nothing selected (Create New mode)
        setProfileName('Mi Cuenta')
        setInstrument('EURUSD')
        setBalance(10000)
        setRiskPct(1)
        setStopPips(50)
    }
  }, [selectedPersonalId, personalProfiles])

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
    const data = {
      name: profileName,
      instrument,
      balance: number(balance),
      riskPct: number(riskPct),
      stopPips: number(stopPips),
      pipValuePerLot: number(pipValuePerLot),
    }

    if (selectedPersonalId) {
        updatePersonalProfile(selectedPersonalId, data)
    } else {
        const id = addPersonalProfile(data)
        selectPersonalProfile(id)
    }
    if (onClose) onClose()
  }

  function handleLoadProfile(id) {
    selectPersonalProfile(id)
    // The useEffect will handle the rest
  }

  function handleDeleteProfile() {
    if (selectedPersonalId) deletePersonalProfile(selectedPersonalId)
  }

  return (
    <div className="panel">
      <Box>
        <Card title="Perfil">
          <SimpleGrid columns={2} gap={6}>
            <Box>
              <Text fontSize="sm" fontWeight="medium" mb={1}>Seleccionar perfil</Text>
              <NativeSelect.Root>
                <NativeSelect.Field value={selectedPersonalId} onChange={(e) => handleLoadProfile(e.currentTarget.value)}>
                  <option value="">(ninguno)</option>
                  {(personalProfiles || []).map(p => (
                    <option key={p.id} value={p.id}>{p.name || 'Sin nombre'}</option>
                  ))}
                </NativeSelect.Field>
                <NativeSelect.Indicator />
              </NativeSelect.Root>
            </Box>
            <Box>
              <Text fontSize="sm" fontWeight="medium" mb={1}>Nombre</Text>
              <Input size="sm" value={profileName} onChange={e => setProfileName(e.target.value)} placeholder="Mi Cuenta" />
            </Box>
            <Flex gap={3} mt={2}>
              <Button variant="solid" onClick={handleSaveProfile}>Guardar</Button>
              <Button variant="outline" onClick={handleDeleteProfile} isDisabled={!selectedPersonalId}>Eliminar seleccionado</Button>
            </Flex>
          </SimpleGrid>
        </Card>
      </Box>

      <Box mt={6}>
        <Card title="Instrumento">
          <SimpleGrid columns={2} gap={6}>
            <Box>
              <Text fontSize="sm" fontWeight="medium" mb={1}>Símbolo</Text>
              <NativeSelect.Root>
                <NativeSelect.Field value={instrument} onChange={(e) => setInstrument(e.currentTarget.value)}>
                  {INSTRUMENTS.map(i => (
                    <option key={i.symbol} value={i.symbol}>{i.symbol}</option>
                  ))}
                </NativeSelect.Field>
                <NativeSelect.Indicator />
              </NativeSelect.Root>
            </Box>
            <Box>
              <Text fontSize="sm" fontWeight="medium" mb={1}>Valor por pip (por 1 lote)</Text>
              <NumberInput size="sm" value={pipValuePerLot} min={0} step={0.01} onChange={(val) => setPipValuePerLot(val)}>
                <NumberInputField />
                <NumberInputStepper>
                  <NumberIncrementStepper />
                  <NumberDecrementStepper />
                </NumberInputStepper>
              </NumberInput>
              <Text fontSize="sm" color="gray.400">Tip: cambia el símbolo para autocompletar el valor pip por 1 lote.</Text>
            </Box>
          </SimpleGrid>
        </Card>
      </Box>

      <Box mt={3}>
        <Card title="Parámetros de riesgo">
          <SimpleGrid columns={2} spacing={6}>
            <Box>
              <Text fontSize="sm" fontWeight="medium" mb={1}>Balance</Text>
              <NumberInput size="sm" value={balance} min={0} step={10} onChange={(val)=> setBalance(val)}>
                <NumberInputField />
                <NumberInputStepper>
                  <NumberIncrementStepper />
                  <NumberDecrementStepper />
                </NumberInputStepper>
              </NumberInput>
            </Box>
            <Box>
              <Text fontSize="sm" fontWeight="medium" mb={1}>Riesgo por operación (%)</Text>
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
            <Box>
              <Text fontSize="sm" fontWeight="medium" mb={1}>WinRate (%)</Text>
              <NumberInput size="sm" value={winRatePct} min={0} max={100} step={0.1} onChange={(val)=> setWinRatePct(val)}>
                <NumberInputField />
                <NumberInputStepper>
                  <NumberIncrementStepper />
                  <NumberDecrementStepper />
                </NumberInputStepper>
              </NumberInput>
            </Box>
            <Box>
              <Text fontSize="sm" fontWeight="medium" mb={1}>Promedio ganancia</Text>
              <NumberInput size="sm" value={avgWin} min={0} step={0.01} onChange={(val)=> setAvgWin(val)}>
                <NumberInputField />
                <NumberInputStepper>
                  <NumberIncrementStepper />
                  <NumberDecrementStepper />
                </NumberInputStepper>
              </NumberInput>
            </Box>
            <Box>
              <Text fontSize="sm" fontWeight="medium" mb={1}>Promedio pérdida</Text>
              <NumberInput size="sm" value={avgLoss} min={0} step={0.01} onChange={(val)=> setAvgLoss(val)}>
                <NumberInputField />
                <NumberInputStepper>
                  <NumberIncrementStepper />
                  <NumberDecrementStepper />
                </NumberInputStepper>
              </NumberInput>
            </Box>
            <Box>
              <Text fontSize="sm" fontWeight="medium" mb={1}>Riesgo recomendado (½ Kelly)</Text>
              <Input size="sm" value={`${halfKellyPct.toFixed(2)} %`} readOnly />
            </Box>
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
