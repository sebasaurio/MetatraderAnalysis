import React from 'react'

export default function Filters({ symbols, filters, onChange }) {
  function update(key, value) {
    onChange({ ...filters, [key]: value })
  }

  return (
    <section className="panel">
      <h2>Filtros</h2>
      <div className="filters">
        <label>
          Desde
          <input
            type="date"
            value={filters.start}
            onChange={e => update('start', e.target.value)}
          />
        </label>
        <label>
          Hasta
          <input
            type="date"
            value={filters.end}
            onChange={e => update('end', e.target.value)}
          />
        </label>
        <label>
          Símbolo
          <select value={filters.symbol} onChange={e => update('symbol', e.target.value)}>
            <option value="">Todos</option>
            {symbols.map(s => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </label>
        <label className="flex">
          Comentario/Estrategia
          <input
            type="text"
            placeholder="Ej: Strategy_0_223841"
            value={filters.comment}
            onChange={e => update('comment', e.target.value)}
          />
        </label>
      </div>
    </section>
  )
}