import React from 'react'
import { Flex, Input, NativeSelect, HStack, Box, Button } from '@chakra-ui/react'
import { FiSearch, FiGrid, FiList } from 'react-icons/fi'

export default function RiskFilterBar({
  searchTerm,
  onSearchChange,
  filterType,
  onFilterTypeChange,
  sortBy,
  onSortChange,
  viewMode,
  onViewModeChange
}) {
  return (
    <Flex gap={4} direction={{ base: 'column', md: 'row' }} align="center">
      <Box position="relative" maxW={{ base: '100%', md: '320px' }} w="full">
        <Box position="absolute" left="3" top="50%" transform="translateY(-50%)" zIndex="1" pointerEvents="none" color="gray.300">
          <FiSearch />
        </Box>
        <Input
          pl="10"
          placeholder="Buscar cuenta..."
          value={searchTerm}
          onChange={(e) => onSearchChange(e.target.value)}
          bg="gray.900"
          border="1px solid"
          borderColor="whiteAlpha.200"
          _hover={{ borderColor: "whiteAlpha.400" }}
          _focus={{ borderColor: "blue.400", boxShadow: "none" }}
        />
      </Box>

      <HStack w="full" spacing={4} justify={{ base: 'space-between', md: 'flex-start' }}>
        <NativeSelect.Root
          maxW="200px"
          _hover={{ borderColor: "whiteAlpha.400" }}
        >
          <NativeSelect.Field
            value={filterType}
            onChange={(e) => onFilterTypeChange(e.target.value)}
            bg="gray.900"
            border="1px solid"
            borderColor="whiteAlpha.200"
          >
            <option value="all">Todas las cuentas</option>
            <option value="personal">Personal</option>
            <option value="funded">Fondeo</option>
            <option value="high_risk">Alto Riesgo (&gt;2%)</option>
            <option value="critical">Crítico</option>
          </NativeSelect.Field>
          <NativeSelect.Indicator />
        </NativeSelect.Root>

        <NativeSelect.Root
          maxW="200px"
          _hover={{ borderColor: "whiteAlpha.400" }}
        >
          <NativeSelect.Field
            value={sortBy}
            onChange={(e) => onSortChange(e.target.value)}
            bg="gray.900"
            border="1px solid"
            borderColor="whiteAlpha.200"
          >
            <option value="updated">Recientes</option>
            <option value="balance_desc">Mayor Balance</option>
            <option value="risk_desc">Mayor Riesgo</option>
            <option value="name">Nombre</option>
          </NativeSelect.Field>
          <NativeSelect.Indicator />
        </NativeSelect.Root>

        <HStack bg="gray.900" border="1px solid" borderColor="whiteAlpha.200" borderRadius="md" p={1}>
          <Button
            size="sm"
            variant={viewMode === 'cards' ? 'solid' : 'ghost'}
            colorScheme={viewMode === 'cards' ? 'blue' : 'gray'}
            onClick={() => onViewModeChange('cards')}
            aria-label="Vista tarjetas"
          >
            <FiGrid />
          </Button>
          <Button
            size="sm"
            variant={viewMode === 'table' ? 'solid' : 'ghost'}
            colorScheme={viewMode === 'table' ? 'blue' : 'gray'}
            onClick={() => onViewModeChange('table')}
            aria-label="Vista tabla"
          >
            <FiList />
          </Button>
        </HStack>
      </HStack>
    </Flex>
  )
}
