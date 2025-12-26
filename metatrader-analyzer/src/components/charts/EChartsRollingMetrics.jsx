import React, { useMemo } from 'react';
import { BaseEChart } from './BaseEChart';
import { COLORS } from '../../shared/constants/colors';
import { format } from 'date-fns';

export default function EChartsRollingMetrics({ trades, selectedStrategies }) {
    const { winRateOption, expectancyOption } = useMemo(() => {
        if (!trades || trades.length === 0) return { winRateOption: {}, expectancyOption: {} };

        const set = new Set(selectedStrategies);
        const windowSize = 20;

        // Process per strategy
        const strategyData = {};
        selectedStrategies.forEach(s => strategyData[s] = []);

        // Sort trades globally or per strategy? Original sorted globally then processed per strategy.
        // Actually original sorted globally `sortTrades(trades)` then iterated.
        const sortedTrades = [...trades].sort((a, b) => {
             const ta = new Date(a.closeTime || a.openTime).getTime();
             const tb = new Date(b.closeTime || b.openTime).getTime();
             return ta - tb;
        });

        // Buffers per strategy
        const buffers = {};
        selectedStrategies.forEach(s => buffers[s] = []);

        sortedTrades.forEach(t => {
            if (set.size && !set.has(t.strategy)) return;
            
            const buf = buffers[t.strategy];
            buf.push(t);
            if (buf.length > windowSize) buf.shift();
            
            const wins = buf.filter(x => (x.netProfit || 0) > 0).length;
            const sum = buf.reduce((acc, x) => acc + (x.netProfit || 0), 0);
            const wr = buf.length ? (wins / buf.length) * 100 : 0;
            const exp = buf.length ? sum / buf.length : 0;
            const time = new Date(t.closeTime || t.openTime).getTime();

            strategyData[t.strategy].push([time, wr, exp]);
        });

        const buildOption = (metricIndex, title, unit = '') => ({
            tooltip: {
                trigger: 'axis',
                formatter: (params) => {
                    if (!params || !params.length) return '';
                    const date = format(new Date(params[0].axisValue), 'dd MMM yyyy HH:mm');
                    let html = `<div>${date}</div>`;
                    params.forEach(p => {
                        const val = p.value[1].toFixed(2) + unit;
                        html += `<div style="color:${p.color}">${p.seriesName}: ${val}</div>`;
                    });
                    return html;
                }
            },
            legend: {
                data: selectedStrategies,
                textStyle: { color: '#9ca3af' },
                bottom: 0
            },
            grid: {
                top: 20,
                right: 20,
                bottom: 60,
                left: 60,
                containLabel: true
            },
            xAxis: {
                type: 'time',
                axisLabel: { color: '#9ca3af' },
                axisLine: { lineStyle: { color: '#374151' } },
                splitLine: { show: false }
            },
            yAxis: {
                type: 'value',
                axisLabel: { color: '#9ca3af' },
                splitLine: { lineStyle: { type: 'dashed', color: '#374151' } }
            },
            series: selectedStrategies.map((s, idx) => ({
                name: s,
                type: 'line',
                showSymbol: false,
                data: strategyData[s].map(item => [item[0], item[metricIndex]]), // [time, val]
                itemStyle: { color: COLORS[idx % COLORS.length] },
                lineStyle: { width: 2 },
                emphasis: { focus: 'series' }
            }))
        });

        return {
            winRateOption: buildOption(1, 'Win Rate', '%'),
            expectancyOption: buildOption(2, 'Expectancy')
        };

    }, [trades, selectedStrategies]);

    return (
        <section className="panel">
            <h2>Métricas Rodantes</h2>
            <div style={{ height: '40vh', marginBottom: '20px' }}>
                <BaseEChart option={winRateOption} height="100%" />
            </div>
            <div style={{ height: '40vh' }}>
                <BaseEChart option={expectancyOption} height="100%" />
            </div>
        </section>
    );
}
