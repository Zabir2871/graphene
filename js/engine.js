/* Chhok engine: turns a chart document into a drawing. Layout, axes, tooltips, layers and annotations live here;
   the chart types themselves are in charts-*.js. */
CK.type = (id, name, fam, shape, build, x = {}) => { CK.types[id] = { id, name, fam, shape, build, sample: id, uses: '', opts: [], ...x }; CK.order.push(id); };

CK.families = {
  compare: ['Compare', 'Which is bigger, and by how much?'],
  trend: ['Change over time', 'How did it move?'],
  share: ['Parts of a whole', 'What is it made of?'],
  spread: ['Distribution', 'How are the values spread?'],
  relate: ['Relationship', 'Do two things move together?'],
  flow: ['Flow and network', 'What goes where, and who is linked?'],
  money: ['Finance and economics', 'Prices, risk, cost and return'],
  maths: ['Maths and science', 'Formulas, tests and models'],
  gauge: ['Single numbers', 'Are we on target?'],
  map: ['Maps', 'Where is it?'],
  three: ['Three dimensions', 'Turn it and look around'],
  text: ['Words', 'Which words come up most?'],
  table: ['Tables', 'When the exact numbers matter']
};

const _mc = typeof document !== 'undefined' ? document.createElement('canvas').getContext('2d') : null;
CK.tw = (s, size = 13, font = CK.fonts.Anek, w = 400) => { if (!_mc) return String(s).length * size * .55; _mc.font = `${w} ${size}px ${font}`; return _mc.measureText(String(s)).width; };
CK.wrap = (s, max, size, font, w) => { const out = []; for (const para of String(s || '').split('\n')) { let line = ''; for (const word of para.split(' ')) { const t = line ? line + ' ' + word : word; if (line && CK.tw(t, size, font, w) > max) { out.push(line); line = word; } else line = t; } out.push(line); } return out; };
CK.cut = (s, max, size, font) => { s = String(s); if (CK.tw(s, size, font) <= max) return s; while (s.length > 1 && CK.tw(s + '…', size, font) > max) s = s.slice(0, -1); return s + '…'; };

CK.tipHTML = (title, rows, note) => `<div style="font-weight:650;margin-bottom:${rows.length ? 5 : 0}px">${CK.esc(title)}</div>` + rows.map(r => `<div style="display:flex;gap:18px;justify-content:space-between;align-items:baseline;line-height:1.55"><span>${r[2] ? `<i style="display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:7px;background:${CK.esc(r[2])}"></i>` : ''}${CK.esc(r[0])}</span><b style="font-weight:650;font-variant-numeric:tabular-nums">${CK.esc(r[1])}</b></div>`).join('') + (note ? `<div style="margin-top:5px;opacity:.75;max-width:240px;white-space:normal">${CK.esc(note)}</div>` : '');

