import { describe, it, expect } from './testUtils.js';
import { calculateMean, calculateVariance, performTTest, performZTest } from '../utils/math.js';

describe('Math Utils', () => {
    describe('calculateMean', () => {
        it('should calculate mean correctly', () => {
            const arr = [1, 2, 3, 4, 5];
            expect(calculateMean(arr)).toBe(3);
        });

        it('should return NaN for empty array', () => {
            const arr = [];
            const result = calculateMean(arr);
            expect(isNaN(result)).toBe(true);
        });
    });

    describe('calculateVariance', () => {
        it('should calculate variance correctly', () => {
            const arr = [1, 2, 3, 4, 5];
            const mean = 3;
            // Variance of 1,2,3,4,5 is 2.5
            expect(calculateVariance(arr, mean)).toBe(2.5);
        });
    });

    describe('performTTest', () => {
        it('should detect significant difference', () => {
            const s1 = [10, 11, 9, 10, 10];
            const s2 = [5, 6, 4, 5, 5];
            const result = performTTest(s1, s2);
            expect(result.significant).toBe(true);
            expect(result.diff).toBe(5);
        });

        it('should handle identical samples', () => {
            const s1 = [5, 5, 5];
            const s2 = [5, 5, 5];
            const result = performTTest(s1, s2);
            expect(result.significant).toBe(false);
            expect(result.tScore).toBe(0);
        });
    });

    describe('performZTest', () => {
        it('should detect significant difference in proportions', () => {
            const p1 = 0.8;
            const n1 = 100;
            const p2 = 0.2;
            const n2 = 100;
            const result = performZTest(p1, n1, p2, n2);
            expect(result.significant).toBe(true);
        });
    });
});
