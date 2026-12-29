/* Chhok core: numbers, statistics, colours, tables and the chart document.
   Everything hangs off one global, CK, so the same files also run inside an exported HTML chart. */
const CK = { types: {}, order: [], wiki: {}, samples: {}, maps: {} };

/* ---------- text and numbers ---------- */
CK.esc = s => String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
CK.num = v => {
  if (typeof v === 'number') return isFinite(v) ? v : null;
  if (v == null) return null;
  let s = String(v).trim();
  if (!s) return null;
  s = s.replace(/[০-৯]/g, d => '০১২৩৪৫৬৭৮৯'.indexOf(d));
  const neg = /^\(.*\)$/.test(s);
  s = s.replace(/[()৳$€£₹,\s%]|BDT|Tk\.?|USD/gi, '').replace(/−/g, '-');
  if (!/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(s)) return null;
  const n = parseFloat(s);
  return isFinite(n) ? (neg ? -n : n) : null;
};
CK.fmt = (v, S = {}) => {
  if (v == null || v === '' || (typeof v === 'number' && !isFinite(v))) return '–';
  if (typeof v !== 'number') return String(v);
  let n = v, unit = '';
  if (S.compact) {
    const a = Math.abs(n), steps = S.group === 'in' ? [[1e7, ' crore'], [1e5, ' lakh'], [1e3, 'K']] : [[1e12, 'T'], [1e9, 'B'], [1e6, 'M'], [1e3, 'K']];
    for (const [k, u] of steps) if (a >= k) { n = n / k; unit = u; break; }
  }
  const a = Math.abs(n), auto = S.dec === undefined || S.dec === 'auto' || S.dec === '';
  const d = auto ? (Number.isInteger(n) ? 0 : a >= 1000 ? 0 : a >= 100 ? 1 : a >= 1 ? 2 : a >= .01 ? 3 : 5) : +S.dec;
  let s = n.toLocaleString(S.group === 'in' ? 'en-IN' : 'en-US', { minimumFractionDigits: auto ? 0 : d, maximumFractionDigits: d, useGrouping: S.group !== 'none' });
  if (S.digits === 'bn') s = s.replace(/\d/g, x => '০১২৩৪৫৬৭৮৯'[x]);
  if (s.startsWith('-')) return '−' + (S.pre || '') + s.slice(1) + unit + (S.suf || '');
  return (S.pre || '') + s + unit + (S.suf || '');
};
CK.pct = (x, d = 1) => (x * 100).toFixed(Math.abs(x * 100) < 10 || d === 0 ? d : Math.min(d, 1)).replace(/\.0$/, '').replace('-', '−') + '%';
CK.uid = () => Math.random().toString(36).slice(2, 9);
CK.clone = o => JSON.parse(JSON.stringify(o));
CK.rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
CK.gauss = r => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
CK.range = (a, b, n) => Array.from({ length: n }, (_, i) => a + (b - a) * i / (n - 1));
CK.nice = (lo, hi, n = 5) => {
  if (lo === hi) { lo -= 1; hi += 1; }
  const raw = (hi - lo) / n, p = Math.pow(10, Math.floor(Math.log10(raw))), k = raw / p, step = (k < 1.5 ? 1 : k < 3 ? 2 : k < 7 ? 5 : 10) * p;
  return { min: +(Math.floor(lo / step) * step).toPrecision(12), max: +(Math.ceil(hi / step) * step).toPrecision(12), step };
};