CK.ctx = (d, W, H, mode = {}) => {
  const Ty = CK.types[d.type], S = { ...CK.defStyle, ...d.style }, c = { d, Ty, S, W, H, thumb: !!mode.thumb, still: !!mode.still, edit: !!mode.edit, focus: mode.focus || null, derived: null, out: {} };
  const auto = mode.sheet || (mode.dark ? '#201d26' : '#ffffff'), bg = S.bg === 'auto' ? auto : S.bg === 'clear' ? 'transparent' : S.bg, dark = c.dark = bg === 'transparent' ? !!mode.dark : CK.col.lum(bg) < .3;
  const base = bg === 'transparent' ? (dark ? '#201d26' : '#ffffff') : bg;
  c.T = dark ? { bg, base, ink: '#f4f1f6', muted: '#b3acba', grid: CK.col.mix(base, '#ffffff', .13), line: CK.col.mix(base, '#ffffff', .35), up: '#1fb39f', down: '#ef6586', soft: CK.col.mix(base, '#ffffff', .07) }
    : { bg, base, ink: '#1b1820', muted: '#625c69', grid: CK.col.mix(base, '#1b1820', .1), line: CK.col.mix(base, '#1b1820', .4), up: '#0b8a7a', down: '#d3305a', soft: CK.col.mix(base, '#1b1820', .045) };
  const T = c.T; c.font = CK.fonts[S.font] || S.font; c.fs = S.fsize;
  const P = CK.palettes[S.palette] || CK.palettes.chhok; c.pal = S.custom && S.custom.length ? S.custom : P[dark ? 'd' : 'l'];
  c.seqStops = S.ramp ? S.ramp : dark ? [CK.col.mix(base, P.seq[2], .25), P.seq[3], P.seq[2], P.seq[1], P.seq[0]].filter((x, i) => i !== 1 || CK.col.lum(x) > .03) : P.seq; c.divStops = dark ? [P.div[0], CK.col.mix(P.div[0], base, .5), CK.col.mix(base, '#ffffff', .14), CK.col.mix(P.div[4], base, .4), CK.col.lum(P.div[4]) < .12 ? CK.col.mix(P.div[4], '#ffffff', .3) : P.div[4]] : P.div;
  c.seq = t => CK.col.ramp(c.seqStops, t); c.div = t => CK.col.ramp(c.divStops, t);
  c.f = v => CK.fmt(v, S); c.f0 = v => CK.fmt(v, { ...S, pre: '', suf: '' });
  c.o = {}; for (const p of Ty.opts) c.o[p.k] = d.opts[p.k] !== undefined && d.opts[p.k] !== '' ? d.opts[p.k] : p.def;
  c.t = d.table; c.map = CK.autoMap(d.table, Ty.shape, d.map); if (!c.map) c.map = {};
  const m = c.map, R = c.t.rows, cell = (r, i) => i >= 0 && i !== undefined ? r[i] : null;
  c.colr = (name, i) => (d.ser[name] && d.ser[name].color) || c.pal[i % c.pal.length];
  const blank = r => r.every(x => x == null || x === '');
  c.idx = R.map((_, i) => i).filter(i => !blank(R[i]));
  if (Ty.shape === 'cat') {
    let ser = (m.vals || []).map((ci, i) => { const name = String(c.t.cols[ci]), o = d.ser[name] || {}; return { name, i, ci, o, color: c.colr(name, i), hide: o.hide }; });
    c.all = ser; ser = ser.filter(s => !s.hide); if (!ser.length) ser = c.all.slice(0, 1);
    if (S.sort !== 'none' && ser.length && /sort/.test(Ty.uses)) { const k = i => ser.reduce((a, s) => a + (CK.num(R[i][s.ci]) || 0), 0); c.idx.sort((a, b) => S.sort === 'desc' ? k(b) - k(a) : k(a) - k(b)); }
    c.cats = c.idx.map(i => String(cell(R[i], m.cat) ?? '')); ser.forEach(s => { s.vals = c.idx.map(i => CK.num(R[i][s.ci])); }); c.ser = ser;
  } else {
    c.col = (k, num) => c.idx.map(i => { const v = cell(R[i], m[k]); return num ? CK.num(v) : v; });
    c.has = k => m[k] !== undefined && m[k] !== -1 && !(Array.isArray(m[k]) && !m[k].length);
    if (Ty.shape === 'dist') { c.all = (m.vals || []).map((ci, i) => { const name = String(c.t.cols[ci]), o = d.ser[name] || {}; return { name, i, ci, o, hide: o.hide, color: c.colr(name, i), vals: R.map(r => CK.num(r[ci])).filter(v => v != null) }; }); c.ser = c.all.filter(s => !s.hide); if (!c.ser.length) c.ser = c.all.slice(0, 1); }
    else if (m.cat !== undefined) c.cats = c.col('cat').map(x => String(x ?? ''));
  }
  c.catCol = i => c.colr(c.cats[i], i);
  c.groups = () => { if (!c.has('group')) return [['', c.idx.map((_, i) => i), c.colr(c.t.cols[m.y] || 'Points', 0)]]; const g = new Map(); c.col('group').forEach((v, i) => { const k = String(v ?? 'Other'); g.has(k) || g.set(k, []); g.get(k).push(i); }); return [...g].map(([k, a], i) => [k, a, c.colr(k, i)]); };

  /* Room for the title, legend and source line. Anything the person has dragged leaves the flow (d.lay), and the plot
     then takes the space that is really free. c.hit records where each piece of text ended up, for the editing mode. */
  const LY = c.thumb ? {} : d.lay || {}, TX = c.thumb ? {} : d.tx || {}; c.hit = []; c.left = 0;
  c.tx1 = (k, size, weight, color) => { const q = TX[k] || {}; return { fontSize: +(q.size || size), fontWeight: q.bold === undefined ? weight : q.bold ? 700 : 400, fontStyle: q.italic ? 'italic' : 'normal', color: q.color || color, fontFamily: CK.fonts[q.font] || c.font }; };
  c.layout = (legend, o = {}) => {
    const pad = c.thumb ? 6 : 18, titles = []; let y = c.thumb ? 6 : 16;
    c.pad = c.left = pad; c.leg = legend = (legend || []).filter(x => x !== ''); const showLeg = !c.thumb && legend.length > 1 && S.legend !== 'none', moved = []; let bottom = c.thumb ? 6 : 14, right = pad, left = pad;
    const say = (k, text, st, lh, flow) => { const mx = LY[k] && LY[k].w ? LY[k].w * W : LY[k] && LY[k].x !== undefined ? Math.max(90, W - LY[k].x * W - 8) : W - pad * 2, L = CK.wrap(text, mx, st.fontSize, st.fontFamily, st.fontWeight), w = Math.max(...L.map(l => CK.tw(l, st.fontSize, st.fontFamily, st.fontWeight))), h = L.length * lh, at = LY[k] && LY[k].x !== undefined ? { x: LY[k].x * W, y: LY[k].y * H, own: 1 } : flow(w, h), al = at.own ? (TX[k] || {}).align || 'left' : at.al || 'left'; titles.push({ text: L.join('\n'), left: at.x + (al === 'center' ? w / 2 : al === 'right' ? w : 0), top: at.y, padding: 0, textAlign: al, textStyle: { ...st, lineHeight: lh } }); const q = { k, x: at.x, y: at.y, w, h, text, st }; c.hit.push(q); if (at.own) moved.push(q); return at.own ? 0 : h; };
    /* Whatever was dragged keeps its place; the plot steps aside unless told to stay under it. */
    const aside = () => { for (const q of moved.splice(0)) { if ((LY[q.k] || {}).over) continue; const b = q.y + q.h, r = q.x + q.w; if (b <= H * .34) y = Math.max(y, b + 10); else if (q.y >= H * .7) bottom = Math.max(bottom, H - q.y + 8); else if (r <= W * .3) left = Math.max(left, r + 12); else if (q.x >= W * .7) right = Math.max(right, W - q.x + 12); } };
    if (!c.thumb) {
      const top = w => { const al = S.talign === 'center' ? 'center' : 'left'; return { x: al === 'center' ? (W - w) / 2 : pad, y, al }; }; let any = false;
      if (d.title) { const t = c.tx1('title', S.tsize, 650, T.ink), h = say('title', d.title, t, Math.round(t.fontSize * 1.2), top); y += h ? h + 3 : 0; any = !!h; }
      if (d.sub) { const t = c.tx1('sub', S.fsize + 1, 400, T.muted), h = say('sub', d.sub, t, Math.round(t.fontSize * 1.4), top); y += h; any = any || !!h; }
      if (any) y += 10;
    }
    if (!c.thumb && d.source) { const t = c.tx1('source', S.fsize - 1, 400, T.muted), h = say('source', CK.cut((/^(source|sample|note|calculated|from) ?/i.test(d.source) ? '' : 'Source: ') + d.source, W - pad * 2, t.fontSize, t.fontFamily), t, Math.round(t.fontSize * 1.2), (w, h) => ({ x: pad, y: H - 10 - h })); if (h) bottom += t.fontSize + 11; }
    if (showLeg) {
      const lt = c.tx1('legend', S.fsize, 400, T.ink), ws = legend.map(n => CK.tw(n, lt.fontSize, lt.fontFamily, lt.fontWeight) + 34), vert = S.legend === 'right' && W > 460, base = { type: 'scroll', data: legend.map(n => ({ name: n })), icon: o.icon || 'roundRect', itemWidth: 12, itemHeight: 12, itemGap: 16, padding: 0, textStyle: lt, pageTextStyle: { color: T.muted }, pageIconColor: T.ink, inactiveColor: T.line, selected: d.sel || undefined }, box = q => { const w = vert ? Math.max(...ws) - 8 : Math.min(W - pad * 2, st0(ws) - 16), h = vert ? legend.length * (lt.fontSize * 1.25 + 14) - 14 : lt.fontSize * 1.3; c.hit.push(q = { k: 'legend', x: q.x === 'center' ? (W - w) / 2 : q.x, y: q.y, w, h }); return q; }, st0 = a => a.reduce((p, q) => p + q, 0);
      if (LY.legend && LY.legend.x !== undefined) { const q = box({ x: LY.legend.x * W, y: LY.legend.y * H }); c.out.legend = { ...base, orient: vert ? 'vertical' : 'horizontal', left: q.x, top: q.y, ...(vert ? { height: Math.min(q.h + 4, H - q.y) } : { width: Math.min(q.w + 20, W - q.x) }) }; moved.push(q); }
      else if (vert) { const w = Math.min(W * .28, Math.max(...ws) - 6); c.out.legend = { ...base, orient: 'vertical', right: pad, top: y + 4, width: w, bottom: bottom }; right += w + 14; box({ x: W - pad - w, y: y + 4 }); }
      else if (S.legend === 'bottom') { const ctr = S.talign === 'center'; c.out.legend = { ...base, left: ctr ? 'center' : pad, bottom: bottom + 2, width: W - pad * 2 }; box({ x: ctr ? 'center' : pad, y: H - bottom - 2 - lt.fontSize * 1.3 }); bottom += lt.fontSize + 18; }
      else { const ctr = S.talign === 'center'; c.out.legend = { ...base, left: ctr ? 'center' : pad, top: y, width: W - pad * 2 }; box({ x: ctr ? 'center' : pad, y }); y += lt.fontSize + 15; }
    }
    aside();
    if (o.axes && !c.thumb) {
      const z = S.zoom && !o.nozoom ? 38 : 0; let hy = 0; const up = k => (TX[k] || {}).turn;
      for (const [k, side] of [['yTitle', 0], ['y2Title', 1]]) if (S[k]) { const t = c.tx1(k, S.fsize, 500, T.muted); if (up(k) && !(LY[k] && LY[k].x !== undefined)) { const w = CK.tw(S[k], t.fontSize, t.fontFamily, t.fontWeight); (c.turned ||= []).push({ k, side, w, t, text: S[k] }); if (side) right += t.fontSize + 10; else left += t.fontSize + 10; } else hy = Math.max(hy, say(k, S[k], t, Math.round(t.fontSize * 1.25), w => ({ x: side ? W - right - w : pad, y }))); }
      y += hy ? hy + 7 : 6; bottom += z;
      if (S.xTitle) { const t = c.tx1('xTitle', S.fsize, 500, T.muted), h = say('xTitle', S.xTitle, t, Math.round(t.fontSize * 1.25), (w, h) => ({ x: (left + W - right - w) / 2, y: H - bottom - h + 4 })); if (h) bottom += t.fontSize + 9; }
      if (S.dtable && c.ser && !Ty.h && Ty.shape === 'cat') { c.dt = c.ser.length * (S.fsize + 11) + 6; bottom += c.dt; left += Math.max(0, Math.min(W * .24, Math.max(...c.ser.map(s => CK.tw(s.name, S.fsize, c.font))) + 24 - S.fsize * 3.4)); }
    }
    aside();
    const P = LY.plot; if (P) { left = P.x * W; y = P.y * H; right = W - (P.x + P.w) * W; bottom = H - (P.y + P.h) * H; }
    c.out.title = titles; c.top = y; c.bottom = bottom; c.right = right; c.left = left;
    c.box = { x: left, y, w: Math.max(40, W - left - right), h: Math.max(40, H - y - bottom) }; c.box.cx = c.box.x + c.box.w / 2; c.box.cy = c.box.y + c.box.h / 2; c.box.r = Math.min(c.box.w, c.box.h) / 2;
    return c.box;
  };
  c.txt = (o = {}) => ({ color: T.ink, fontSize: S.lsize, fontFamily: c.font, ...o });
  c.grid = (o = {}) => ({ left: c.left, right: c.right + (c.thumb ? 0 : Ty.h ? 22 : 6), top: c.top + (c.thumb ? 0 : 4), bottom: c.bottom, containLabel: !c.thumb, ...o });
  c.av = (o = {}) => { const log = S.log && !o.nolog; const lim = o.free ? {} : { ...(S.yMin !== '' && S.yMin != null ? { min: +S.yMin } : {}), ...(S.yMax !== '' && S.yMax != null ? { max: +S.yMax } : {}) }; return { type: log ? 'log' : 'value', axisLabel: { show: !c.thumb, color: T.muted, fontSize: S.fsize, fontFamily: c.font, formatter: o.fmt || (v => c.f(v)), hideOverlap: true }, splitLine: { show: !c.thumb && (o.line !== undefined ? o.line : S.grid === 'y' || S.grid === 'both'), lineStyle: { color: T.grid } }, axisLine: { show: false, lineStyle: { color: T.line } }, axisTick: { show: false }, splitNumber: o.split || 5, axisPointer: { label: { formatter: p => (o.fmt || c.f)(+p.value) } }, ...lim, ...(o.x || {}) }; };
  c.ac = (data, o = {}) => ({ type: 'category', data, axisLabel: { show: !c.thumb, color: o.h ? T.ink : T.muted, fontSize: S.fsize, fontFamily: c.font, hideOverlap: true, rotate: S.rot === 'auto' || o.h ? 0 : +S.rot, ...(o.h ? { ...(Math.max(...data.map(x => CK.tw(x, S.fsize, c.font))) > W * .34 ? { width: Math.ceil(W * .34), overflow: 'break', lineHeight: S.fsize * 1.25 } : {}), interval: data.length < 40 ? 0 : 'auto' } : data.length <= 12 ? { hideOverlap: S.rot === 'auto' } : {}), ...(o.label || {}) }, splitLine: { show: !c.thumb && (S.grid === 'x' || S.grid === 'both'), lineStyle: { color: T.grid } }, axisLine: { show: S.axisLine, lineStyle: { color: c.thumb ? T.grid : T.line }, onZero: o.onZero ?? true }, axisTick: { show: false }, boundaryGap: o.gap ?? true, inverse: !!o.inverse, ...(o.x || {}) });
  c.autoRot = (cats, w) => { if (S.rot !== 'auto' || c.thumb) return; const each = w / cats.length, mx = Math.max(...cats.map(x => CK.tw(x, S.fsize, c.font))); if (mx > each * 1.02 && cats.length <= 26) S.rot = mx > each * 2.4 || mx > 70 ? 40 : 30; else S.rot = 0; };
  c.lab = (o = {}) => ({ show: S.labels && !c.thumb, color: T.ink, fontSize: S.lsize, fontFamily: c.font, ...o });
  c.decal = i => S.hatch ? { decal: [{ symbol: 'rect', dashArrayX: [1, 0], dashArrayY: [2, 5], rotation: -Math.PI / 4 }, { symbol: 'circle', dashArrayX: [[6, 6], [0, 6, 6, 0]], dashArrayY: [6, 0], symbolSize: .7 }, { symbol: 'rect', dashArrayX: [1, 0], dashArrayY: [2, 5], rotation: Math.PI / 4 }, { symbol: 'rect', dashArrayX: [1, 0], dashArrayY: [4, 4], rotation: 0 }, { symbol: 'triangle', dashArrayX: [[9, 9], [0, 9, 9, 0]], dashArrayY: [7, 2], symbolSize: .75 }, { symbol: 'rect', dashArrayX: [[6, 6], [0, 6, 6, 0]], dashArrayY: [6, 0], symbolSize: .5 }][i % 6] } : {};
  if (S.hatch) CK.types[d.type] && (c.decals = true);
  c.fillS = (color, o = {}) => ({ color, opacity: S.fill, borderRadius: S.radius, ...(S.outline ? { borderColor: T.ink, borderWidth: +S.outline } : {}), ...o });

  /* One series on category axes, drawn with whichever mark the person picked for it. */
  c.mark = (s, def, o = {}) => {
    const mk = s.o.mark || def, cut = v => o.stack && !v, w = +(s.o.width || S.width), dash = s.o.dash || S.dash, h = o.h, data = o.data || s.vals, base = { name: s.name, yAxisIndex: undefined, z: mk === 'bar' ? 2 : 4, emphasis: { focus: o.focus || (c.ser.length > 3 && mk !== 'bar' ? 'series' : 'none') }, blur: { itemStyle: { opacity: .25 }, lineStyle: { opacity: .2 }, areaStyle: { opacity: .1 } } };
    if (s.o.axis === 'right' && !h) base.yAxisIndex = 1; else delete base.yAxisIndex;
    const pt = i => ({ value: data[i] });
    if (mk === 'bar') { const r = S.radius; return { ...base, type: 'bar', stack: o.stack, barCategoryGap: S.gap + '%', barGap: '6%', barMaxWidth: o.maxw || 90, data: data.map((v, i) => { const raw = o.raw ? o.raw[i] : v, neg = v < 0; return { value: v, raw, itemStyle: { borderRadius: o.stack ? 0 : h ? (neg ? [r, 0, 0, r] : [0, r, r, 0]) : (neg ? [0, 0, r, r] : [r, r, 0, 0]) } }; }), itemStyle: { color: s.color, opacity: S.fill, ...(o.stack ? { borderColor: T.base, borderWidth: c.thumb ? .5 : 1.5 } : {}), ...(S.outline ? { borderColor: T.ink, borderWidth: +S.outline } : {}), ...c.decal(s.i) }, label: c.lab({ position: o.stack ? 'inside' : h ? 'right' : 'top', ...(o.stack ? { color: CK.col.on(s.color) } : {}), formatter: p => cut(p.value) ? '' : o.lfmt ? o.lfmt(p) : c.f(p.data.raw ?? p.value) }), labelLayout: { hideOverlap: true } }; }
    if (mk === 'lollipop') return { ...base, type: 'custom', data: data.map((v, i) => ({ value: h ? [v, i] : [i, v], raw: v })), encode: h ? { x: 0, y: 1 } : { x: 0, y: 1 }, itemStyle: { color: s.color }, renderItem: (p, api) => { const v = data[p.dataIndex]; if (v == null) return; const n = c.ser.filter(q => (q.o.mark || def) === 'lollipop'), k = n.indexOf(s), a = h ? api.coord([v, p.dataIndex]) : api.coord([p.dataIndex, v]), b = h ? api.coord([0, p.dataIndex]) : api.coord([p.dataIndex, 0]), band = h ? api.size([0, 1])[1] : api.size([1, 0])[0], off = (k - (n.length - 1) / 2) * Math.min(20, band * .7 / n.length), q = S.msize * (c.thumb ? .45 : .75); const dx = h ? 0 : off, dy = h ? off : 0; return { type: 'group', children: [{ type: 'line', shape: { x1: a[0] + dx, y1: a[1] + dy, x2: b[0] + dx, y2: b[1] + dy }, style: { stroke: s.color, lineWidth: w, lineDash: c.dash(dash), opacity: S.fill } }, { type: 'circle', shape: { cx: a[0] + dx, cy: a[1] + dy, r: q }, style: { fill: s.color } }, ...(S.labels && !c.thumb ? [{ type: 'text', style: { text: c.f(v), x: a[0] + dx + (h ? q + 5 : 0), y: a[1] + dy - (h ? 0 : q + 5), textAlign: h ? 'left' : 'center', textVerticalAlign: h ? 'middle' : 'bottom', fill: T.ink, font: `${S.lsize}px ${c.font}` } }] : [])] }; } };
    if (mk === 'points') return { ...base, type: 'scatter', symbol: S.marker, symbolSize: c.thumb ? 8 : S.msize + 1, data: data.map((v, i) => h ? [v, i] : v), itemStyle: { color: s.color, opacity: S.fill, borderColor: T.base, borderWidth: 1 }, label: c.lab({ position: h ? 'right' : 'top', formatter: p => c.f(h ? p.value[0] : p.value) }) };
    const many = data.length > 40; return { ...base, type: 'line', stack: o.stack, stackStrategy: 'all', smooth: mk === 'smooth' || o.smooth ? .35 : false, step: mk === 'step' ? 'middle' : false, connectNulls: true, data: data.map((v, i) => ({ value: v, raw: o.raw ? o.raw[i] : v })), symbol: S.marker, symbolSize: c.thumb ? 0 : S.msize, showSymbol: !c.thumb && S.marker !== 'none' && !many && !o.stack, lineStyle: { width: c.thumb ? 1.8 : w, type: dash, color: s.color }, itemStyle: { color: s.color, borderColor: T.base, borderWidth: 1.5 }, areaStyle: mk === 'area' || o.area ? { color: s.color, opacity: o.stack ? S.fill * .85 : Math.min(.3, S.fill * .3) } : undefined, label: c.lab({ position: 'top', formatter: p => c.f(p.data.raw ?? p.value) }), labelLayout: { hideOverlap: true, moveOverlap: 'shiftY' }, endLabel: { show: false } };
  };
  c.dash = d => d === 'dashed' ? [7, 5] : d === 'dotted' ? [2, 4] : null;
  /* Shapes placed in pixels: anything that has no ordinary axes. */
  c.px = (items, o = {}) => { const g = new Map(); items.forEach(it => { const k = it.s ?? '_'; g.has(k) || g.set(k, []); g.get(k).push(it); }); return [...g].map(([k, a]) => ({ type: 'custom', name: k, coordinateSystem: 'none', z: o.z || 3, silent: k === '_' && !o.hit, tooltip: { trigger: 'item' }, itemStyle: { color: a[0].color }, color: a[0].color, data: a.map(it => ({ value: 0, name: it.name, tip: it.tip, row: it.row })), renderItem: p => { const it = a[p.dataIndex]; return { type: 'group', children: [].concat(it.el).filter(Boolean) }; } })); };
  /* Shapes placed in data coordinates. v holds the values that set the axis range; e says which are x and y. */
  c.cart = (name, color, items, e, o = {}) => ({ type: 'custom', name, z: o.z || 3, clip: o.clip ?? true, itemStyle: { color }, color, encode: e, silent: !!o.silent, data: items.map(it => ({ value: it.v, name: it.name, tip: it.tip, row: it.row })), renderItem: (p, api) => { const e = items[p.dataIndex] && items[p.dataIndex].draw(api); if (e && e.children) e.children = e.children.filter(Boolean); return e; }, ...(o.x || {}) });
  c.tx = (text, x, y, o = {}) => c.thumb && !o.keep ? null : ({ type: 'text', silent: true, z2: 20, style: { text: String(text), x, y, textAlign: o.align || 'center', textVerticalAlign: o.v || 'middle', fill: o.fill || T.ink, font: `${o.w || 400} ${o.size || S.lsize}px ${c.font}`, ...(o.width ? { width: o.width, overflow: o.over || 'break', lineHeight: (o.size || S.lsize) * 1.2 } : {}), ...(o.halo ? { stroke: T.base, lineWidth: 3 } : {}) } });
  c.hot = (el, st = {}) => ({ ...el, emphasis: { style: { opacity: 1, shadowBlur: 0, stroke: T.ink, lineWidth: 1.6, ...st } } });
  c.vm = (min, max, o = {}) => ({ type: 'continuous', min, max, show: !c.thumb && S.legend !== 'none', calculable: true, orient: 'horizontal', left: 'center', bottom: c.bottom - 2, itemWidth: 12, itemHeight: Math.min(220, W * .4), textStyle: { color: T.muted, fontSize: S.fsize - 1, fontFamily: c.font }, formatter: v => c.f(+(+v).toPrecision(4)), inRange: { color: o.div ? c.divStops : c.seqStops }, ...(o.x || {}) });
  /* An invisible series that only carries reference lines, so they work on every kind of chart. */
  c.refSeries = (data, x = {}) => ({ type: 'scatter', name: '_ref', symbolSize: 0, silent: true, data, tooltip: { show: false }, ...x });
  c.derive = (name, cols, rows) => { c.derived = { name, cols, rows }; };
  return c;
};

