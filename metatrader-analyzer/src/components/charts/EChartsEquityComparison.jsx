import React, { useMemo } from 'react';
import { BaseEChart } from './BaseEChart';
import { formatCurrency } from '../../shared/config/format';
import { format } from 'date-fns';
import { COLORS } from '../../shared/constants/colors';

// Helper to get time in ms
const getTime = (v) => {
    if (!v) return 0;
    const d = new Date(v);
    return Number.isNaN(d.getTime()) ? 0 : d.getTime();
};

export default function EChartsEquityComparison({ trades, selectedStrategies }) {
    const option = useMemo(() => {
        if (!trades || trades.length === 0) return {};

        // Group trades by strategy
        const strategyTrades = {};
        selectedStrategies.forEach(s => strategyTrades[s] = []);
        
        trades.forEach(t => {
            if (strategyTrades[t.strategy]) {
                strategyTrades[t.strategy].push(t);
            }
        });

        const series = selectedStrategies.map((strategy, idx) => {
            const sTrades = strategyTrades[strategy];
            // Sort by time
            sTrades.sort((a, b) => getTime(a.closeTime || a.openTime) - getTime(b.closeTime || b.openTime));

            let cum = 0;
            const data = sTrades.map(t => {
                cum += Number(t.netProfit || 0);
                return [
                    getTime(t.closeTime || t.openTime),
                    cum
                ];
            });

            // Add initial point? Maybe not needed if we assume starts at 0 relative to first trade.
            // But usually equity curves start at 0.
            if (data.length > 0) {
                // Optional: Prepend a 0 point at the time of first trade minus 1 sec? 
                // Or just start from first trade result.
            }

            return {
                name: strategy,
                type: 'line',
                data: data,
                showSymbol: false,
                smooth: true,
                lineStyle: { width: 2 },
                itemStyle: { color: COLORS[idx % COLORS.length] },
                emphasis: { focus: 'series' }
            };
        });

        return {
            tooltip: {
                trigger: 'axis',
                formatter: (params) => {
                    if (!params || params.length === 0) return '';
                    const date = format(new Date(params[0].axisValue), 'dd MMM yyyy HH:mm');
                    let html = `<div>${date}</div>`;
                    params.forEach(p => {
                         const val = formatCurrency(p.value[1]);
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
                axisLabel: {
                    formatter: (value) => format(new Date(value), 'dd/MM'),
                    color: '#9ca3af'
                },
                axisLine: { lineStyle: { color: '#374151' } },
                splitLine: { show: false }
            },
            yAxis: {
                type: 'value',
                axisLabel: {
                    formatter: (value) => formatCurrency(value),
                    color: '#9ca3af'
                },
                splitLine: { lineStyle: { type: 'dashed', color: '#374151' } }
            },
            series: series
        };
    }, [trades, selectedStrategies]);

    return (
        <section className="panel">
            <h2>Equity por Estrategia</h2>
            <BaseEChart option={option} height="80vh" />
        </section>
    );
}
