import { useMemo } from 'react'
import Card from './ui/Card'
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer } from 'recharts'
import { formatCurrency } from '../shared/config/format'
import { buildEquitySeries, buildDailyPnl } from '../shared/utils/series'
import { computeStats, computeScore } from '../features/strategy/selectors'
import { usePrefsStore } from '../store/usePrefsStore'
import { getAlertThresholds } from '../shared/config/alerts'

function useOverall(trades) {
  return useMemo(() => {
    const total = trades.length
    const wins = trades.filter(t => (t.netProfit || 0) > 0)
    const losses = trades.filter(t => (t.netProfit || 0) < 0)
    const sumWins = wins.reduce((a, b) => a + (b.netProfit || 0), 0)
    const sumLosses = losses.reduce((a, b) => a + (b.netProfit || 0), 0)
    const totalNet = trades.reduce((a, b) => a + (b.netProfit || 0), 0)
    const winRate = total ? wins.length / total : 0
    const avgWin = wins.length ? sumWins / wins.length : 0
    const avgLoss = losses.length ? sumLosses / losses.length : 0
    const profitFactor = losses.length ? sumWins / Math.abs(sumLosses) : Infinity
    const expectancy = total ? totalNet / total : 0
    const payoffRatio = (avgLoss && avgLoss !== 0) ? (avgWin / Math.abs(avgLoss)) : Infinity
    const sumDuration = trades.reduce((acc, t) => {
      const dh = Number(t.durationHours || 0)
      if (Number.isFinite(dh) && dh > 0) return acc + dh
      const o = t.openTime, c = t.closeTime
      const calc = (o && c && o.getTime && c.getTime) ? Math.max(0, (c.getTime() - o.getTime()) / 3600000) : 0
      return acc + calc
    }, 0)
    const avgDurationHours = trades.length ? (sumDuration / trades.length) : 0
    const totalFees = trades.reduce((a, b) => a + Number(b.commission || 0) + Number(b.swap || 0), 0)
    return { total, totalNet, winRate, profitFactor, expectancy, payoffRatio, avgDurationHours, totalFees }
  }, [trades])
}


