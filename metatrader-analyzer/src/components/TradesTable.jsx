import { useMemo, useState, useEffect } from 'react'
import { TableVirtuoso } from 'react-virtuoso'
import { usePrefsStore } from '../store/usePrefsStore'

// Lista de trades con búsqueda, orden, selección de columnas y exportación CSV
export default function TradesTable({ trades, headers = [], rawByTicket = {} }) {
  const [search, setSearch] = useState('')
  const [sortKey, setSortKey] = useState(headers[0] || '')
  const [sortDir, setSortDir] = useState('asc') // 'asc' | 'desc'
  const [showColumns, setShowColumns] = useState(false)
  const [groupByComment, setGroupByComment] = useState(true)
  const { tradesTableVisibleHeaders, setTradesTableVisibleHeaders } = usePrefsStore()
  const [visibleHeaders, setVisibleHeaders] = useState(() => (tradesTableVisibleHeaders?.length ? tradesTableVisibleHeaders : headers))

  useEffect(() => {
    // Cuando cambian los headers (tras cargar CSV), sincronizar visibilidad
    if (!tradesTableVisibleHeaders?.length) {
      setVisibleHeaders(headers)
    } else {
      // Mantener solo columnas que existan en los nuevos headers
      const filtered = tradesTableVisibleHeaders.filter(h => headers.includes(h))
      setVisibleHeaders(filtered.length ? filtered : headers)
    }
    if (!headers.includes(sortKey)) setSortKey(headers[0] || '')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [headers])

  useEffect(() => {
    // Persistir cambios de visibilidad
    setTradesTableVisibleHeaders(visibleHeaders)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visibleHeaders])

  const rows = trades
  const isCommentHeader = (h) => String(h || '').toLowerCase().includes('comment') || String(h || '').toLowerCase().includes('comentario')
  const stripBrackets = (s) => String(s ?? '').replace(/\[[^\]]*\]/g, '')
  const normalizeComment = (s) => stripBrackets(s).trim().toLowerCase()
  const normalizeCell = (h, v) => {
    const s = String(v ?? '')
    const lh = String(h || '').toLowerCase()
    const isComment = lh.includes('comment') || lh.includes('comentario')
    const cleaned = isComment ? s.replace(/\[[^\]]*\]/g, '') : s
    return cleaned.toLowerCase()
  }

  const filteredSorted = useMemo(() => {
    const term = search.trim().toLowerCase()
    let filtered = rows
    if (term) {
      filtered = rows.filter(t => {
        const raw = rawByTicket[t.ticket] || {}
        return headers.some(h => normalizeCell(h, raw[h]).includes(term))
      })
    }
    if (sortKey) {
      const dir = sortDir === 'asc' ? 1 : -1
      filtered = [...filtered].sort((a, b) => {
        const ra = rawByTicket[a.ticket] || {}
        const rb = rawByTicket[b.ticket] || {}
        const va = ra[sortKey]
        const vb = rb[sortKey]
        const na = parseFloat(va)
        const nb = parseFloat(vb)
        if (!isNaN(na) && !isNaN(nb)) return (na - nb) * dir
        return String(va ?? '').localeCompare(String(vb ?? '')) * dir
      })
    }
    return filtered
  }, [rows, headers, rawByTicket, search, sortKey, sortDir])

  const commentCounts = useMemo(() => {
    const counts = new Map()
    for (const t of filteredSorted) {
      const key = normalizeComment(t.comment || '')
      counts.set(key, (counts.get(key) || 0) + 1)
    }
    return counts
  }, [filteredSorted])

  const displayRows = useMemo(() => {
    if (!groupByComment) return filteredSorted
    const firstByKey = new Map()
    for (const t of filteredSorted) {
      const key = normalizeComment(t.comment || '')
      if (!firstByKey.has(key)) firstByKey.set(key, t)
    }
    return Array.from(firstByKey.values())
  }, [filteredSorted, groupByComment])

  const toggleHeader = (h) => {
    setVisibleHeaders(prev => {
      if (prev.includes(h)) return prev.filter(x => x !== h)
      return [...prev, h]
    })
  }

  const currentHeaders = (visibleHeaders?.length ? visibleHeaders : headers)

  const groupMap = useMemo(() => {
    const map = new Map()
    for (const t of filteredSorted) {
      const key = normalizeComment(t.comment || '')
      const arr = map.get(key) || []
      arr.push(t)
      map.set(key, arr)
    }
    return map
  }, [filteredSorted])

  const groupAggregatedRaw = useMemo(() => {
    const agg = new Map()
    for (const [key, arr] of groupMap.entries()) {
      const acc = {}
      for (const h of currentHeaders) {
        const vals = arr.map(t => {
          const raw = rawByTicket[t.ticket] || {}
          return raw[h]
        })
        if (isCommentHeader(h)) {
          const firstLabel = stripBrackets(vals.find(v => String(v ?? '').trim().length > 0) ?? '')
          acc[h] = firstLabel
          continue
        }
        const nums = vals
          .map(v => {
            const n = parseFloat(v)
            return Number.isFinite(n) ? n : null
          })
          .filter(n => n !== null)
        if (nums.length > 0) {
          acc[h] = nums.reduce((a, b) => a + b, 0)
          continue
        }
        const uniq = Array.from(new Set(vals.map(v => String(v ?? '').trim()))).filter(s => s.length > 0)
        acc[h] = uniq.length === 1 ? uniq[0] : 'Mixto'
      }
      agg.set(key, acc)
    }
    return agg
  }, [groupMap, currentHeaders, rawByTicket])

  const exportCsv = () => {
    const cols = currentHeaders
    const escape = (v) => {
      const s = String(v ?? '')
      if (s.includes('"') || s.includes(',') || s.includes('\n')) {
        return '"' + s.replace(/"/g, '""') + '"'
      }
      return s
    }
    const lines = [
      cols.join(','),
      ...filteredSorted.map(t => {
        const raw = rawByTicket[t.ticket] || {}
        return cols.map(h => escape(raw[h])).join(',')
      })
    ]
    const blob = new Blob([`\uFEFF${lines.join('\n')}`], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'trades_export.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  const resultCount = filteredSorted.length
  const searchState = search.trim() ? (resultCount > 0 ? 'ok' : 'error') : ''
  const sortState = sortKey ? 'ok' : ''

  if (!headers?.length) {
    return (
      <section className="panel">
        <h2>Trades ({trades.length})</h2>
        <p className="hint">Carga un CSV para ver columnas y datos.</p>
      </section>
    )
  }

  return (
    <section className="panel">
      <h2>Trades ({trades.length})</h2>
      <div className="table-controls">
        <div className="filters trade-filters">
          <label className={searchState ? `valid-${searchState}` : ''}>
            Buscar
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Ej: ticket, símbolo, comentario"
            />
          </label>
          <label>
            Agrupar
            <select value={groupByComment ? 'comment' : 'none'} onChange={(e) => setGroupByComment(e.target.value === 'comment')}>
              <option value="comment">Por comentario</option>
              <option value="none">Sin agrupar</option>
            </select>
          </label>
          <label className={sortState ? 'valid-ok' : ''}>
            Ordenar por
            <select value={sortKey} onChange={(e) => setSortKey(e.target.value)}>
              <option value="">Selecciona columna</option>
              {headers.map(h => <option key={h} value={h}>{h}</option>)}
            </select>
          </label>
          <label>
            Dirección
            <select value={sortDir} onChange={(e) => setSortDir(e.target.value)}>
              <option value="asc">Ascendente</option>
              <option value="desc">Descendente</option>
            </select>
          </label>
          <label className="flex">
            Acciones
            <div className="actions-inline">
              <button className="btn-secondary" onClick={() => setShowColumns(s => !s)}>
                {showColumns ? 'Ocultar columnas' : 'Columnas'}
              </button>
              <button className="btn-primary" onClick={exportCsv}>Exportar CSV</button>
            </div>
          </label>
        </div>
      </div>
      {showColumns && (
        <div className="columns-panel">
          {headers.map(h => (
            <label key={h}>
              <input
                type="checkbox"
                checked={visibleHeaders.includes(h)}
                onChange={() => toggleHeader(h)}
              />
              {h}
            </label>
          ))}
          <div style={{ display: 'flex', gap: 8 }}>
            <button onClick={() => setVisibleHeaders(headers)}>Todas</button>
            <button onClick={() => setVisibleHeaders([])}>Ninguna</button>
          </div>
        </div>
      )}
      <div className="table-wrap">
        <TableVirtuoso
          data={displayRows}
          style={{ height: '80vh' }}
          components={{
            Table: (props) => <table {...props} className="table" />,
            TableHead: (props) => <thead {...props} />,
            TableRow: (props) => <tr {...props} />,
            TableBody: (props) => <tbody {...props} />,
          }}
          fixedHeaderContent={() => (
            <tr>
              {currentHeaders.map(h => (
                <th key={h}>{h}</th>
              ))}
            </tr>
          )}
          itemContent={(index, t) => {
            if (groupByComment) {
              const key = normalizeComment(t.comment || '')
              const acc = groupAggregatedRaw.get(key) || {}
              return currentHeaders.map(h => {
                if (isCommentHeader(h)) {
                  const cnt = commentCounts.get(key) || 1
                  const label = String(acc[h] ?? '')
                  return <td key={h}>{`${label} (${cnt})`}</td>
                }
                return <td key={h}>{acc[h]}</td>
              })
            } else {
              const raw = rawByTicket[t.ticket] || {}
              return currentHeaders.map(h => <td key={h}>{raw[h]}</td>)
            }
          }}
        />
      </div>
    </section>
  )
}
