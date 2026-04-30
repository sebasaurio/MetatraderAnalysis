import { useMemo, useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { TableVirtuoso } from 'react-virtuoso'
import { usePrefsStore } from '../store/usePrefsStore'
import { FiSearch, FiDownload, FiChevronDown, FiX, FiArrowUp, FiArrowDown, FiMoreHorizontal } from 'react-icons/fi'
import { format } from 'date-fns'

const VISIBLE_COLUMNS = ['symbol', 'side', 'openTime', 'netProfit', 'durationHours', 'strategy']
const COLUMN_LABELS = {
  symbol: 'Symbol',
  side: 'Side',
  openTime: 'Date',
  netProfit: 'PnL',
  durationHours: 'Duration',
  strategy: 'Strategy'
}
const COLUMN_WIDTHS = {
  symbol: 100,
  side: 70,
  openTime: 110,
  netProfit: 90,
  durationHours: 90,
  strategy: 140
}

const ROW_HEIGHT = 42

export default function TradesTable({ trades, headers = [], rawByTicket = {} }) {
  const [search, setSearch] = useState('')
  const [sortKey, setSortKey] = useState('openTime')
  const [sortDir, setSortDir] = useState('desc')
  const [sideFilter, setSideFilter] = useState('all') // 'all' | 'buy' | 'sell'
  const [showExportMenu, setShowExportMenu] = useState(false)
  const { tradesTableVisibleHeaders, setTradesTableVisibleHeaders } = usePrefsStore()
  const [visibleHeaders, setVisibleHeaders] = useState(() => VISIBLE_COLUMNS)
  const [initialized, setInitialized] = useState(false)

  useEffect(() => {
    if (!initialized && headers.length) {
      setInitialized(true)
      const filtered = VISIBLE_COLUMNS.filter(h => headers.includes(h))
      setVisibleHeaders(filtered.length ? filtered : VISIBLE_COLUMNS)
    }
  }, [headers, initialized])

  const getCellValue = (trade, key) => {
    const raw = rawByTicket[trade.ticket] || {}
    switch (key) {
      case 'symbol':
        return trade.symbol || raw.symbol || '—'
      case 'side':
        return (trade.side || trade.type || raw.side || raw.type || '—').toLowerCase()
      case 'openTime':
        return trade.closeTime || trade.openTime || raw.closeTime || raw.openTime || null
      case 'netProfit':
        return Number(trade.netProfit ?? raw.netProfit ?? 0)
      case 'durationHours':
        return Number(trade.durationHours ?? raw.durationHours ?? 0)
      case 'strategy':
        return trade.strategy || raw.strategy || '—'
      default:
        return raw[key] ?? trade[key] ?? '—'
    }
  }

  const filteredSorted = useMemo(() => {
    let result = trades

    // Search filter
    if (search.trim()) {
      const term = search.toLowerCase()
      result = result.filter(t => {
        const raw = rawByTicket[t.ticket] || {}
        return VISIBLE_COLUMNS.some(k => {
          const v = getCellValue(t, k)
          return String(v).toLowerCase().includes(term)
        })
      })
    }

    // Side filter
    if (sideFilter !== 'all') {
      result = result.filter(t => {
        const side = getCellValue(t, 'side')
        return side === sideFilter
      })
    }

    // Sort
    if (sortKey) {
      result = [...result].sort((a, b) => {
        const va = getCellValue(a, sortKey)
        const vb = getCellValue(b, sortKey)
        if (va === null || va === undefined) return 1
        if (vb === null || vb === undefined) return -1
        if (typeof va === 'number' && typeof vb === 'number') {
          return sortDir === 'asc' ? va - vb : vb - va
        }
        return sortDir === 'asc'
          ? String(va).localeCompare(String(vb))
          : String(vb).localeCompare(String(va))
      })
    }

    return result
  }, [trades, rawByTicket, search, sideFilter, sortKey, sortDir])

  const handleSort = (key) => {
    if (sortKey === key) {
      setSortDir(d => d === 'asc' ? 'desc' : 'asc')
    } else {
      setSortKey(key)
      setSortDir('desc')
    }
  }

  const exportCsv = () => {
    const cols = visibleHeaders
    const escape = (v) => {
      const s = String(v ?? '')
      if (s.includes('"') || s.includes(',') || s.includes('\n')) {
        return '"' + s.replace(/"/g, '""') + '"'
      }
      return s
    }
    const lines = [
      cols.map(c => COLUMN_LABELS[c] || c).join(','),
      ...filteredSorted.map(t => {
        return cols.map(k => {
          const v = getCellValue(t, k)
          if (k === 'openTime' && v) return format(new Date(v), 'yyyy-MM-dd HH:mm')
          if (typeof v === 'number') return v.toFixed(2)
          return escape(v)
        }).join(',')
      })
    ]
    const blob = new Blob([`﻿${lines.join('\n')}`], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'trades_export.csv'
    a.click()
    URL.revokeObjectURL(url)
    setShowExportMenu(false)
  }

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

  const currentWidths = visibleHeaders.map(k => COLUMN_WIDTHS[k] || 100)
  const totalWidth = currentWidths.reduce((a, b) => a + b, 0)

  return (
    <motion.section
      className="glass-card trades-table-section"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      style={{ minWidth: totalWidth + 40 }}
    >
      {/* Compact Header */}
      <div className="table-header">
        <div className="table-header-row">
          {/* Search */}
          <div className="table-search">
            <FiSearch size={14} className="search-icon" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search trades..."
              className="search-input"
            />
            {search && (
              <button className="clear-btn" onClick={() => setSearch('')}>
                <FiX size={12} />
              </button>
            )}
          </div>

          {/* Quick Filters */}
          <div className="quick-filters">
            {['all', 'buy', 'sell'].map(f => (
              <button
                key={f}
                className={`filter-pill ${sideFilter === f ? 'active' : ''}`}
                onClick={() => setSideFilter(f)}
              >
                {f === 'all' ? 'All' : f === 'buy' ? 'Buy' : 'Sell'}
              </button>
            ))}
          </div>

          {/* Export Menu */}
          <div className="export-wrapper">
            <button
              className="icon-btn"
              onClick={() => setShowExportMenu(!showExportMenu)}
            >
              <FiMoreHorizontal size={18} />
            </button>
            <AnimatePresence>
              {showExportMenu && (
                <motion.div
                  className="export-menu glass-card"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.15 }}
                >
                  <button onClick={exportCsv}>
                    <FiDownload size={14} />
                    Export CSV
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Count */}
        <p className="table-subtitle">
          {filteredSorted.length} trades
          {filteredSorted.length !== trades.length && ` (of ${trades.length})`}
        </p>
      </div>

      {/* Table */}
      <div className="table-wrap" style={{ maxHeight: '65vh' }}>
        <TableVirtuoso
          data={filteredSorted}
          style={{ height: '65vh' }}
          fixedHeaderContent={() => (
            <tr className="table-header-row-sort">
              {visibleHeaders.map((key, i) => (
                <th
                  key={key}
                  style={{ width: currentWidths[i], minWidth: currentWidths[i] }}
                  onClick={() => handleSort(key)}
                  className={sortKey === key ? 'sorted' : ''}
                >
                  <span className="th-content">
                    {COLUMN_LABELS[key] || key}
                    {sortKey === key && (
                      sortDir === 'asc' ? <FiArrowUp size={12} /> : <FiArrowDown size={12} />
                    )}
                  </span>
                </th>
              ))}
            </tr>
          )}
          components={{
            Table: (props) => <table {...props} className="table trades-data-table" style={{ tableLayout: 'fixed' }} />,
            TableHead: (props) => <thead {...props} />,
            TableRow: (props) => <tr {...props} />,
            TableBody: (props) => <tbody {...props} />,
          }}
          itemContent={(index, t) => {
            return visibleHeaders.map((key, i) => {
              let content
              const v = getCellValue(t, key)

              switch (key) {
                case 'symbol':
                  content = <span className="symbol-text">{v}</span>
                  break
                case 'side':
                  content = (
                    <span className={`side-badge ${v}`}>
                      {v.toUpperCase()}
                    </span>
                  )
                  break
                case 'openTime':
                  content = v ? (
                    <span className="date-text">
                      {format(new Date(v), 'dd MMM HH:mm')}
                    </span>
                  ) : '—'
                  break
                case 'netProfit':
                  content = (
                    <span className={`pnl-text ${v >= 0 ? 'positive' : 'negative'}`}>
                      {v >= 0 ? '+' : ''}{typeof v === 'number' ? v.toFixed(2) : v}
                    </span>
                  )
                  break
                case 'durationHours':
                  content = typeof v === 'number' ? `${v.toFixed(1)}h` : v
                  break
                case 'strategy':
                  content = <span className="strategy-text">{String(v).split('[')[0].trim()}</span>
                  break
                default:
                  content = v
              }

              return (
                <td
                  key={key}
                  style={{ width: currentWidths[i], minWidth: currentWidths[i] }}
                  className="compact-cell"
                >
                  {content}
                </td>
              )
            })
          }}
        />
      </div>
    </motion.section>
  )
}