import { Input as ChakraInput, InputGroup, InputLeftElement, InputRightElement } from '@chakra-ui/react'
import { forwardRef } from 'react'

const Input = forwardRef(function Input({
  label,
  error,
  leftElement,
  rightElement,
  className = '',
  ...props
}, ref) {
  return (
    <div className={`input-wrapper ${className}`}>
      {label && <label className="input-label">{label}</label>}
      <InputGroup>
        {leftElement && (
          <InputLeftElement pointerEvents="none" h="100%">
            {leftElement}
          </InputLeftElement>
        )}
        <ChakraInput
          ref={ref}
          className="input-field"
          bg="var(--bg-tertiary)"
          border="1px solid var(--border-default)"
          borderRadius="10px"
          color="var(--text-primary)"
          fontSize="0.9rem"
          h="44px"
          px="14px"
          _placeholder={{ color: 'var(--text-muted)' }}
          _hover={{ borderColor: 'var(--border-hover)' }}
          _focus={{
            borderColor: 'var(--accent-primary)',
            boxShadow: '0 0 0 3px rgba(99, 102, 241, 0.15)',
          }}
          _invalid={{
            borderColor: 'var(--negative)',
            boxShadow: '0 0 0 3px rgba(239, 68, 68, 0.15)',
          }}
          pl={leftElement ? '44px' : '14px'}
          pr={rightElement ? '44px' : '14px'}
          {...props}
        />
        {rightElement && (
          <InputRightElement h="100%">
            {rightElement}
          </InputRightElement>
        )}
      </InputGroup>
      {error && <span className="input-error">{error}</span>}
    </div>
  )
})

export default Input