/* ---------- statistics ---------- */
const st = CK.st = {};
st.sum = a => a.reduce((x, y) => x + y, 0);
st.mean = a => a.length ? st.sum(a) / a.length : 0;
st.sorted = a => [...a].sort((x, y) => x - y);
st.q = (a, p) => { const s = st.sorted(a); if (!s.length) return 0; const i = (s.length - 1) * p, l = Math.floor(i); return s[l] + (s[Math.min(l + 1, s.length - 1)] - s[l]) * (i - l); };
st.median = a => st.q(a, .5);
st.sd = a => { if (a.length < 2) return 0; const m = st.mean(a); return Math.sqrt(st.sum(a.map(x => (x - m) ** 2)) / (a.length - 1)); };
st.skew = a => { const n = a.length, m = st.mean(a), s = st.sd(a); return n < 3 || !s ? 0 : n / ((n - 1) * (n - 2)) * st.sum(a.map(x => ((x - m) / s) ** 3)); };
st.kurt = a => { const n = a.length, m = st.mean(a), s = st.sd(a); return n < 4 || !s ? 0 : st.sum(a.map(x => ((x - m) / s) ** 4)) / n - 3; };
st.outliers = a => { const q1 = st.q(a, .25), q3 = st.q(a, .75), k = 1.5 * (q3 - q1); return a.filter(x => x < q1 - k || x > q3 + k); };
st.corr = (x, y) => { const mx = st.mean(x), my = st.mean(y); let a = 0, b = 0, c = 0; x.forEach((v, i) => { a += (v - mx) * (y[i] - my); b += (v - mx) ** 2; c += (y[i] - my) ** 2; }); return b && c ? a / Math.sqrt(b * c) : 0; };
st.solve = (A, b) => { const n = b.length, M = A.map((r, i) => [...r, b[i]]); for (let i = 0; i < n; i++) { let p = i; for (let k = i + 1; k < n; k++) if (Math.abs(M[k][i]) > Math.abs(M[p][i])) p = k; [M[i], M[p]] = [M[p], M[i]]; if (Math.abs(M[i][i]) < 1e-14) return null; for (let k = 0; k < n; k++) if (k !== i) { const f = M[k][i] / M[i][i]; for (let j = i; j <= n; j++) M[k][j] -= f * M[i][j]; } } return M.map((r, i) => r[n] / r[i]); };
st.poly = (x, y, deg) => { const m = st.mean(x), s = st.sd(x) || 1, z = x.map(v => (v - m) / s), A = [], b = []; for (let i = 0; i <= deg; i++) { A.push(Array.from({ length: deg + 1 }, (_, j) => st.sum(z.map(v => v ** (i + j))))); b.push(st.sum(z.map((v, k) => v ** i * y[k]))); } const c = st.solve(A, b) || [st.mean(y)]; return v => { const t = (v - m) / s; return c.reduce((a, k, i) => a + k * t ** i, 0); }; };
st.fit = (x, y, kind = 'linear') => {
  const lin = (u, v) => { const mu = st.mean(u), mv = st.mean(v); let a = 0, b = 0; u.forEach((k, i) => { a += (k - mu) * (v[i] - mv); b += (k - mu) ** 2; }); const m = b ? a / b : 0; return [m, mv - m * mu]; };
  let f, eq, slope, icpt; const g = n => CK.fmt(+n.toPrecision(4), { group: 'none' });
  const ok = kind === 'exponential' ? y.every(v => v > 0) : kind === 'logarithmic' ? x.every(v => v > 0) : kind === 'power' ? x.every(v => v > 0) && y.every(v => v > 0) : true;
  if (!ok) kind = 'linear';
  if (kind === 'linear') { [slope, icpt] = lin(x, y); f = v => slope * v + icpt; eq = `y = ${g(slope)}x ${icpt < 0 ? '−' : '+'} ${g(Math.abs(icpt))}`; }
  else if (kind === 'exponential') { const [b, a] = lin(x, y.map(Math.log)); f = v => Math.exp(a + b * v); eq = `y = ${g(Math.exp(a))} · e^(${g(b)}x)`; }
  else if (kind === 'logarithmic') { const [b, a] = lin(x.map(Math.log), y); f = v => v > 0 ? a + b * Math.log(v) : NaN; eq = `y = ${g(a)} ${b < 0 ? '−' : '+'} ${g(Math.abs(b))} · ln(x)`; }
  else if (kind === 'power') { const [b, a] = lin(x.map(Math.log), y.map(Math.log)); f = v => v > 0 ? Math.exp(a) * v ** b : NaN; eq = `y = ${g(Math.exp(a))} · x^${g(b)}`; }
  else { const d = kind === 'cubic' ? 3 : 2; f = st.poly(x, y, d); eq = d === 3 ? 'cubic curve' : 'quadratic curve'; }
  const my = st.mean(y), ssr = st.sum(y.map((v, i) => (v - f(x[i])) ** 2)), sst = st.sum(y.map(v => (v - my) ** 2));
  return { kind, f, eq, slope, icpt, r2: sst ? 1 - ssr / sst : 0, se: Math.sqrt(ssr / Math.max(1, x.length - 2)) };
};
st.lgam = z => { const c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, .001208650973866179, -5.395239384953e-6]; let x = z, y = z, t = z + 5.5; t -= (z + .5) * Math.log(t); let s = 1.000000000190015; for (const k of c) s += k / ++y; return -t + Math.log(2.5066282746310005 * s / x); };
st.ibeta = (x, a, b) => {
  if (x <= 0) return 0; if (x >= 1) return 1;
  if (x > (a + 1) / (a + b + 2)) return 1 - st.ibeta(1 - x, b, a);
  const bt = Math.exp(st.lgam(a + b) - st.lgam(a) - st.lgam(b) + a * Math.log(x) + b * Math.log(1 - x));
  let c = 1, d = 1 - (a + b) * x / (a + 1); d = 1 / (Math.abs(d) < 1e-30 ? 1e-30 : d); let h = d;
  for (let m = 1; m < 200; m++) { const m2 = 2 * m; let k = m * (b - m) * x / ((a + m2 - 1) * (a + m2)); d = 1 / (1 + k * d || 1e-30); c = 1 + k / c || 1e-30; h *= d * c; k = -(a + m) * (a + b + m) * x / ((a + m2) * (a + m2 + 1)); d = 1 / (1 + k * d || 1e-30); c = 1 + k / c || 1e-30; const q = d * c; h *= q; if (Math.abs(q - 1) < 1e-10) break; }
  return bt * h / a;
};
st.pcorr = (r, n) => { if (n < 3) return 1; if (Math.abs(r) >= 1) return 0; const df = n - 2, t2 = r * r * df / (1 - r * r); return st.ibeta(df / (df + t2), df / 2, .5); };
st.ncdf = z => { const t = 1 / (1 + .2316419 * Math.abs(z)), d = .3989422804 * Math.exp(-z * z / 2), p = d * t * (.31938153 + t * (-.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429)))); return z > 0 ? 1 - p : p; };
st.npdf = (x, m = 0, s = 1) => Math.exp(-(((x - m) / s) ** 2) / 2) / (s * 2.5066282746);
st.ninv = p => { const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239], b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572], c = [-.007784894002430293, -.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783], d = [.007784695709041462, .3224671290700398, 2.445134137142996, 3.754408661907416]; let q, r; if (p < .02425) { q = Math.sqrt(-2 * Math.log(p)); return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); } if (p > .97575) return -st.ninv(1 - p); q = p - .5; r = q * q; return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1); };
st.bw = a => { const s = st.sd(a), i = (st.q(a, .75) - st.q(a, .25)) / 1.34; return .9 * (Math.min(s, i || s) || 1) * a.length ** -.2; };
st.kde = (a, xs, k = 1) => { const h = st.bw(a) * k; return xs.map(x => st.mean(a.map(v => st.npdf(x, v, h)))); };
st.bins = (a, n) => { const s = st.sorted(a), lo = s[0], hi = s[s.length - 1]; const k = n || Math.max(4, Math.min(40, Math.ceil(Math.log2(a.length) + 1))); const t = CK.nice(lo, hi, k); let step = t.step; const start = Math.floor(lo / step) * step; const out = []; for (let x = start; x <= hi + 1e-9 && out.length < 200; x += step) out.push({ a: +x.toPrecision(10), b: +(x + step).toPrecision(10), n: 0 }); a.forEach(v => { let i = Math.min(out.length - 1, Math.floor((v - start) / step + 1e-9)); out[Math.max(0, i)].n++; }); while (out.length > 1 && !out[out.length - 1].n) out.pop(); return out; };
st.sma = (a, n) => a.map((_, i) => i < n - 1 ? null : st.mean(a.slice(i - n + 1, i + 1)));
st.ema = (a, n) => { const k = 2 / (n + 1); let p = a[0]; return a.map((v, i) => p = i ? v * k + p * (1 - k) : v); };

