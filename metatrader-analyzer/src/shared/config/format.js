export const UI_FORMAT = {
  locale: 'es-ES',
  currency: 'USD',
}

export function formatCurrency(v, currency = UI_FORMAT.currency, locale = UI_FORMAT.locale) {
  const n = Number(v || 0)
  try {
    return new Intl.NumberFormat(locale, { style: 'currency', currency }).format(n)
  } catch {
    return `${n.toFixed(2)} ${currency}`
  }
}

export function formatPercent(v, locale = UI_FORMAT.locale) {
  const n = Number(v || 0)
  return new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(n * 100) + '%'
}

export function formatFloat(v, digits = 2, locale = UI_FORMAT.locale) {
  const n = Number(v || 0)
  return new Intl.NumberFormat(locale, { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(n)
}

export function formatNumber(v, digits = 0, locale = UI_FORMAT.locale) {
  const n = Number(v || 0)
  return new Intl.NumberFormat(locale, { maximumFractionDigits: digits }).format(n)
}