/* Notes the person draws on the chart: lines, bands, averages and labels. */
CK.annotate = (c, opt) => {
  const A = c.d.ann || []; if (c.thumb || !A.length || !opt.xAxis) return;
  if (!opt.grid || Array.isArray(opt.grid) && opt.grid.length > 3) return;
  const host = {};
  const h = c.Ty.h, v = h ? 'xAxis' : 'yAxis', k = h ? 'yAxis' : 'xAxis', T = c.T, L = [], B = [], P = [];
  const lab = (t, color) => ({ show: !!t, formatter: () => t, color, fontSize: c.S.lsize, fontFamily: c.font, fontWeight: 600, position: h ? (opt.yAxis && opt.yAxis.inverse ? 'start' : 'end') : 'insideEndTop' });
  let ai = -1; for (const a of A) { ai++;
    const color = a.color || T.ink, ls = { color, width: 1.6, type: 'dashed' };
    if (a.t === 'line' && CK.num(a.v) != null) L.push({ ai, [v]: CK.num(a.v), label: lab(a.label || c.f(CK.num(a.v)), color), lineStyle: ls });
    if (a.t === 'avg' && c.ser) { const s = c.ser.find(s => s.name === a.s) || c.ser[0], m = CK.st.mean(s.vals.filter(x => x != null)); L.push({ ai, [v]: m, label: lab((a.label || 'Average') + ' ' + c.f(+m.toPrecision(5)), color), lineStyle: ls }); }
    if (a.t === 'at' && a.v !== '' && a.v != null) { const val = opt[k] && [].concat(opt[k])[0].type === 'category' ? String(a.v) : CK.num(a.v); if (val != null) L.push({ ai, [k]: val, label: { ...lab(a.label || String(a.v), color), position: 'insideEndTop', rotate: 0 }, lineStyle: ls }); }
    if (a.t === 'band' && CK.num(a.v) != null && CK.num(a.v2) != null) B.push([{ ai, [v]: CK.num(a.v), itemStyle: { color: CK.col.a(a.color || c.pal[0], .13) }, label: { show: !!a.label, formatter: () => a.label, position: 'insideTopLeft', color: T.ink, fontSize: c.S.lsize, fontFamily: c.font } }, { [v]: CK.num(a.v2) }]);
    if (a.t === 'note' && a.label) P.push({ ai, coord: h ? [CK.num(a.v2) || 0, String(a.v)] : [String(a.v), CK.num(a.v2) || 0], value: a.label, label: { formatter: () => a.label } });
  }
  if (L.length) host.markLine = { silent: !c.edit, symbol: 'none', data: L, animation: false };
  if (B.length) host.markArea = { silent: !c.edit, data: B };
  if (P.length || L.length || B.length) opt.series = [].concat(opt.series, host);
  if (P.length) host.markPoint = { symbol: 'circle', symbolSize: 11, itemStyle: { color: T.ink }, data: P, label: { position: 'top', color: T.ink, backgroundColor: T.base, borderColor: T.line, borderWidth: 1, borderRadius: 4, padding: [5, 8], fontSize: c.S.lsize, fontFamily: c.font } };
  const at = L.map(l => l[v]).concat(B.flatMap(b => b.map(q => q[v]))).filter(x => typeof x === 'number'), cat = [].concat(opt[k])[0].type === 'category', o = cat ? 0 : P.length ? P[0].coord[h ? 1 : 0] : null;
  Object.assign(host, c.refSeries(cat ? at.map(x => h ? [x, 0] : [0, x]) : []), { z: 7 });
};

