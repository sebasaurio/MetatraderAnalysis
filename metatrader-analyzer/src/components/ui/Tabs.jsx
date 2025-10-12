import React, { useState } from 'react'

export default function Tabs({ tabs = [], initial }) {
  const defaultId = initial || (tabs[0]?.id || '')
  const [active, setActive] = useState(defaultId)

  if (!tabs.length) return null

  return (
    <div className="tabs">
      <div className="tab-list" role="tablist">
        {tabs.map(t => (
          <button
            key={t.id}
            role="tab"
            aria-selected={active === t.id}
            className={`tab ${active === t.id ? 'active' : ''}`}
            onClick={() => setActive(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div className="tab-panels">
        {tabs.map(t => (
          <div
            key={t.id}
            role="tabpanel"
            className="tab-panel"
            style={{ display: active === t.id ? 'block' : 'none' }}
          >
            {t.node}
          </div>
        ))}
      </div>
    </div>
  )
}