function RecentlyClosed({ trades }) {
  const last = useMemo(() => trades.slice().sort((a,b)=>new Date(b.closeTime||b.openTime||0)-new Date(a.closeTime||a.openTime||0)).slice(0,8), [trades])
  return (
    <div>
      <div style={{ display: 'grid', gap: 8 }}>
        {last.map((t, idx) => (
          <div key={t.ticket || idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <strong>{t.symbol}</strong>
              <span style={{ color: '#9CA3AF', fontSize: 12 }}>{t.side || t.type || ''}</span>
            </div>
            <div style={{ color: Number(t.netProfit||0) >= 0 ? '#10b981' : '#ef4444' }}>{Number(t.netProfit||0).toFixed(2)}</div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default function Overview({ trades }) {
  const overall = useOverall(trades)
  const equitySeries = useMemo(() => buildEquitySeries(trades), [trades])
  const daily = useMemo(() => buildDailyPnl(trades), [trades])
  const TH = useMemo(() => getAlertThresholds(), [])
  const stats = useMemo(() => computeStats(trades), [trades])
  const { scoreWeights, normalizeWeights } = usePrefsStore()
  const weightsForScoring = useMemo(() => {
    const sum = (Number(scoreWeights.pf||0)+Number(scoreWeights.wr||0)+Number(scoreWeights.recovery||0)+Number(scoreWeights.expectancy||0)+Number(scoreWeights.stability||0)) || 0
    if (!normalizeWeights || sum <= 0) return scoreWeights
    return {
      pf: scoreWeights.pf / sum,
      wr: scoreWeights.wr / sum,
      recovery: scoreWeights.recovery / sum,
      expectancy: scoreWeights.expectancy / sum,
      stability: scoreWeights.stability / sum,
    }
  }, [scoreWeights, normalizeWeights])
  const byStrategyTrades = useMemo(() => {
    const map = new Map()
    for (const t of trades) {
      const k = t.strategy || 'Unknown'
      const arr = map.get(k) || []
      arr.push(t)
      map.set(k, arr)
    }
    return map
  }, [trades])
  const top5 = useMemo(() => {
    const arr = stats.map(s => {
      const extra = computeScore(s, byStrategyTrades.get(s.strategy) || [], TH, weightsForScoring)
      return { strategy: s.strategy, score: extra.score, pf: s.profitFactor, wr: s.winRate, exp: s.expectancy }
    }).sort((a,b)=> b.score - a.score).slice(0,5)
    return arr
  }, [stats, byStrategyTrades, TH, weightsForScoring])
  

  return (
    <section className="overview-section" id="overview">
      <div className="section-title">Resumen</div>
      <div className="cards">
        <Card title="PNL Realizado">
          <div className="metric">
            <div className="metric-label">PNL</div>
            <div className={`metric-value ${overall.totalNet >= 0 ? 'pos' : 'neg'}`}>{formatCurrency(overall.totalNet)}</div>
          </div>
        </Card>
        <Card title="Top 5 por Score">
          <div style={{ display: 'grid', gap: 8 }}>
            {top5.map((it, idx) => (
              <div key={it.strategy || idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  <strong>{it.strategy}</strong>
                  <span style={{ color: '#9CA3AF', fontSize: 12 }}>PF {Number.isFinite(it.pf) ? it.pf.toFixed(2) : '∞'} · WR {(it.wr*100).toFixed(1)}% · Exp {it.exp.toFixed(2)}</span>
                </div>
                <div style={{ color: '#2563eb' }}>{it.score.toFixed(2)}</div>
              </div>
            ))}
          </div>
        </Card>
        <Card title="Win rate">
          <div className="metric">
            <div className="metric-label">Ganadores</div>
            <div className="metric-value">{(overall.winRate*100).toFixed(2)}%</div>
          </div>
        </Card>
        <Card title="Average RR">
          <div className="metric">
            <div className="metric-label">Payoff ratio</div>
            <div className="metric-value">{Number.isFinite(overall.payoffRatio) ? overall.payoffRatio.toFixed(2) : '∞'}</div>
          </div>
        </Card>
        <Card title="Profit factor">
          <div className="metric">
            <div className="metric-label">PF</div>
            <div className="metric-value">{Number.isFinite(overall.profitFactor) ? overall.profitFactor.toFixed(2) : '∞'}</div>
          </div>
        </Card>
        <Card title="Expectancy">
          <div className="metric">
            <div className="metric-label">Por trade</div>
            <div className={`metric-value ${overall.expectancy >= 0 ? 'pos' : 'neg'}`}>{formatCurrency(overall.expectancy)}</div>
          </div>
        </Card>
        <Card title="Duración media">
          <div className="metric">
            <div className="metric-label">Horas</div>
            <div className="metric-value">{(overall.avgDurationHours || 0).toFixed(2)}</div>
          </div>
        </Card>
        <Card title="Total fees">
          <div className="metric">
            <div className="metric-label">Comisión + Swap</div>
            <div className={`metric-value ${overall.totalFees >= 0 ? 'pos' : 'neg'}`}>{formatCurrency(overall.totalFees)}</div>
          </div>
        </Card>
      </div>

      <div className="charts-rows">
        <Card title="Finished Trades PNL">
          <div style={{ width: '100%', height: '40vh' }}>
            <ResponsiveContainer>
              <LineChart data={equitySeries} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="time" tick={{ fontSize: 12 }} hide />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Line type="monotone" dataKey="equity" stroke="#34d399" strokeWidth={2} dot={false} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card title="Daily PNL">
          <div style={{ width: '100%', height: '40vh' }}>
            <ResponsiveContainer>
              <BarChart data={daily} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="day" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="pnl" barSize={10} fill="#22c55e" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card title="Recently Closed">
          <RecentlyClosed trades={trades} />
        </Card>
      </div>
    </section>
  )
}
