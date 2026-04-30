import React, { useMemo, useState, useEffect } from 'react'
import {
  Input, Checkbox, Button, SimpleGrid, Text, Box, Flex, VStack, HStack,
  Slider, Icon, Badge, NativeSelect
} from '@chakra-ui/react'
import {
  FiSave, FiTrash2, FiAlertTriangle, FiCheckCircle, FiInfo,
  FiDollarSign, FiActivity, FiTarget, FiTrendingDown
} from 'react-icons/fi'
import Card from '../../components/ui/Card'
import FancyNumberInput from '../../components/ui/FancyNumberInput'
import { formatCurrency } from '../../shared/config/format'
import { useRiskStore } from '../../store/useRiskStore'
import { INSTRUMENTS, FUNDED_PRESETS, getPipValuePerLot } from '../../shared/config/risk'
import { number, calcLotSizeStopBased } from './utils'

export default function FundedAccountForm({ onClose }) {
  const { fundedProfiles, addFundedProfile, updateFundedProfile, deleteFundedProfile, selectedFundedId, selectFundedProfile } = useRiskStore()
  const [profileName, setProfileName] = useState('Mi Fondeo')
  const [instrument, setInstrument] = useState('EURUSD')
  const [balance, setBalance] = useState(10000)
  const [leverage, setLeverage] = useState(100)
  const [dailyLossPct, setDailyLossPct] = useState(5)
  const [totalDdPct, setTotalDdPct] = useState(10)
  const [tradesPerDay, setTradesPerDay] = useState(3)
  const [riskPct, setRiskPct] = useState(1)
  const [stopPips, setStopPips] = useState(50)
  const [pipValuePerLot, setPipValuePerLot] = useState(getPipValuePerLot(instrument))
  const [isTrailing, setIsTrailing] = useState(false)
  const [operationType, setOperationType] = useState('all')
  const [presetId, setPresetId] = useState('preset-ftmo')

  useEffect(() => {
    setPipValuePerLot(getPipValuePerLot(instrument))
  }, [instrument])

  useEffect(() => {
    if (selectedFundedId) {
        const p = fundedProfiles.find(x => x.id === selectedFundedId)
        if (p) {
            setProfileName(p.name || '')
            setInstrument(p.instrument || 'EURUSD')
            setBalance(p.balance ?? 10000)
            setLeverage(p.leverage ?? 100)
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
        setProfileName('Mi Fondeo')
        setInstrument('EURUSD')
        setBalance(10000)
        setLeverage(100)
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

  const num = useMemo(() => ({
    balance: number(balance),
    leverage: number(leverage),
    dailyLossPct: number(dailyLossPct),
    totalDdPct: number(totalDdPct),
    tradesPerDay: Math.max(1, number(tradesPerDay, 1)),
    riskPct: number(riskPct),
    stopPips: number(stopPips),
    pipValuePerLot: number(pipValuePerLot),
  }), [balance, leverage, dailyLossPct, totalDdPct, tradesPerDay, riskPct, stopPips, pipValuePerLot])

  const dailyLossAmount = useMemo(() => num.balance * (num.dailyLossPct / 100), [num.balance, num.dailyLossPct])
  const totalDdAmount = useMemo(() => num.balance * (num.totalDdPct / 100), [num.balance, num.totalDdPct])
  const riskAmount = useMemo(() => num.balance * (num.riskPct / 100), [num.balance, num.riskPct])
  const perTradeSafePct = useMemo(() => Math.min(num.riskPct, num.dailyLossPct / num.tradesPerDay), [num.riskPct, num.dailyLossPct, num.tradesPerDay])
  const maxOpsBeforeDailyHit = useMemo(() => Math.floor(dailyLossAmount / (riskAmount || 1)) || 0, [dailyLossAmount, riskAmount])
  const ddSharePerTrade = useMemo(() => (riskAmount / (totalDdAmount || 1)) * 100, [riskAmount, totalDdAmount])

  const { lotSize: lotSizePlanned } = useMemo(() => calcLotSizeStopBased({
    balance: num.balance, riskPct: num.riskPct, stopPips: num.stopPips, pipValuePerLot: num.pipValuePerLot,
  }), [num.balance, num.riskPct, num.stopPips, num.pipValuePerLot])

  const { lotSize: lotSizeSafe } = useMemo(() => calcLotSizeStopBased({
    balance: num.balance, riskPct: perTradeSafePct, stopPips: num.stopPips, pipValuePerLot: num.pipValuePerLot,
  }), [num.balance, perTradeSafePct, num.stopPips, num.pipValuePerLot])

  const marginRequired = useMemo(() => {
    if (!lotSizeSafe || !num.leverage) return 0
    return (lotSizeSafe * 100000) / num.leverage
  }, [lotSizeSafe, num.leverage])

  const warns = []
  if (riskAmount > (dailyLossAmount / num.tradesPerDay) && num.tradesPerDay > 0) {
    warns.push({ id: 1, msg: 'El riesgo planificado supera el límite diario distribuido por trade.', type: 'error' })
  }
  if (ddSharePerTrade > 50) {
    warns.push({ id: 2, msg: 'Una operación consume más del 50% del drawdown total.', type: 'warning' })
  }
  if (num.riskPct > 2) {
    warns.push({ id: 3, msg: 'Riesgo superior al 2% — peligro de violar reglas de fondeo.', type: 'error' })
  }

  function handleSaveProfile() {
    const data = {
      name: profileName, instrument, balance: num.balance, dailyLossPct: num.dailyLossPct,
      totalDdPct: num.totalDdPct, tradesPerDay: num.tradesPerDay, riskPct: num.riskPct,
      stopPips: num.stopPips, pipValuePerLot: num.pipValuePerLot, isTrailing, operationType,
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
  }

  function handleDeleteProfile() {
    if (selectedFundedId) deleteFundedProfile(selectedFundedId)
  }

  const isNew = !selectedFundedId
  const safeRiskColor = riskAmount <= (dailyLossAmount / num.tradesPerDay) ? 'green' : 'orange'

  return (
    <VStack spacing={6} align="stretch" maxW="1200px" mx="auto">

      <Card borderColor={isNew ? 'purple.500' : 'gray.600'}>
        <Flex direction={{ base: 'column', lg: 'row' }} gap={6} align="flex-end">
          <Box flex={1} w="full">
            <Text fontSize="xs" color="gray.400" mb={1}>Seleccionar perfil</Text>
            <NativeSelect.Root size="md">
              <NativeSelect.Field value={selectedFundedId || ''} onChange={(e) => handleLoadProfile(e.target.value)}>
                <option value="">-- Crear Nuevo --</option>
                {(fundedProfiles || []).map(p => <option key={p.id} value={p.id}>{p.name || 'Sin nombre'}</option>)}
              </NativeSelect.Field>
              <NativeSelect.Indicator />
            </NativeSelect.Root>
          </Box>
          <Box flex={2} w="full">
            <Text fontSize="xs" color="gray.400" mb={1}>Nombre del Perfil</Text>
            <Input value={profileName} onChange={e => setProfileName(e.target.value)} placeholder="Ej. FTMO 100k" bg="gray.900" />
          </Box>
          <HStack flexShrink={0}>
            <Button leftIcon={<FiSave />} colorScheme="purple" onClick={handleSaveProfile} size="md">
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

      {warns.length > 0 && (
        <VStack spacing={2} align="stretch">
          {warns.map(w => (
            <Flex key={w.id} align="center" gap={3} p={3} borderRadius="md"
              bg={w.type === 'error' ? 'red.900' : 'orange.900'}
              border="1px solid" borderLeft="4px solid"
              borderLeftColor={w.type === 'error' ? 'red.400' : 'orange.400'}>
              <Icon as={FiAlertTriangle} color={w.type === 'error' ? 'red.300' : 'orange.300'} boxSize={4} flexShrink={0} />
              <Text fontSize="sm" color={w.type === 'error' ? 'red.100' : 'orange.100'}>{w.msg}</Text>
            </Flex>
          ))}
        </VStack>
      )}

      <SimpleGrid columns={{ base: 1, lg: 2 }} spacing={6}>

        <VStack spacing={5} align="stretch">
          <Card title="Instrumento">
            <VStack spacing={4} align="stretch">
              <SimpleGrid columns={2} gap={4}>
                <Box>
                  <Text fontSize="xs" color="gray.400" mb={1}>Símbolo</Text>
                  <NativeSelect.Root size="md">
                    <NativeSelect.Field value={instrument} onChange={(e) => setInstrument(e.target.value)}>
                      {INSTRUMENTS.map(i => <option key={i.symbol} value={i.symbol}>{i.symbol}</option>)}
                    </NativeSelect.Field>
                    <NativeSelect.Indicator />
                  </NativeSelect.Root>
                </Box>
                <Box>
                  <Text fontSize="xs" color="gray.400" mb={1}>Valor Pip / Lote</Text>
                  <FancyNumberInput value={pipValuePerLot} min={0} step={0.01} onChange={(val)=> setPipValuePerLot(val)} />
                </Box>
              </SimpleGrid>
              <Box>
                <Text fontSize="xs" color="gray.400" mb={2}>Tipo de operación</Text>
                <HStack>
                  {[['all','Todos'],['buy','Compra'],['sell','Venta']].map(([val, label]) => (
                    <Button key={val} size="sm" variant={operationType === val ? 'solid' : 'outline'}
                      colorScheme={operationType === val ? 'purple' : 'gray'} onClick={() => setOperationType(val)}>
                      {label}
                    </Button>
                  ))}
                </HStack>
              </Box>
            </VStack>
          </Card>

          <Card title="Presets">
            <SimpleGrid columns={2} gap={4}>
              <Box>
                <Text fontSize="xs" color="gray.400" mb={1}>Preset de reglas</Text>
                <NativeSelect.Root size="md">
                  <NativeSelect.Field value={presetId} onChange={(e) => setPresetId(e.target.value)}>
                    {FUNDED_PRESETS.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </NativeSelect.Field>
                  <NativeSelect.Indicator />
                </NativeSelect.Root>
              </Box>
              <Box display="flex" alignItems="center">
                <Checkbox.Root checked={isTrailing} onCheckedChange={(e) => setIsTrailing(!!e.checked)}>
                  <Checkbox.HiddenInput />
                  <Checkbox.Control borderColor="purple.500" />
                  <Checkbox.Label color="gray.300">Trailing Drawdown</Checkbox.Label>
                </Checkbox.Root>
              </Box>
            </SimpleGrid>
          </Card>

          <Card title="Parámetros de Riesgo">
            <VStack spacing={4} align="stretch">
              <SimpleGrid columns={2} gap={4}>
                <Box>
                  <Text fontSize="xs" color="gray.400" mb={1}>Balance</Text>
                  <FancyNumberInput size="md" value={balance} min={0} step={100} onChange={(val)=> setBalance(val)} />
                </Box>
                <Box>
                  <Text fontSize="xs" color="gray.400" mb={1}>Apalancamiento (1:X)</Text>
                  <FancyNumberInput size="md" value={leverage} min={1} max={1000} step={1} onChange={(val)=> setLeverage(val)} />
                </Box>
              </SimpleGrid>

              <Box>
                <Flex justify="space-between" mb={1}>
                  <Text fontSize="xs" color="gray.400">Riesgo Planificado</Text>
                  <Badge colorScheme={num.riskPct > 2 ? 'red' : 'purple'}>{num.riskPct}%</Badge>
                </Flex>
                <HStack spacing={3}>
                  <Slider.Root flex="1" value={[num.riskPct]} min={0.1} max={10} step={0.1} onValueChange={(e) => setRiskPct(e.value[0])}>
                    <Slider.Track bg="gray.700" h="8px" borderRadius="full">
                      <Slider.Range bgGradient="linear(to-r, purple.600, purple.400)" borderRadius="full" />
                    </Slider.Track>
                    <Slider.Thumb index={0} boxSize={5} bg="white" />
                  </Slider.Root>
                  <Box w="80px"><FancyNumberInput size="sm" value={riskPct} min={0} max={100} step={0.1} onChange={(val)=> setRiskPct(val)} fieldProps={{ textAlign: 'center', fontWeight: 'bold' }} /></Box>
                </HStack>
              </Box>

              <Box>
                <Text fontSize="xs" color="gray.400" mb={1}>Stop Loss (pips)</Text>
                <FancyNumberInput size="md" value={stopPips} min={0} step={1} onChange={(val)=> setStopPips(val)} />
              </Box>

              <SimpleGrid columns={2} gap={4}>
                <Box>
                  <Text fontSize="xs" color="gray.400" mb={1}>Pérdida Diaria Máx. (%)</Text>
                  <FancyNumberInput size="md" value={dailyLossPct} min={0} max={100} step={0.1} onChange={(val)=> setDailyLossPct(val)} />
                </Box>
                <Box>
                  <Text fontSize="xs" color="gray.400" mb={1}>Drawdown Total Máx. (%)</Text>
                  <FancyNumberInput size="md" value={totalDdPct} min={0} max={100} step={0.1} onChange={(val)=> setTotalDdPct(val)} />
                </Box>
              </SimpleGrid>

              <Box>
                <Text fontSize="xs" color="gray.400" mb={1}>Trades Planificados / Día</Text>
                <FancyNumberInput size="md" value={tradesPerDay} min={1} step={1} onChange={(val)=> setTradesPerDay(val)} />
              </Box>
            </VStack>
          </Card>
        </VStack>

        <VStack spacing={5} align="stretch">
          <Card h="full" borderColor="purple.500" borderWidth="2px" bgGradient="linear(to-br, gray.900, gray.800)">
            <VStack spacing={6} align="stretch" justify="center" h="full">
              <SimpleGrid columns={2} spacing={4}>
                <Box bg="orange.900" p={4} borderRadius="lg" border="1px solid" borderColor="orange.800" textAlign="center">
                  <Icon as={FiTrendingDown} boxSize={5} color="orange.300" mb={2} />
                  <Text fontSize="xs" color="orange.300">Límite Diario</Text>
                  <Text fontSize="xl" fontWeight="bold" color="orange.200">{formatCurrency(dailyLossAmount)}</Text>
                  <Text fontSize="xs" color="orange.400">({num.dailyLossPct}%)</Text>
                </Box>
                <Box bg="red.900" p={4} borderRadius="lg" border="1px solid" borderColor="red.800" textAlign="center">
                  <Icon as={FiTrendingDown} boxSize={5} color="red.300" mb={2} />
                  <Text fontSize="xs" color="red.300">DD TotalMáximo</Text>
                  <Text fontSize="xl" fontWeight="bold" color="red.200">{formatCurrency(totalDdAmount)}</Text>
                  <Text fontSize="xs" color="red.400">({num.totalDdPct}%)</Text>
                </Box>
              </SimpleGrid>

              <SimpleGrid columns={3} spacing={3}>
                <Box bg="gray.800" p={3} borderRadius="md" textAlign="center">
                  <Text fontSize="xs" color="gray.400">Riesgo / Trade</Text>
                  <Text fontSize="sm" fontWeight="bold" color={safeRiskColor === 'green' ? 'green.200' : 'orange.200'}>{formatCurrency(riskAmount)}</Text>
                </Box>
                <Box bg="gray.800" p={3} borderRadius="md" textAlign="center">
                  <Text fontSize="xs" color="gray.400">Trades hasta DD Diario</Text>
                  <Text fontSize="sm" fontWeight="bold" color={maxOpsBeforeDailyHit <= 3 ? 'red.200' : 'gray.100'}>{maxOpsBeforeDailyHit}</Text>
                </Box>
                <Box bg="gray.800" p={3} borderRadius="md" textAlign="center">
                  <Text fontSize="xs" color="gray.400">DD / Trade</Text>
                  <Text fontSize="sm" fontWeight="bold" color={ddSharePerTrade > 50 ? 'red.200' : 'gray.100'}>{ddSharePerTrade.toFixed(1)}%</Text>
                </Box>
              </SimpleGrid>

              <Box h="1px" bg="gray.700" w="full" />

              <Box textAlign="center">
                <Flex justify="center" mb={2}>
                  <Box p={3} bg="purple.900" borderRadius="full">
                    <Icon as={FiTarget} boxSize={7} color="purple.300" />
                  </Box>
                </Flex>
                <Text fontSize="xs" color="gray.400" textTransform="uppercase" letterSpacing="wide">Tamaño de Posición</Text>
                <HStack justify="center" spacing={4} mt={1}>
                  <Box textAlign="center">
                    <Text fontSize="2xl" fontWeight="bold" color="blue.300">{lotSizePlanned.toFixed(2)}</Text>
                    <Text fontSize="xs" color="gray.500">lotes planif.</Text>
                  </Box>
                  <Box w="1px" h="40px" bg="gray.600" />
                  <Box textAlign="center">
                    <Text fontSize="2xl" fontWeight="bold" color={lotSizeSafe < lotSizePlanned ? 'orange.300' : 'green.300'}>{lotSizeSafe.toFixed(2)}</Text>
                    <Text fontSize="xs" color="gray.500">lotes seguro</Text>
                  </Box>
                </HStack>
              </Box>

              <Box bg={isTrailing ? 'purple.900' : 'blue.900'} p={4} borderRadius="lg" border="1px solid" borderColor={isTrailing ? 'purple.700' : 'blue.800'}>
                <Flex gap={3} align="flex-start">
                  <Icon as={FiInfo} color={isTrailing ? 'purple.300' : 'blue.300'} mt={1} boxSize={4} />
                  <Box>
                    <Text fontSize="sm" fontWeight="bold" color={isTrailing ? 'purple.200' : 'blue.200'} mb={1}>
                      {isTrailing ? 'Trailing Drawdown Activado' : 'Resumen del Plan'}
                    </Text>
                    <Text fontSize="sm" color={isTrailing ? 'purple.100' : 'blue.100'}>
                      Safe = min(riesgo%, {num.dailyLossPct}%/{num.tradesPerDay}) = <strong>{perTradeSafePct.toFixed(2)}%</strong> por trade
                    </Text>
                    <Text fontSize="xs" color={isTrailing ? 'purple.200' : 'blue.200'} mt={1}>
                      Margen requerido: ~{marginRequired.toFixed(0)} unidades base
                    </Text>
                  </Box>
                </Flex>
              </Box>

              {isTrailing && (
                <Box bg="gray.800" p={3} borderRadius="md" border="1px solid" borderColor="gray.700">
                  <Flex align="center" gap={2}>
                    <Icon as={FiInfo} color="purple.300" boxSize={3} />
                    <Text fontSize="xs" color="gray.400">
                      El trailing se basa en el máximo de equity — ajusta el riesgo conforme la cuenta suba.
                    </Text>
                  </Flex>
                </Box>
              )}
            </VStack>
          </Card>
        </VStack>
      </SimpleGrid>
    </VStack>
  )
}
