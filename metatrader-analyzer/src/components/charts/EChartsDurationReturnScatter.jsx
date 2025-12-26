import React, { useMemo } from 'react';
import { BaseEChart } from './BaseEChart';
import { COLORS } from '../../shared/constants/colors';
import Card from '../ui/Card';
import { Box } from '@chakra-ui/react';

export default function EChartsDurationReturnScatter({ trades, selectedStrategies }) {
    const option = useMemo(() => {
        if (!trades || trades.length === 0) return {};

        const set = new Set(selectedStrategies);
        const series = selectedStrategies.map((strategy, idx) => {
            const strategyTrades = trades.filter(t => t.strategy === strategy && (!set.size || set.has(t.strategy)));
            const data = strategyTrades.map(t => [
                t.durationHours || 0, // x
                t.netProfit || 0,     // y
                t.lots || 0,          // size dimension (optional visual map)
                t.ticket              // extra info
            ]);

            return {
                name: strategy,
                type: 'scatter',
                data: data,
                symbolSize: (data) => {
                    // Simple scaling for bubble size based on lots
                    // Base size 5, + lots * 5, max 30?
                    // Assuming lots usually 0.01 to 10.
                    const lots = data[2];
                    return Math.max(5, Math.min(30, 5 + lots * 5)); 
                },
                itemStyle: { 
                    color: COLORS[idx % COLORS.length],
                    opacity: 0.7
                },
                emphasis: { focus: 'series' }
            };
        });

        return {
            tooltip: {
                trigger: 'item',
                formatter: (params) => {
                    const [x, y, lots, ticket] = params.value;
                    return `
                        <div style="font-weight:bold">${params.seriesName}</div>
                        <div>Ticket: ${ticket}</div>
                        <div>Duración: ${x.toFixed(2)} h</div>
                        <div>Retorno: ${y.toFixed(2)}</div>
                        <div>Lotes: ${lots}</div>
                    `;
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
                bottom: 40,
                left: 60,
                containLabel: true
            },
            xAxis: {
                type: 'value',
                name: 'Duración (h)',
                nameLocation: 'middle',
                nameGap: 25,
                axisLabel: { color: '#9ca3af' },
                splitLine: { lineStyle: { type: 'dashed', color: '#374151' } }
            },
            yAxis: {
                type: 'value',
                name: 'Retorno',
                axisLabel: { color: '#9ca3af' },
                splitLine: { lineStyle: { type: 'dashed', color: '#374151' } }
            },
            series: series
        };
    }, [trades, selectedStrategies]);

    return (
        <Card title="Duración vs Retorno (Scatter)">
            <Box h="400px" w="100%">
                <BaseEChart option={option} height="400px" />
            </Box>
        </Card>
    );
}
