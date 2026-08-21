import { Flex, Heading } from '@chakra-ui/react'

export default function PageHeader({ title, subtitle, actions, children }) {
  return (
    <Flex justify="space-between" align="center" wrap="wrap" gap={4} mb={6}>
      <Flex direction="column" gap={1}>
        <Heading size="lg" color="white" fontWeight="700">{title}</Heading>
        {subtitle && <Heading as="p" size="xs" color="gray.400" fontWeight="normal">{subtitle}</Heading>}
      </Flex>
      {actions && (
        <Flex align="center" gap={3} wrap="wrap">
          {actions}
        </Flex>
      )}
      {children}
    </Flex>
  )
}
