import Papa from 'papaparse'
import { parse } from 'date-fns'

export const KNOWN_COLUMNS = [
  'Type','Ticket','Symbol','Lots','Buy/sell','Open Price','Close price','Open time','Close time','Open date','Close date','Profit','Swap','Commission','Net profit','T/P','S/L','Pips','Result','Trade duration (hours)','Magic number','Order comment','Account'
]

export const REQUIRED_COLUMNS = [
  'Ticket','Symbol','Open time','Profit'
]

export function resolveColumnMapping(fields) {
  const mapping = {}
  
  // Create a map of lowercased field names to actual field names
  const fieldMap = {}
  fields.forEach(f => {
    if (f) fieldMap[f.toLowerCase()] = f
  })
  
  // Map all known columns
  KNOWN_COLUMNS.forEach(col => {
    const match = fieldMap[col.toLowerCase()]
    if (match) {
      mapping[col] = match
    }
  })
  
  return mapping
}

export function validateHeaders(fields = []) {
  const mapping = resolveColumnMapping(fields)
  const missing = REQUIRED_COLUMNS.filter(req => !mapping[req])
  return { missing }
}

export function extractStrategy(comment) {
  // First remove bracketed content like [sl 4915.871]
  const s = String(comment ?? '').replace(/\[[^\]]*\]/g, '').trim()
  if (!s) return 'Unknown'
  // Match "Strategy" followed by version-like pattern (spaces, dots, underscores, hyphens)
  // e.g. "Strategy 3.4.131", "Strategy_5_10_18", "Strategy-1.2.3"
  const m = s.match(/Strategy[\s._-]+\d+(?:[\s._-]+\d+)*/)
  if (m) {
    const strategy = m[0]
    // Remove one occurrence and check if doubled (e.g. "Strategy 3.4.131Strategy 3.4.131")
    const rest = s.replace(strategy, '')
    if (rest.trim() === strategy) return strategy
    return strategy
  }
  return s || 'Unknown'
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

export function normalizeRow(row, mapping) {
  // Helper to get value using mapping or direct access
  const get = (key) => {
    const actualKey = mapping ? mapping[key] : key
    return row[actualKey]
  }

  const openTime = parseDateTime(get('Open time'))
  const closeTime = parseDateTime(get('Close time'))
  const rawDuration = toNumber(get('Trade duration (hours)'))
  const computedDuration = (openTime && closeTime && openTime.getTime && closeTime.getTime)
    ? Math.max(0, (closeTime.getTime() - openTime.getTime()) / 3600000)
    : 0
  const durationHours = (Number.isFinite(rawDuration) && rawDuration > 0) ? rawDuration : computedDuration
  
  // Determinar operationType basado en Buy/sell o Type
  let rawSide = get('Buy/sell')
  if (!rawSide) {
    // Fallback: try 'Type' column if Buy/sell is missing
    rawSide = get('Type')
  }
  
  const buySell = String(rawSide || '').toLowerCase()
  // MT4 exports often have Type as "buy" or "sell" directly
  // StrategyQuant might have "Buy/sell" column
  
  const operationType = (buySell.includes('buy')) ? 'buy' : (buySell.includes('sell')) ? 'sell' : 'all'
  
  const commentRaw = get('Order comment')
  const commentClean = stripBrackets(commentRaw)

  return {
    type: get('Type'),
    ticket: get('Ticket'),
    symbol: String(get('Symbol') || '').trim(),
    lots: toNumber(get('Lots')),
    side: rawSide, // Keep original side string
    openPrice: toNumber(get('Open Price')),
    closePrice: toNumber(get('Close price')),
    openTime,
    closeTime,
    openDate: get('Open date'),
    closeDate: get('Close date'),
    profit: toNumber(get('Profit')),
    swap: toNumber(get('Swap')),
    commission: toNumber(get('Commission')),
    netProfit: toNumber(get('Net profit')),
    tp: get('T/P'),
    sl: get('S/L'),
    pips: toNumber(get('Pips')),
    result: get('Result'),
    durationHours,
    magic: get('Magic number'),
    comment: commentClean,
    commentRaw: commentRaw,
    strategy: extractStrategy(commentClean),
    account: get('Account'),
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
          const rows = results.data.filter(r => r && (r.Symbol || Object.values(r).some(v => v)))
          const fields = results.meta?.fields || (rows[0] ? Object.keys(rows[0]) : [])
          
          const mapping = resolveColumnMapping(fields)
          const { missing } = validateHeaders(fields)
          
          const normalized = rows.map(r => normalizeRow(r, mapping))
          
          const map = {}
          for (const r of rows) {
            // Need to find Ticket using mapping
            const ticketKey = mapping['Ticket'] || 'Ticket'
            if (r[ticketKey]) {
              const copy = { ...r }
              const commentKey = mapping['Order comment'] || 'Order comment'
              if (copy[commentKey]) {
                copy[commentKey] = stripBrackets(copy[commentKey])
              }
              map[r[ticketKey]] = copy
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
  const rows = parsed.data.filter(r => r && (r.Symbol || Object.values(r).some(v => v)))
  const fields = parsed.meta?.fields || (rows[0] ? Object.keys(rows[0]) : [])
  
  const mapping = resolveColumnMapping(fields)
  const { missing } = validateHeaders(fields)
  
  const normalized = rows.map(r => normalizeRow(r, mapping))
  
  const map = {}
  for (const r of rows) {
    const ticketKey = mapping['Ticket'] || 'Ticket'
    if (r[ticketKey]) {
      const copy = { ...r }
      const commentKey = mapping['Order comment'] || 'Order comment'
      if (copy[commentKey]) {
         copy[commentKey] = stripBrackets(copy[commentKey])
      }
      map[r[ticketKey]] = copy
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
