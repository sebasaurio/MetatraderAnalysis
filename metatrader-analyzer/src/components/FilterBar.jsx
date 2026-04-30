import { useMemo, useState, useRef, useEffect } from 'react'
import Select from 'react-select'
import { useStore } from '../store/useStore'
import { usePrefsStore } from '../store/usePrefsStore'
import { Flex, Box, Input, Button, NativeSelect, Text, VStack, HStack, Icon, Checkbox } from '@chakra-ui/react'
import { FiSave, FiChevronDown, FiChevronUp, FiFilter } from 'react-icons/fi'
import FancyNumberInput from './ui/FancyNumberInput'
import { AnimatePresence, motion } from 'framer-motion'

export default function FilterBar() {
  const { trades, filters, setFilters, selectedStrategies, setSelectedStrategies } = useStore()
  const { filterPresets, addFilterPreset, removeFilterPreset } = usePrefsStore()
  const [presetName, setPresetName] = useState('')
  const [showAdvanced, setShowAdvanced] = useState(false)
  const [strategyDropdownOpen, setStrategyDropdownOpen] = useState(false)
  const strategyDropdownRef = useRef(null)

  useEffect(() => {
    function handleClickOutside(e) {
      if (strategyDropdownRef.current && !strategyDropdownRef.current.contains(e.target)) {
        setStrategyDropdownOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  function toggleStrategy(strategy) {
    if (selectedStrategies.includes(strategy)) {
      setSelectedStrategies(selectedStrategies.filter(s => s !== strategy))
    } else {
      setSelectedStrategies([...selectedStrategies, strategy])
    }
  }

  function clearStrategies() {
    setSelectedStrategies([])
  }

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
      minHeight: 38,
      borderRadius: 10,
      backgroundColor: 'var(--surface)',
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
    <Flex className="modern-filterbar" direction="column" gap={3} mt={2}>
      {/* Core Filters Row */}
      <Flex className="filter-core" wrap="wrap" gap={3} alignItems="flex-end">
        {/* Date Range */}
        <HStack className="filter-group" gap={2} align="flex-end">
          <VStack className="filter-item" align="start" spacing={1}>
            <Text className="filter-label">Inicio</Text>
            <Input
              className="filter-input"
              type="date"
              size="sm"
              value={filters.start}
              onChange={(e)=>setFilters({ ...filters, start: e.target.value })}
              borderColor="var(--border)"
              _hover={{ borderColor: "var(--accent)" }}
              _focusVisible={{ borderColor: "var(--accent)", boxShadow: "0 0 0 2px rgba(99,102,241,0.25)" }}
              bg="var(--surface)"
              color="var(--text)"
              w="148px"
            />
          </VStack>
          <VStack className="filter-item" align="start" spacing={1}>
            <Text className="filter-label">Fin</Text>
            <Input
              className="filter-input"
              type="date"
              size="sm"
              value={filters.end}
              onChange={(e)=>setFilters({ ...filters, end: e.target.value })}
              borderColor="var(--border)"
              _hover={{ borderColor: "var(--accent)" }}
              _focusVisible={{ borderColor: "var(--accent)", boxShadow: "0 0 0 2px rgba(99,102,241,0.25)" }}
              bg="var(--surface)"
              color="var(--text)"
              w="148px"
            />
          </VStack>
          <HStack gap={1} pb={1}>
            <Button className="filter-quick-btn" size="sm" variant="outline" onClick={()=>setPreset(7)} colorScheme="gray">7D</Button>
            <Button className="filter-quick-btn" size="sm" variant="outline" onClick={()=>setPreset(30)} colorScheme="gray">30D</Button>
            <Button className="filter-quick-btn" size="sm" variant="outline" onClick={()=>setPreset(365)} colorScheme="gray">1A</Button>
          </HStack>
        </HStack>

        {/* Symbol & Strategies */}
        <HStack gap={3} align="flex-end">
          <VStack className="filter-item" align="start" spacing={1} w="180px">
            <Text className="filter-label">Símbolo</Text>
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
          <VStack className="filter-item" align="start" spacing={1} w="220px" ref={strategyDropdownRef}>
            <Text className="filter-label">Estrategias</Text>
            <Box w="100%" position="relative">
              <Button
                size="sm"
                w="100%"
                h="38px"
                borderRadius="10px"
                bg="var(--surface)"
                border="1px solid var(--border)"
                color="var(--text)"
                fontSize="13px"
                onClick={() => setStrategyDropdownOpen(!strategyDropdownOpen)}
                _hover={{ borderColor: 'var(--accent)' }}
                display="flex"
                justifyContent="space-between"
              >
                <Text truncate>
                  {selectedStrategies.length === 0
                    ? 'Todas'
                    : `${selectedStrategies.length} sel.`}
                </Text>
                <Icon as={FiChevronDown} ml={2} />
              </Button>
              {strategyDropdownOpen && (
                <Box
                  position="absolute"
                  top="100%"
                  left={0}
                  mt={1}
                  w="220px"
                  bg="var(--panel)"
                  border="1px solid var(--border)"
                  borderRadius="10px"
                  boxShadow="0 8px 24px rgba(0,0,0,0.35)"
                  zIndex={9999}
                  maxH="300px"
                  overflowY="auto"
                >
                  {strategies.length > 1 && (
                    <Flex justify="space-between" p={2} borderBottom="1px solid var(--border)">
                      <Button size="xs" variant="ghost" colorScheme="blue" onClick={() => { setSelectedStrategies([...strategies]); setStrategyDropdownOpen(false) }}>
                        Todas
                      </Button>
                      <Button size="xs" variant="ghost" colorScheme="red" onClick={clearStrategies}>
                        Ninguna
                      </Button>
                    </Flex>
                  )}
                  <VStack spacing={0} align="stretch" p={1}>
                    {strategies.map(strategy => (
                      <Flex
                        key={strategy}
                        align="center"
                        gap={2}
                        p={2}
                        borderRadius="6px"
                        cursor="pointer"
                        bg={selectedStrategies.includes(strategy) ? 'rgba(99,102,241,0.15)' : 'transparent'}
                        _hover={{ bg: selectedStrategies.includes(strategy) ? 'rgba(99,102,241,0.25)' : 'rgba(255,255,255,0.05)' }}
                        onClick={() => toggleStrategy(strategy)}
                      >
                        <Checkbox.Root
                          checked={selectedStrategies.includes(strategy)}
                          size="sm"
                        >
                          <Checkbox.HiddenInput />
                          <Checkbox.Control borderColor="var(--border)">
                            <Checkbox.Indicator />
                          </Checkbox.Control>
                        </Checkbox.Root>
                        <Text fontSize="13px" color="var(--text)" truncate>{stripBrackets(strategy)}</Text>
                      </Flex>
                    ))}
                  </VStack>
                </Box>
              )}
            </Box>
          </VStack>
        </HStack>

        {/* Trade Properties */}
        <HStack gap={3} align="flex-end">
          <VStack className="filter-item" align="start" spacing={1}>
            <Text className="filter-label">Comentario</Text>
            <Input
              className="filter-input"
              type="search"
              size="sm"
              placeholder="Contiene..."
              value={filters.comment}
              onChange={(e)=>setFilters({ ...filters, comment: e.target.value })}
              borderColor="var(--border)"
              _hover={{ borderColor: "var(--accent)" }}
              _focusVisible={{ borderColor: "var(--accent)", boxShadow: "0 0 0 2px rgba(99,102,241,0.25)" }}
              bg="var(--surface)"
              color="var(--text)"
              w="150px"
            />
          </VStack>
          <VStack className="filter-item" align="start" gap={1}>
            <Text className="filter-label">Tipo</Text>
            <NativeSelect.Root
              size="sm"
              w="110px"
            >
              <NativeSelect.Field
                value={filters.operationType || 'all'}
                onChange={(e)=>setFilters({ ...filters, operationType: e.target.value })}
                borderColor="var(--border)"
                _hover={{ borderColor: "var(--accent)" }}
                _focusVisible={{ borderColor: "var(--accent)", boxShadow: "0 0 0 2px rgba(99,102,241,0.25)" }}
                bg="var(--surface)"
                color="var(--text)"
              >
                <option value="all">Todos</option>
                <option value="buy">Compra</option>
                <option value="sell">Venta</option>
              </NativeSelect.Field>
              <NativeSelect.Indicator />
            </NativeSelect.Root>
          </VStack>
        </HStack>

        {/* Actions */}
        <HStack gap={2} align="flex-end" ml="auto">
          <Button className="filter-clear-btn" size="sm" colorScheme="red" variant="ghost" onClick={clearFilters}>Limpiar</Button>
          {filterPresets.length > 0 && (
            <Select
              className="react-select-preset"
              classNamePrefix="rs"
              placeholder="Cargar..."
              options={filterPresets.map(p => ({ value: p.name, label: p.name }))}
              onChange={(opt) => {
                if (!opt) return
                const preset = filterPresets.find(p => p.name === opt.value)
                if (preset) {
                  setFilters(preset.filters)
                  setSelectedStrategies(preset.strategies || [])
                }
              }}
              isClearable
              styles={{
                ...selectStyles,
                control: (base) => ({ ...base, minHeight: 32, borderRadius: 10, backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }),
                menuPortal: (base) => ({ ...base, zIndex: 9999 }),
              }}
              theme={selectTheme}
              menuPortalTarget={document.body}
              menuPlacement="auto"
              menuShouldScrollIntoView
            />
          )}
          <HStack gap={1}>
            <Input
              size="sm"
              placeholder="Preset"
              value={presetName}
              onChange={(e) => setPresetName(e.target.value)}
              borderColor="var(--border)"
              _hover={{ borderColor: "var(--accent)" }}
              bg="var(--surface)"
              color="var(--text)"
              w="100px"
              borderRadius="10px"
            />
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                if (presetName.trim()) {
                  addFilterPreset({
                    name: presetName.trim(),
                    filters,
                    strategies: selectedStrategies,
                    createdAt: Date.now()
                  })
                  setPresetName('')
                }
              }}
              colorScheme="blue"
              borderRadius="10px"
              h="32px"
              px={2}
            >
              <Icon as={FiSave} />
            </Button>
          </HStack>
        </HStack>
      </Flex>

      {/* Advanced Toggle */}
      <Flex align="center">
        <Button
          size="sm"
          variant="ghost"
          onClick={() => setShowAdvanced(!showAdvanced)}
          color="var(--muted)"
          _hover={{ color: 'var(--text)', bg: 'rgba(99,102,241,0.1)' }}
          rightIcon={<Icon as={showAdvanced ? FiChevronUp : FiChevronDown} />}
          fontWeight="normal"
          fontSize="sm"
        >
          {showAdvanced ? 'Ocultar avanzado' : 'Mostrar avanzado'}
        </Button>
      </Flex>

      {/* Advanced Filters */}
      <AnimatePresence>
        {showAdvanced && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            style={{ overflow: 'hidden' }}
          >
            <Flex className="filter-advanced" wrap="wrap" gap={3} alignItems="flex-end" pt={1}>
              <VStack className="filter-item" align="start" spacing={1} w={{ base: '100%', md: '220px' }}>
                <Text className="filter-label">Días Semana</Text>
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

              <VStack className="filter-item" align="start" spacing={1}>
                <Text className="filter-label">Duración (min)</Text>
                <HStack gap={1}>
                  <FancyNumberInput
                    size="sm"
                    placeholder="Min"
                    w="70px"
                    value={filters.minDuration || ''}
                    onChange={(val) => setFilters({ ...filters, minDuration: val })}
                  />
                  <Text color="gray.500">-</Text>
                  <FancyNumberInput
                    size="sm"
                    placeholder="Max"
                    w="70px"
                    value={filters.maxDuration || ''}
                    onChange={(val) => setFilters({ ...filters, maxDuration: val })}
                  />
                </HStack>
              </VStack>
            </Flex>
          </motion.div>
        )}
      </AnimatePresence>
    </Flex>
  )
}
