import React, { useMemo } from 'react';
import { BaseEChart } from './BaseEChart';
import { formatCurrency } from '../../shared/config/format';

export const EChartsProbabilityChart = ({ data, height = "300px" }) => {
    
    const option = useMemo(() => {
        if (!data) return {};

        // Data: { mfe: number, probability: number }
        const xData = data.map(d => d.mfe);
        const yData = data.map(d => d.probability);

        return {
            tooltip: {
                trigger: 'axis',
                formatter: (params) => {
                    const param = params[0];
                    if (!param) return '';
                    return `
                        <div>MFE Target: <strong>${formatCurrency(param.axisValue)}</strong></div>
                        <div>Probability: <strong style="color: #8b5cf6">${param.value.toFixed(1)}%</strong></div>
                    `;
                }
            },
            grid: {
                top: 20,
                right: 20,
                bottom: 20,
                left: 50
            },
            xAxis: {
                type: 'category',
                data: xData,
                boundaryGap: false,
                name: 'MFE ($)',
                nameLocation: 'middle',
                nameGap: 25
            },
            yAxis: {
                type: 'value',
                max: 100,
                axisLabel: { formatter: '{value}%' }
            },
            visualMap: {
                show: false,
                dimension: 1,
                pieces: [
                    { gte: 80, color: '#22c55e' }, // High probability
                    { gte: 50, lt: 80, color: '#8b5cf6' }, // Medium
                    { lt: 50, color: '#ef4444' } // Low
                ]
            },
            series: [
                {
                    data: yData,
                    type: 'line',
                    smooth: true,
                    symbol: 'none',
                    areaStyle: {
                        opacity: 0.3
                    },
                    markLine: {
                        symbol: ['none', 'none'],
                        label: { show: true, position: 'start', color: '#9ca3af' },
                        data: [
                            { yAxis: 80, name: '80%', lineStyle: { color: '#22c55e', type: 'dashed' } },
                            { yAxis: 50, name: '50%', lineStyle: { color: '#fbbf24', type: 'dashed' } }
                        ]
                    }
                }
            ]
        };
    }, [data]);

    return <BaseEChart option={option} height={height} />;
};
