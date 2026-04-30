import React, { useMemo, useState, useEffect } from 'react'
import {
  Input, NativeSelect, Button, SimpleGrid, Text, Box, Flex, VStack, HStack,
  Slider, Icon, Badge, Progress, Tooltip
} from '@chakra-ui/react'
import { FiSave, FiTrash2, FiTarget, FiTrendingUp, FiActivity, FiDollarSign, FiAlertTriangle, FiCheckCircle, FiInfo } from 'react-icons/fi'
import Card from '../../components/ui/Card'
import FancyNumberInput from '../../components/ui/FancyNumberInput'
import { formatCurrency } from '../../shared/config/format'
import { useRiskStore } from '../../store/useRiskStore'
import { INSTRUMENTS, getPipValuePerLot } from '../../shared/config/risk'
import { number, calcLotSizeStopBased, kellyFraction } from './utils'

const RISK_LEVELS = [
  { max: 0.5, label: 'Conservador', color: 'green', colorScheme: 'green' },
  { max: 1,   label: 'Bajo',       color: 'teal',  colorScheme: 'teal'  },
  { max: 2,   label: 'Moderado',   color: 'yellow',colorScheme: 'yellow' },
  { max: 5,   label: 'Alto',       color: 'orange',colorScheme: 'orange' },
  { max: Infinity, label: 'Extremo', color: 'red', colorScheme: 'red' },
]

function getRiskInfo(pct) {
  const level = RISK_LEVELS.find(l => pct <= l.max) || RISK_LEVELS[RISK_LEVELS.length - 1]
  return level
}

