import { useMemo } from 'react'
import Select from 'react-select'
import { useStore } from '../store/useStore'

export default function FilterBar() {
  const { trades, filters, setFilters, selectedStrategies, setSelectedStrategies } = useStore()

  const stripBrackets = (s) => String(s ?? '').replace(/\[[^\]]*\]/g, '').trim()

  const symbols = useMemo(() => {
    const s = new Set()
    for (const t of trades) if (t.symbol) s.add(t.symbol)
    return Array.from(s).sort()
  }, [trades])

  const strategies = useMemo(() => {
    const s = new Set()
    for (const t of trades) if (t.strategy) s.add(t.strategy)
    return Array.from(s).sort()
  }, [trades])

  const strategyOptions = useMemo(() => strategies.map(st => ({ value: st, label: stripBrackets(st) })), [strategies])
  const symbolOptions = useMemo(() => symbols.map(sb => ({ value: sb, label: stripBrackets(sb) })), [symbols])
  const selectStyles = {
    menuPortal: (base) => ({ ...base, zIndex: 9999 }),
    menu: (base) => ({
      ...base,
      backgroundColor: 'var(--panel)',
      border: '1px solid var(--border)',
      boxShadow: '0 8px 24px rgba(0,0,0,0.35)'
    }),
    menuList: (base) => ({ ...base, backgroundColor: 'var(--panel)', padding: 4 }),
    control: (base, state) => ({
      ...base,
      minHeight: 34,
      borderRadius: 8,
      backgroundColor: '#111827',
      borderColor: state.isFocused ? 'var(--accent)' : 'var(--border)',
      boxShadow: state.isFocused ? '0 0 0 2px rgba(99,102,241,0.25)' : 'none',
      '&:hover': { borderColor: state.isFocused ? 'var(--accent)' : 'var(--border)' },
    }),
    valueContainer: (base) => ({ ...base, padding: '0 6px' }),
    input: (base) => ({ ...base, margin: 0, padding: 0, color: 'var(--text)' }),
    placeholder: (base) => ({ ...base, fontSize: 13, color: 'var(--muted)' }),
    singleValue: (base) => ({ ...base, fontSize: 13, color: 'var(--text)' }),
    indicatorSeparator: (base) => ({ ...base, display: 'none' }),
    dropdownIndicator: (base, state) => ({
      ...base,
      color: state.isFocused ? 'var(--text)' : 'var(--muted)',
      ':hover': { color: 'var(--text)' },
    }),
    multiValue: (base) => ({ ...base, backgroundColor: 'rgba(99,102,241,0.16)', borderRadius: 6, border: '1px solid var(--border)' }),
    multiValueLabel: (base) => ({ ...base, fontSize: 12, color: 'var(--text)' }),
    multiValueRemove: (base) => ({
      ...base,
      color: 'var(--text)',
      cursor: 'pointer',
      ':hover': { backgroundColor: 'rgba(99,102,241,0.28)', color: '#000' },
    }),
    option: (base, { isFocused, isSelected }) => ({
      ...base,
      fontSize: 13,
      backgroundColor: isSelected
        ? 'var(--accent)'
        : isFocused
        ? 'rgba(99,102,241,0.16)'
        : 'var(--panel)',
      color: isSelected ? '#fff' : 'var(--text)',
    }),
  }
  const selectTheme = (theme) => ({
    ...theme,
    borderRadius: 8,
    spacing: { ...theme.spacing, controlHeight: 34, baseUnit: 4 },
    colors: {
      ...theme.colors,
      primary: 'var(--accent)',
      primary75: '#8a8ef2',
      primary50: '#7a7ef0',
      primary25: 'rgba(99,102,241,0.16)',
      neutral0: '#111827',
      neutral5: 'var(--panel)',
      neutral10: 'var(--panel)',
      neutral20: 'var(--border)',
      neutral30: 'var(--border)',
      neutral40: 'var(--border)',
      neutral50: 'var(--muted)',
      neutral60: 'var(--muted)',
      neutral70: 'var(--muted)',
      neutral80: 'var(--text)'
    },
  })

  function setPreset(days) {
    const end = new Date()
    const start = new Date()
    start.setDate(end.getDate() - (days - 1))
    const toStr = (d) => d.toISOString().slice(0,10)
    setFilters({ ...filters, start: toStr(start), end: toStr(end) })
  }

  function clearFilters() {
    setFilters({ start: '', end: '', symbol: '', comment: '', operationType: 'all' })
    setSelectedStrategies([])
  }

  return (
    <div className="actions-inline" style={{ marginTop: 8 }}>
      <label>
        Inicio
        <input type="date" value={filters.start} onChange={(e)=>setFilters({ ...filters, start: e.target.value })} />
      </label>
      <label>
        Fin
        <input type="date" value={filters.end} onChange={(e)=>setFilters({ ...filters, end: e.target.value })} />
      </label>
      <label>
        Símbolo
        <Select
          isClearable
          className="react-select"
          classNamePrefix="rs"
          placeholder="Selecciona símbolo…"
          options={symbolOptions}
          value={filters.symbol ? { value: filters.symbol, label: filters.symbol } : null}
          onChange={(opt) => setFilters({ ...filters, symbol: opt?.value || '' })}
          menuPortalTarget={document.body}
          styles={selectStyles}
          theme={selectTheme}
          menuPlacement="auto"
          menuShouldScrollIntoView
        />
      </label>
      <label>
        Estrategias
        <Select
          isMulti
          isClearable
          className="react-select"
          classNamePrefix="rs"
          placeholder="Selecciona estrategias…"
          options={strategyOptions}
          value={strategyOptions.filter(o => selectedStrategies.includes(o.value))}
          onChange={(vals) => setSelectedStrategies((vals || []).map(v => v.value))}
          menuPortalTarget={document.body}
          styles={selectStyles}
          theme={selectTheme}
          menuPlacement="auto"
          menuShouldScrollIntoView
        />
      </label>
      <label>
        Comentario
        <input type="search" placeholder="Contiene…" value={filters.comment} onChange={(e)=>setFilters({ ...filters, comment: e.target.value })} />
      </label>
      <label>
        Tipo de operación
        <select 
          value={filters.operationType || 'all'} 
          onChange={(e)=>setFilters({ ...filters, operationType: e.target.value })}
          style={{ backgroundColor: '#111827', border: '1px solid var(--border)', borderRadius: '8px', padding: '5px 10px' }}
        >
          <option value="all">Todos</option>
          <option value="buy">Compra</option>
          <option value="sell">Venta</option>
        </select>
      </label>
      <div className="actions-inline" style={{ gap: 6 }}>
        <button className="btn-secondary" onClick={()=>setPreset(7)}>Últimos 7</button>
        <button className="btn-secondary" onClick={()=>setPreset(30)}>Últimos 30</button>
      </div>
      <button className="btn-secondary" onClick={clearFilters}>Limpiar</button>
    </div>
  )
}
