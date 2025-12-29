export const WORKER_CONFIG = {
    RISK_SIMULATION: {
        ITERATIONS: 10000,
        TRADES_PER_SIM: 1000
    },
    CLUSTERING: {
        MAX_ITERATIONS: 50,
        CONVERGENCE_THRESHOLD: 0.001
    },
    MONTE_CARLO: {
        MAX_CURVES_STORED: 50,
        CHART_CURVES: 20
    },
    OPTIMIZATION: {
        DEFAULT_STEPS: 20
    },
    DEFAULTS: {
        K_MEANS_CLUSTERS: 4
    }
}
