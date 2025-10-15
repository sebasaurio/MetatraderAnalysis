import { useEffect, useMemo, useState } from 'react'
import Card from './ui/Card'
import { DEFAULT_ALERT_THRESHOLDS, getAlertThresholds, setAlertThresholds } from '../shared/config/alerts'

export default function ThresholdEditor() {
  const initial = useMemo(() => getAlertThresholds(), [])
  const [th, setTh] = useState(initial)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    setSaved(false)
  }, [th])

  function handleChange(path, value) {
    setTh(prev => {
      const next = { ...prev }
      const [group, key] = path.split('.')
      next[group] = { ...(next[group] || {}), [key]: value }
      return next
    })
  }

  function save() {
    setAlertThresholds(th)
    setSaved(true)
  }

  function reset() {
    setTh(DEFAULT_ALERT_THRESHOLDS)
    setAlertThresholds(DEFAULT_ALERT_THRESHOLDS)
    setSaved(true)
  }

  return (
    <Card title="Umbrales de Gating">
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Métrica</th>
              <th>Warning</th>
              <th>Critical</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Profit Factor</td>
              <td>
                <input type="number" step="0.1" value={th.profitFactor.warning}
                  onChange={(e) => handleChange('profitFactor.warning', Number(e.target.value))} />
              </td>
              <td>
                <input type="number" step="0.1" value={th.profitFactor.critical}
                  onChange={(e) => handleChange('profitFactor.critical', Number(e.target.value))} />
              </td>
            </tr>
            <tr>
              <td>Win Rate (%)</td>
              <td>
                <input type="number" step="1" value={th.winRatePct.warning}
                  onChange={(e) => handleChange('winRatePct.warning', Number(e.target.value))} />
              </td>
              <td>
                <input type="number" step="1" value={th.winRatePct.critical}
                  onChange={(e) => handleChange('winRatePct.critical', Number(e.target.value))} />
              </td>
            </tr>
            <tr>
              <td>DD × mediana beneficio abs</td>
              <td>
                <input type="number" step="1" value={th.drawdownMultipleOfMedianProfitAbs.warning}
                  onChange={(e) => handleChange('drawdownMultipleOfMedianProfitAbs.warning', Number(e.target.value))} />
              </td>
              <td>
                <input type="number" step="1" value={th.drawdownMultipleOfMedianProfitAbs.critical}
                  onChange={(e) => handleChange('drawdownMultipleOfMedianProfitAbs.critical', Number(e.target.value))} />
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div className="actions" style={{ display: 'flex', gap: 8 }}>
        <button className="btn-primary" onClick={save}>Guardar</button>
        <button className="btn-secondary" onClick={reset}>Restablecer</button>
        {saved && <span className="hint">Guardado</span>}
      </div>
    </Card>
  )
}