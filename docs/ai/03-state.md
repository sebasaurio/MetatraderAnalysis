# State

## useStore (main)
```js
{
  trades: [],            // normalized trades from CSV
  headers: [],           // CSV field names
  rawByTicket: {},       // raw rows keyed by ticket
  filters: {
    start, end,          // date strings
    symbol, comment,     // filter strings
    operationType,       // 'all'|'buy'|'sell'
    daysOfWeek: [],      // [0-6]
    hoursOfDay: [],      // [0-23]
    minDuration,         // minutes
    maxDuration
  },
  selectedStrategies: [], // strategy names to include
  strategyWeights: {},   // strategy -> multiplier
  error: ''
}
```
Persist: all except error. Key: `metatrader-analyzer-store`.

## useRiskStore
```js
{
  personalProfiles: [],   // { id, name, riskPct, createdAt, updatedAt, history, tags, riskLevel }
  fundedProfiles: [],
  selectedPersonalId: '',
  selectedFundedId: ''
}
```
Persist: all. Key: `metatrader-risk-store`.

## usePrefsStore
User preferences (likely theme, layout prefs).