export default function PersonalRiskForm({ onClose }) {
  const { personalProfiles, addPersonalProfile, updatePersonalProfile, deletePersonalProfile, selectedPersonalId, selectPersonalProfile } = useRiskStore()
  const [profileName, setProfileName] = useState('Mi Cuenta')
  const [instrument, setInstrument] = useState('EURUSD')
  const [balance, setBalance] = useState(10000)
  const [leverage, setLeverage] = useState(100)
  const [riskPct, setRiskPct] = useState(1)
  const [stopPips, setStopPips] = useState(50)
  const [pipValuePerLot, setPipValuePerLot] = useState(getPipValuePerLot(instrument))
  const [winRatePct, setWinRatePct] = useState(50)
  const [avgWin, setAvgWin] = useState(2)
  const [avgLoss, setAvgLoss] = useState(1)

  useEffect(() => {
    setPipValuePerLot(getPipValuePerLot(instrument))
  }, [instrument])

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
        setProfileName('Mi Cuenta')
        setInstrument('EURUSD')
        setBalance(10000)
        setRiskPct(1)
        setStopPips(50)
    }
  }, [selectedPersonalId, personalProfiles])

  const num = useMemo(() => ({
    balance: number(balance),
    leverage: number(leverage),
    riskPct: number(riskPct),
    stopPips: number(stopPips),
    pipValuePerLot: number(pipValuePerLot),
    avgWin: number(avgWin),
    avgLoss: number(avgLoss),
  }), [balance, leverage, riskPct, stopPips, pipValuePerLot, avgWin, avgLoss])

  const { riskAmount, lotSize } = useMemo(() => calcLotSizeStopBased({
    balance: num.balance,
    riskPct: num.riskPct,
    stopPips: num.stopPips,
    pipValuePerLot: num.pipValuePerLot,
  }), [num.balance, num.riskPct, num.stopPips, num.pipValuePerLot])

  const kelly = useMemo(() => kellyFraction({ winRatePct, avgWin: num.avgWin, avgLoss: num.avgLoss }), [winRatePct, num.avgWin, num.avgLoss])
  const halfKellyPct = kelly * 50
  const kellyPct = kelly * 100

  const marginRequired = useMemo(() => {
    if (!lotSize || !num.leverage) return 0
    return (lotSize * 100000) / num.leverage
  }, [lotSize, num.leverage])

  const riskInfo = getRiskInfo(num.riskPct)
  const riskProgress = Math.min((num.riskPct / 5) * 100, 100)
  const isNew = !selectedPersonalId

  function handleSaveProfile() {
    const data = {
      name: profileName,
      instrument,
      balance: num.balance,
      riskPct: num.riskPct,
      stopPips: num.stopPips,
      pipValuePerLot: num.pipValuePerLot,
    }
    if (isNew) {
        const id = addPersonalProfile(data)
        selectPersonalProfile(id)
    } else {
        updatePersonalProfile(selectedPersonalId, data)
    }
    if (onClose) onClose()
  }

  function handleLoadProfile(id) {
    selectPersonalProfile(id)
  }

  function handleDeleteProfile() {
    if (selectedPersonalId) deletePersonalProfile(selectedPersonalId)
  }

  const isDanger = num.riskPct > 2

  return (
    <VStack spacing={6} align="stretch" maxW="1200px" mx="auto">
      {/* Profile Header Card */}
      <Card borderColor={isNew ? 'blue.500' : 'gray.600'}>
        <Flex direction={{ base: 'column', lg: 'row' }} gap={6} align="flex-end">
          <Box flex={1} w="full">
            <Text fontSize="xs" color="gray.400" mb={1}>Seleccionar perfil</Text>
            <NativeSelect.Root size="md">
              <NativeSelect.Field value={selectedPersonalId || ''} onChange={(e) => handleLoadProfile(e.target.value)}>
                <option value="">-- Crear Nuevo --</option>
                {(personalProfiles || []).map(p => (
                  <option key={p.id} value={p.id}>{p.name || 'Sin nombre'} ({p.instrument})</option>
                ))}
              </NativeSelect.Field>
              <NativeSelect.Indicator />
            </NativeSelect.Root>
          </Box>
          <Box flex={2} w="full">
            <Text fontSize="xs" color="gray.400" mb={1}>Nombre del Perfil</Text>
            <Input value={profileName} onChange={e => setProfileName(e.target.value)} placeholder="Ej. Scalping EURUSD" bg="gray.900" />
          </Box>
          <HStack flexShrink={0}>
            <Button leftIcon={<FiSave />} colorScheme="blue" onClick={handleSaveProfile} size="md">
              {isNew ? 'Crear' : 'Actualizar'}
            </Button>
            {!isNew && (
              <Button leftIcon={<FiTrash2 />} colorScheme="red" variant="ghost" onClick={handleDeleteProfile} size="md">
                Eliminar
              </Button>
            )}
          </HStack>
        </Flex>
      </Card>

      <SimpleGrid columns={{ base: 1, lg: 2 }} spacing={6}>

        {/* LEFT — Inputs */}
        <VStack spacing={5} align="stretch">

          <Card
            borderColor={isDanger ? 'red.500' : 'blue.500'}
            borderWidth={isDanger ? '2px' : '1px'}
            title="Configuración de Cuenta"
          >
            <VStack spacing={5} align="stretch">
              <SimpleGrid columns={2} gap={4}>
                <Box>
                  <Text fontSize="xs" color="gray.400" mb={1}>Instrumento</Text>
                  <NativeSelect.Root size="md">
                    <NativeSelect.Field value={instrument} onChange={(e) => setInstrument(e.target.value)}>
                      {INSTRUMENTS.map(i => <option key={i.symbol} value={i.symbol}>{i.symbol}</option>)}
                    </NativeSelect.Field>
                    <NativeSelect.Indicator />
                  </NativeSelect.Root>
                </Box>
                <Box>
                  <Text fontSize="xs" color="gray.400" mb={1}>Valor Pip / Lote</Text>
                  <FancyNumberInput value={pipValuePerLot} min={0} step={0.01} onChange={(val) => setPipValuePerLot(val)} />
                </Box>
              </SimpleGrid>

              <Box>
                <Flex justify="space-between" mb={1}>
                  <Text fontSize="xs" color="gray.400">Balance</Text>
                  <Text fontSize="sm" fontWeight="bold">{formatCurrency(num.balance)}</Text>
                </Flex>
                <FancyNumberInput
                  size="lg"
                  value={balance}
                  min={0} step={100}
                  onChange={(val)=> setBalance(val)}
                  fieldProps={{ fontSize: 'xl', fontWeight: 'bold' }}
                />
              </Box>

              <Box>
                <Flex justify="space-between" mb={1}>
                  <Text fontSize="xs" color="gray.400">Apalancamiento</Text>
                  <Text fontSize="sm" fontWeight="bold">1:{num.leverage}</Text>
                </Flex>
                <FancyNumberInput value={leverage} min={1} max={1000} step={1} onChange={(val)=> setLeverage(val)} />
              </Box>

              <Box>
                <Flex justify="space-between" mb={2} align="center">
                  <Text fontSize="xs" color="gray.400">Riesgo por Operación</Text>
                  <Badge colorScheme={riskInfo.colorScheme} variant="solid" px={2} py={0.5}>{riskInfo.label} · {num.riskPct}%</Badge>
                </Flex>
                <HStack spacing={4}>
                  <Slider.Root flex="1" value={[num.riskPct]} min={0.1} max={10} step={0.1} onValueChange={(e) => setRiskPct(e.value[0])}>
                    <Slider.Track bg="gray.700" h="8px" borderRadius="full">
                      <Slider.Range bgGradient={isDanger ? 'linear(to-r, red.600, red.400)' : 'linear(to-r, blue.600, blue.400)'} borderRadius="full" />
                    </Slider.Track>
                    <Slider.Thumb index={0} boxSize={5} bg="white" />
                  </Slider.Root>
                  <Box w="85px">
                    <FancyNumberInput value={riskPct} min={0} max={100} step={0.1} onChange={(val)=> setRiskPct(val)} fieldProps={{ textAlign: 'center', fontWeight: 'bold' }} />
                  </Box>
                </HStack>
                {isDanger && (
                  <Flex align="center" gap={1} mt={2} color="red.300">
                    <Icon as={FiAlertTriangle} boxSize={3} />
                    <Text fontSize="xs">Riesgo superior al 2% — considera reducir</Text>
                  </Flex>
                )}
              </Box>

              <Box>
                <Text fontSize="xs" color="gray.400" mb={1}>Stop Loss (pips)</Text>
                <FancyNumberInput value={stopPips} min={1} step={1} onChange={(val)=> setStopPips(val)} />
              </Box>
            </VStack>
          </Card>

          <Card title="Análisis Kelly">
            <VStack spacing={4} align="stretch">
              <SimpleGrid columns={2} gap={4}>
                <Box>
                  <Flex justify="space-between" mb={1}>
                    <Text fontSize="xs" color="gray.400">Win Rate</Text>
                    <Text fontSize="sm" fontWeight="bold">{winRatePct}%</Text>
                  </Flex>
                  <Slider.Root value={[Number(winRatePct)]} min={0} max={100} step={1} onValueChange={(e) => setWinRatePct(e.value[0])}>
                    <Slider.Track bg="gray.700" h="6px" borderRadius="full">
                      <Slider.Range bg="purple.500" borderRadius="full" />
                    </Slider.Track>
                    <Slider.Thumb index={0} boxSize={4} bg="white" />
                  </Slider.Root>
                </Box>
                <Box>
                  <Text fontSize="xs" color="gray.400" mb={1}>Ganancia Promedio ($)</Text>
                  <FancyNumberInput size="sm" value={avgWin} min={0} step={10} onChange={(val)=> setAvgWin(val)} />
                </Box>
              </SimpleGrid>
              <Box>
                <Text fontSize="xs" color="gray.400" mb={1}>Pérdida Promedio ($)</Text>
                <FancyNumberInput size="sm" value={avgLoss} min={0} step={10} onChange={(val)=> setAvgLoss(val)} />
              </Box>

              <Box bg="purple.900" p={3} borderRadius="md" border="1px solid" borderColor="purple.700">
                <SimpleGrid columns={2} spacing={4}>
                  <Box textAlign="center">
                    <Text fontSize="xs" color="purple.300">Kelly Completo</Text>
                    <Text fontSize="xl" fontWeight="bold" color={kellyPct > 0 ? 'green.300' : 'red.300'}>
                      {kellyPct.toFixed(1)}%
                    </Text>
                  </Box>
                  <Box textAlign="center">
                    <Text fontSize="xs" color="purple.300">½ Kelly (Recomendado)</Text>
                    <Text fontSize="xl" fontWeight="bold" color={halfKellyPct > 0 ? 'green.300' : 'red.300'}>
                      {halfKellyPct.toFixed(1)}%
                    </Text>
                  </Box>
                </SimpleGrid>
                <Text fontSize="xs" color="purple.200" mt={2}>
                  {kelly <= 0
                    ? '⚠️ Expectancy negativa — Kelly no aplica.'
                    : `Con ${winRatePct}% WR y R:R ${(num.avgWin / num.avgLoss).toFixed(2)}, tu Kelly óptimo es ${kellyPct.toFixed(1)}%.`}
                </Text>
              </Box>
            </VStack>
          </Card>
        </VStack>

        {/* RIGHT — Results */}
        <VStack spacing={5} align="stretch">
          <Card
            h="full"
            borderColor="blue.500"
            borderWidth="2px"
            bgGradient="linear(to-br, gray.900, gray.800)"
          >
            <VStack spacing={6} align="stretch" justify="center" h="full">
              <Box textAlign="center">
                <Flex justify="center" mb={2}>
                  <Box p={3} bg="blue.900" borderRadius="full">
                    <Icon as={FiTarget} boxSize={7} color="blue.300" />
                  </Box>
                </Flex>
                <Text fontSize="xs" color="gray.400" textTransform="uppercase" letterSpacing="wide">Tamaño de Posición</Text>
                <Text
                  fontSize="5xl"
                  fontWeight="bold"
                  lineHeight="1"
                  bgGradient={`linear(to-r, blue.400, ${isDanger ? 'red.400' : 'purple.400'})`}
                  bgClip="text"
                >
                  {lotSize.toFixed(2)}
                </Text>
                <Text fontSize="xl" color="gray.300" mt={1}>Lotes</Text>
              </Box>

              <Progress.Root value={riskProgress} size="lg" borderRadius="full">
                <Progress.Track bg="gray.800" h="10px">
                  <Progress.Range
                    bgGradient={isDanger ? 'linear(to-r, red.600, red.400)' : 'linear(to-r, green.600, green.400)'}
                    borderRadius="full"
                  />
                </Progress.Track>
              </Progress.Root>

              <SimpleGrid columns={2} spacing={4}>
                <Box bg="red.900" p={4} borderRadius="lg" border="1px solid" borderColor="red.800" textAlign="center">
                  <Icon as={FiDollarSign} boxSize={4} color="red.300" mb={1} />
                  <Text fontSize="xs" color="red.300">Riesgo por Trade</Text>
                  <Text fontSize="xl" fontWeight="bold" color="red.200">{formatCurrency(riskAmount)}</Text>
                </Box>
                <Box bg="green.900" p={4} borderRadius="lg" border="1px solid" borderColor="green.800" textAlign="center">
                  <Icon as={FiActivity} boxSize={4} color="green.300" mb={1} />
                  <Text fontSize="xs" color="green.300">Exposición</Text>
                  <Text fontSize="xl" fontWeight="bold" color="green.200">{num.riskPct}%</Text>
                </Box>
              </SimpleGrid>

              <Box bg="blue.900" p={4} borderRadius="lg" border="1px solid" borderColor="blue.800">
                <Flex gap={3} align="flex-start">
                  <Icon as={FiTrendingUp} color="blue.300" mt={1} boxSize={4} />
                  <Box>
                    <Text fontSize="sm" fontWeight="bold" color="blue.200" mb={1}>Plan de la Operación</Text>
                    <Text fontSize="sm" color="blue.100">
                      Balance <Text as="span" fontWeight="bold">{formatCurrency(num.balance)}</Text> · Stop <Text as="span" fontWeight="bold">{num.stopPips} pips</Text>
                    </Text>
                    <Text fontSize="sm" color="blue.100" mt={1}>
                      Tamaño: <Text as="span" fontWeight="bold">{lotSize.toFixed(2)} lotes</Text> · Arriesga <Text as="span" fontWeight="bold">{formatCurrency(riskAmount)}</Text>
                    </Text>
                    <Text fontSize="xs" color="blue.200" mt={2}>
                      Margen requerido: <Text as="span" fontWeight="bold">{marginRequired.toFixed(0)}</Text> unidades base · Leverage 1:{num.leverage}
                    </Text>
                  </Box>
                </Flex>
              </Box>

              <SimpleGrid columns={2} spacing={4}>
                <Box>
                  <Text fontSize="xs" color="gray.500">Pip Valor / Lote</Text>
                  <Text fontSize="sm" fontWeight="semibold">{num.pipValuePerLot}</Text>
                </Box>
                <Box>
                  <Text fontSize="xs" color="gray.500">$ por Pip</Text>
                  <Text fontSize="sm" fontWeight="semibold">{(lotSize * num.pipValuePerLot).toFixed(2)}</Text>
                </Box>
              </SimpleGrid>
            </VStack>
          </Card>
        </VStack>
      </SimpleGrid>
    </VStack>
  )
}
