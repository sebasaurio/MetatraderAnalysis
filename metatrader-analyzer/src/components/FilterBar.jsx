import { useMemo } from 'react'
import Select from 'react-select'
import { useStore } from '../store/useStore'
import { Flex, Box, Input, Button, NativeSelect, Text, VStack, HStack } from '@chakra-ui/react'

export default function FilterBar() {
  const { trades, filters, setFilters, selectedStrategies, setSelectedStrategies } = useStore()

  const stripBrackets = (s) => String(s ?? '').replace(/\[[^\]]*\]/g, '').trim()

  const symbols = useMemo(() => {
    const s = new Set()
    for (const t of trades) if (t.symbol) s.add(t.symbol)
    return Array.from(s).sort()
  }, [trades])

  const strategies = useMemo(() => {
    const s = new Set()
    for (const t of trades) if (t.strategy) s.add(t.strategy)
    return Array.from(s).sort()
  }, [trades])

  const strategyOptions = useMemo(() => strategies.map(st => ({ value: st, label: stripBrackets(st) })), [strategies])
  const symbolOptions = useMemo(() => symbols.map(sb => ({ value: sb, label: stripBrackets(sb) })), [symbols])

  const dayOptions = [
    { value: 1, label: 'Lun' },
    { value: 2, label: 'Mar' },
    { value: 3, label: 'Mié' },
    { value: 4, label: 'Jue' },
    { value: 5, label: 'Vie' },
    { value: 6, label: 'Sáb' },
    { value: 0, label: 'Dom' },
  ]

  const selectStyles = {
    menuPortal: (base) => ({ ...base, zIndex: 9999 }),
    menu: (base) => ({
      ...base,
      backgroundColor: 'var(--panel)',
      border: '1px solid var(--border)',
      boxShadow: '0 8px 24px rgba(0,0,0,0.35)'
    }),
    menuList: (base) => ({ ...base, backgroundColor: 'var(--panel)', padding: 4 }),
    control: (base, state) => ({
      ...base,
      minHeight: 34,
      borderRadius: 8,
      backgroundColor: '#111827',
      borderColor: state.isFocused ? 'var(--accent)' : 'var(--border)',
      boxShadow: state.isFocused ? '0 0 0 2px rgba(99,102,241,0.25)' : 'none',
      '&:hover': { borderColor: state.isFocused ? 'var(--accent)' : 'var(--border)' },
    }),
    valueContainer: (base) => ({ ...base, padding: '0 6px' }),
    input: (base) => ({ ...base, margin: 0, padding: 0, color: 'var(--text)' }),
    placeholder: (base) => ({ ...base, fontSize: 13, color: 'var(--muted)' }),
    singleValue: (base) => ({ ...base, fontSize: 13, color: 'var(--text)' }),
    indicatorSeparator: (base) => ({ ...base, display: 'none' }),
    dropdownIndicator: (base, state) => ({
      ...base,
      color: state.isFocused ? 'var(--text)' : 'var(--muted)',
      ':hover': { color: 'var(--text)' },
    }),
    multiValue: (base) => ({ ...base, backgroundColor: 'rgba(99,102,241,0.16)', borderRadius: 6, border: '1px solid var(--border)' }),
    multiValueLabel: (base) => ({ ...base, fontSize: 12, color: 'var(--text)' }),
    multiValueRemove: (base) => ({
      ...base,
      color: 'var(--text)',
      cursor: 'pointer',
      ':hover': { backgroundColor: 'rgba(99,102,241,0.28)', color: '#000' },
    }),
    option: (base, { isFocused, isSelected }) => ({
      ...base,
      fontSize: 13,
      backgroundColor: isSelected
        ? 'var(--accent)'
        : isFocused
        ? 'rgba(99,102,241,0.16)'
        : 'var(--panel)',
      color: isSelected ? '#fff' : 'var(--text)',
    }),
  }
  const selectTheme = (theme) => ({
    ...theme,
    borderRadius: 8,
    spacing: { ...theme.spacing, controlHeight: 34, baseUnit: 4 },
    colors: {
      ...theme.colors,
      primary: 'var(--accent)',
      primary75: '#8a8ef2',
      primary50: '#7a7ef0',
      primary25: 'rgba(99,102,241,0.16)',
      neutral0: '#111827',
      neutral5: 'var(--panel)',
      neutral10: 'var(--panel)',
      neutral20: 'var(--border)',
      neutral30: 'var(--border)',
      neutral40: 'var(--border)',
      neutral50: 'var(--muted)',
      neutral60: 'var(--muted)',
      neutral70: 'var(--muted)',
      neutral80: 'var(--text)'
    },
  })

  function setPreset(days) {
    const end = new Date()
    const start = new Date()
    start.setDate(end.getDate() - (days - 1))
    const toStr = (d) => d.toISOString().slice(0,10)
    setFilters({ ...filters, start: toStr(start), end: toStr(end) })
  }

  function clearFilters() {
    setFilters({ start: '', end: '', symbol: '', comment: '', operationType: 'all' })
    setSelectedStrategies([])
  }

  return (
    <Flex wrap="wrap" gap={4} mt={2} alignItems="flex-end" bg="gray.900" p={4} borderRadius="md" borderWidth="1px" borderColor="gray.700">
      <VStack align="start" spacing={0}>
        <Text fontSize="xs" color="gray.400" mb={1}>Inicio</Text>
        <Input 
          type="date" 
          size="sm"
          value={filters.start} 
          onChange={(e)=>setFilters({ ...filters, start: e.target.value })} 
          borderColor="gray.700"
          _hover={{ borderColor: "blue.500" }}
          w="140px"
        />
      </VStack>
      <VStack align="start" spacing={0}>
        <Text fontSize="xs" color="gray.400" mb={1}>Fin</Text>
        <Input 
          type="date" 
          size="sm"
          value={filters.end} 
          onChange={(e)=>setFilters({ ...filters, end: e.target.value })} 
          borderColor="gray.700"
          _hover={{ borderColor: "blue.500" }}
          w="140px"
        />
      </VStack>
      <VStack align="start" spacing={0} w="200px">
        <Text fontSize="xs" color="gray.400" mb={1}>Símbolo</Text>
        <Box w="100%">
          <Select
            isClearable
            className="react-select"
            classNamePrefix="rs"
            placeholder="Selecciona..."
            options={symbolOptions}
            value={filters.symbol ? { value: filters.symbol, label: filters.symbol } : null}
            onChange={(opt) => setFilters({ ...filters, symbol: opt?.value || '' })}
            menuPortalTarget={document.body}
            styles={selectStyles}
            theme={selectTheme}
            menuPlacement="auto"
            menuShouldScrollIntoView
          />
        </Box>
      </VStack>
      <VStack align="start" spacing={0} w="240px">
        <Text fontSize="xs" color="gray.400" mb={1}>Estrategias</Text>
        <Box w="100%">
          <Select
            isMulti
            isClearable
            className="react-select"
            classNamePrefix="rs"
            placeholder="Selecciona..."
            options={strategyOptions}
            value={strategyOptions.filter(o => selectedStrategies.includes(o.value))}
            onChange={(vals) => setSelectedStrategies((vals || []).map(v => v.value))}
            menuPortalTarget={document.body}
            styles={selectStyles}
            theme={selectTheme}
            menuPlacement="auto"
            menuShouldScrollIntoView
          />
        </Box>
      </VStack>
      <VStack align="start" spacing={0}>
        <Text fontSize="xs" color="gray.400" mb={1}>Comentario</Text>
        <Input 
          type="search" 
          size="sm"
          placeholder="Contiene..." 
          value={filters.comment} 
          onChange={(e)=>setFilters({ ...filters, comment: e.target.value })}
          borderColor="gray.700"
          _hover={{ borderColor: "blue.500" }}
          w="150px"
        />
      </VStack>
      <VStack align="start" gap={0}>
        <Text fontSize="xs" color="gray.400" mb={1}>Tipo</Text>
        <NativeSelect.Root 
          size="sm"
          w="120px"
        >
          <NativeSelect.Field
            value={filters.operationType || 'all'} 
            onChange={(e)=>setFilters({ ...filters, operationType: e.target.value })}
            borderColor="gray.700"
            _hover={{ borderColor: "blue.500" }}
          >
            <option value="all">Todos</option>
            <option value="buy">Compra</option>
            <option value="sell">Venta</option>
          </NativeSelect.Field>
          <NativeSelect.Indicator />
        </NativeSelect.Root>
      </VStack>

      <VStack align="start" spacing={0} w="180px">
        <Text fontSize="xs" color="gray.400" mb={1}>Días Semana</Text>
        <Box w="100%">
          <Select
            isMulti
            isClearable
            className="react-select"
            classNamePrefix="rs"
            placeholder="Todos"
            options={dayOptions}
            value={dayOptions.filter(o => (filters.daysOfWeek || []).includes(o.value))}
            onChange={(vals) => setFilters({ ...filters, daysOfWeek: (vals || []).map(v => v.value) })}
            menuPortalTarget={document.body}
            styles={selectStyles}
            theme={selectTheme}
            menuPlacement="auto"
          />
        </Box>
      </VStack>

      <VStack align="start" spacing={0}>
        <Text fontSize="xs" color="gray.400" mb={1}>Duración (min)</Text>
        <HStack gap={1}>
           <Input 
             size="sm" 
             placeholder="Min" 
             w="60px" 
             type="number"
             value={filters.minDuration || ''}
             onChange={(e) => setFilters({ ...filters, minDuration: e.target.value })}
             borderColor="gray.700"
           />
           <Text color="gray.500">-</Text>
           <Input 
             size="sm" 
             placeholder="Max" 
             w="60px" 
             type="number"
             value={filters.maxDuration || ''}
             onChange={(e) => setFilters({ ...filters, maxDuration: e.target.value })}
             borderColor="gray.700"
           />
        </HStack>
      </VStack>

      <HStack gap={2} pb={0.5}>
        <Button size="sm" variant="outline" onClick={()=>setPreset(7)} colorScheme="gray">7D</Button>
        <Button size="sm" variant="outline" onClick={()=>setPreset(30)} colorScheme="gray">30D</Button>
        <Button size="sm" colorScheme="red" variant="ghost" onClick={clearFilters}>Limpiar</Button>
      </HStack>
    </Flex>
  )
}
