import React, { useMemo } from 'react';
import { BaseEChart } from './BaseEChart';

export const EChartsTimeDistributionBar = ({ data, height = "300px" }) => {
    
    const option = useMemo(() => {
        // data format: [{ label: string, count: number, fill: string }]
        const xData = data.map(d => d.label);
        const yData = data.map(d => ({
            value: d.count,
            itemStyle: { color: d.fill }
        }));

        return {
            tooltip: {
                trigger: 'axis',
                axisPointer: { type: 'shadow' }
            },
            grid: {
                top: 20,
                right: 20,
                bottom: 20,
                left: 40
            },
            xAxis: {
                type: 'category',
                data: xData,
                axisTick: { alignWithLabel: true }
            },
            yAxis: {
                type: 'value',
                splitLine: { lineStyle: { type: 'dashed', color: '#374151' } }
            },
            series: [
                {
                    name: 'Trades',
                    type: 'bar',
                    barWidth: '60%',
                    data: yData,
                    label: {
                        show: true,
                        position: 'top',
                        color: '#9ca3af'
                    }
                }
            ]
        };
    }, [data]);

    return <BaseEChart option={option} height={height} />;
};
