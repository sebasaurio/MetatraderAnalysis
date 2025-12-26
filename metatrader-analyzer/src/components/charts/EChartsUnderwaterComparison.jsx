import React, { useMemo } from 'react';
import { BaseEChart } from './BaseEChart';
import { formatCurrency } from '../../shared/config/format';
import { format } from 'date-fns';
import { COLORS } from '../../shared/constants/colors';

const getTime = (v) => {
    if (!v) return 0;
    const d = new Date(v);
    return Number.isNaN(d.getTime()) ? 0 : d.getTime();
};

export default function EChartsUnderwaterComparison({ trades, selectedStrategies }) {
    const option = useMemo(() => {
        if (!trades || trades.length === 0) return {};

        const strategyTrades = {};
        selectedStrategies.forEach(s => strategyTrades[s] = []);
        
        trades.forEach(t => {
            if (strategyTrades[t.strategy]) {
                strategyTrades[t.strategy].push(t);
            }
        });

        const series = selectedStrategies.map((strategy, idx) => {
            const sTrades = strategyTrades[strategy];
            sTrades.sort((a, b) => getTime(a.closeTime || a.openTime) - getTime(b.closeTime || b.openTime));

            let cum = 0;
            let peak = -Infinity;
            const data = sTrades.map(t => {
                cum += Number(t.netProfit || 0);
                if (cum > peak) peak = cum;
                // Calculate percentage drawdown relative to peak? 
                // The original logic was: const dd = nextMax > 0 ? ((next - nextMax) / nextMax) * 100 : 0
                // If peak (nextMax) is 0 or negative, it returns 0.
                
                // Let's match original logic carefully.
                // original:
                // const prevMax = maxHigh.get(k) || 0
                // const nextMax = Math.max(prevMax, next)
                // const dd = nextMax > 0 ? ((next - nextMax) / nextMax) * 100 : 0
                
                // My local peak tracking:
                // peak starts at -Infinity.
                // If we assume starting balance is 0, peak might be 0 initially.
                // But equity can be negative.
                // The original code initialized `maxHigh` map entries to undefined -> 0.
                // So peak starts at 0.
                
                const effectivePeak = Math.max(0, peak); // Actually original code does `maxHigh.get(k) || 0`.
                // If equity is always negative, peak is 0.
                
                let dd = 0;
                if (effectivePeak > 0) {
                     dd = ((cum - effectivePeak) / effectivePeak) * 100;
                }
                
                return [
                    getTime(t.closeTime || t.openTime),
                    dd
                ];
            });

            return {
                name: strategy,
                type: 'line',
                data: data,
                showSymbol: false,
                step: 'end',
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
                         const val = p.value[1].toFixed(2) + '%';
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
                    formatter: '{value}%',
                    color: '#9ca3af'
                },
                splitLine: { lineStyle: { type: 'dashed', color: '#374151' } }
            },
            series: series
        };
    }, [trades, selectedStrategies]);

    return (
        <section className="panel">
            <h2>Drawdown por Estrategia</h2>
            <BaseEChart option={option} height="80vh" />
        </section>
    );
}
