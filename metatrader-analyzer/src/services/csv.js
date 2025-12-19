import Papa from 'papaparse'
import { parse } from 'date-fns'

export const REQUIRED_COLUMNS = [
  'Type','Ticket','Symbol','Lots','Buy/sell','Open Price','Close price','Open time','Close time','Open date','Close date','Profit','Swap','Commission','Net profit','T/P','S/L','Pips','Result','Trade duration (hours)','Magic number','Order comment','Account'
]

export function validateHeaders(fields = []) {
  const missing = REQUIRED_COLUMNS.filter(c => !fields.includes(c))
  return { missing }
}

export function extractStrategy(comment) {
  const s = stripBrackets(comment)
  if (!s) return 'Unknown'
  const m = String(s).match(/Strategy_\d+(?:_\d+)+/)
  if (m) return m[0]
  return String(s).trim() || 'Unknown'
}

function stripBrackets(s) {
  return String(s ?? '').replace(/\[[^\]]*\]/g, '').trim()
}

export function toNumber(v) {
  if (v === undefined || v === null || v === '') return 0
  const n = Number(String(v).replace(/,/g, ''))
  return Number.isFinite(n) ? n : 0
}

export function parseDateTime(s) {
  try {
    return parse(String(s), 'yyyy/MM/dd HH:mm:ss', new Date())
  } catch {
    const d = new Date(s)
    return Number.isNaN(d.getTime()) ? null : d
  }
}

export function normalizeRow(row) {
  const openTime = parseDateTime(row['Open time'])
  const closeTime = parseDateTime(row['Close time'])
  const rawDuration = toNumber(row['Trade duration (hours)'])
  const computedDuration = (openTime && closeTime && openTime.getTime && closeTime.getTime)
    ? Math.max(0, (closeTime.getTime() - openTime.getTime()) / 3600000)
    : 0
  const durationHours = (Number.isFinite(rawDuration) && rawDuration > 0) ? rawDuration : computedDuration
  
  // Determinar operationType basado en Buy/sell
  const buySell = String(row['Buy/sell'] || '').toLowerCase()
  const operationType = buySell === 'buy' ? 'buy' : buySell === 'sell' ? 'sell' : 'all'
  const commentRaw = row['Order comment']
  const commentClean = stripBrackets(commentRaw)

  return {
    type: row['Type'],
    ticket: row['Ticket'],
    symbol: String(row['Symbol'] || '').trim(),
    lots: toNumber(row['Lots']),
    side: row['Buy/sell'],
    openPrice: toNumber(row['Open Price']),
    closePrice: toNumber(row['Close price']),
    openTime,
    closeTime,
    openDate: row['Open date'],
    closeDate: row['Close date'],
    profit: toNumber(row['Profit']),
    swap: toNumber(row['Swap']),
    commission: toNumber(row['Commission']),
    netProfit: toNumber(row['Net profit']),
    tp: row['T/P'],
    sl: row['S/L'],
    pips: toNumber(row['Pips']),
    result: row['Result'],
    durationHours,
    magic: row['Magic number'],
    comment: commentClean,
    commentRaw: commentRaw,
    strategy: extractStrategy(commentClean),
    account: row['Account'],
    operationType: operationType,
  }
}

export async function parseCsvFile(file) {
  return new Promise((resolve, reject) => {
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      dynamicTyping: false,
      beforeFirstChunk: (chunk) => chunk.replace(/^sep=.*\r?\n/, ''),
      complete: (results) => {
        try {
          const rows = results.data.filter(r => r && r.Symbol)
          const normalized = rows.map(normalizeRow)
          const fields = results.meta?.fields || (rows[0] ? Object.keys(rows[0]) : [])
          const { missing } = validateHeaders(fields)
          const map = {}
          for (const r of rows) {
            if (r.Ticket) {
              const copy = { ...r }
              copy['Order comment'] = stripBrackets(copy['Order comment'])
              map[r.Ticket] = copy
            }
          }
          resolve({ normalized, fields, rawByTicket: map, missing, errors: results.errors, totalParsedRows: results.data.length })
        } catch (e) {
          reject(e)
        }
      },
      error: (err) => reject(err)
    })
  })
}

export function unparseCsv(data) {
  return Papa.unparse(data)
}

export async function parseCsvText(text) {
  // quitar "sep=," si está presente
  const cleaned = text.replace(/^sep=.*\r?\n/, '')
  const parsed = Papa.parse(cleaned, { header: true, skipEmptyLines: true })
  const rows = parsed.data.filter(r => r && r.Symbol)
  const normalized = rows.map(normalizeRow)
  const fields = parsed.meta?.fields || (rows[0] ? Object.keys(rows[0]) : [])
  const { missing } = validateHeaders(fields)
  const map = {}
  for (const r of rows) {
    if (r.Ticket) {
      const copy = { ...r }
      copy['Order comment'] = stripBrackets(copy['Order comment'])
      map[r.Ticket] = copy
    }
  }
  return { 
    normalized, 
    fields, 
    rawByTicket: map, 
    missing, 
    errors: parsed.errors, 
    totalParsedRows: parsed.data.length,
    rawRows: rows // Return raw rows for editing
  }
}
