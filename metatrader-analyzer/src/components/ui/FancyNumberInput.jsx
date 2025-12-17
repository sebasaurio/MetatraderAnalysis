import React from 'react'
import { NumberInput } from '@chakra-ui/react'
import { FiChevronUp, FiChevronDown } from 'react-icons/fi'

export default function FancyNumberInput({ children, fieldProps, onChange, ...props }) {
  // If children are provided, we assume the user handles the structure
  if (children) {
    return (
      <NumberInput.Root {...props} onValueChange={(e) => onChange && onChange(e.value)}>
        {children}
      </NumberInput.Root>
    )
  }

  return (
    <NumberInput.Root
      position="relative"
      {...props}
      onValueChange={(e) => onChange && onChange(e.value)}
    >
      <NumberInput.Input 
        bg="rgba(0, 0, 0, 0.2)"
        borderColor="whiteAlpha.200"
        borderRadius="md"
        fontSize="sm"
        paddingRight="8"
        _hover={{ 
          borderColor: "whiteAlpha.400",
          bg: "rgba(0, 0, 0, 0.3)" 
        }}
        _focus={{ 
          borderColor: "blue.400", 
          bg: "rgba(0, 0, 0, 0.4)",
          boxShadow: "0 0 0 1px var(--chakra-colors-blue-400)"
        }}
        transition="all 0.2s"
        {...fieldProps}
      />
      <NumberInput.Control style={{ position: 'absolute', right: '4px', top: '2px', bottom: '2px', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: '0px' }}>
        <NumberInput.IncrementTrigger 
          border="none" 
          bg="transparent"
          color="whiteAlpha.600"
          cursor="pointer"
          _hover={{ color: "blue.400", bg: "whiteAlpha.100" }}
          _active={{ bg: "whiteAlpha.200" }}
          style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 4px', fontSize: '10px' }}
        >
          <FiChevronUp />
        </NumberInput.IncrementTrigger>
        <NumberInput.DecrementTrigger 
          border="none" 
          bg="transparent"
          color="whiteAlpha.600"
          cursor="pointer"
          _hover={{ color: "blue.400", bg: "whiteAlpha.100" }}
          _active={{ bg: "whiteAlpha.200" }}
          style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 4px', fontSize: '10px' }}
        >
          <FiChevronDown />
        </NumberInput.DecrementTrigger>
      </NumberInput.Control>
    </NumberInput.Root>
  )
}
