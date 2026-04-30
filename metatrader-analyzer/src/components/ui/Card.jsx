import { Box, Heading, Text } from '@chakra-ui/react'
import { motion } from 'framer-motion'

const MotionBox = motion(Box)

export default function Card({ title, children, right, id, className = 'card', onClick, active, ...props }) {
  return (
    <MotionBox
      id={id}
      className={className}
      onClick={onClick}
      data-active={active ? 'true' : 'false'}
      cursor={onClick ? 'pointer' : 'default'}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: 'easeOut' }}
      _hover={onClick ? {
        borderColor: 'rgba(99, 102, 241, 0.5)',
        boxShadow: '0 0 30px rgba(99, 102, 241, 0.15)',
        transform: 'translateY(-2px)'
      } : undefined}
      {...props}
      mb={6}
    >
      {(title || right) && (
        <Box display="flex" justifyContent="space-between" alignItems="center" mb={4}>
          {title && <Heading size="sm" color="gray.200" fontWeight="600">{title}</Heading>}
          {right}
        </Box>
      )}
      <Box color="gray.300">
        {children}
      </Box>
    </MotionBox>
  )
}