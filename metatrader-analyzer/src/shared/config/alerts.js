// Umbrales de alertas para KPIs (ajustables)
export const DEFAULT_ALERT_THRESHOLDS = {
  profitFactor: { warning: 1.3, critical: 1.0 },
  winRatePct: { warning: 50, critical: 40 },
  // Multiplicadores respecto a la mediana de beneficio absoluto por trade
  drawdownMultipleOfMedianProfitAbs: { warning: 10, critical: 20 },
  // Días desde el último máximo de equity (Estancamiento)
  stagnationDays: { warning: 100, critical: 200 },
}

export function getAlertThresholds() {
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem('alertThresholds') : null
    if (raw) {
      const user = JSON.parse(raw)
      return deepMerge(DEFAULT_ALERT_THRESHOLDS, user)
    }
  } catch (_) {}
  // Permitir override vía window.CONFIG.alertThresholds
  try {
    const user = typeof window !== 'undefined' ? window.CONFIG?.alertThresholds : undefined
    if (user) return deepMerge(DEFAULT_ALERT_THRESHOLDS, user)
  } catch (_) {}
  return DEFAULT_ALERT_THRESHOLDS
}

export function setAlertThresholds(next) {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('alertThresholds', JSON.stringify(next))
    }
  } catch (_) {}
}

function deepMerge(base, override) {
  const res = { ...base }
  for (const k of Object.keys(override || {})) {
    if (typeof override[k] === 'object' && !Array.isArray(override[k])) {
      res[k] = { ...(base[k] || {}), ...override[k] }
    } else {
      res[k] = override[k]
    }
  }
  return res
}