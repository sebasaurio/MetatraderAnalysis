import React from 'react'
import { format, setMonth, setYear, getMonth, getYear } from 'date-fns'
import esLocale from 'date-fns/locale/es'

export default function Toolbar({ date, onNavigate }) {
  const currentYear = getYear(date)
  const years = Array.from({ length: 11 }, (_, i) => currentYear - 5 + i)
  const months = Array.from({ length: 12 }, (_, m) => ({ value: m, label: format(new Date(2020, m, 1), 'LLLL', { locale: esLocale }) }))

  const onChangeMonth = (e) => {
    const next = setMonth(date, Number(e.target.value))
    onNavigate('DATE', next)
  }
  const onChangeYear = (e) => {
    const next = setYear(date, Number(e.target.value))
    onNavigate('DATE', next)
  }

  return (
    <div className="rbc-toolbar custom-toolbar">
      <div className="rbc-btn-group">
        <button type="button" onClick={() => onNavigate('TODAY')}>Hoy</button>
        <button type="button" onClick={() => onNavigate('PREV')}>◀</button>
        <button type="button" onClick={() => onNavigate('NEXT')}>▶</button>
      </div>
      <span className="rbc-toolbar-label">{format(date, 'LLLL yyyy', { locale: esLocale })}</span>
      <div className="rbc-btn-group">
        <select value={getMonth(date)} onChange={onChangeMonth}>
          {months.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
        </select>
        <select value={getYear(date)} onChange={onChangeYear}>
          {years.map(y => <option key={y} value={y}>{y}</option>)}
        </select>
      </div>
    </div>
  )
}