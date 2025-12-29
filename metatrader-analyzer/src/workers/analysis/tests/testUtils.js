export const describe = (name, fn) => {
    console.log(`\n📦 ${name}`);
    fn();
};

export const it = (name, fn) => {
    try {
        fn();
        console.log(`  ✅ ${name}`);
    } catch (error) {
        console.error(`  ❌ ${name}`);
        console.error(`     Error: ${error.message}`);
    }
};

export const expect = (actual) => ({
    toBe: (expected) => {
        if (actual !== expected) {
            throw new Error(`Expected ${expected} but got ${actual}`);
        }
    },
    toEqual: (expected) => {
        const strActual = JSON.stringify(actual);
        const strExpected = JSON.stringify(expected);
        if (strActual !== strExpected) {
            throw new Error(`Expected ${strExpected} but got ${strActual}`);
        }
    },
    toBeGreaterThan: (expected) => {
        if (actual <= expected) {
            throw new Error(`Expected ${actual} to be greater than ${expected}`);
        }
    },
    toBeCloseTo: (expected, precision = 2) => {
        const diff = Math.abs(actual - expected);
        const tolerance = Math.pow(10, -precision) / 2;
        if (diff > tolerance) {
            throw new Error(`Expected ${actual} to be close to ${expected} (precision ${precision})`);
        }
    }
});
