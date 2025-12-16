import { Tabs as ChakraTabs, Box } from '@chakra-ui/react'
import { useState } from 'react'

export default function Tabs({ tabs = [], initial }) {
  const validInitial = tabs.some(t => t.id === initial) ? initial : null
  const defaultValue = validInitial || (tabs[0]?.id)
  const [value, setValue] = useState(defaultValue)

  if (!tabs.length) return null

  return (
    <ChakraTabs.Root 
      value={value} 
      onValueChange={(e) => setValue(e.value)} 
      variant="line" 
      colorPalette="blue"
      width="full"
    >
      <ChakraTabs.List borderBottomColor="gray.700">
        {tabs.map(t => (
          <ChakraTabs.Trigger 
            key={t.id} 
            value={t.id}
            _selected={{ color: 'blue.400', borderColor: 'blue.400' }} 
            color="gray.400"
            _hover={{ color: 'gray.200' }}
          >
            {t.label}
          </ChakraTabs.Trigger>
        ))}
      </ChakraTabs.List>
      {tabs.map(t => (
        <ChakraTabs.Content key={t.id} value={t.id} px={0} py={4}>
          {t.node}
        </ChakraTabs.Content>
      ))}
    </ChakraTabs.Root>
  )
}
