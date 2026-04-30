import React, { useMemo } from 'react';
import { BaseEChart } from './BaseEChart';
import { formatCurrency } from '../../shared/config/format';

const WEEKDAYS_SHORT = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const HOURS = Array.from({ length: 24 }, (_, i) => `${i}`);

export default function EChartsWeekHourPerformance({ trades, selectedStrategies }) {
    const option = useMemo(() => {
        if (!trades || trades.length === 0) return {};

        const data = [];
        const set = new Set(selectedStrategies);
        const grid = Array.from({ length: 7 }, () => Array(24).fill(0));
        let maxAbs = 0;

        trades.forEach(t => {
            if (set.size > 0 && !set.has(t.strategy)) return;
            const d = t.closeTime || t.openTime;
            const date = typeof d === 'string' ? new Date(d) : d;
            if (!date || isNaN(date.getTime())) return;
            const day = date.getDay();
            const hour = date.getHours();
            grid[day][hour] += (t.netProfit || 0);
        });

        for (let d = 0; d < 7; d++) {
            for (let h = 0; h < 24; h++) {
                const val = grid[d][h];
                data.push([h, d, val]);
                if (Math.abs(val) > maxAbs) maxAbs = Math.abs(val);
            }
        }

        return {
            backgroundColor: 'transparent',
            tooltip: {
                position: 'top',
                backgroundColor: '#0f172a',
                borderColor: '#1e293b',
                borderWidth: 1,
                textStyle: { color: '#f1f5f9', fontSize: 12, fontFamily: 'Inter, system-ui' },
                padding: [10, 14],
                formatter: (params) => {
                    const [h, d, val] = params.value;
                    const sign = val >= 0 ? '+' : '';
                    return `<div style="text-align:center">
                        <div style="font-weight:700;font-size:13px;color:#e2e8f0;margin-bottom:4px">${WEEKDAYS_SHORT[d]}</div>
                        <div style="font-size:11px;color:#64748b;margin-bottom:6px">${h}:00 - ${h}:59</div>
                        <div style="font-size:18px;font-weight:800;color:${val >= 0 ? '#22c55e' : '#ef4444'}">${sign}${formatCurrency(val)}</div>
                    </div>`;
                }
            },
            grid: { top: 10, right: 10, bottom: 55, left: 55 },
            xAxis: {
                type: 'category',
                data: HOURS,
                splitArea: { show: false },
                axisLabel: { color: '#64748b', fontSize: 9, interval: 3, fontFamily: 'Inter, system-ui' },
                axisLine: { lineStyle: { color: '#1e293b' } }
            },
            yAxis: {
                type: 'category',
                data: WEEKDAYS_SHORT,
                splitArea: { show: false },
                axisLabel: { color: '#64748b', fontSize: 11, fontFamily: 'Inter, system-ui' },
                axisLine: { lineStyle: { color: '#1e293b' } }
            },
            visualMap: {
                min: -maxAbs || -1, max: maxAbs || 1,
                calculable: false,
                orient: 'horizontal',
                left: 'center',
                bottom: 15,
                inRange: {
                    color: ['#7f1d1d', '#991b1b', '#1e293b', '#166534', '#15803d']
                },
                textStyle: { color: '#94a3b8', fontSize: 10, fontFamily: 'Inter, system-ui' },
                itemHeight: 110,
                itemWidth: 14
            },
            series: [{
                name: 'PnL',
                type: 'heatmap',
                data: data,
                label: { show: false },
                itemStyle: { borderColor: '#0f172a', borderWidth: 2, borderRadius: 3 },
                emphasis: { itemStyle: { shadowBlur: 10, shadowColor: 'rgba(99,102,241,0.5)' } }
            }]
        };
    }, [trades, selectedStrategies]);

    return <BaseEChart option={option} height="420px" />;
}
