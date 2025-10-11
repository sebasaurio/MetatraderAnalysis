import React from 'react'
import { TableVirtuoso } from 'react-virtuoso'

// Renderiza filas y columnas siguiendo el mismo formato y orden del CSV original, con virtualización
export default function TradesTable({ trades, headers = [], rawByTicket = {} }) {
  const rows = trades // la virtualización maneja listas largas sin recorte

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
      <div className="table-wrap">
        <TableVirtuoso
          data={rows}
          style={{ height: '40vh' }}
          components={{
            Table: (props) => <table {...props} className="table" />,
            TableHead: (props) => <thead {...props} />,
            TableRow: (props) => <tr {...props} />,
            TableBody: (props) => <tbody {...props} />,
          }}
          fixedHeaderContent={() => (
            <tr>
              {headers.map(h => (
                <th key={h}>{h}</th>
              ))}
            </tr>
          )}
          itemContent={(index, t) => {
            const raw = rawByTicket[t.ticket] || {}
            return headers.map(h => (
              <td key={h}>{raw[h]}</td>
            ))
          }}
        />
      </div>
    </section>
  )
}