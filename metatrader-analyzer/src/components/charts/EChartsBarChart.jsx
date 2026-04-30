import React, { useMemo } from 'react';
import { BaseEChart } from './BaseEChart';
import { formatCurrency } from '../../shared/config/format';

export const EChartsBarChart = ({
    data,
    dataKey = 'count',
    categoryKey = 'range',
    color = '#3b82f6',
    height = "300px",
    layout = 'horizontal',
    isMini = false
}) => {

    const option = useMemo(() => {
        if (!data || data.length === 0) return {};

        const isHorizontal = layout === 'horizontal';
        const categories = data.map(d => d[categoryKey]);

        const values = data.map(d => ({
            value: d[dataKey],
            itemStyle: { color: d.fill || (d[dataKey] >= 0 ? color : '#ef4444') }
        }));

        if (isMini) {
            return {
                grid: { top: 2, right: 5, bottom: 2, left: 5 },
                tooltip: { show: false },
                xAxis: { type: 'category', data: categories, show: false },
                yAxis: { type: 'value', show: false },
                series: [{
                    type: 'bar',
                    data: values,
                    barWidth: '60%',
                    itemStyle: { color: values[0]?.value >= 0 ? color : '#ef4444' }
                }]
            };
        }

        return {
            backgroundColor: 'transparent',
            tooltip: {
                trigger: 'axis',
                axisPointer: { type: 'shadow', shadowStyle: { color: '#1e293b' } },
                backgroundColor: '#0f172a',
                borderColor: '#1e293b',
                borderWidth: 1,
                textStyle: { color: '#f1f5f9', fontSize: 12, fontFamily: 'Inter, system-ui' },
                padding: [10, 14],
                formatter: (params) => {
                    let html = `<div style="font-size:11px;color:#94a3b8;margin-bottom:8px">${params[0]?.axisValue}</div>`;
                    params.forEach(p => {
                        const sign = p.value >= 0 ? '+' : '';
                        html += `<div style="display:flex;justify-content:space-between;gap:20px;margin:3px 0">
                            <span style="color:#64748b">${p.seriesName || 'Valor'}</span>
                            <span style="font-weight:700;color:${p.value >= 0 ? '#22c55e' : '#ef4444'}">${sign}${formatCurrency(p.value)}</span>
                        </div>`;
                    });
                    return html;
                }
            },
            grid: { top: 20, right: 20, bottom: 55, left: 60 },
            xAxis: isHorizontal ? {
                type: 'category',
                data: categories,
                axisTick: { alignWithLabel: true },
                axisLabel: { color: '#64748b', fontSize: 10, fontFamily: 'Inter, system-ui', rotate: 45, interval: 0 },
                axisLine: { lineStyle: { color: '#1e293b' } },
                splitLine: { show: false }
            } : {
                type: 'value',
                splitLine: { lineStyle: { type: 'solid', color: '#1e293b' } },
                axisLabel: { color: '#64748b', fontSize: 10, fontFamily: 'Inter, system-ui' },
                axisLine: { show: false }
            },
            yAxis: isHorizontal ? {
                type: 'value',
                splitLine: { lineStyle: { type: 'solid', color: '#1e293b' } },
                axisLabel: {
                    formatter: (v) => {
                        if (Math.abs(v) >= 1000) return `${(v/1000).toFixed(0)}k`;
                        return `$${v}`;
                    },
                    color: '#64748b',
                    fontSize: 10,
                    fontFamily: 'Inter, system-ui'
                },
                axisLine: { show: false }
            } : {
                type: 'category',
                data: categories,
                axisTick: { alignWithLabel: true },
                axisLabel: { color: '#64748b', fontSize: 10, fontFamily: 'Inter, system-ui' },
                axisLine: { lineStyle: { color: '#1e293b' } },
                splitLine: { show: false }
            },
            series: [{
                name: dataKey,
                type: 'bar',
                barWidth: '55%',
                barMaxWidth: 40,
                data: values,
                label: { show: false },
                itemStyle: {
                    borderRadius: [3, 3, 0, 0]
                },
                emphasis: { itemStyle: { shadowBlur: 10, shadowColor: color + '40' } }
            }]
        };
    }, [data, dataKey, categoryKey, color, layout, isMini]);

    return <BaseEChart option={option} height={height} />;
};
