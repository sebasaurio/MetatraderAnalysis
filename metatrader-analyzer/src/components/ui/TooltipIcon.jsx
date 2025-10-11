import { FiInfo } from 'react-icons/fi'

export default function TooltipIcon({ text }) {
  return (
    <span className="tooltip-icon" aria-label="Información">
      <FiInfo size={18} color="var(--muted)" style={{ cursor: 'help' }} />
      <span className="tooltip-bubble">{text}</span>
    </span>
  )
}