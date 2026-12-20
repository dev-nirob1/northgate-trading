// Generates data/market.json with DEMO data (seeded, repeatable).
// Replace this file / the JSON with your real market-data feed in production.
// Run: npm run demo-data
const fs = require("fs");
const path = require("path");

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const round = (n, d = 2) => Math.round(n * 10 ** d) / 10 ** d;

// series ending exactly at `last`, with a given drift/volatility
function series(n, seed, drift, vol, last) {
  const r = rng(seed);
  const raw = [100];
  for (let i = 1; i < n; i++) raw.push(Math.max(10, raw[i - 1] * (1 + drift + (r() - 0.5) * vol)));
  const k = last / raw[raw.length - 1];
  return raw.map((v) => round(v * k));
}
const RANGES = { "1D": [48, 0.0002, 0.005], "1W": [70, 0.0005, 0.011], "1M": [90, 0.0008, 0.018], "1Y": [160, 0.0011, 0.03] };
function allRanges(seed, last, scale = 1) {
  const out = {};
  for (const [k, [n, d, v]] of Object.entries(RANGES)) out[k] = series(n, seed + n, d, v * scale, last);
  return out;
}

const stocks = [
  ["GP", "Grameenphone Ltd.", "Telecom", 312.4, 4.82, 2.1, 1.21e11],
  ["SQURPHARMA", "Square Pharmaceuticals", "Pharma", 214.6, 3.91, 3.4, 1.9e11],
  ["ROBI", "Robi Axiata Ltd.", "Telecom", 28.1, 3.45, 9.8, 1.5e11],
  ["BXPHARMA", "Beximco Pharma", "Pharma", 118.3, 3.12, 4.6, 5.3e10],
  ["LHBL", "LafargeHolcim Bangladesh", "Cement", 71.5, 2.87, 6.2, 8.3e10],
  ["BRACBANK", "BRAC Bank PLC", "Banking", 54.2, 1.12, 18.4, 8.7e10],
  ["WALTONHIL", "Walton Hi-Tech", "Engineering", 612.4, 0.84, 0.9, 1.8e11],
  ["ISLAMIBANK", "Islami Bank Bangladesh", "Banking", 31.8, -3.1, 12.7, 5.1e10],
  ["BEXIMCO", "Beximco Ltd.", "Diversified", 99.4, -2.7, 7.9, 8.7e10],
  ["RENATA", "Renata PLC", "Pharma", 548.0, -2.2, 0.6, 6.3e10],
  ["ICB", "Investment Corp. of BD", "Financials", 118.9, -1.9, 1.1, 1.0e10],
  ["MARICO", "Marico Bangladesh", "FMCG", 2310.0, -1.6, 0.1, 7.3e10],
].map(([symbol, name, sector, ltp, pct, volume, mcap], i) => {
  const prev = ltp / (1 + pct / 100);
  const r = rng(i + 1);
  return {
    symbol, name, sector, ltp, change: round(ltp - prev), pct, volume,
    open: round(prev * (1 + (r() - 0.4) * 0.01)),
    high: round(Math.max(ltp, prev) * (1 + r() * 0.012)),
    low: round(Math.min(ltp, prev) * (1 - r() * 0.012)),
    prevClose: round(prev),
    marketCap: mcap,
    pe: round(8 + r() * 14, 1),
    divYield: round(1 + r() * 5, 1),
  };
});
const bySym = Object.fromEntries(stocks.map((s) => [s.symbol, s]));

const indices = [
  { symbol: "DSEX", name: "DSE Broad Index", value: 5412.38, change: 33.41, pct: 0.62 },
  { symbol: "DS30", name: "DSE 30 Index", value: 2043.17, change: -3.69, pct: -0.18 },
  { symbol: "DSES", name: "DSE Shariah Index", value: 1187.92, change: 3.2, pct: 0.27 },
  { symbol: "CSEASI", name: "CSE All Share Index", value: 14988.4, change: 61.3, pct: 0.41 },
];

const seriesOut = {};
indices.forEach((ix, i) => (seriesOut[ix.symbol] = allRanges(10 + i * 7, ix.value, 1)));
seriesOut.PORTFOLIO = allRanges(21, 2486420, 1.3);
stocks.forEach((s, i) => (seriesOut[s.symbol] = allRanges(100 + i * 11, s.ltp, 2.2)));

const sparks = {};
[...indices, ...stocks].forEach((s, i) => {
  const up = (s.pct ?? 0) >= 0;
  sparks[s.symbol] = series(28, 300 + i * 13, up ? 0.006 : -0.006, 0.05, s.ltp ?? s.value);
});

const data = {
  meta: { source: "DSE · CSE", asOf: "2026-12-17T14:30:00+06:00", delayMinutes: 15, currency: "BDT" },
  indices,
  turnover: { valueCr: 612.4, volumeM: 96.8 },
  breadth: { advancers: 224, decliners: 131, unchanged: 31 },
  stocks,
  movers: {
    gainers: ["GP", "SQURPHARMA", "ROBI", "BXPHARMA", "LHBL"],
    losers: ["ISLAMIBANK", "BEXIMCO", "RENATA", "ICB", "MARICO"],
    active: ["BRACBANK", "ISLAMIBANK", "ROBI", "BEXIMCO", "LHBL"],
  },
  ticker: ["DSEX", "DS30", "CSEASI", "GP", "SQURPHARMA", "BRACBANK", "ROBI", "ISLAMIBANK", "LHBL", "WALTONHIL", "BXPHARMA", "RENATA"],
  sectors: [
    { name: "Pharma & chemicals", pct: 2.84 }, { name: "Telecom", pct: 2.1 }, { name: "Cement", pct: 1.4 },
    { name: "Power", pct: 0.9 }, { name: "Banking", pct: 0.1 }, { name: "FMCG", pct: -0.8 },
    { name: "Textile", pct: -1.5 }, { name: "Insurance", pct: -2.2 },
  ],
  ipos: [
    { company: "Meghna Agro Foods", sector: "Food", price: 30, sizeCr: 120, window: "12–16 Jan 2027", status: "Open soon" },
    { company: "Padma Power Gen", sector: "Power", price: 10, sizeCr: 450, window: "26–30 Jan 2027", status: "Approved" },
    { company: "Karnaphuli Tech", sector: "IT", price: 25, sizeCr: 75, window: "TBA", status: "Under review" },
  ],
  series: seriesOut,
  sparks,
};

const dest = path.join(__dirname, "..", "data", "market.json");
fs.mkdirSync(path.dirname(dest), { recursive: true });
fs.writeFileSync(dest, JSON.stringify(data));
console.log("Wrote", path.relative(process.cwd(), dest), (fs.statSync(dest).size / 1024).toFixed(0) + " KB");
