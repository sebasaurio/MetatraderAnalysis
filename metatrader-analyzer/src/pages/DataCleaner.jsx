import React, { useState, useCallback, useMemo } from 'react'
import { parseCsvText, unparseCsv } from '../services/csv'
import { useStore } from '../store/useStore'
import Card from '../components/ui/Card'
import { FiUpload, FiSave, FiRefreshCw, FiAlertCircle, FiTrash2, FiPlus, FiSearch, FiEdit2 } from 'react-icons/fi'
import { Box, Button, Flex, Heading, Text, Textarea, VStack, HStack, Badge, Alert, Input, Tabs, Table, IconButton, Collapsible, Spinner, Center } from '@chakra-ui/react'
import { toaster } from '../components/ui/toaster'

export default function DataCleaner() {
  const [rawContent, setRawContent] = useState('')
  const [stats, setStats] = useState(null)
  const [error, setError] = useState('')
  const [isProcessing, setIsProcessing] = useState(false)
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [showBulkTools, setShowBulkTools] = useState(false)
  const [removeWord, setRemoveWord] = useState('')
  
  // Table state
  const [tableData, setTableData] = useState([])
  const [tableHeaders, setTableHeaders] = useState([])
  
  const setTrades = useStore(state => state.setTrades)
  const setHeaders = useStore(state => state.setHeaders)
  const setRawByTicket = useStore(state => state.setRawByTicket)
  const setStoreError = useStore(state => state.setError)

  const analyzePreview = async (text) => {
    try {
      setError('')
      const { normalized, missing, errors, totalParsedRows, rawRows, fields } = await parseCsvText(text)
      setStats({
        count: normalized.length,
        total: totalParsedRows,
        missingColumns: missing,
        errors: errors || []
      })
      // Only update table data if we are NOT coming from the table editor (to avoid loop)
      // But here we are just analyzing.
      // We should probably only update tableData if we are explicitly analyzing from text.
      setTableData(rawRows || [])
      setTableHeaders(fields || [])
    } catch (err) {
      setStats(null)
      setError(err.message)
    }
  }

  const handleFileUpload = async (e) => {
    const file = e.target.files[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = (e) => {
      const text = e.target.result
      setRawContent(text)
      analyzePreview(text)
    }
    reader.readAsText(file)
  }

  const handleTextChange = (e) => {
    const text = e.target.value
    setRawContent(text)
  }

  const handleBlur = () => {
    analyzePreview(rawContent)
  }

  const handleProcess = async () => {
    if (!rawContent) return
    
    setIsProcessing(true)
    try {
      const { normalized, fields, rawByTicket, missing } = await parseCsvText(rawContent)
      
      if (missing && missing.length > 0) {
         if (!confirm(`Faltan columnas importantes: ${missing.join(', ')}. ¿Desea continuar?`)) {
             setIsProcessing(false)
             return
         }
      }

      setTrades(normalized)
      setHeaders(fields)
      setRawByTicket(rawByTicket)
      setStoreError('')
      
      toaster.create({
        title: "Procesamiento completado",
        description: `Se han procesado correctamente ${normalized.length} trades.`,
        type: "success",
        duration: 5000,
      })
    } catch (err) {
      setError(err.message)
      setStoreError(err.message)
      toaster.create({
        title: "Error al procesar",
        description: err.message,
        type: "error",
        duration: 5000,
      })
    } finally {
      setIsProcessing(false)
    }
  }

  const onTabChange = useCallback((details) => {
    // Chakra UI v3 Tabs.Root onValueChange gives { value: string }
    const value = details?.value || details
    console.log('Tab changed to:', value)

    if (value === 'table') {
        // Ensure table is up to date with text
        analyzePreview(rawContent)
    } else if (value === 'text') {
        // Sync table changes back to text
        const csv = unparseCsv(tableData)
        setRawContent(csv)
        // We don't need to full analyze, just update stats maybe?
        // But analyzePreview updates tableData again... which is fine as it should match.
        // However, it's better to just update stats.
        analyzePreview(csv)
    }
  }, [rawContent, tableData])

  const handleCellChange = (rowIndex, column, value) => {
    const newData = [...tableData]
    newData[rowIndex] = { ...newData[rowIndex], [column]: value }
    setTableData(newData)
  }

  const handleDeleteRow = (rowIndex) => {
    const newData = tableData.filter((_, i) => i !== rowIndex)
    setTableData(newData)
  }

  const handleAddRow = () => {
    const newRow = {}
    tableHeaders.forEach(h => newRow[h] = '')
    setTableData([...tableData, newRow])
  }

  const filteredTableData = useMemo(() => {
    if (!searchTerm) return tableData.map((r, i) => ({ ...r, _originalIndex: i }))
    
    return tableData
      .map((r, i) => ({ ...r, _originalIndex: i }))
      .filter(r => {
        const comment = r['Order comment'] || ''
        return String(comment).toLowerCase().includes(searchTerm.toLowerCase())
      })
  }, [tableData, searchTerm])

  const handleBulkEdit = (action) => {
    if (action === 'remove_word' && !removeWord) return

    let confirmMsg = "Esta acción modificará todos los comentarios en la tabla actual. ¿Desea continuar?"
    if (action === 'remove_word') {
        confirmMsg = `Se eliminará el texto "${removeWord}" de todos los comentarios. ¿Continuar?`
    }

    if (!confirm(confirmMsg)) return

    const newData = [...tableData]
    let modifiedCount = 0

    const escapeRegExp = (string) => {
      return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }

    newData.forEach((row, i) => {
        let val = row['Order comment'] || ''
        let newVal = val
        
        if (action === 'remove_parentheses') {
            newVal = val.replace(/\([^)]*\)/g, '').trim()
        } else if (action === 'remove_brackets') {
            newVal = val.replace(/\[[^\]]*\]/g, '').trim()
        } else if (action === 'remove_word') {
            const regex = new RegExp(escapeRegExp(removeWord), 'gi')
            newVal = val.replace(regex, '').trim()
            // Clean up double spaces
            newVal = newVal.replace(/\s+/g, ' ')
        }

        if (newVal !== val) {
            row['Order comment'] = newVal
            modifiedCount++
        }
    })

    setTableData(newData)
    toaster.create({
        title: "Edición masiva completada",
        description: `Se modificaron ${modifiedCount} filas.`,
        type: "success",
        duration: 3000,
    })
  }

  return (
    <Box p={6}>
      <Flex justify="space-between" align="center" mb={6}>
        <Heading size="lg" color="white">Limpieza de Datos CSV</Heading>
      </Flex>

      <Card>
        <VStack spacing={4} align="stretch">
          <Flex align="center" gap={4}>
            <Button as="label" cursor="pointer" colorScheme="gray">
              <Box as="span" mr={2} display="inline-flex" alignItems="center"><FiUpload /></Box>
              Cargar Archivo CSV
              <Input 
                type="file" 
                accept=".csv" 
                display="none"
                onChange={handleFileUpload}
              />
            </Button>
            <Text fontSize="sm" color="gray.400">
              Carga un archivo para limpiar datos manualmente.
            </Text>
          </Flex>

          {error && (
            <Alert.Root status="error" variant="subtle" rounded="md">
              <Alert.Indicator />
              <Box flex="1">
                <Alert.Title>Error</Alert.Title>
                <Alert.Description>{error}</Alert.Description>
              </Box>
            </Alert.Root>
          )}

          {stats && (
            <VStack align="stretch" spacing={2}>
              <Box p={3} bg="gray.800" rounded="md" border="1px" borderColor="gray.700">
                <Flex gap={6} fontSize="sm" flexWrap="wrap">
                  <Box>
                    <Text as="span" color="gray.400">Filas Totales:</Text>
                    <Text as="span" ml={2} fontWeight="bold" color="white">{stats.total}</Text>
                  </Box>
                  <Box>
                    <Text as="span" color="gray.400">Trades Válidos:</Text>
                    <Text as="span" ml={2} fontWeight="bold" color="green.400">{stats.count}</Text>
                  </Box>
                  <Box>
                    <Text as="span" color="gray.400">Ignorados:</Text>
                    <Text as="span" ml={2} fontWeight="bold" color="yellow.400">{stats.total - stats.count}</Text>
                  </Box>
                  {stats.missingColumns.length > 0 && (
                    <Box>
                      <Text as="span" color="red.400">Columnas faltantes:</Text>
                      <Text as="span" ml={2} color="red.300">{stats.missingColumns.join(', ')}</Text>
                    </Box>
                  )}
                </Flex>
              </Box>

              {stats.errors.length > 0 && (
                <Box p={3} bg="red.900" bgOpacity={0.2} border="1px" borderColor="red.900" rounded="md" maxH="150px" overflowY="auto">
                  <Text fontWeight="bold" mb={1} fontSize="sm" color="red.300">Errores de formato ({stats.errors.length}):</Text>
                  <Box as="ul" fontSize="sm" color="red.200" pl={4} style={{ listStyleType: 'disc' }}>
                    {stats.errors.slice(0, 5).map((e, i) => (
                      <Box as="li" key={i}>Fila {e.row}: {e.message}</Box>
                    ))}
                    {stats.errors.length > 5 && <Box as="li">...y {stats.errors.length - 5} más</Box>}
                  </Box>
                </Box>
              )}
            </VStack>
          )}

          <Tabs.Root defaultValue="text" onValueChange={onTabChange} variant="enclosed" colorPalette="blue">
            <Tabs.List mb={4}>
              <Tabs.Trigger value="text">Editor de Texto</Tabs.Trigger>
              <Tabs.Trigger value="table">Editor de Tabla</Tabs.Trigger>
            </Tabs.List>

            <Tabs.Content value="text">
              <Box>
                <Textarea
                  value={rawContent}
                  onChange={handleTextChange}
                  onBlur={handleBlur}
                  placeholder="Pegue aquí el contenido del CSV..."
                  height="600px"
                  fontFamily="mono"
                  fontSize="xs"
                  bg="gray.900"
                  color="gray.200"
                  borderColor="gray.700"
                  _focus={{ borderColor: 'blue.500' }}
                />
              </Box>
            </Tabs.Content>

            <Tabs.Content value="table">
              <VStack align="stretch" gap={3} mb={4}>
                 <HStack gap={3}>
                    <Box color="gray.400" fontSize="lg"><FiSearch /></Box>
                    <Input 
                       placeholder="Filtrar por Order Comment..." 
                       value={searchTerm}
                       onChange={(e) => setSearchTerm(e.target.value)}
                       maxW="400px"
                       bg="gray.900"
                       borderColor="gray.700"
                    />
                    <Button 
                        size="sm" 
                        variant="outline" 
                        colorPalette="blue"
                        onClick={() => setShowBulkTools(!showBulkTools)}
                    >
                        <FiEdit2 /> Herramientas Masivas
                    </Button>
                 </HStack>

                 <Collapsible.Root open={showBulkTools}>
                    <Collapsible.Content>
                        <Box p={3} bg="gray.800" rounded="md" border="1px" borderColor="gray.700">
                            <Text fontSize="sm" color="gray.400" mb={2}>Acciones para "Order Comment" (aplica a todas las filas):</Text>
                            <HStack gap={2} wrap="wrap">
                                <Button size="xs" colorPalette="orange" onClick={() => handleBulkEdit('remove_parentheses')}>
                                    Eliminar (...)
                                </Button>
                                <Button size="xs" colorPalette="orange" onClick={() => handleBulkEdit('remove_brackets')}>
                                    Eliminar [...]
                                </Button>
                            </HStack>
                            
                            <Box mt={3} pt={3} borderTop="1px" borderColor="gray.700">
                                <Text fontSize="xs" color="gray.500" mb={1}>Eliminar texto específico:</Text>
                                <HStack gap={2}>
                                    <Input 
                                        size="xs" 
                                        placeholder="Texto a eliminar..." 
                                        value={removeWord} 
                                        onChange={(e) => setRemoveWord(e.target.value)} 
                                        maxW="200px"
                                        bg="gray.900"
                                        borderColor="gray.600"
                                    />
                                    <Button 
                                        size="xs" 
                                        colorPalette="red" 
                                        onClick={() => handleBulkEdit('remove_word')} 
                                        disabled={!removeWord}
                                    >
                                        Eliminar coincidencias
                                    </Button>
                                </HStack>
                            </Box>
                        </Box>
                    </Collapsible.Content>
                 </Collapsible.Root>
              </VStack>

              <Box overflowX="auto" border="1px" borderColor="gray.700" borderRadius="md" maxH="600px" position="relative">
                {isAnalyzing && (
                    <Center position="absolute" top="0" left="0" right="0" bottom="0" bg="rgba(0,0,0,0.7)" zIndex={10}>
                        <VStack>
                            <Spinner size="xl" color="blue.500" />
                            <Text color="blue.200">Analizando datos...</Text>
                        </VStack>
                    </Center>
                )}
                <Table.Root size="sm" variant="outline" stickyHeader>
                  <Table.Header>
                    <Table.Row>
                      <Table.ColumnHeader width="50px" bg="gray.800" zIndex={1}>#</Table.ColumnHeader>
                      {tableHeaders.map(h => (
                        <Table.ColumnHeader key={h} minW="150px" bg="gray.800" zIndex={1}>{h}</Table.ColumnHeader>
                      ))}
                      <Table.ColumnHeader width="50px" bg="gray.800" zIndex={1}>Acciones</Table.ColumnHeader>
                    </Table.Row>
                  </Table.Header>
                  <Table.Body>
                    {filteredTableData.map((row, visualIndex) => (
                      <Table.Row key={row._originalIndex} _hover={{ bg: 'whiteAlpha.50' }}>
                        <Table.Cell color="gray.500" fontSize="xs">{row._originalIndex + 1}</Table.Cell>
                        {tableHeaders.map(h => (
                          <Table.Cell key={`${row._originalIndex}-${h}`} p={1}>
                            <Input 
                                size="xs" 
                                variant="flushed" 
                                value={row[h] || ''} 
                                onChange={(e) => handleCellChange(row._originalIndex, h, e.target.value)}
                                color="gray.300"
                            />
                          </Table.Cell>
                        ))}
                        <Table.Cell>
                            <IconButton 
                                size="xs" 
                                colorPalette="red" 
                                variant="ghost" 
                                onClick={() => handleDeleteRow(row._originalIndex)}
                            >
                                <FiTrash2 />
                            </IconButton>
                        </Table.Cell>
                      </Table.Row>
                    ))}
                  </Table.Body>
                </Table.Root>
                {tableData.length === 0 && (
                  <Box p={8} textAlign="center" color="gray.500">
                      No hay datos para mostrar. Cargue un CSV primero.
                  </Box>
                )}
                {tableData.length > 0 && filteredTableData.length === 0 && (
                  <Box p={8} textAlign="center" color="gray.500">
                      No se encontraron resultados para "{searchTerm}".
                  </Box>
                )}
              </Box>
              <Flex mt={2} justify="flex-start">
                 <Button size="sm" onClick={handleAddRow} variant="ghost">
                    <FiPlus /> Agregar Fila
                 </Button>
              </Flex>
            </Tabs.Content>
          </Tabs.Root>

          <Flex justify="flex-end" gap={3}>
            <Button 
              onClick={() => {
                  if (rawContent) analyzePreview(rawContent)
              }}
              colorScheme="gray"
            >
              <Box as="span" mr={2} display="inline-flex" alignItems="center"><FiRefreshCw /></Box>
              Actualizar Vista Previa
            </Button>
            <Button 
              onClick={handleProcess}
              loading={isProcessing}
              disabled={!rawContent}
              loadingText="Procesando..."
              colorPalette="blue"
            >
              <Box as="span" mr={2} display="inline-flex" alignItems="center"><FiSave /></Box>
              Procesar y Guardar
            </Button>
          </Flex>
        </VStack>
      </Card>
    </Box>
  )
}
