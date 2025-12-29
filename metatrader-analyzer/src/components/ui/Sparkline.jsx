import React, { useMemo } from 'react'
import { Box } from '@chakra-ui/react'

export default function Sparkline({ data, width = 100, height = 30, color, strokeWidth = 1.5 }) {
  const points = useMemo(() => {
    if (!data || data.length < 2) return ''

    const min = Math.min(...data)
    const max = Math.max(...data)
    const range = max - min || 1
    
    // Normalize to width/height
    const stepX = width / (data.length - 1)
    
    return data.map((val, i) => {
      const x = i * stepX
      // Invert Y because SVG 0 is top
      const normalizedY = (val - min) / range
      const y = height - (normalizedY * height)
      return `${x},${y}`
    }).join(' ')
  }, [data, width, height])

  // Determine color based on trend if not provided
  const derivedColor = color || (
    (data && data[data.length - 1] >= data[0]) 
      ? '#48BB78' // green.400
      : '#F56565' // red.400
  )

  if (!data || data.length < 2) return <Box w={`${width}px`} h={`${height}px`} bg="gray.800" opacity={0.3} />

  return (
    <svg width={width} height={height} style={{ overflow: 'visible' }}>
      <polyline
        points={points}
        fill="none"
        stroke={derivedColor}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Optional: Start and End dots */}
      <circle cx="0" cy={height - ((data[0] - Math.min(...data)) / (Math.max(...data) - Math.min(...data) || 1) * height)} r="2" fill={derivedColor} opacity={0.5} />
      <circle cx={width} cy={height - ((data[data.length-1] - Math.min(...data)) / (Math.max(...data) - Math.min(...data) || 1) * height)} r="2" fill={derivedColor} />
    </svg>
  )
}