/* ---------- colour ---------- */
const col = CK.col = {};
col.rgb = h => { h = String(h).replace('#', ''); if (h.length === 3) h = [...h].map(x => x + x).join(''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); };
col.hex = a => '#' + a.map(x => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0')).join('');
col.mix = (a, b, t) => { const x = col.rgb(a), y = col.rgb(b); return col.hex(x.map((v, i) => v + (y[i] - v) * t)); };
col.a = (h, o) => `rgba(${col.rgb(h).join(',')},${o})`;
col.lum = h => { const [r, g, b] = col.rgb(h).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
col.on = h => col.lum(h) > .36 ? '#1b1820' : '#ffffff';
col.ramp = (stops, t) => { t = Math.max(0, Math.min(1, isFinite(t) ? t : 0)) * (stops.length - 1); const i = Math.min(stops.length - 2, Math.floor(t)); return col.mix(stops[i], stops[i + 1], t - i); };

/* Each palette: series colours on light, the same hues stepped for dark, a one-hue ramp and a two-sided ramp.
   "Chhok" is ordered so that neighbours stay apart for colour-blind readers. */
CK.palettes = {
  chhok: { name: 'Standard', l: ['#2443c4', '#f0a500', '#d3305a', '#8a4fc7', '#0e9c8a', '#e8672c', '#3f9ad6', '#6e7f1e'], d: ['#6480f5', '#cc8f0c', '#e2557c', '#a578dc', '#12a08d', '#dd6a33', '#3f9ad6', '#84952f'], seq: ['#e3e8fb', '#9fb0ee', '#5a73dc', '#2443c4', '#142878'], div: ['#c2264e', '#e99bb0', '#efedf0', '#97a8ec', '#2443c4'] },
  safe: { name: 'Colour-blind safe', l: ['#0072b2', '#e69f00', '#009e73', '#cc79a7', '#56b4e9', '#d55e00', '#8c7a00', '#4d4d4d'], d: ['#3a94d0', '#d18f00', '#1aa67f', '#cc79a7', '#56b4e9', '#e06a14', '#a89410', '#a3a3a3'], seq: ['#e0eff8', '#93c5e3', '#3f97c9', '#0072b2', '#00436a'], div: ['#d55e00', '#efb78f', '#f0efee', '#8fc0dd', '#0072b2'] },
  rickshaw: { name: 'Rickshaw', l: ['#e4004f', '#00958f', '#ffb000', '#6a2fc9', '#f2590c', '#0a78d1', '#2f8f1f', '#b8169a'], d: ['#ff4d82', '#14aaa3', '#e09b00', '#a07cf0', '#f26a26', '#3b97e6', '#4aa83a', '#d74abd'], seq: ['#ffe3ec', '#ff9dbb', '#f5447e', '#c70045', '#74002a'], div: ['#e4004f', '#f7a1bb', '#f1eeee', '#86cbc8', '#00807b'] },
  jamdani: { name: 'Jamdani', l: ['#7b1e3a', '#c98a2b', '#2f5d62', '#b5546c', '#5b7f95', '#8a6b9c', '#a34a28', '#6b7a4b'], d: ['#c4567a', '#c98a2b', '#5a9aa0', '#d07c92', '#7ba3bb', '#a78abb', '#c9693f', '#8f9f68'], seq: ['#f6e4e9', '#dba4b5', '#b5546c', '#7b1e3a', '#450d1e'], div: ['#7b1e3a', '#cf98a8', '#f0eded', '#9dbabd', '#2f5d62'] },
  delta: { name: 'Delta', l: ['#0b6e4f', '#4aa8c0', '#c9b458', '#1d3f72', '#8fbf5a', '#d9783d', '#5e6b73', '#9a4f7c'], d: ['#2c9d78', '#4aa8c0', '#c9b458', '#6b90cf', '#8fbf5a', '#d9783d', '#93a1aa', '#c275a2'], seq: ['#e0f2ea', '#92cdb5', '#3c9c78', '#0b6e4f', '#053b2a'], div: ['#d9783d', '#eebd9c', '#efefec', '#93cbb5', '#0b6e4f'] },
  print: { name: 'Newsprint', l: ['#1f1f24', '#c4122f', '#8c8c94', '#e2979f', '#55555e', '#b8b8bf', '#7d0b1e', '#d4b483'], d: ['#ececf0', '#f0506a', '#9a9aa3', '#e2979f', '#c3c3ca', '#6e6e78', '#b9384d', '#d4b483'], seq: ['#eeeeef', '#bdbdc4', '#85858e', '#4a4a53', '#1f1f24'], div: ['#c4122f', '#e2979f', '#f0efef', '#a5a5ad', '#1f1f24'] },
  monsoon: { name: 'Monsoon', l: ['#1b4965', '#62a5c9', '#2c7da0', '#a9b665', '#468faf', '#c8963e', '#013a63', '#7a8b99'], d: ['#5f9cc4', '#8cc6e4', '#3d97be', '#a9b665', '#66b0d1', '#c8963e', '#4c86b8', '#a0afbb'], seq: ['#e2eff5', '#a5cbdd', '#5b9fbf', '#2c7da0', '#123f57'], div: ['#b4632b', '#dfb18d', '#efeeec', '#9cc5d8', '#1b5f80'] },
  mono: { name: 'Single ink', l: ['#142878', '#2443c4', '#5a73dc', '#8195e5', '#a9b8ef', '#3a55cf', '#6e85e1', '#1b349c'], d: ['#c8d2fa', '#8fa4f5', '#6480f5', '#4a63d4', '#aab9f7', '#7a92f6', '#5672ec', '#b9c6f9'], seq: ['#e3e8fb', '#9fb0ee', '#5a73dc', '#2443c4', '#142878'], div: ['#8a6d1c', '#d3c18c', '#efeeec', '#97a8ec', '#2443c4'] }
};

/* ---------- the chart document ---------- */
CK.defStyle = {
  palette: 'chhok', width: 2.5, dash: 'solid', fill: .92, radius: 3, gap: 34, outline: 0, marker: 'circle', msize: 9,
  labels: false, lsize: 12, grid: 'y', axisLine: true, xTitle: '', yTitle: '', y2Title: '', yMin: '', yMax: '', log: false, rot: 'auto',
  legend: 'top', font: 'Anek', fsize: 13, tsize: 22, talign: 'left', bg: 'auto', ratio: 'fill', pre: '', suf: '', dec: 'auto', group: 'en', digits: 'en', compact: false,
  anim: true, hatch: false, zoom: false, hover: 'auto', sort: 'none'
};
CK.fonts = { Anek: "'Anek Bangla','Noto Sans Bengali',system-ui,sans-serif", Georgia: "Georgia,'Times New Roman',serif", Times: "'Times New Roman',Times,serif", Arial: 'Arial,Helvetica,sans-serif', Calibri: "Calibri,Carlito,'Segoe UI',sans-serif", Mono: "Consolas,'Courier New',monospace" };

/* What each data shape needs. c = labels, n = numbers, * = many, ? = optional. */
CK.shapes = {
  cat: { name: 'Categories and values', roles: [['cat', 'Category', 'c', /^(year|month|quarter|date|name|item|category|label)s?\b/i], ['vals', 'Values', 'n*']] },
  xy: { name: 'Pairs of numbers', roles: [['x', 'Across (x)', 'n', /^x$/i], ['y', 'Up (y)', 'n', /^y$/i], ['size', 'Bubble size', 'n?', /size|pop|volume|share/i], ['group', 'Colour by', 'c?', /group|type|segment|region|sector/i], ['label', 'Point label', 'c?', /name|label|item|company|country/i]] },
  xyz: { name: 'Three numbers per row', roles: [['x', 'X', 'n', /^x$/i], ['y', 'Y', 'n', /^y$/i], ['z', 'Z', 'n', /^z$/i], ['group', 'Colour by', 'c?', /group|type/i]] },
  dist: { name: 'Raw observations', roles: [['vals', 'Measurements', 'n*']] },
  flow: { name: 'From, to, amount', roles: [['from', 'From', 'c', /from|source|parent/i], ['to', 'To', 'c', /to|target|child/i], ['val', 'Amount', 'n?', /amount|value|weight|flow/i]] },
  tree: { name: 'Levels and a value', roles: [['levels', 'Levels, big to small', 'c*'], ['val', 'Size', 'n?', /value|size|amount|sales|cost/i]] },
  ohlc: { name: 'Open, high, low, close', roles: [['cat', 'Date', 'c', /date|day|time/i], ['open', 'Open', 'n', /open/i], ['high', 'High', 'n', /high/i], ['low', 'Low', 'n', /low/i], ['close', 'Close', 'n', /close|price|ltp/i], ['vol', 'Volume', 'n?', /vol/i]] },
  gantt: { name: 'Task, start, end', roles: [['cat', 'Task', 'c', /task|activity|name/i], ['start', 'Start', 'd', /start|begin|from/i], ['end', 'End', 'd', /end|finish|due|to/i], ['done', 'Percent done', 'n?', /done|progress|complete/i], ['group', 'Colour by', 'c?', /phase|group|owner|team/i]] },
  cal: { name: 'Date and value', roles: [['cat', 'Date', 'd', /date|day/i], ['val', 'Value', 'n']] },
  interval: { name: 'Estimate with a low and a high', roles: [['cat', 'Item', 'c'], ['mid', 'Middle', 'n?', /mid|mean|base|estimate|value|average/i], ['low', 'Low', 'n', /low|min|start/i], ['high', 'High', 'n', /high|max|end/i]] },
  target: { name: 'Actual against target', roles: [['cat', 'Measure', 'c'], ['val', 'Actual', 'n', /actual|value|score|current/i], ['target', 'Target', 'n?', /target|goal|budget/i], ['max', 'Scale maximum', 'n?', /max|full|scale/i]] },
  words: { name: 'Words and weights', roles: [['cat', 'Word', 'c'], ['val', 'Weight', 'n']] },
  geo: { name: 'Places and values', roles: [['cat', 'Place', 'c', /country|nation|place|district|division|state|province|city|town|region|name/i], ['val', 'Value', 'n?'], ['sub', 'City or region inside it', 'c?', /city|town|region|state|province|district|division/i], ['lat', 'Latitude', 'n?', /^lat/i], ['lon', 'Longitude', 'n?', /^(lon|lng)/i]] },
  time: { name: 'Dates and events', roles: [['cat', 'Event', 'c', /event|name|milestone/i], ['date', 'Date', 'd', /date|when|day/i]] },
  fn: { name: 'A formula', roles: [] },
  any: { name: 'Any table', roles: [] }
};
CK.date = v => {
  if (v == null || v === '') return null;
  if (typeof v === 'number') return v > 20000 && v < 80000 ? new Date(1899, 11, 30 + Math.floor(v)) : v > 1500 && v < 2200 ? new Date(v, 0, 1) : null;
  const s = String(v).trim(); let m;
  if (m = s.match(/^(\d{4})-(\d{1,2})(?:-(\d{1,2}))?/)) return new Date(+m[1], +m[2] - 1, +(m[3] || 1));
  if (m = s.match(/^(\d{1,2})[\/.](\d{1,2})[\/.](\d{4})/)) return new Date(+m[3], +m[2] - 1, +m[1]);
  if (/^\d{4}$/.test(s)) return new Date(+s, 0, 1);
  if (!/\d/.test(s)) return null;
  const t = new Date(s); return isNaN(t) ? null : t;
};
CK.dstr = d => d ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` : '';
CK.isNumCol = (t, i) => { const v = t.rows.map(r => r[i]).filter(x => x != null && x !== ''); return v.length > 0 && v.filter(x => CK.num(x) != null).length / v.length > .7; };
CK.isDateCol = (t, i) => { const v = t.rows.map(r => r[i]).filter(x => x != null && x !== ''); return v.length > 0 && v.filter(x => CK.date(x)).length / v.length > .7; };

/* Work out which column plays which part. Returns null when the table cannot fill a required role. */
CK.autoMap = (t, shape, given = {}) => {
  const roles = CK.shapes[shape].roles, map = {}, used = new Set(), n = t.cols.length;
  const isN = t.cols.map((_, i) => CK.isNumCol(t, i)), isD = t.cols.map((_, i) => CK.isDateCol(t, i));
  const at = name => t.cols.indexOf(name);
  for (const [k, , kind] of roles) {
    const g = given[k]; if (g === undefined) continue;
    if (Array.isArray(g)) { const a = g.map(at).filter(i => i >= 0); if (a.length) { map[k] = a; a.forEach(i => used.add(i)); } }
    else if (g === '') map[k] = -1;
    else if (at(g) >= 0) { map[k] = at(g); used.add(at(g)); }
  }
  if (shape === 'geo' && map.cat === undefined) { const i = t.cols.findIndex((c, j) => !isN[j] && /country|nation/i.test(c)); if (i >= 0) { map.cat = i; used.add(i); } }
  const fits = (i, c) => c === 'n' ? isN[i] : c === 'd' ? isD[i] : true;
  for (const [k, , kind, re] of roles) if (map[k] === undefined && re && !kind.includes('*')) { const i = t.cols.findIndex((c, j) => !used.has(j) && re.test(String(c).trim()) && fits(j, kind[0]) && !(kind === 'c?' && isN[j])); if (i >= 0) { map[k] = i; used.add(i); } }
  for (const [k, , kind] of roles) {
    if (map[k] !== undefined) continue;
    const c = kind[0];
    if (kind.includes('*')) {
      let a = []; for (let i = 0; i < n; i++) if (!used.has(i) && (c === 'n' ? isN[i] : !isN[i])) a.push(i);
      if (!a.length) { if (kind.includes('?')) { map[k] = []; continue; } return null; }
      map[k] = a; a.forEach(i => used.add(i)); continue;
    }
    if (kind.includes('?')) { if (k === 'val' || k === 'mid' || k === 'target') { const i = isN.findIndex((x, j) => x && !used.has(j)); map[k] = i; if (i >= 0) used.add(i); } else map[k] = -1; continue; }
    let i = -1;
    if (c === 'c') { i = isN.findIndex((x, j) => !x && !used.has(j)); if (i < 0) i = isN.findIndex((_, j) => !used.has(j)); }
    else if (c === 'n') i = isN.findIndex((x, j) => x && !used.has(j));
    else i = isD.findIndex((x, j) => x && !used.has(j));
    if (i < 0) return null;
    map[k] = i; used.add(i);
  }
  /* A spare text column is a useful label when its values differ, and a colour key when they repeat. */
  if (map.label === -1 && given.label !== '' || map.group === -1 && given.group !== '') for (let j = 0; j < n; j++) { if (used.has(j) || isN[j]) continue; const v = t.rows.map(r => r[j]).filter(x => x != null && x !== ''), u = new Set(v).size; if (map.label === -1 && given.label === undefined && u > v.length * .8) { map.label = j; used.add(j); } else if (map.group === -1 && given.group === undefined && u <= 8 && u < v.length * .6) { map.group = j; used.add(j); } }
  return map;
};

CK.newDoc = (type, sampleKey) => {
  const T = CK.types[type], s = CK.samples[sampleKey || T.sample](), d = { v: 1, id: CK.uid(), type, title: s.title || T.name, sub: s.sub || '', source: s.source === undefined ? 'Sample data, made up for this example' : s.source, table: { cols: s.cols, rows: s.rows }, map: s.map || {}, style: { ...CK.defStyle, ...(s.style || {}), ...(T.style || {}) }, ser: s.ser ? CK.clone(s.ser) : {}, ann: s.ann ? CK.clone(s.ann) : [], opts: { ...(s.opts || {}) }, note: '', sample: true };
  return d;
};

/* Column profile, used by the summary table and the readings. */
CK.describe = (t) => t.cols.map((c, i) => {
  if (!CK.isNumCol(t, i)) { const v = t.rows.map(r => r[i]).filter(x => x != null && x !== ''); return { name: c, num: false, n: v.length, uniq: new Set(v).size }; }
  const v = t.rows.map(r => CK.num(r[i])).filter(x => x != null);
  return { name: c, num: true, n: v.length, sum: st.sum(v), mean: st.mean(v), median: st.median(v), sd: st.sd(v), min: Math.min(...v), max: Math.max(...v), q1: st.q(v, .25), q3: st.q(v, .75), skew: st.skew(v) };
});

/* A small, safe formula reader for the function plotter: no eval. */
CK.compile = src => {
  const F = { sin: Math.sin, cos: Math.cos, tan: Math.tan, asin: Math.asin, acos: Math.acos, atan: Math.atan, sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh, exp: Math.exp, ln: Math.log, log: Math.log10, sqrt: Math.sqrt, abs: Math.abs, floor: Math.floor, ceil: Math.ceil, sign: Math.sign, round: Math.round };
  const s = String(src).toLowerCase().replace(/^\s*(y|r|z|f\(x\))\s*=/, '').replace(/\*\*/g, '^').replace(/π/g, 'pi').replace(/−/g, '-').replace(/[·×]/g, '*');
  const tok = s.match(/\d+\.?\d*(?:e[-+]?\d+)?|\.\d+|[a-z]+|[-+*/^(),]/g) || []; if (tok.join('') !== s.replace(/\s+/g, '')) throw Error('Some characters in this formula are not understood');
  let i = 0; const eat = t => tok[i] === t && ++i;
  const E = () => { let a = M(); for (;;) { if (eat('+')) { const p = a, q = M(); a = v => p(v) + q(v); } else if (eat('-')) { const p = a, q = M(); a = v => p(v) - q(v); } else return a; } };
  const M = () => { let a = U(); for (;;) { if (eat('*')) { const p = a, q = U(); a = v => p(v) * q(v); } else if (eat('/')) { const p = a, q = U(); a = v => p(v) / q(v); } else if (tok[i] && /^[a-z(\d.]/.test(tok[i])) { const p = a, q = P(); a = v => p(v) * q(v); } else return a; } };
  const U = () => { if (eat('-')) { const p = U(); return v => -p(v); } eat('+'); return P(); };
  const P = () => { const b = A(); if (eat('^')) { const e = U(); return v => Math.pow(b(v), e(v)); } return b; };
  const A = () => {
    const t = tok[i++]; if (t === undefined) throw Error('The formula ends too early');
    if (/^[\d.]/.test(t)) { const n = parseFloat(t); return () => n; }
    if (t === '(') { const a = E(); if (!eat(')')) throw Error('A closing bracket is missing'); return a; }
    if (t === 'pi') return () => Math.PI; if (t === 'e') return () => Math.E;
    if (F[t]) { if (!eat('(')) throw Error(`Write ${t}(…) with brackets`); const a = E(); if (!eat(')')) throw Error('A closing bracket is missing'); return v => F[t](a(v)); }
    if (/^[xyt]$/.test(t)) return v => v[t] ?? v.x; if (t === 'theta') return v => v.t ?? v.x;
    throw Error(`“${t}” is not a known name`);
  };
  const f = E(); if (i < tok.length) throw Error('The formula could not be read to the end'); return f;
};
