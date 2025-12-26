import React, { useMemo } from 'react';
import { BaseEChart } from './BaseEChart';
import { Box, Flex, Text } from '@chakra-ui/react';
import { formatCurrency } from '../../shared/config/format';

const WEEKDAYS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const HOURS = Array.from({ length: 24 }, (_, i) => i);

export default function EChartsWeekHourPerformance({ trades, selectedStrategies }) {
    const option = useMemo(() => {
        if (!trades || trades.length === 0) return {};

        const data = []; // [y(day), x(hour), value]
        const set = new Set(selectedStrategies);

        // Initialize grid with 0
        const grid = Array.from({ length: 7 }, () => Array(24).fill(0));
        let maxAbs = 0;

        trades.forEach(t => {
            if (set.size > 0 && !set.has(t.strategy)) return;
            const d = t.closeTime || t.openTime;
            const date = typeof d === 'string' ? new Date(d) : d;
            if (!date || isNaN(date.getTime())) return;

            const day = date.getDay(); // 0-6
            const hour = date.getHours(); // 0-23
            
            grid[day][hour] += (t.netProfit || 0);
        });

        // Flatten for ECharts heatmap: [x, y, value] -> x=hour, y=day
        for (let d = 0; d < 7; d++) {
            for (let h = 0; h < 24; h++) {
                const val = grid[d][h];
                data.push([h, d, val]); // x=hour, y=day
                if (Math.abs(val) > maxAbs) maxAbs = Math.abs(val);
            }
        }

        return {
            tooltip: {
                position: 'top',
                formatter: (params) => {
                    const [h, d, val] = params.value;
                    const dayName = WEEKDAYS[d];
                    return `
                        <div style="text-align:center">
                            <b>${dayName} ${h}:00 - ${h}:59</b><br/>
                            <span style="color:${val >= 0 ? '#34d399' : '#ef4444'}">
                                ${formatCurrency(val)}
                            </span>
                        </div>
                    `;
                }
            },
            grid: {
                height: '80%',
                top: '10%'
            },
            xAxis: {
                type: 'category',
                data: HOURS.map(h => `${h}h`),
                splitArea: { show: true, areaStyle: { color: ['rgba(255,255,255,0.02)', 'rgba(255,255,255,0.05)'] } },
                axisLabel: { color: '#9ca3af' }
            },
            yAxis: {
                type: 'category',
                data: WEEKDAYS,
                splitArea: { show: true },
                axisLabel: { color: '#9ca3af' }
            },
            visualMap: {
                min: -maxAbs,
                max: maxAbs,
                calculable: true,
                orient: 'horizontal',
                left: 'center',
                bottom: '0%',
                inRange: {
                    color: ['#ef4444', '#1f2937', '#34d399'] // Red -> Dark -> Green
                },
                textStyle: { color: '#9ca3af' }
            },
            series: [{
                name: 'Performance',
                type: 'heatmap',
                data: data,
                label: { show: false },
                itemStyle: {
                    borderColor: '#111',
                    borderWidth: 1
                }
            }]
        };
    }, [trades, selectedStrategies]);

    return (
        <Box overflowX="auto" bg="gray.900" p={6} borderRadius="xl" border="1px solid" borderColor="whiteAlpha.100">
             <Box h="500px" minW="800px">
                <BaseEChart option={option} height="100%" />
             </Box>
             <Flex mt={4} justify="flex-end" align="center" gap={4}>
                <Text fontSize="xs" color="gray.500">Intensidad del color basada en el PnL neto absoluto.</Text>
             </Flex>
        </Box>
    );
}
