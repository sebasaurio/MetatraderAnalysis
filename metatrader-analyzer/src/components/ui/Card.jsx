import { Box, Heading, Text } from '@chakra-ui/react'

export default function Card({ title, children, right, id, className, onClick, active, ...props }) {
  return (
    <Box
      id={id}
      className={className}
      onClick={onClick}
      data-active={active ? 'true' : 'false'}
      bg="gray.800"
      borderColor="gray.700"
      borderWidth="1px"
      borderRadius="lg"
      p={4}
      cursor={onClick ? 'pointer' : 'default'}
      _hover={onClick ? { borderColor: 'blue.500' } : undefined}
      transition="all 0.2s"
      {...props}
      mb={6}
    >
      {(title || right) && (
        <Box display="flex" justifyContent="space-between" alignItems="center" mb={4}>
          {title && <Heading size="sm" color="gray.200">{title}</Heading>}
          {right}
        </Box>
      )}
      <Box color="gray.300">
        {children}
      </Box>
    </Box>
  )
}
