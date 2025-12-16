import React, { useMemo, useState, useRef } from 'react'
import { useStore } from '../store/useStore'
import { parseCsvFile, parseCsvText } from '../services/csv'
import Overview from '../components/Overview'
import Card from '../components/ui/Card'
import { formatCurrency } from '../shared/config/format'
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, BarChart, Bar, Tooltip } from 'recharts'
import { selectFilteredTrades, applyWeights } from '../features/trades/selectors'
import { buildEquitySeries, buildDailyPnl, computeMaxDrawdown } from '../shared/utils/series'
import FilterBar from '../components/FilterBar'
import { Box, Flex, Heading, Text, Button, Input, SimpleGrid, Stat, Icon } from '@chakra-ui/react'
import { toaster } from '../components/ui/toaster'
import { FaUpload } from 'react-icons/fa'

export default function Dashboard() {
  const {
    trades,
    setTrades,
    setHeaders,
    setRawByTicket,
    error,
    setError,
  } = useStore()
  const [fileName, setFileName] = useState('')
  const { filters, selectedStrategies } = useStore()
  const fileInputRef = useRef(null)

  const filteredTrades = useMemo(() => selectFilteredTrades(trades, filters, selectedStrategies), [trades, filters, selectedStrategies])

  const equitySeries = useMemo(() => buildEquitySeries(filteredTrades), [filteredTrades])
  const balance = equitySeries.length ? equitySeries[equitySeries.length - 1].equity : 0
  const maxDD = useMemo(() => computeMaxDrawdown(equitySeries), [equitySeries])
  const daily = useMemo(() => buildDailyPnl(filteredTrades), [filteredTrades])
  const bestDay = daily.length ? Math.max(...daily.map(d => d.pnl)) : 0
  const worstDay = daily.length ? Math.min(...daily.map(d => d.pnl)) : 0

  async function handleFile(e) {
    const file = e.target.files?.[0]
    if (!file) return
    setFileName(file.name)
    setError('')
    try {
      const { normalized, fields, rawByTicket, missing } = await parseCsvFile(file)
      if (missing.length) {
        setError(`Faltan columnas requeridas: ${missing.join(', ')}`)
        return
      }
      setHeaders(fields)
      setRawByTicket(rawByTicket)
      setTrades(normalized)
    } catch (err) {
      setError(String(err))
    }
  }

  return (
    <Box p={6}>
      <Flex direction="column" gap={6} mb={10}>
        <Flex justify="space-between" align="center" wrap="wrap" gap={4}>
          <Heading size="lg" color="white">Dashboard</Heading>
          <Flex align="center" gap={3}>
             <input 
               type="file" 
               accept=".csv" 
               ref={fileInputRef} 
               onChange={handleFile} 
               style={{ display: 'none' }} 
             />
             <Button 
               leftIcon={<Icon as={FaUpload} />} 
               colorScheme="blue" 
               onClick={() => fileInputRef.current?.click()}
               size="sm"
             >
               Subir CSV
             </Button>
             {fileName && <Text fontSize="sm" color="gray.400">{fileName}</Text>}
          </Flex>
        </Flex>
        
        <FilterBar />
        
        {error && (
          <Box bg="red.900" color="red.200" p={3} borderRadius="md" borderWidth="1px" borderColor="red.700">
            {error}
          </Box>
        )}
      </Flex>

      {filteredTrades && filteredTrades.length > 0 && (
        <Box mb={10}>
          <SimpleGrid columns={{ base: 1, md: 2, lg: 3, xl: 5 }} gap={8}>
            <Card title="Balance">
              <Stat.Root>
                <Stat.Label color="gray.400">Acumulado</Stat.Label>
                <Stat.ValueText color={balance >= 0 ? 'green.400' : 'red.400'}>{formatCurrency(balance)}</Stat.ValueText>
              </Stat.Root>
              <Box h="60px" mt={2}>
                <ResponsiveContainer>
                  <LineChart data={equitySeries} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
                    <Line type="monotone" dataKey="equity" stroke="#7c83ff" strokeWidth={2} dot={false} isAnimationActive={false} />
                  </LineChart>
                </ResponsiveContainer>
              </Box>
            </Card>

            <Card title="Max Drawdown">
              <Stat.Root>
                <Stat.Label color="gray.400">Peak→Trough</Stat.Label>
                <Stat.ValueText color="red.400">{formatCurrency(-Math.abs(maxDD))}</Stat.ValueText>
              </Stat.Root>
              <Box h="60px" mt={2}>
                <ResponsiveContainer>
                  <LineChart data={equitySeries.map(p=>({ ...p, equity:-p.equity }))} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
                    <Line type="monotone" dataKey="equity" stroke="#ef4444" strokeWidth={2} dot={false} isAnimationActive={false} />
                  </LineChart>
                </ResponsiveContainer>
              </Box>
            </Card>

            <Card title="Best Day PNL">
              <Stat.Root>
                <Stat.Label color="gray.400">Máximo diario</Stat.Label>
                <Stat.ValueText color="green.400">{formatCurrency(bestDay)}</Stat.ValueText>
              </Stat.Root>
            </Card>

            <Card title="Worst Day PNL">
              <Stat.Root>
                <Stat.Label color="gray.400">Mínimo diario</Stat.Label>
                <Stat.ValueText color="red.400">{formatCurrency(worstDay)}</Stat.ValueText>
              </Stat.Root>
            </Card>

            <Card title="Daily PNL (mini)">
              <Stat.Root>
                <Stat.Label color="gray.400">Por día</Stat.Label>
              </Stat.Root>
              <Box h="60px" mt={2}>
                <ResponsiveContainer>
                  <BarChart data={daily} margin={{ top: 2, right: 6, left: 6, bottom: 2 }}>
                    <Tooltip formatter={(value)=>[formatCurrency(value),'PNL']} cursor={{ fill: 'rgba(255,255,255,0.06)' }} contentStyle={{ backgroundColor: '#1f2937', border: 'none' }} />
                    <Bar dataKey="pnl" barSize={6} fill="#7c83ff" />
                  </BarChart>
                </ResponsiveContainer>
              </Box>
            </Card>
          </SimpleGrid>
        </Box>
      )}

      {filteredTrades && filteredTrades.length > 0 ? (
        <Overview trades={filteredTrades} />
      ) : (
        <Box 
          p={8} 
          bg="gray.800" 
          borderRadius="lg" 
          textAlign="center" 
          borderWidth="1px" 
          borderColor="gray.700"
          borderStyle="dashed"
        >
          <Text color="gray.400" fontSize="lg">
            Sube o carga un CSV para ver el dashboard con métricas, tarjetas y gráficos.
          </Text>
        </Box>
      )}
    </Box>
  )
}
