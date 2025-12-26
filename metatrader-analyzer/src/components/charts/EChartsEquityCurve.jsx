import React, { useMemo } from 'react';
import { BaseEChart } from './BaseEChart';
import { formatCurrency } from '../../shared/config/format';
import { format } from 'date-fns';

export const EChartsEquityCurve = ({ data, height = "300px", isMini = false, color = '#34d399' }) => {
    const option = useMemo(() => {
        if (!data || data.length === 0) return {};

        const times = data.map(d => d.time);
        const values = data.map(d => d.equity || d.balance);

        if (isMini) {
            return {
                grid: { top: 5, right: 5, bottom: 5, left: 5 },
                xAxis: { type: 'category', data: times, show: false },
                yAxis: { type: 'value', show: false, min: 'dataMin', max: 'dataMax' },
                tooltip: { show: false },
                series: [{
                    type: 'line',
                    data: values,
                    showSymbol: false,
                    smooth: true,
                    lineStyle: { width: 2, color },
                    areaStyle: null
                }]
            };
        }

        return {
            tooltip: {
                trigger: 'axis',
                formatter: (params) => {
                    const date = format(new Date(params[0].axisValue), 'dd MMM yyyy HH:mm');
                    const val = formatCurrency(params[0].value);
                    return `<div>${date}</div><div style="font-weight:bold; color:${color}">Balance: ${val}</div>`;
                }
            },
            grid: {
                top: 20,
                right: 20,
                bottom: 20,
                left: 60,
                containLabel: true
            },
            xAxis: {
                type: 'category',
                data: times,
                axisLabel: {
                    formatter: (value) => format(new Date(value), 'dd/MM'),
                    color: '#9ca3af'
                },
                axisLine: { lineStyle: { color: '#374151' } }
            },
            yAxis: {
                type: 'value',
                axisLabel: {
                    formatter: (value) => formatCurrency(value),
                    color: '#9ca3af'
                },
                splitLine: { lineStyle: { type: 'dashed', color: '#374151' } }
            },
            series: [{
                type: 'line',
                data: values,
                smooth: true,
                showSymbol: false,
                lineStyle: { width: 2, color },
                areaStyle: {
                    color: {
                        type: 'linear',
                        x: 0, y: 0, x2: 0, y2: 1,
                        colorStops: [
                            { offset: 0, color: color }, // 100% opacity color (but we use opacity in itemStyle usually, here handled by echarts)
                            { offset: 1, color: 'rgba(52, 211, 153, 0)' }
                        ]
                    },
                    opacity: 0.3
                }
            }]
        };
    }, [data, isMini, color]);

    return <BaseEChart option={option} height={height} />;
};
