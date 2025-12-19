import React, { useMemo, useState, useEffect } from 'react'
import { 
  Input, NativeSelect, Button, SimpleGrid, Text, Box, Flex, VStack, HStack,
  Slider, Icon, Badge
} from '@chakra-ui/react'
import { FiSave, FiTrash2, FiRefreshCw, FiTarget, FiTrendingUp, FiActivity, FiDollarSign } from 'react-icons/fi'
import Card from '../../components/ui/Card'
import FancyNumberInput from '../../components/ui/FancyNumberInput'
import { formatCurrency } from '../../shared/config/format'
import { useRiskStore } from '../../store/useRiskStore'
import { INSTRUMENTS, getPipValuePerLot } from '../../shared/config/risk'
import { number, calcLotSizeStopBased, kellyFraction } from './utils'

export default function PersonalRiskForm({ onClose }) {
  const { personalProfiles, addPersonalProfile, updatePersonalProfile, deletePersonalProfile, selectedPersonalId, selectPersonalProfile } = useRiskStore()
  const [profileName, setProfileName] = useState('Mi Cuenta')

  const [instrument, setInstrument] = useState('EURUSD')
  const [balance, setBalance] = useState(10000)
  const [leverage, setLeverage] = useState(100)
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
            setLeverage(p.leverage ?? 100)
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

  const marginRequired = useMemo(() => {
    if (!lotSize || !leverage) return 0
    return (lotSize * 100000) / leverage
  }, [lotSize, leverage])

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
    <VStack spacing={6} align="stretch" maxW="1200px" mx="auto">
      {/* Header & Profile Selection */}
      <Card>
        <Flex direction={{ base: 'column', md: 'row' }} gap={6} align="flex-end">
          <Box flex={1}>
            <Text fontSize="sm" color="gray.400" mb={1}>Seleccionar perfil existente</Text>
            <NativeSelect.Root size="md">
              <NativeSelect.Field value={selectedPersonalId} onChange={(e) => handleLoadProfile(e.currentTarget.value)}>
                <option value="">-- Crear Nuevo --</option>
                {(personalProfiles || []).map(p => (
                  <option key={p.id} value={p.id}>{p.name || 'Sin nombre'} ({p.instrument})</option>
                ))}
              </NativeSelect.Field>
              <NativeSelect.Indicator />
            </NativeSelect.Root>
          </Box>
          <Box flex={1}>
            <Text fontSize="sm" color="gray.400" mb={1}>Nombre del Perfil</Text>
            <Input value={profileName} onChange={e => setProfileName(e.target.value)} placeholder="Ej. Estrategia Scalping" />
          </Box>
          <HStack>
            <Button leftIcon={<FiSave />} colorScheme="blue" onClick={handleSaveProfile}>
              Guardar
            </Button>
            {selectedPersonalId && (
              <Button leftIcon={<FiTrash2 />} colorScheme="red" variant="ghost" onClick={handleDeleteProfile}>
                Eliminar
              </Button>
            )}
          </HStack>
        </Flex>
      </Card>

      <SimpleGrid columns={{ base: 1, lg: 2 }} spacing={6}>
        
        {/* Left Column: Inputs */}
        <VStack spacing={6} align="stretch">
          <Card title="Configuración de Cuenta & Riesgo">
            <VStack spacing={5} align="stretch">
              <SimpleGrid columns={2} gap={4}>
                <Box>
                  <Text fontSize="sm" color="gray.400" mb={1}>Instrumento</Text>
                  <NativeSelect.Root size="md">
                    <NativeSelect.Field value={instrument} onChange={(e) => setInstrument(e.currentTarget.value)}>
                      {INSTRUMENTS.map(i => (
                        <option key={i.symbol} value={i.symbol}>{i.symbol}</option>
                      ))}
                    </NativeSelect.Field>
                    <NativeSelect.Indicator />
                  </NativeSelect.Root>
                </Box>
                <Box>
                  <Text fontSize="sm" color="gray.400" mb={1}>Valor Pip (1 lote)</Text>
                  <FancyNumberInput value={pipValuePerLot} min={0} step={0.01} onChange={(val) => setPipValuePerLot(val)} />
                </Box>
              </SimpleGrid>

              <Box h="1px" bg="gray.700" w="full" />

              <Box>
                <Text fontSize="sm" color="gray.400" mb={1}>Balance de Cuenta</Text>
                <FancyNumberInput size="lg" value={balance} min={0} step={100} onChange={(val)=> setBalance(val)} fieldProps={{ fontSize: 'lg', fontWeight: 'bold' }} />
              </Box>

              <Box>
                <Text fontSize="sm" color="gray.400" mb={1}>Apalancamiento (1:X)</Text>
                <FancyNumberInput value={leverage} min={1} max={1000} step={1} onChange={(val)=> setLeverage(val)} />
              </Box>

              <Box>
                <Flex justify="space-between" mb={2}>
                  <Text fontSize="sm" color="gray.400">Riesgo por Operación (%)</Text>
                  <Badge colorScheme={riskPct > 2 ? 'red' : 'green'}>{riskPct}%</Badge>
                </Flex>
                <HStack spacing={4}>
                  <Slider.Root flex="1" value={[Number(riskPct)]} min={0.1} max={10} step={0.1} onValueChange={(e) => setRiskPct(e.value[0])}>
                    <Slider.Track bg="gray.700">
                      <Slider.Range bg={riskPct > 2 ? 'red.500' : 'blue.500'} />
                    </Slider.Track>
                    <Slider.Thumb index={0} boxSize={4} />
                  </Slider.Root>
                  <FancyNumberInput w="80px" value={riskPct} min={0} max={100} step={0.1} onChange={(val)=> setRiskPct(val)} fieldProps={{ textAlign: 'center' }} />
                </HStack>
              </Box>

              <Box>
                <Flex justify="space-between" mb={1}>
                  <Text fontSize="sm" color="gray.400">Stop Loss (pips)</Text>
                </Flex>
                <FancyNumberInput value={stopPips} min={1} step={1} onChange={(val)=> setStopPips(val)} />
              </Box>
            </VStack>
          </Card>

          <Card title="Análisis Kelly (Opcional)">
             <VStack spacing={4} align="stretch">
                <Box>
                  <Flex justify="space-between" mb={1}>
                    <Text fontSize="sm" color="gray.400">Win Rate Estimado</Text>
                    <Text fontSize="sm" fontWeight="bold">{winRatePct}%</Text>
                  </Flex>
                  <Slider.Root value={[Number(winRatePct)]} min={0} max={100} step={1} onValueChange={(e) => setWinRatePct(e.value[0])}>
                    <Slider.Track bg="gray.700">
                      <Slider.Range bg="purple.500" />
                    </Slider.Track>
                    <Slider.Thumb index={0} boxSize={4} />
                  </Slider.Root>
                </Box>
                
                <SimpleGrid columns={2} gap={4}>
                   <Box>
                      <Text fontSize="sm" color="gray.400" mb={1}>Prom. Ganancia ($)</Text>
                      <FancyNumberInput size="sm" value={avgWin} min={0} step={10} onChange={(val)=> setAvgWin(val)} />
                   </Box>
                   <Box>
                      <Text fontSize="sm" color="gray.400" mb={1}>Prom. Pérdida ($)</Text>
                      <FancyNumberInput size="sm" value={avgLoss} min={0} step={10} onChange={(val)=> setAvgLoss(val)} />
                   </Box>
                </SimpleGrid>
                
                <Box bg="whiteAlpha.50" p={3} borderRadius="md">
                    <HStack justify="space-between">
                        <Text fontSize="sm">Kelly Sugerido (½):</Text>
                        <Text fontWeight="bold" color={halfKellyPct > 0 ? "green.300" : "red.300"}>
                            {halfKellyPct.toFixed(2)}%
                        </Text>
                    </HStack>
                    <Text fontSize="xs" color="gray.500" mt={1}>
                        Basado en tus métricas esperadas.
                    </Text>
                </Box>
             </VStack>
          </Card>
        </VStack>

        {/* Right Column: Results & Feedback */}
        <VStack spacing={6} align="stretch">
            <Card h="full">
                <VStack spacing={8} align="stretch" h="full" justify="center">
                    <Box textAlign="center">
                        <Icon as={FiTarget} boxSize={8} color="blue.400" mb={2} />
                        <Text color="gray.400" fontSize="sm" textTransform="uppercase" letterSpacing="wide">Tamaño de Posición</Text>
                        <Text fontSize="5xl" fontWeight="bold" lineHeight="1" my={2} bgGradient="linear(to-r, blue.400, purple.400)" bgClip="text">
                            {lotSize.toFixed(2)}
                        </Text>
                        <Text fontSize="xl" color="gray.300">Lotes</Text>
                    </Box>

                    <Box h="1px" bg="gray.700" w="full" />

                    <SimpleGrid columns={2} spacing={8}>
                        <Box textAlign="center">
                             <Icon as={FiDollarSign} boxSize={5} color="red.400" mb={1} />
                             <Text color="gray.400" fontSize="xs">Riesgo Monetario</Text>
                             <Text fontSize="xl" fontWeight="semibold">{formatCurrency(riskAmount)}</Text>
                        </Box>
                        <Box textAlign="center">
                             <Icon as={FiActivity} boxSize={5} color="green.400" mb={1} />
                             <Text color="gray.400" fontSize="xs">Exposición</Text>
                             <Text fontSize="xl" fontWeight="semibold">{riskPct}%</Text>
                        </Box>
                    </SimpleGrid>

                    <Box bg="blue.900" p={4} borderRadius="md" mt={4}>
                        <Flex gap={3} align="flex-start">
                            <Icon as={FiTrendingUp} color="blue.300" mt={1} />
                            <Box>
                                <Text fontSize="sm" fontWeight="bold" color="blue.200" mb={1}>Resumen de la Operación</Text>
                                <Text fontSize="sm" color="blue.100">
                                    Con un balance de <strong>{formatCurrency(balance)}</strong> y un stop de <strong>{stopPips} pips</strong>, 
                                    operar con <strong>{lotSize.toFixed(2)} lotes</strong> arriesgará exactamente <strong>{formatCurrency(riskAmount)}</strong>.
                                </Text>
                                <Text fontSize="xs" color="blue.200" mt={2}>
                                    Margen requerido aprox: <strong>{marginRequired.toFixed(2)}</strong> (Unidades Base)
                                </Text>
                            </Box>
                        </Flex>
                    </Box>
                </VStack>
            </Card>
        </VStack>

      </SimpleGrid>
    </VStack>
  )
}
