import { useMemo, useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { TableVirtuoso } from 'react-virtuoso'
import { usePrefsStore } from '../store/usePrefsStore'
import { FiSearch, FiFilter, FiDownload, FiChevronDown, FiX, FiCheck } from 'react-icons/fi'

export default function TradesTable({ trades, headers = [], rawByTicket = {} }) {
  const [search, setSearch] = useState('')
  const [sortKey, setSortKey] = useState(headers[0] || '')
  const [sortDir, setSortDir] = useState('asc')
  const [showColumns, setShowColumns] = useState(false)
  const [groupByComment, setGroupByComment] = useState(true)
  const { tradesTableVisibleHeaders, setTradesTableVisibleHeaders } = usePrefsStore()
  const [visibleHeaders, setVisibleHeaders] = useState(() => (tradesTableVisibleHeaders?.length ? tradesTableVisibleHeaders : headers))
  const [initialized, setInitialized] = useState(false)

  useEffect(() => {
    if (!initialized && headers.length) {
      setInitialized(true)
      if (!tradesTableVisibleHeaders?.length) {
        setVisibleHeaders(headers)
      } else {
        const filtered = tradesTableVisibleHeaders.filter(h => headers.includes(h))
        setVisibleHeaders(filtered.length ? filtered : headers)
      }
    }
  }, [headers, initialized])

  useEffect(() => {
    if (!headers.includes(sortKey)) setSortKey(headers[0] || '')
  }, [headers, sortKey])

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
      const next = prev.includes(h) ? prev.filter(x => x !== h) : [...prev, h]
      setTradesTableVisibleHeaders(next)
      return next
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

  if (!headers?.length) {
    return (
      <motion.section
        className="glass-card trades-table-section"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <h2>Trades ({trades.length})</h2>
        <p className="hint">Carga un CSV para ver columnas y datos.</p>
      </motion.section>
    )
  }

  return (
    <motion.section
      className="glass-card trades-table-section"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      <div className="table-header">
        <div className="table-title">
          <h2>Operaciones</h2>
          <span className="trade-count">{trades.length}</span>
        </div>
        <p className="table-subtitle">
          Mostrando {displayRows.length} de {trades.length} registros
        </p>
      </div>

      <div className="table-controls">
        <div className="filters trade-filters">
          <div className="filter-group">
            <FiSearch className="filter-icon" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar..."
              className={searchState ? `input-${searchState}` : ''}
            />
          </div>

          <div className="filter-group">
            <FiFilter className="filter-icon" />
            <select value={groupByComment ? 'comment' : 'none'} onChange={(e) => setGroupByComment(e.target.value === 'comment')}>
              <option value="comment">Por comentario</option>
              <option value="none">Sin agrupar</option>
            </select>
          </div>

          <div className="filter-group">
            <select value={sortKey} onChange={(e) => setSortKey(e.target.value)}>
              <option value="">Ordenar por</option>
              {headers.map(h => <option key={h} value={h}>{h}</option>)}
            </select>
            <select value={sortDir} onChange={(e) => setSortDir(e.target.value)}>
              <option value="asc">↑ Asc</option>
              <option value="desc">↓ Desc</option>
            </select>
          </div>

          <div className="filter-actions">
            <motion.button
              className={`btn-glass ${showColumns ? 'active' : ''}`}
              onClick={() => setShowColumns(s => !s)}
              whileTap={{ scale: 0.95 }}
            >
              <FiChevronDown style={{ transform: showColumns ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} />
              Columnas
            </motion.button>
            <motion.button
              className="btn-glass btn-export"
              onClick={exportCsv}
              whileTap={{ scale: 0.95 }}
            >
              <FiDownload />
              Exportar
            </motion.button>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {showColumns && (
          <motion.div
            className="columns-panel glass-card"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
          >
            <div className="columns-grid">
              {headers.map(h => (
                <label key={h} className={visibleHeaders.includes(h) ? 'checked' : ''}>
                  <input
                    type="checkbox"
                    checked={visibleHeaders.includes(h)}
                    onChange={() => toggleHeader(h)}
                  />
                  <span className="check-icon">{visibleHeaders.includes(h) ? <FiCheck /> : null}</span>
                  {h}
                </label>
              ))}
            </div>
            <div className="columns-actions">
              <button onClick={() => {
                setVisibleHeaders(headers)
                setTradesTableVisibleHeaders(headers)
              }}
              >
                Todas
              </button>
              <button onClick={() => {
                setVisibleHeaders([])
                setTradesTableVisibleHeaders([])
              }}
              >
                Ninguna
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="table-wrap">
        <TableVirtuoso
          data={displayRows}
          style={{ height: '70vh' }}
          components={{
            Table: (props) => <table {...props} className="table trades-data-table" />,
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
    </motion.section>
  )
}