CK.build = (d, W, H, mode = {}) => {
  const c = CK.ctx(d, W, H, mode), S = c.S, T = c.T, Ty = c.Ty, opt = Ty.build(c) || {};
  Object.assign(opt, c.out, { animation: S.anim && !mode.still && !mode.thumb, animationDuration: 500, animationDurationUpdate: 350, backgroundColor: T.bg, textStyle: { fontFamily: c.font } });
  if (opt.legend === undefined) opt.legend = { show: false };
  if (c.thumb) { delete opt.title; opt.legend = { show: false }; opt.tooltip = { show: false }; }
  else {
    const axis = (opt.tipMode || (/marks/.test(Ty.uses) ? 'axis' : 'item')), trig = S.hover === 'auto' ? axis : S.hover; delete opt.tipMode;
    const cross = { type: Ty.h || [].concat(opt.series).some(s => s && s.type === 'bar') ? 'shadow' : 'line', lineStyle: { color: T.line, width: 1, type: 'solid' }, shadowStyle: { color: CK.col.a(T.ink, .06) }, label: { backgroundColor: T.ink, color: T.base } };
    const vtext = (p, v) => p.data && p.data.show !== undefined ? p.data.show : c.f(v);
    opt.tooltip = { show: true, trigger: trig, confine: true, transitionDuration: .12, backgroundColor: c.dark ? '#0f0d13' : '#ffffff', borderColor: c.dark ? '#57505f' : '#1b1820', borderWidth: 1.2, padding: [9, 12], textStyle: { color: T.ink, fontSize: 13.5, fontFamily: c.font }, extraCssText: 'border-radius:5px;box-shadow:3px 3px 0 rgba(27,24,32,.14);max-width:300px;white-space:normal', axisPointer: cross,
      formatter: ps => {
        const a = [].concat(ps); if (!a.length) return '';
        if (a.length === 1 && a[0].data && a[0].data.tip) return CK.tipHTML(...a[0].data.tip);
        const rows = []; let tot = 0, st = false;
        for (const p of a) {
          if (p.seriesName && p.seriesName[0] === '_') continue;
          if (p.data && p.data.tip && a.length > 1) { p.data.tip[1].forEach(r => rows.push(r)); continue; }
          let v = p.data && p.data.raw !== undefined ? p.data.raw : Array.isArray(p.value) ? p.value[Ty.h ? 0 : 1] : p.value; if (v == null || v === '-') continue;
          rows.push([p.seriesName && !/^series/.test(p.seriesName) ? p.seriesName : p.name, vtext(p, typeof v === 'number' ? v : CK.num(v)) + (p.data && p.data.extra ? ' ' + p.data.extra : ''), typeof p.color === 'string' ? p.color : null]); if (p.data && p.data.st) { st = true; tot += +v; }
        }
        if (!rows.length) return ''; if (st && rows.length > 1) rows.push(['Total', c.f(tot)]);
        return CK.tipHTML(a[0].axisValueLabel || a[0].name || a[0].seriesName, rows);
      }, ...(opt.tooltip || {}) };
    if (S.zoom && opt.xAxis && !opt.dataZoom) { const k = Ty.h ? { yAxisIndex: 0 } : { xAxisIndex: [].concat(opt.xAxis).map((_, i) => i) }; opt.dataZoom = [{ type: 'inside', ...k, zoomOnMouseWheel: 'ctrl' }, { type: 'slider', ...k, ...(Ty.h ? { width: 18, right: 8 } : { height: 22, bottom: (d.source ? S.fsize + 24 : 12) }), borderColor: T.grid, fillerColor: CK.col.a(c.pal[0], .15), textStyle: { color: T.muted }, dataBackground: { lineStyle: { color: T.line }, areaStyle: { color: T.grid } } }]; }
    CK.annotate(c, opt);
  }
  if (S.hatch) opt.aria = { enabled: true, decal: { show: true } };
  if (mode.see && S.bg === 'auto') opt.backgroundColor = 'transparent';
  if (CK.finish) CK.finish(c, opt);
  c.opt = opt; return { opt, c };
};
