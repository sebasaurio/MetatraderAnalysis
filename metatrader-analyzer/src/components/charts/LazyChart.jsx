import React, { useRef, useState, useEffect } from 'react'
import { Box, Skeleton } from '@chakra-ui/react'

/**
 * LazyChart — Intersection Observer + React.lazy wrapper
 * Only renders chart when scrolled into viewport
 */
export function LazyChart({ children, height = 300, skeleton = true }) {
  const ref = useRef(null)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    if (!ref.current) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true)
          observer.disconnect()
        }
      },
      { rootMargin: '100px' }
    )
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [])

  return (
    <Box ref={ref} minH={height}>
      {!visible && skeleton && (
        <Skeleton height={height} borderRadius="md" />
      )}
      {visible && children}
    </Box>
  )
}

/**
 * ChartSkeleton — placeholder while chart loads
 */
export function ChartSkeleton({ height = 300 }) {
  return <Skeleton height={height} borderRadius="md" animation="shimmer" />
}
