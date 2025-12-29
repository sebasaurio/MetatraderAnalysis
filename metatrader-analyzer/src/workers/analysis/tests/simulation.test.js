import { describe, it, expect } from './testUtils.js';
import { simulateTrade } from '../utils/simulation.js';

describe('Simulation Utils', () => {
    describe('simulateTrade', () => {
        const trade = { profit: 100, mae: 10, mfe: 150 };

        it('should return original profit if no SL/TP/BE triggered', () => {
            // SL=200 (MAE=10 < 200), TP=200 (MFE=150 < 200)
            expect(simulateTrade(trade, 200, 200, 0)).toBe(100);
        });

        it('should hit SL', () => {
            // SL=5 (MAE=10 >= 5)
            expect(simulateTrade(trade, 5, 200, 0)).toBe(-5);
        });

        it('should hit TP', () => {
            // SL=20 (MAE=10 < 20), TP=100 (MFE=150 >= 100)
            expect(simulateTrade(trade, 20, 100, 0)).toBe(100);
        });

        it('should trigger Break Even', () => {
            // Trade went to 50 profit (MFE=50), then lost (Profit=-10)
            const losingTrade = { profit: -10, mae: 5, mfe: 50 };
            // BE trigger at 20. MFE(50) >= BE(20). Profit < 0.
            expect(simulateTrade(losingTrade, 100, 100, 20)).toBe(0);
        });

        it('should NOT trigger Break Even if profit is positive', () => {
            const winningTrade = { profit: 10, mae: 5, mfe: 50 };
            // BE trigger at 20. MFE(50) >= BE(20). Profit > 0.
            expect(simulateTrade(winningTrade, 100, 100, 20)).toBe(10);
        });
    });
});
