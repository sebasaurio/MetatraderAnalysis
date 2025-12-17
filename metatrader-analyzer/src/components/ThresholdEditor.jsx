import { useEffect, useMemo, useState } from 'react'
import { 
  Box, Table, Button, HStack, Text
} from '@chakra-ui/react'
import Card from './ui/Card'
import FancyNumberInput from './ui/FancyNumberInput'
import { DEFAULT_ALERT_THRESHOLDS, getAlertThresholds, setAlertThresholds } from '../shared/config/alerts'

export default function ThresholdEditor() {
  const initial = useMemo(() => getAlertThresholds(), [])
  const [th, setTh] = useState(initial)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    setSaved(false)
  }, [th])

  function handleChange(path, value) {
    setTh(prev => {
      const next = { ...prev }
      const [group, key] = path.split('.')
      next[group] = { ...(next[group] || {}), [key]: value }
      return next
    })
  }

  function save() {
    setAlertThresholds(th)
    setSaved(true)
  }

  function reset() {
    setTh(DEFAULT_ALERT_THRESHOLDS)
    setAlertThresholds(DEFAULT_ALERT_THRESHOLDS)
    setSaved(true)
  }

  return (
    <Card title="Umbrales de Gating">
      <Box overflowX="auto" mb={4}>
        <Table.Root size="sm" variant="outline" interactive>
          <Table.Header>
            <Table.Row bg="gray.900">
              <Table.ColumnHeader color="gray.400">Métrica</Table.ColumnHeader>
              <Table.ColumnHeader color="gray.400">Warning</Table.ColumnHeader>
              <Table.ColumnHeader color="gray.400">Critical</Table.ColumnHeader>
            </Table.Row>
          </Table.Header>
          <Table.Body>
            <Table.Row _hover={{ bg: 'whiteAlpha.100' }}>
              <Table.Cell>Profit Factor</Table.Cell>
              <Table.Cell>
                <FancyNumberInput size="sm" step={0.1} value={th.profitFactor.warning}
                  onChange={(val) => handleChange('profitFactor.warning', Number(val))}
                  width="100px" />
              </Table.Cell>
              <Table.Cell>
                <FancyNumberInput size="sm" step={0.1} value={th.profitFactor.critical}
                  onChange={(val) => handleChange('profitFactor.critical', Number(val))}
                  width="100px" />
              </Table.Cell>
            </Table.Row>
            <Table.Row _hover={{ bg: 'whiteAlpha.100' }}>
              <Table.Cell>Win Rate (%)</Table.Cell>
              <Table.Cell>
                 <FancyNumberInput size="sm" step={1} value={th.winRatePct.warning}
                  onChange={(val) => handleChange('winRatePct.warning', Number(val))}
                  width="100px" />
              </Table.Cell>
              <Table.Cell>
                 <FancyNumberInput size="sm" step={1} value={th.winRatePct.critical}
                  onChange={(val) => handleChange('winRatePct.critical', Number(val))}
                  width="100px" />
              </Table.Cell>
            </Table.Row>
            <Table.Row _hover={{ bg: 'whiteAlpha.100' }}>
              <Table.Cell>DD × mediana beneficio abs</Table.Cell>
              <Table.Cell>
                 <FancyNumberInput size="sm" step={1} value={th.drawdownMultipleOfMedianProfitAbs.warning}
                  onChange={(val) => handleChange('drawdownMultipleOfMedianProfitAbs.warning', Number(val))}
                  width="100px" />
              </Table.Cell>
              <Table.Cell>
                 <FancyNumberInput size="sm" step={1} value={th.drawdownMultipleOfMedianProfitAbs.critical}
                  onChange={(val) => handleChange('drawdownMultipleOfMedianProfitAbs.critical', Number(val))}
                  width="100px" />
              </Table.Cell>
            </Table.Row>
          </Table.Body>
        </Table.Root>
      </Box>
      <HStack gap={4}>
        <Button size="sm" colorScheme="blue" onClick={save}>Guardar</Button>
        <Button size="sm" variant="ghost" onClick={reset}>Restablecer</Button>
        {saved && <Text fontSize="sm" color="green.400">Guardado</Text>}
      </HStack>
    </Card>
  )
}
