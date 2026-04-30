import React, { useMemo } from 'react';
import { BaseEChart } from './BaseEChart';
import { COLORS } from '../../shared/constants/colors';
import { format } from 'date-fns';
import { Box, Text } from '@chakra-ui/react';

export default function EChartsRollingMetrics({ trades, selectedStrategies }) {
    const { winRateOption, expectancyOption } = useMemo(() => {
        if (!trades || trades.length === 0) return { winRateOption: {}, expectancyOption: {} };

        const set = new Set(selectedStrategies);
        const windowSize = 20;

        const strategyData = {};
        selectedStrategies.forEach(s => strategyData[s] = []);

        const sortedTrades = [...trades].sort((a, b) => {
             const ta = new Date(a.closeTime || a.openTime).getTime();
             const tb = new Date(b.closeTime || b.openTime).getTime();
             return ta - tb;
        });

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

        const buildOption = (metricIndex, unit = '', yName = '') => ({
            backgroundColor: 'transparent',
            tooltip: {
                trigger: 'axis',
                backgroundColor: '#0f172a',
                borderColor: '#1e293b',
                borderWidth: 1,
                textStyle: { color: '#f1f5f9', fontSize: 12, fontFamily: 'Inter, system-ui' },
                padding: [10, 14],
                formatter: (params) => {
                    if (!params?.length) return '';
                    const date = format(new Date(params[0].axisValue), 'dd MMM yyyy');
                    let html = `<div style="font-size:11px;color:#94a3b8;margin-bottom:8px">${date}</div>`;
                    params.forEach(p => {
                        html += `<div style="display:flex;justify-content:space-between;align-items:center;gap:20px;margin:3px 0">
                            <span style="display:flex;align-items:center;gap:6px">
                                <span style="display:inline-block;width:10px;height:2px;background:${p.color};border-radius:1px"></span>
                                <span style="color:#cbd5e1">${p.seriesName}</span>
                            </span>
                            <span style="font-weight:700;color:#e2e8f0">${p.value[1].toFixed(1)}${unit}</span>
                        </div>`;
                    });
                    return html;
                }
            },
            legend: {
                data: selectedStrategies,
                textStyle: { color: '#94a3b8', fontSize: 11, fontFamily: 'Inter, system-ui' },
                bottom: 10,
                icon: 'rect',
                itemWidth: 16,
                itemHeight: 2,
                itemGap: 16
            },
            grid: { top: 20, right: 30, bottom: 55, left: 60 },
            xAxis: {
                type: 'time',
                axisLabel: {
                    formatter: (v) => format(new Date(v), 'MMM yy'),
                    color: '#64748b',
                    fontSize: 11,
                    fontFamily: 'Inter, system-ui'
                },
                axisLine: { lineStyle: { color: '#1e293b' } },
                splitLine: { show: false }
            },
            yAxis: {
                type: 'value',
                name: yName,
                nameLocation: 'middle',
                nameGap: 45,
                nameTextStyle: { color: '#64748b', fontSize: 11, fontFamily: 'Inter, system-ui' },
                axisLabel: { formatter: (v) => `${v}${unit}`, color: '#64748b', fontSize: 11, fontFamily: 'Inter, system-ui' },
                splitLine: { lineStyle: { type: 'solid', color: '#1e293b' } },
                axisLine: { show: false }
            },
            series: selectedStrategies.map((s, idx) => ({
                name: s,
                type: 'line',
                showSymbol: false,
                smooth: 0.3,
                data: strategyData[s].map(item => [item[0], item[metricIndex]]),
                lineStyle: { width: 2, color: COLORS[idx % COLORS.length] },
                areaStyle: {
                    color: {
                        type: 'linear', x: 0, y: 0, x2: 0, y2: 1,
                        colorStops: [
                            { offset: 0, color: COLORS[idx % COLORS.length] + '40' },
                            { offset: 1, color: COLORS[idx % COLORS.length] + '03' }
                        ]
                    }
                },
                emphasis: { focus: 'series', lineStyle: { width: 3 } }
            }))
        });

        return {
            winRateOption: buildOption(1, '%', 'Win Rate (%)'),
            expectancyOption: buildOption(2, '$', 'Expectancy ($)')
        };

    }, [trades, selectedStrategies]);

    return (
        <Box>
            <Text fontSize="xs" color="#64748b" mb={2} fontFamily="Inter, system-ui" fontWeight="500">Win Rate Rodante (20 trades)</Text>
            <Box h="320px" mb={5} borderRadius="12px" overflow="hidden">
                <BaseEChart option={winRateOption} height="100%" />
            </Box>
            <Text fontSize="xs" color="#64748b" mb={2} fontFamily="Inter, system-ui" fontWeight="500">Expectancy Rodante (20 trades)</Text>
            <Box h="320px" borderRadius="12px" overflow="hidden">
                <BaseEChart option={expectancyOption} height="100%" />
            </Box>
        </Box>
    );
}
