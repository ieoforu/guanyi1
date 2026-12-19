// Existing fixtures in these suites query the early Zi hour explicitly.
// Production callers pass the current UI query, never infer it from a result.
export const fixtureLayerQuery=periods=>({date:periods.solarDate.split('-').map((n,i)=>i?String(n).padStart(2,'0'):n).join('-'),timeIndex:0});
