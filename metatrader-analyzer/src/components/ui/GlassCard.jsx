import { Box } from '@chakra-ui/react'
import { motion } from 'framer-motion'

const MotionBox = motion(Box)

export function GlassCard({ children, className = 'card', padding = 5, ...props }) {
  return (
    <MotionBox
      className={className}
      p={padding}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: 'easeOut' }}
      {...props}
    >
      {children}
    </MotionBox>
  )
}

export function MetricCard({ label, value, change, trend, icon: Icon, ...props }) {
  const isPositive = trend === 'up' || (change && change > 0)
  const isNegative = trend === 'down' || (change && change < 0)

  return (
    <GlassCard className="metric-card" {...props}>
      <div className="metric-header">
        {Icon && (
          <span className="metric-icon">
            <Icon />
          </span>
        )}
        <span className="metric-label">{label}</span>
      </div>
      <div className="metric-value">{value}</div>
      {change !== undefined && (
        <div className={`metric-change ${isPositive ? 'positive' : ''} ${isNegative ? 'negative' : ''}`}>
          {isPositive ? '+' : ''}{typeof change === 'number' ? change.toFixed(2) : change}%
        </div>
      )}
    </GlassCard>
  )
}

export function ChartCard({ title, children, className = 'card', ...props }) {
  return (
    <GlassCard className={`chart-card ${className}`} {...props}>
      {title && <div className="chart-card-header">{title}</div>}
      <div className="chart-card-body">{children}</div>
    </GlassCard>
  )
}