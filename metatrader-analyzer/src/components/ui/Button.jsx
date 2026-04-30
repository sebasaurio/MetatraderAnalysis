import { Button as ChakraButton } from '@chakra-ui/react'
import { motion } from 'framer-motion'

const MotionChakraButton = motion(ChakraButton)

export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  isLoading,
  leftIcon,
  rightIcon,
  className = '',
  ...props
}) {
  const variants = {
    primary: {
      bg: 'var(--accent-gradient)',
      color: 'white',
      _hover: {
        bg: 'var(--accent-gradient)',
        transform: 'translateY(-1px)',
        boxShadow: '0 0 20px var(--accent-glow)',
      },
      _active: {
        transform: 'scale(0.98)',
      },
    },
    secondary: {
      bg: 'var(--bg-tertiary)',
      color: 'var(--text-primary)',
      border: '1px solid var(--border-default)',
      _hover: {
        bg: 'var(--surface-glass-hover)',
        borderColor: 'var(--border-hover)',
        transform: 'translateY(-1px)',
      },
      _active: {
        transform: 'scale(0.98)',
      },
    },
    ghost: {
      bg: 'transparent',
      color: 'var(--text-secondary)',
      _hover: {
        bg: 'var(--surface-glass)',
        color: 'var(--text-primary)',
      },
    },
    danger: {
      bg: 'var(--negative)',
      color: 'white',
      _hover: {
        bg: 'var(--negative)',
        transform: 'translateY(-1px)',
        boxShadow: '0 0 20px rgba(239, 68, 68, 0.4)',
      },
    },
  }

  const sizes = {
    sm: {
      h: '32px',
      px: '12px',
      fontSize: '0.8rem',
    },
    md: {
      h: '40px',
      px: '16px',
      fontSize: '0.9rem',
    },
    lg: {
      h: '48px',
      px: '24px',
      fontSize: '1rem',
    },
  }

  return (
    <MotionChakraButton
      className={`btn btn-${variant} ${className}`}
      bg={variants[variant].bg}
      color={variants[variant].color}
      border={variants[variant].border}
      h={sizes[size].h}
      px={sizes[size].px}
      fontSize={sizes[size].fontSize}
      fontWeight="500"
      borderRadius="10px"
      transition="all 0.2s"
      _hover={variants[variant]._hover}
      _active={variants[variant]._active}
      _disabled={{
        opacity: 0.5,
        cursor: 'not-allowed',
        transform: 'none',
      }}
      isLoading={isLoading}
      {...props}
    >
      {leftIcon && <span className="btn-icon left">{leftIcon}</span>}
      {children}
      {rightIcon && <span className="btn-icon right">{rightIcon}</span>}
    </MotionChakraButton>
  )
}