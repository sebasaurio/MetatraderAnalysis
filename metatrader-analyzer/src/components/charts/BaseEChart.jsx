import React, { useMemo } from 'react';
import ReactECharts from 'echarts-for-react';
import { useToken } from '@chakra-ui/react';

/**
 * Reusable ECharts Wrapper with default dark theme configuration
 */
export const BaseEChart = ({ option = {}, height = '300px', ...props }) => {
    // Basic dark theme colors from Tailwind/Chakra
    const theme = {
        backgroundColor: 'transparent',
        textStyle: {
            fontFamily: 'Inter, system-ui, sans-serif'
        },
        title: {
            textStyle: { color: '#f3f4f6' }
        },
        legend: {
            textStyle: { color: '#9ca3af' }
        },
        tooltip: {
            backgroundColor: '#1f2937',
            borderColor: '#374151',
            textStyle: { color: '#f3f4f6' },
            padding: 10
        },
        grid: {
            containLabel: true,
            left: 10,
            right: 10,
            bottom: 10,
            top: 40,
            borderColor: '#374151'
        },
        xAxis: {
            axisLine: { lineStyle: { color: '#374151' } },
            axisLabel: { color: '#9ca3af' },
            splitLine: { lineStyle: { color: '#374151', type: 'dashed', opacity: 0.3 } }
        },
        yAxis: {
            axisLine: { lineStyle: { color: '#374151' } },
            axisLabel: { color: '#9ca3af' },
            splitLine: { lineStyle: { color: '#374151', type: 'dashed', opacity: 0.3 } }
        },
        dataZoom: [
            {
                type: 'inside',
                xAxisIndex: [0],
                filterMode: 'filter'
            },
            {
                type: 'slider',
                xAxisIndex: [0],
                backgroundColor: '#1f2937',
                fillerColor: 'rgba(59, 130, 246, 0.2)',
                borderColor: '#374151',
                textStyle: { color: '#9ca3af' },
                height: 20,
                bottom: 0
            }
        ]
    };

    const finalOption = useMemo(() => {
        // Helper to merge axis/grid options correctly handling arrays vs objects
        const mergeOption = (themeOpt, userOpt) => {
            if (Array.isArray(userOpt)) {
                // If user provides an array (e.g., multiple axes), we don't merge with theme object directly
                // Instead, we map over the user array and merge each item with the theme if needed
                // OR we just return the user array as is, assuming they handle full config for advanced charts.
                // For safety, let's just return the user array if it's an array.
                // Merging a single theme object into an array of axes is ambiguous.
                return userOpt;
            }
            // If user provides an object (or undefined), merge with theme object
            return { ...themeOpt, ...(userOpt || {}) };
        };

        return {
            ...theme,
            ...option,
            grid: mergeOption(theme.grid, option.grid),
            xAxis: mergeOption(theme.xAxis, option.xAxis),
            yAxis: mergeOption(theme.yAxis, option.yAxis),
            tooltip: { ...theme.tooltip, ...(option.tooltip || {}) },
            dataZoom: option.dataZoom || undefined
        };
    }, [option]);

    return (
        <ReactECharts 
            option={finalOption} 
            style={{ height, width: '100%' }} 
            theme="dark" // We use custom theme object but echarts has a built-in 'dark' too
            opts={{ renderer: 'canvas' }}
            {...props}
        />
    );
};
