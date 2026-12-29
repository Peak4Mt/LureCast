// ---------- Fish illustrations ----------
// Draws every species as a layered SVG: spline silhouette, countershading, markings, scales,
// ribbed translucent fins and eyes. Animals face right. Only ART[fish] is replaced here.
{
const R = n => Math.round(n * 10) / 10;
const rgb = h => { if (h.length === 4) h = '#' + [...h.slice(1)].map(c => c + c).join(''); const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const lite = (c, t) => mix(c, '#ffffff', t), dark = (c, t) => mix(c, '#050b14', t);
const seeded = s => { let h = 2166136261; for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return () => ((h = Math.imul(h ^ (h >>> 13), 1274126177) ^ (h >>> 16)) >>> 0) / 4294967296; };

// ---- Splines ----
const cubic = (a, b, c, d, t) => { const u = 1 - t; return [0, 1].map(i => u*u*u*a[i] + 3*u*u*t*b[i] + 3*u*t*t*c[i] + t*t*t*d[i]); };
// Catmull-Rom through the points, written as cubic Bezier segments. A third value of 1 marks a sharp corner.
function segments(pts, closed, k = 1 / 6) {
  const n = pts.length, at = i => closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))];
  return Array.from({ length: closed ? n : n - 1 }, (_, i) => {
    const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
    const c1 = p1[2] ? [p1[0] + (p2[0] - p1[0]) * .2, p1[1] + (p2[1] - p1[1]) * .2] : [p1[0] + (p2[0] - p0[0]) * k, p1[1] + (p2[1] - p0[1]) * k];
    const c2 = p2[2] ? [p2[0] - (p2[0] - p1[0]) * .2, p2[1] - (p2[1] - p1[1]) * .2] : [p2[0] - (p3[0] - p1[0]) * k, p2[1] - (p3[1] - p1[1]) * k];
    return [p1, c1, c2, p2];
  });
}
const smooth = (pts, closed = true) => {
  const s = segments(pts, closed);
  return `M${R(s[0][0][0])} ${R(s[0][0][1])}` + s.map(([, b, c, d]) => `C${R(b[0])} ${R(b[1])} ${R(c[0])} ${R(c[1])} ${R(d[0])} ${R(d[1])}`).join('') + (closed ? 'Z' : '');
};
const sample = (pts, closed = true, n = 10) => segments(pts, closed).flatMap(s => Array.from({ length: n + 1 }, (_, i) => cubic(...s, i / n)));
// A point a fraction of the way along a polyline, with the direction there.
function along(line, t) {
  const len = [0];
  for (let i = 1; i < line.length; i++) len.push(len[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  const want = t * len[len.length - 1];
  let i = 1; while (i < line.length - 1 && len[i] < want) i++;
  const a = line[i - 1], b = line[i], f = (want - len[i - 1]) / ((len[i] - len[i - 1]) || 1), d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  return { x: a[0] + (b[0] - a[0]) * f, y: a[1] + (b[1] - a[1]) * f, tx: (b[0] - a[0]) / d, ty: (b[1] - a[1]) / d };
}

// ---- Canvas of one drawing ----
function sheet() {
  const defs = [], out = [], box = [1e9, 1e9, -1e9, -1e9];
  let id = 0;
  const see = (x, y, r = 0) => { box[0] = Math.min(box[0], x - r); box[1] = Math.min(box[1], y - r); box[2] = Math.max(box[2], x + r); box[3] = Math.max(box[3], y + r); };
  const track = (d, r) => {
    let last = [0, 0];
    for (const [, cmd, body] of d.matchAll(/([MCQL])([^MCQLZ]*)/g)) {
      const v = body.trim().split(/[\s,]+/).map(Number), p = [];
      for (let i = 0; i < v.length; i += 2) p.push([v[i], v[i + 1]]);
      if (cmd === 'M' || cmd === 'L') for (const q of p) { see(q[0], q[1], r); last = q; }
      else {
        const size = cmd === 'C' ? 3 : 2;
        for (let i = 0; i < p.length; i += size) {
          const c = cmd === 'C' ? [last, p[i], p[i + 1], p[i + 2]] : [last, [last[0] + (p[i][0] - last[0]) * 2 / 3, last[1] + (p[i][1] - last[1]) * 2 / 3], [p[i + 1][0] + (p[i][0] - p[i + 1][0]) * 2 / 3, p[i + 1][1] + (p[i][1] - p[i + 1][1]) * 2 / 3], p[i + 1]];
          for (let t = 1; t <= 8; t++) { const q = cubic(...c, t / 8); see(q[0], q[1], r); }
          last = c[3];
        }
      }
    }
  };
  const attrs = o => Object.entries(o).filter(([, v]) => v !== undefined).map(([k, v]) => ` ${k}="${v}"`).join('');
  const S = {
    out, see,
    path(d, { fill = 'none', stroke, sw = 1.6, op, clip, fop, sop, inside } = {}) {
      if (!clip && !inside) track(d, stroke ? sw / 2 : 0);
      out.push(`<path d="${d}"${attrs({ fill, stroke, 'stroke-width': stroke ? R(sw) : undefined, opacity: op, 'fill-opacity': fop, 'stroke-opacity': sop, 'clip-path': clip })}/>`);
    },
    circle(x, y, r, { fill = 'none', stroke, sw = 1, op, clip } = {}) {
      if (!clip) see(x, y, r + (stroke ? sw / 2 : 0));
      out.push(`<circle cx="${R(x)}" cy="${R(y)}" r="${R(r)}"${attrs({ fill, stroke, 'stroke-width': stroke ? sw : undefined, opacity: op, 'clip-path': clip })}/>`);
    },
    lin(stops, x2 = 0, y2 = 1) {
      const g = 'g' + ++id;
      defs.push(`<linearGradient id="${g}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a === undefined ? '' : ` stop-opacity="${a}"`}/>`).join('')}</linearGradient>`);
      return `url(#${g})`;
    },
    rad(stops) {
      const g = 'g' + ++id;
      defs.push(`<radialGradient id="${g}">${stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a === undefined ? '' : ` stop-opacity="${a}"`}/>`).join('')}</radialGradient>`);
      return `url(#${g})`;
    },
    clip(d) { const c = 'c' + ++id; defs.push(`<clipPath id="${c}"><path d="${d}"/></clipPath>`); return `url(#${c})`; },
    scales(colour, size) {
      const p = 'p' + ++id, w = size, h = size * .9;
      defs.push(`<pattern id="${p}" width="${w}" height="${h}" patternUnits="userSpaceOnUse"><path d="M0 0Q${R(w * .75)} ${R(h / 2)} 0 ${R(h)}M${R(w / 2)} ${R(-h / 2)}Q${R(w * 1.25)} 0 ${R(w / 2)} ${R(h / 2)}Q${R(w * 1.25)} ${h} ${R(w / 2)} ${R(h * 1.5)}" fill="none" stroke="${colour}" stroke-width=".8"/></pattern>`);
      return `url(#${p})`;
    },
    done(view) {
      const m = 3, [x, y, w, h] = view || [R(box[0] - m), R(box[1] - m), R(box[2] - box[0] + 2 * m), R(box[3] - box[1] + 2 * m)];
      return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${x} ${y} ${w} ${h}"><defs>${defs.join('')}</defs><g stroke-linejoin="round" stroke-linecap="round">${out.join('')}</g></svg>`;
    },
  };
  return S;
}

// ---- Parts shared by every animal ----
// The main fill: dark back, coloured flank, bright belly. Metals get hard bands of light.
function tone(S, k) {
  if (k.metal) return S.lin([[0, dark(k.back, .15)], [.18, k.side], [.3, lite(k.side, .7)], [.42, k.side], [.58, dark(k.side, .18)], [.7, lite(k.belly, .5)], [.85, k.belly], [1, dark(k.belly, .2)]]);
  return S.lin([[0, dark(k.back, .2)], [.24, k.back], [.47, k.side], [.56, lite(k.side, .28)], [.72, mix(k.side, k.belly, .75)], [.9, k.belly], [1, dark(k.belly, .12)]]);
}
function bodyOf(S, pts, k, { mark, scale = 8, wet, op = 1, line = 2.2, fill } = {}) {
  const d = smooth(pts), edge = sample(pts);
  const xs = edge.map(p => p[0]), ys = edge.map(p => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), w = x1 - x0, h = y1 - y0;
  const clip = S.clip(d), alpha = k.ghost ? .7 : op;
  S.main ||= { clip, x0, y0, w, h };
  const all = `M${R(x0)} ${R(y0)}L${R(x1)} ${R(y0)}L${R(x1)} ${R(y1)}L${R(x0)} ${R(y1)}Z`;
  S.path(d, { fill: fill || tone(S, k), op: alpha < 1 ? alpha : undefined });
  if (mark) mark({ S, k, clip, d, x0, x1, y0, y1, w, h, cy: (y0 + y1) / 2 });
  if (scale && !wet) S.path(all, { fill: S.scales(k.metal ? lite(k.side, .8) : k.line, scale), op: k.metal ? .5 : .3, clip });
  if (k.metal) for (const [a, b] of [[.62, .07], [.38, .03]]) S.path(`M${R(x0 + w * a)} ${R(y0)}L${R(x0 + w * (a + b))} ${R(y0)}L${R(x0 + w * (a + b - .2))} ${R(y1)}L${R(x0 + w * (a - .2))} ${R(y1)}Z`, { fill: '#ffffff', op: .34, clip });
  // rim shading for volume, then the light along the upper flank
  S.path(d, { stroke: dark(k.back, .5), sw: Math.min(14, h * .2), sop: .24, clip });
  S.path(d, { stroke: lite(k.belly, .6), sw: 3, sop: .35, clip });
  S.path(`M${R(x0 + w * .22)} ${R(y0 + h * .3)}Q${R(x0 + w * .55)} ${R(y0 + h * .08)} ${R(x0 + w * .84)} ${R(y0 + h * .32)}`, { stroke: '#ffffff', sw: Math.max(2, h * (wet ? .07 : .1)), sop: wet ? .55 : .3, clip });
  if (wet) S.path(`M${R(x0 + w * .34)} ${R(y0 + h * .4)}Q${R(x0 + w * .52)} ${R(y0 + h * .3)} ${R(x0 + w * .7)} ${R(y0 + h * .4)}`, { stroke: '#ffffff', sw: 1.4, sop: .6, clip });
  if (k.ghost) S.path(`M${R(x0 + w * .12)} ${R((y0 + y1) / 2)}Q${R(x0 + w * .5)} ${R(y0 + h * .34)} ${R(x1 - w * .2)} ${R((y0 + y1) / 2)}`, { stroke: '#d9fbff', sw: 5, sop: .65, clip });
  S.path(d, { stroke: k.line, sw: line });
  const top = x => { let y = 1e9; for (const p of edge) if (Math.abs(p[0] - x) < w / 40 + 1) y = Math.min(y, p[1]); return y < 1e9 ? y : y0; };
  const bot = x => { let y = -1e9; for (const p of edge) if (Math.abs(p[0] - x) < w / 40 + 1) y = Math.max(y, p[1]); return y > -1e9 ? y : y1; };
  return { d, clip, x0, x1, y0, y1, w, h, top, bot };
}
// A ribbed, see-through fin from base point a, around its free edge, back to base point b.
function fin(S, k, a, edge, b, { rays = 8, scallop = 2.2, col, op = .86, tip, sharp } = {}) {
  const pts = [a, ...edge, b], line = sharp ? pts : sample(pts, false, 8), c = col || k.fin, n = 14;
  let d;
  if (sharp || !scallop) d = sharp ? 'M' + pts.map(p => `${R(p[0])} ${R(p[1])}`).join('L') : smooth(pts, false);
  else {
    const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    d = `M${R(a[0])} ${R(a[1])}`;
    let prev = a;
    for (let i = 1; i <= n; i++) {
      const p = along(line, i / n), m = [(prev[0] + p.x) / 2, (prev[1] + p.y) / 2], len = Math.hypot(m[0] - mid[0], m[1] - mid[1]) || 1;
      d += `Q${R(m[0] - (m[0] - mid[0]) / len * scallop)} ${R(m[1] - (m[1] - mid[1]) / len * scallop)} ${R(p.x)} ${R(p.y)}`;
      prev = [p.x, p.y];
    }
  }
  const vx = along(line, .5).x - (a[0] + b[0]) / 2, vy = along(line, .5).y - (a[1] + b[1]) / 2, m = Math.abs(vx) + Math.abs(vy) || 1;
  S.path(d + 'Z', { fill: S.lin([[0, dark(c, .25)], [.45, c], [1, lite(c, k.ghost ? .7 : .25), k.ghost ? .25 : 1]], R(Math.abs(vx) / m), R(Math.abs(vy) / m)), op: k.ghost ? .6 : op });
  for (let i = 1; i < rays; i++) {
    const t = i / rays, p = along(line, t);
    S.path(`M${R(a[0] + (b[0] - a[0]) * t)} ${R(a[1] + (b[1] - a[1]) * t)}L${R(p.x)} ${R(p.y)}`, { stroke: dark(c, .5), sw: .9, sop: k.ghost ? .3 : .55 });
  }
  S.path(d, { stroke: k.line, sw: 1.5, sop: k.ghost ? .45 : .95 });
  if (tip) S.path(smooth(edge.length > 1 ? edge : [a, ...edge, b], false), { stroke: tip, sw: 3, sop: .85 });
  if (k.special) { const p = along(line, .5); S.path(`M${R((a[0] + b[0]) / 2)} ${R((a[1] + b[1]) / 2)}L${R(p.x)} ${R(p.y)}`, { stroke: k.glow, sw: 1.4, sop: .9 }); }
}
function eye(S, k, x, y, r) {
  if (k.glowEye) S.circle(x, y, r * 2.5, { fill: S.rad([[0, k.glow, .85], [.45, k.glow, .35], [1, k.glow, 0]]) });
  S.circle(x, y + r * .1, r * 1.38, { fill: dark(k.back, .55), op: .38 });
  const iris = k.albino ? '#e0314f' : k.iris;
  S.circle(x, y, r, { fill: S.rad([[0, lite(iris, .65)], [.55, iris], [1, dark(iris, .55)]]), stroke: dark(k.back, .7), sw: 1 });
  S.circle(x + r * .08, y, r * .56, { fill: k.glowEye ? '#eafdff' : k.albino ? '#7a0c24' : '#070b12' });
  if (k.glowEye) S.circle(x + r * .1, y, r * .24, { fill: '#0a2a3a' });
  S.circle(x - r * .24, y - r * .32, r * .27, { fill: '#ffffff' });
  S.circle(x + r * .34, y + r * .3, r * .12, { fill: '#ffffff', op: .8 });
}
// A tapering limb, tentacle or whole serpent body, as one smooth outline.
function ribbon(spine, widths, n = 26) {
  const line = sample(spine, false, 14), left = [], right = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, p = along(line, t), f = t * (widths.length - 1), j = Math.min(widths.length - 2, Math.floor(f));
    const w = (widths[j] + (widths[j + 1] - widths[j]) * (f - j)) / 2;
    left.push([p.x - p.ty * w, p.y + p.tx * w]); right.push([p.x + p.ty * w, p.y - p.tx * w]);
  }
  return { line, pts: [...left, ...right.reverse()] };
}
function limb(S, k, spine, widths, { fill, suckers, line = 1.6, sucker = k.belly, grad = true, op } = {}) {
  const r = ribbon(spine, widths), d = smooth(r.pts), c = fill || k.side;
  S.path(d, { fill: grad ? S.lin([[0, lite(c, .2)], [.5, c], [1, dark(c, .3)]]) : c, stroke: k.line, sw: line, op: op ?? (k.ghost ? .75 : undefined) });
  S.path(smooth(spine, false), { stroke: '#ffffff', sw: Math.max(.6, widths[0] * .12), sop: .3 });
  if (suckers) for (let i = 1; i <= suckers; i++) {
    const t = i / (suckers + 1), p = along(r.line, t), w = widths[0] + (widths[widths.length - 1] - widths[0]) * t, s = Math.max(.7, w * .17);
    S.circle(p.x - p.ty * w * .22, p.y + p.tx * w * .22, s, { fill: sucker, stroke: dark(c, .35), sw: .6 });
  }
  return r;
}
const spine = (S, pts, colour, sw = 1.4) => S.path(smooth(pts, false), { stroke: colour, sw });
// Needle teeth along a jaw line, pointing up (dir -1) or down (dir 1).
function fangs(S, x0, y0, x1, y1, count, len, dir, colour = '#f4fbff') {
  for (let i = 0; i < count; i++) {
    const t = (i + .5) / count, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t, l = len * (i % 2 ? .65 : 1), w = Math.max(1.1, len * .17);
    S.path(`M${R(x - w)} ${R(y)}Q${R(x)} ${R(y + dir * l * .5)} ${R(x + w * .3)} ${R(y + dir * l)}Q${R(x + w * .5)} ${R(y + dir * l * .4)} ${R(x + w)} ${R(y)}Z`, { fill: colour, stroke: '#3a4652', sw: .6, op: .93 });
  }
}
function barbel(S, k, from, mid, end, w = 3) { limb(S, k, [from, mid, end], [w, w * .7, .6], { fill: k.side, line: .9, grad: false }); }
function lure(S, k, pts, r = 6) {
  spine(S, pts, k.line, 2.6);
  const [x, y] = pts[pts.length - 1];
  S.circle(x, y, r * 2.6, { fill: S.rad([[0, k.glow, .9], [.5, k.glow, .3], [1, k.glow, 0]]) });
  S.circle(x, y, r, { fill: S.rad([[0, '#ffffff'], [.5, k.glow], [1, dark(k.glow, .35)]]), stroke: k.line, sw: 1 });
}

// ---- Markings, all clipped to the body ----
const M = {
  bars: (xs, col, wid, bend = 8, op = .8) => ({ S, clip, x0, w, y0, y1, h }) => xs.forEach(t => { const x = x0 + w * t; S.path(`M${R(x)} ${R(y0 - 3)}Q${R(x + bend)} ${R(y0 + h / 2)} ${R(x - bend * .3)} ${R(y1 + 3)}`, { stroke: col, sw: wid, sop: op, clip }); }),
  clown: (xs, wid) => ({ S, k, clip, x0, w, y0, y1, h }) => xs.forEach(t => { const x = x0 + w * t, d = `M${R(x)} ${R(y0 - 3)}Q${R(x + 14)} ${R(y0 + h / 2)} ${R(x)} ${R(y1 + 3)}`; S.path(d, { stroke: '#10141c', sw: wid + 6, clip }); S.path(d, { stroke: '#fbfdff', sw: wid, clip }); }),
  band: (at, col, wid, bow = 0, op = .9) => ({ S, clip, x0, w, y0, h }) => { const y = y0 + h * at; S.path(`M${R(x0)} ${R(y)}Q${R(x0 + w / 2)} ${R(y - bow)} ${R(x0 + w * .97)} ${R(y + 2)}`, { stroke: col, sw: wid, sop: op, clip }); },
  spots: (n, r, col, seed, { from = .12, to = .78, hi = .1, lo = .62, op = .85, ring } = {}) => ({ S, clip, x0, w, y0, h }) => {
    const rnd = seeded(seed);
    for (let i = 0; i < n; i++) S.circle(x0 + w * (from + (to - from) * ((i + rnd() * .7) / n)), y0 + h * (hi + (lo - hi) * ((i * .618 + rnd() * .2) % 1)), r * (.6 + rnd() * .7), { fill: col, op, clip, stroke: ring, sw: 1.2 });
  },
  patches: (list, cols) => ({ S, clip, x0, w, y0, h }) => list.forEach(([px, py, rx, ry], i) => {
    const x = x0 + w * px, y = y0 + h * py, a = w * rx, b = h * ry, rnd = seeded('p' + i);
    S.path(smooth(Array.from({ length: 8 }, (_, j) => { const t = j * Math.PI / 4, m = .75 + rnd() * .5; return [x + Math.cos(t) * a * m, y + Math.sin(t) * b * m]; })), { fill: cols[i % cols.length], op: .93, clip });
  }),
  belly: (col, at = .66, op = .92) => ({ S, clip, x0, x1, w, y0, y1, h }) => { const y = y0 + h * at; S.path(`M${R(x0)} ${R(y - h * .12)}Q${R(x0 + w * .55)} ${R(y + h * .16)} ${R(x1 + 4)} ${R(y - h * .1)}L${R(x1 + 4)} ${R(y1 + 4)}L${R(x0)} ${R(y1 + 4)}Z`, { fill: col, op, clip }); },
  back: (col, at = .34, op = .9) => ({ S, clip, x0, x1, w, y0, h }) => { const y = y0 + h * at; S.path(`M${R(x0)} ${R(y0 - 4)}L${R(x1 + 4)} ${R(y0 - 4)}L${R(x1 + 4)} ${R(y)}Q${R(x0 + w * .5)} ${R(y + h * .14)} ${R(x0)} ${R(y)}Z`, { fill: col, op, clip }); },
  waves: (col, n, wid = 2.4, op = .85) => ({ S, clip, x0, w, y0, h }) => { for (let i = 0; i < n; i++) { const y = y0 + h * (i + .7) / (n + .4), a = h * .09 * (i % 2 ? 1 : -1); S.path(`M${R(x0)} ${R(y)}C${R(x0 + w * .25)} ${R(y - a * 2)} ${R(x0 + w * .4)} ${R(y + a * 2)} ${R(x0 + w * .6)} ${R(y)}C${R(x0 + w * .72)} ${R(y - a * 2)} ${R(x0 + w * .85)} ${R(y + a)} ${R(x0 + w * .96)} ${R(y - a)}`, { stroke: col, sw: wid, sop: op, clip }); } },
  lateral: (col, at = .48) => ({ S, clip, x0, w, y0, h }) => { S.path(`M${R(x0 + w * .03)} ${R(y0 + h * .5)}Q${R(x0 + w * .5)} ${R(y0 + h * (at - .06))} ${R(x0 + w * .76)} ${R(y0 + h * (at - .08))}`, { stroke: col, sw: 1.5, sop: .9, clip }); S.path(`M${R(x0 + w * .06)} ${R(y0 + h * .54)}Q${R(x0 + w * .5)} ${R(y0 + h * at)} ${R(x0 + w * .74)} ${R(y0 + h * (at - .02))}`, { stroke: '#ffffff', sw: 1, sop: .6, clip }); },
  marble: (col, seed) => ({ S, clip, x0, w, y0, h }) => { const rnd = seeded(seed); for (let i = 0; i < 26; i++) { const x = x0 + w * (.08 + .84 * rnd()), y = y0 + h * (.08 + .84 * rnd()), a = 4 + rnd() * 9; S.path(`M${R(x - a)} ${R(y)}C${R(x - a / 2)} ${R(y - a)} ${R(x)} ${R(y + a * .7)} ${R(x + a)} ${R(y - a * .3)}`, { stroke: col, sw: 1.4 + rnd() * 3, sop: .75, clip }); } },
  photo: (n, at = .76, col) => ({ S, k, clip, x0, w, y0, h }) => { for (let i = 0; i < n; i++) { const x = x0 + w * (.16 + .62 * i / (n - 1)), y = y0 + h * (at - .05 * Math.sin(i * 2.1)), c = col || k.glow; S.circle(x, y, h * .09, { fill: S.rad([[0, c, .9], [1, c, 0]]), clip }); S.circle(x, y, h * .035, { fill: '#f2ffff', clip }); } },
};
const marks = (...list) => o => list.forEach(f => f && f(o));
// Gill cover, and the line of the mouth.
function gill(S, k, b, x, height = .72) {
  const y = (b.y0 + b.y1) / 2, h = b.h * height / 2;
  S.path(`M${R(x + 5)} ${R(y - h)}Q${R(x - 13)} ${R(y)} ${R(x + 2)} ${R(y + h)}`, { stroke: dark(k.back, .35), sw: 1.8, sop: .8, clip: b.clip });
  S.path(`M${R(x + 1.5)} ${R(y - h)}Q${R(x - 16)} ${R(y)} ${R(x - 1.5)} ${R(y + h)}`, { stroke: '#ffffff', sw: 1.6, sop: .45, clip: b.clip });
}
function mouth(S, k, x, y, len, droop = 3, pout) {
  S.path(`M${R(x)} ${R(y)}Q${R(x - len * .5)} ${R(y + droop * 1.4)} ${R(x - len)} ${R(y + droop)}`, { stroke: dark(k.back, .6), sw: 1.8 });
  if (pout) { S.path(smooth([[x - 4, y - 4], [x + 4, y - 3], [x + 2, y], [x - 5, y - .5]]), { fill: k.lip || lite(k.side, .35), stroke: k.line, sw: 1 }); S.path(smooth([[x - 5, y + .5], [x + 2, y + 1], [x + 3, y + 4], [x - 4, y + 5]]), { fill: k.lip || lite(k.side, .35), stroke: k.line, sw: 1 }); }
}

// ---- The bony-fish rig. Most rigs below are settings of it. ----
// L, H: half length and height. hx: where the body is deepest. ped: half height at the tail stalk.
function bony(S, k, o) {
  const { L = 90, H = 34, hx = .2, ped = 8, nose = 'point', sn = 2, tail = 'fork', tl = 1, dorsal = 'soft', dh = 1, anal = true, pelvic = true, mark, scale = 8, wet, lip = 0 } = o;
  const snout = {
    point: [[L, sn], [L * .8, -H * .36]], round: [[L, sn + 1], [L * .93, -H * .42], [L * .76, -H * .68]], blunt: [[L, sn + 2], [L * .95, -H * .55], [L * .74, -H * .88]],
    long: [[L * 1.12, sn, 1], [L * .84, -H * .2], [L * .66, -H * .48]], beak: [[L * 1.02, sn, 1], [L * .8, -H * .5]], bill: [[L * .9, sn], [L * .72, -H * .55]], under: [[L * 1.06, -H * .12], [L * .84, -H * .5]],
  }[nose];
  const chin = {
    point: [[L * .82, H * .38 + sn]], round: [[L * .93, H * .34], [L * .72, H * .66]], blunt: [[L * .93, H * .45], [L * .68, H * .82]],
    long: [[L * .82, H * .28], [L * .62, H * .5]], beak: [[L * .8, H * .5]], bill: [[L * .72, H * .5]], under: [[L * .9, H * .16], [L * .74, H * .48]],
  }[nose];
  const pts = [...snout, [L * hx + L * .2, -H * .94], [L * hx - L * .18, -H], [-L * .42, -H * .66], [-L * .76, -ped], [-L * .95, -ped * 1.05],
    [-L * .95, ped * 1.05], [-L * .76, ped * 1.05], [-L * .38, H * .66], [L * hx - L * .12, H], [L * hx + L * .25, H * .9], ...chin];
  const edge = sample(pts), top = x => Math.min(...edge.filter(p => Math.abs(p[0] - x) < L * .06).map(p => p[1])), bot = x => Math.max(...edge.filter(p => Math.abs(p[0] - x) < L * .06).map(p => p[1]));
  const up = x => [x, top(x) + 5], dn = x => [x, bot(x) - 5], D = H * dh, T = tl * Math.max(H, L * .3);
  // tail
  const a = [-L * .88, -ped * .9], b = [-L * .88, ped * .9], e = -L * .95;
  const TAILS = {
    fork: [[[e - T * .45, -T * .66], [e - T * .86, -T * .95, 1], [e - T * .34, 0, 1], [e - T * .86, T * .95, 1], [e - T * .45, T * .66]], 0],
    crescent: [[[e - T * .22, -T * .75], [e - T * .72, -T * 1.3, 1], [e - T * .34, -T * .45], [e - T * .2, 0], [e - T * .34, T * .45], [e - T * .72, T * 1.3, 1], [e - T * .22, T * .75]], 1],
    fan: [[[e - T * .42, -T * .7], [e - T * .82, -T * .56], [e - T * .9, 0], [e - T * .82, T * .56], [e - T * .42, T * .7]], 2.4],
    square: [[[e - T * .7, -T * .68, 1], [e - T * .62, 0], [e - T * .7, T * .68, 1]], 1.4],
    flow: [[[e - T * .3, -T * .9], [e - T * 1.1, -T * 1.15], [e - T * 1.45, -T * .5], [e - T * .95, 0], [e - T * 1.5, T * .6], [e - T * 1.05, T * 1.25], [e - T * .35, T * .85]], 3.4],
    point: [[[e - T * .5, -ped * 1.2], [e - T * 1.3, 0, 1], [e - T * .5, ped * 1.2]], 1],
    whip: [[[e - T * .7, -ped * .6], [e - T * 1.5, T * .1], [e - T * 2.1, T * .55, 1], [e - T * .9, ped * 1.3]], 1],
    veil: [[[e - T * .6, -T * 1.2], [e - T * 1.7, -T * .75], [e - T * 1.3, -T * .15], [e - T * 1.9, T * .55], [e - T * 1.2, T * .6], [e - T * 1.35, T * 1.4], [e - T * .4, T * .8]], 3],
  };
  if (TAILS[tail]) fin(S, k, a, TAILS[tail][0], b, { rays: 13, scallop: TAILS[tail][1], tip: o.tailTip });
  // back fins
  const DORSAL = {
    soft: () => fin(S, k, up(L * .22), [[L * .02, -H - D * .42], [-L * .24, -H - D * .28]], up(-L * .42)),
    tri: () => fin(S, k, up(L * .18), [[-L * .04, -H - D * .5, 1], [-L * .12, -H * .9 - D * .2]], up(-L * .24), { rays: 7, scallop: 1 }),
    spiny: () => { fin(S, k, up(L * .36), [0, 1, 2, 3, 4].flatMap(i => [[L * (.27 - i * .13), -H - D * (.56 - Math.abs(i - 1.5) * .07), 1], [L * (.2 - i * .13), -H - D * (.25 - i * .03), 1]]), up(-L * .4), { rays: 0, sharp: true }); for (let i = 0; i < 5; i++) spine(S, [[L * (.27 - i * .13), -H * .72], [L * (.27 - i * .13), -H - D * (.54 - Math.abs(i - 1.5) * .07)]], dark(k.fin, .55), 1.3); fin(S, k, up(-L * .3), [[-L * .46, -H - D * .22], [-L * .6, -H * .62 - D * .14]], up(-L * .64), { rays: 5 }); },
    long: () => fin(S, k, up(L * .45), [[L * .2, -H - D * .3], [-L * .15, -H - D * .32], [-L * .5, -H * .7 - D * .26], [-L * .72, -ped - D * .18]], up(-L * .72), { rays: 17 }),
    sail: () => fin(S, k, up(L * .55), [[L * .46, -H - D * .9], [L * .2, -H - D * 1.35], [-L * .12, -H - D * 1.2], [-L * .46, -H - D * .75], [-L * .62, -H * .6 - D * .2]], up(-L * .66), { rays: 16, scallop: 2.6 }),
    marlin: () => fin(S, k, up(L * .52), [[L * .4, -H - D * 1.05, 1], [L * .2, -H - D * .48], [-L * .1, -H - D * .24], [-L * .5, -H * .7 - D * .1]], up(-L * .6), { rays: 15, scallop: 1 }),
    sweep: () => fin(S, k, up(L * .28), [[-L * .15, -H - D * .55], [-L * .72, -H - D * .72, 1], [-L * .48, -H * .9 - D * .12]], up(-L * .58), { rays: 9, scallop: 1.4 }),
    filament: () => { fin(S, k, up(L * .24), [[L * .02, -H - D * .62], [-L * .35, -H - D * .5]], up(-L * .5)); limb(S, k, [[L * .04, -H - D * .52], [-L * .32, -H - D * 1.02], [-L * .9, -H - D * .9], [-L * 1.35, -H * .72 - D * .42]], [4.4, 3, 1.8, .8], { fill: k.belly, line: 1 }); },
    lobe: () => fin(S, k, up(L * .12), [[-L * .02, -H - D * .5], [-L * .22, -H - D * .52], [-L * .3, -H - D * .18]], up(-L * .18), { rays: 7 }),
    none: () => {},
  };
  DORSAL[dorsal]();
  if (o.second) fin(S, k, up(-L * .42), [[-L * .56, -H * .6 - D * .38], [-L * .68, -ped - D * .2]], up(-L * .68), { rays: 5 });
  if (o.adipose) fin(S, k, up(-L * .5), [[-L * .62, -H * .45 - 9, 1], [-L * .68, -ped - 6]], up(-L * .62), { rays: 0, scallop: 0 });
  if (o.finlets) for (let i = 0; i < o.finlets; i++) { const x = -L * (.46 + i * .08); for (const s of [-1, 1]) { const y = s < 0 ? top(x) : bot(x); S.path(`M${R(x + 4)} ${R(y - s * 3)}Q${R(x - 2)} ${R(y + s * 8)} ${R(x - 6)} ${R(y + s * 7)}Q${R(x - 3)} ${R(y + s * 2)} ${R(x - 4)} ${R(y - s * 3)}Z`, { fill: o.finletCol || k.fin, stroke: k.line, sw: 1 }); } }
  // under fins
  const AH = D * (o.ah ?? 1);
  if (anal) {
    if (dorsal === 'sweep') fin(S, k, dn(L * .16), [[-L * .2, H + AH * .55], [-L * .72, H + AH * .72, 1], [-L * .46, H * .9 + AH * .12]], dn(-L * .56), { rays: 9, scallop: 1.4 });
    else if (anal === 'long') fin(S, k, dn(L * .1), [[-L * .15, H + AH * .34], [-L * .5, H * .7 + AH * .28], [-L * .74, ped + AH * .16]], dn(-L * .74), { rays: 14 });
    else fin(S, k, dn(-L * .24), [[-L * .42, H + AH * .34], [-L * .6, H * .62 + AH * .24]], dn(-L * .6), { rays: 6 });
  }
  if (pelvic === 'long') limb(S, k, [[L * .28, bot(L * .28) - 6], [L * .12, H + D * .45], [-L * .28, H + D * .78]], [4.5, 2.6, .8], { fill: k.fin, line: 1 });
  else if (pelvic) fin(S, k, dn(L * .24), [[L * .1, H + D * .34], [-L * .04, H + D * .3]], dn(L * .06), { rays: 5, scallop: 1.4 });
  if (o.under) o.under({ S, k, L, H, top, bot });
  const body = bodyOf(S, pts, k, { mark, scale, wet });
  // head
  const gx = L * (o.gx ?? (nose === 'long' ? .5 : .46));
  if (o.gill !== false) gill(S, k, body, gx, o.gh ?? .74);
  const ex = L * (o.ex ?? (nose === 'long' ? .72 : .7)), er = o.er ?? Math.max(4.4, Math.min(9, H * .2)), ey = o.ey ?? -H * .2;
  if (o.mouth !== false) mouth(S, k, pts[0][0] - 1, pts[0][1] + 2 + lip, L * (o.ml ?? .16), o.droop ?? 3, o.pout);
  eye(S, k, ex, ey, er);
  // side fin
  const px = gx - 8, py = H * (o.py ?? .22), ps = o.ps ?? 1;
  if (o.pect !== false) fin(S, k, [px, py - 5], [[px - L * .17 * ps, py - 2 - H * .06], [px - L * .24 * ps, py + H * .3 * ps], [px - L * .09 * ps, py + H * .26 * ps]], [px - 3, py + 7], { rays: 7, scallop: 1.6, op: .84 });
  return { body, top, bot, ex, ey, er, L, H, nx: pts[0][0], ny: pts[0][1] };
}

// ---- Sharks and whales share a swept, wet body ----
function shark(S, k, o = {}) {
  const { L = 100, H = 28, snout = 'point', upper = 1.55, lower = .9, dh = 1.25, mark, gills = 5, pl = 1 } = o;
  const head = {
    point: [[L, 0], [L * .84, -H * .42]], blunt: [[L, 3], [L * .93, -H * .52], [L * .72, -H * .82]], flat: [[L, -2], [L * .96, -H * .45], [L * .72, -H * .7]],
    goblin: [[L * 1.34, -H * .66, 1], [L * .9, -H * .5]], hammer: [[L * .98, -3], [L * .84, -H * .48]],
  }[snout];
  const jaw = { point: [[L * .86, H * .36], [L * .62, H * .62]], blunt: [[L * .94, H * .52], [L * .66, H * .84]], flat: [[L * .98, H * .42], [L * .68, H * .74]], goblin: [[L * .96, -H * .04], [L * .76, H * .5]], hammer: [[L * .9, H * .32], [L * .64, H * .58]] }[snout];
  const pts = [...head, [L * .4, -H * .96], [0, -H], [-L * .44, -H * .66], [-L * .76, -H * .24], [-L * .96, -H * .2], [-L * .96, H * .16], [-L * .72, H * .22], [-L * .36, H * .62], [L * .06, H * .9], [L * .4, H * .86], ...jaw];
  const T = H * upper;
  fin(S, k, [-L * .9, -H * .18], [[-L * 1.08, -T * .72], [-L * 1.2 - T * .42, -T * 1.25, 1], [-L * 1.13, -T * .42], [-L * 1.08, 0, 1], [-L * 1.14 - H * lower * .3, H * lower * 1.2, 1], [-L * 1.02, H * lower * .5]], [-L * .9, H * .16], { rays: 9, scallop: 0, op: .97 });
  fin(S, k, [L * .24, -H * .86], [[L * .06, -H - H * dh * .72], [-L * .14, -H - H * dh, 1], [-L * .1, -H - H * dh * .45], [-L * .18, -H * .95]], [-L * .14, -H * .8], { rays: 6, scallop: 0, op: .97 });
  fin(S, k, [-L * .5, -H * .5], [[-L * .62, -H * .95, 1], [-L * .64, -H * .42]], [-L * .63, -H * .3], { rays: 3, scallop: 0 });
  fin(S, k, [-L * .44, H * .46], [[-L * .6, H * 1.02, 1], [-L * .6, H * .46]], [-L * .6, H * .28], { rays: 3, scallop: 0 });
  const b = bodyOf(S, pts, k, { mark, wet: true, scale: 0 });
  for (let i = 0; i < gills; i++) { const x = L * .42 - i * 6.5; S.path(`M${R(x + 2)} ${R(-H * .32)}Q${R(x - 5)} ${R(H * .08)} ${R(x)} ${R(H * .48)}`, { stroke: dark(k.back, .45), sw: 1.7, sop: .85 }); }
  fin(S, k, [L * .3, H * .5], [[L * .1, H * (.7 + .5 * pl)], [-L * .06, H * (.8 + 1.05 * pl), 1], [L * .06, H * (.72 + .45 * pl)]], [L * .12, H * .62], { rays: 6, scallop: 0, op: .97 });
  return { b, pts, L, H };
}
// The mouth of a toothed shark, then its eye.
function sharkFace(S, k, L, H, { jaw = true, ex = .76, ey = -.16, er = 5.2 } = {}) {
  if (jaw) {
    S.path(`M${R(L * .95)} ${R(H * .2)}Q${R(L * .74)} ${R(H * .34)} ${R(L * .6)} ${R(H * .54)}`, { stroke: dark(k.back, .65), sw: 2.4 });
    fangs(S, L * .91, H * .24, L * .66, H * .47, 7, H * .17, 1);
  }
  eye(S, k, L * ex, H * ey, er);
}
// Ridged, horizontal flukes and pleats for whales
function whale(S, k, o) {
  const { L = 104, H = 32, head = 'round', mark, fl = 1, dorsal = 1, pleats } = o;
  const top = { round: [[L, 8], [L * .9, -H * .42], [L * .6, -H * .72]], square: [[L * 1.02, H * .05, 1], [L * .99, -H * .8], [L * .8, -H], [L * .44, -H * .98]], melon: [[L * .94, 7], [L, -H * .16], [L * .9, -H * .72], [L * .66, -H * .86]] }[head];
  const bot = { round: [[L * .8, H * .6], [L * .4, H * .92]], square: [[L * .9, H * .34], [L * .62, H * .46], [L * .4, H * .82]], melon: [[L * .9, H * .28], [L * .66, H * .7], [L * .34, H * .94]] }[head];
  const pts = [...top, [L * .14, -H], [-L * .34, -H * .76], [-L * .7, -H * .3], [-L * .96, -H * .12], [-L * .96, H * .12], [-L * .66, H * .26], [-L * .22, H * .74], [L * .1, H * .96], ...bot];
  fin(S, k, [-L * .91, -H * .1], [[-L * 1.04, -H * .24], [-L * 1.24, -H * .86], [-L * 1.3, -H * .8, 1], [-L * 1.16, -H * .1], [-L * 1.11, 0, 1], [-L * 1.2, H * .34], [-L * 1.3, H * .7, 1], [-L * 1.1, H * .5]], [-L * .91, H * .1], { rays: 6, scallop: 1.4, op: .98 });
  if (dorsal) fin(S, k, [-L * .2, -H * .82], [[-L * .34, -H * .8 - H * .5 * dorsal], [-L * .46, -H * .72 - H * .46 * dorsal, 1], [-L * .42, -H * .7]], [-L * .46, -H * .55], { rays: 4, scallop: 0, op: .97 });
  const b = bodyOf(S, pts, k, { mark, wet: true, scale: 0 });
  if (pleats) for (let i = 0; i < pleats; i++) S.path(`M${R(L * .94)} ${R(H * (.3 + i * .09))}Q${R(L * .4)} ${R(H * (.6 + i * .12))} ${R(-L * .2)} ${R(H * (.34 + i * .1))}`, { stroke: dark(k.side, .4), sw: 1.3, sop: .7, clip: b.clip });
  return { b, L, H, flipper: () => fin(S, k, [L * .34, H * .42], [[L * .14, H * (.66 + .3 * fl)], [-L * .14 * fl, H * (.6 + .86 * fl)], [-L * .12 * fl, H * (.86 + .86 * fl)], [L * .1, H * (.9 + .34 * fl)]], [L * .2, H * .66], { rays: 5, scallop: 1.6 * fl, op: .98 }) };
}

// ---- Serpents and eels ----
function serpentine(S, k, path, widths, mark, { wet = true } = {}) {
  const r = ribbon(path, widths, 40), b = bodyOf(S, r.pts, k, { mark, wet, scale: 0 });
  return { r, b };
}
// Small flame-like fins along a spine, each rooted inside the body.
function crest(S, k, r, widths, from, to, n, h, side = -1, col) {
  for (let i = 0; i < n; i++) {
    const t = from + (to - from) * i / n, t2 = from + (to - from) * (i + 1.1) / n, mid = (t + t2) / 2;
    const at = u => { const p = along(r.line, u), f = u * (widths.length - 1), j = Math.min(widths.length - 2, Math.floor(f)), w = (widths[j] + (widths[j + 1] - widths[j]) * (f - j)) / 2; return { p, w, n: [p.ty * -side, p.tx * side] }; };
    const a = at(t), c = at(t2), m = at(mid);
    const P = (q, d) => [q.p.x + q.n[0] * d, q.p.y + q.n[1] * d];
    fin(S, k, P(a, a.w * .6), [P(m, m.w + h)], P(c, c.w * .6), { rays: 3, scallop: 0, col });
  }
}

// ---- Soft-bodied and shelled animals ----
function starShape(cx, cy, R1, R2) { return Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? R2 : R1; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; }); }
function spiralShell(S, k, cx, cy, r, stripes, chambers) {
  const rim = Array.from({ length: 20 }, (_, i) => { const a = i / 20 * Math.PI * 2, m = r * (1 + .09 * Math.cos(a - .6)); return [cx + Math.cos(a) * m, cy + Math.sin(a) * m * .94]; });
  const b = bodyOf(S, rim, k, { scale: 0, mark: stripes });
  const coil = Array.from({ length: 56 }, (_, i) => { const a = i / 56 * Math.PI * 4.4, m = r * .92 * Math.exp(-a * .19); return [cx - r * .08 + Math.cos(a + .5) * m, cy + r * .05 + Math.sin(a + .5) * m]; });
  S.path(smooth(coil, false), { stroke: dark(k.side, .5), sw: 2.4, sop: .85 });
  S.path(smooth(coil.map(p => [p[0] - 1.6, p[1] - 1.6]), false), { stroke: '#ffffff', sw: 1.2, sop: .55 });
  if (chambers) for (let i = 2; i < 30; i += 3) { const p = coil[i], a = i / 56 * Math.PI * 4.4 + .5, m = r * .92 * Math.exp(-(a - .5) * .19) * .42; S.path(`M${R(p[0])} ${R(p[1])}Q${R(p[0] + Math.cos(a + .5) * m * .7)} ${R(p[1] + Math.sin(a + .5) * m * .7)} ${R(p[0] + Math.cos(a) * m)} ${R(p[1] + Math.sin(a) * m)}`, { stroke: dark(k.side, .4), sw: 1.2, sop: .7, clip: b.clip }); }
}
function claw(S, k, x, y, s, dir) {
  const P = (dx, dy, c) => [x + dx * s * dir, y + dy * s, c];
  bodyOf(S, [P(-14, 8), P(-10, -10), P(6, -16), P(20, -12), P(34, -18, 1), P(24, -2), P(8, 0, 1), P(26, 3), P(33, 11, 1), P(14, 14), P(-2, 15)], k, { scale: 0, line: 1.8, mark: M.spots(8, 1.3 * s, dark(k.side, .3), 'claw') });
}

// ---- One drawing per species ----
const DRAW = {};
const add = (names, fn) => names.split(',').forEach(n => DRAW[n] = fn);
const B = o => (S, k) => bony(S, k, typeof o === 'function' ? o(k) : o);

// 1. Fusiform: trout and salmon
const trout = (spotN, band) => (S, k) => bony(S, k, { L: 92, H: 27, ped: 8, nose: 'round', tail: 'square', tl: 1.05, dorsal: 'tri', adipose: true, scale: 5.5,
  mark: marks(band && M.band(.52, k.acc, 11, 3, .75), M.back(dark(k.back, .1), .28, .55), M.spots(spotN, 2.2, dark(k.back, .55), 'trout' + spotN, { lo: .46, to: .7 }), M.lateral(lite(k.side, .7))) });
add('Rainbow Trout', trout(46, true)); add('Salmon', trout(22, false));
// Mackerel, tuna, wahoo and their slender kin
const tuna = extra => (S, k) => bony(S, k, { L: 94, H: 33, hx: .22, ped: 5, nose: 'point', tail: 'crescent', tl: 1.05, dorsal: 'tri', finlets: 6, finletCol: k.acc, second: true, scale: 5,
  mark: marks(M.back(dark(k.back, .1), .34, .7), M.lateral(lite(k.side, .75)), extra && extra(k)) });
add('Yellowfin Tuna', tuna(k => M.band(.47, k.acc, 5, 8, .9)));
add('Mackerel', (S, k) => bony(S, k, { L: 92, H: 23, ped: 4.5, tail: 'fork', tl: 1.15, dorsal: 'tri', second: true, finlets: 5, scale: 4.5,
  mark: marks(M.back(k.back, .42), ...[0, 1].map(() => null), M.bars([.2, .27, .34, .41, .48, .55, .62, .69], dark(k.back, .55), 3.2, 9, .0), ({ S, clip, x0, w, y0, h }) => { for (let i = 0; i < 13; i++) { const x = x0 + w * (.14 + i * .05); S.path(`M${R(x)} ${R(y0)}Q${R(x + 7)} ${R(y0 + h * .14)} ${R(x - 2)} ${R(y0 + h * .24)}Q${R(x + 5)} ${R(y0 + h * .34)} ${R(x + 1)} ${R(y0 + h * .44)}`, { stroke: dark(k.back, .55), sw: 2.6, clip }); } }, M.lateral(lite(k.side, .8))) }));
add('Sardine', (S, k) => bony(S, k, { L: 90, H: 20, ped: 5, nose: 'point', dorsal: 'tri', anal: true, scale: 6, mark: marks(M.back(k.back, .36), M.band(.4, k.acc, 4, 2), M.spots(8, 2, dark(k.back, .4), 'sard', { from: .2, to: .66, hi: .4, lo: .44 })) }));
add('Anchovy', (S, k) => bony(S, k, { L: 92, H: 17, ped: 4.5, nose: 'under', ml: .34, droop: 5, lip: 3, dorsal: 'tri', er: 6.6, mark: marks(M.back(k.back, .34), M.band(.48, lite(k.side, .8), 6, 0, .95)) }));
add('Herring', (S, k) => bony(S, k, { L: 90, H: 24, ped: 5, dorsal: 'tri', tl: 1.1, scale: 7, mark: marks(M.back(k.back, .34), M.band(.5, '#ffffff', 5, 2, .45), M.lateral(k.acc)) }));
add('Sprat', (S, k) => bony(S, k, { L: 82, H: 19, ped: 4.5, nose: 'under', lip: 2, dorsal: 'tri', er: 6.2, scale: 5.5, mark: marks(M.back(k.back, .3), M.band(.46, k.acc, 3, 2)) }));
add('Barracuda', (S, k) => bony(S, k, { L: 108, H: 18, ped: 6, nose: 'long', dorsal: 'tri', second: true, tail: 'fork', ml: .36, droop: 2, mouth: true, scale: 4.5,
  under: ({ S }) => fangs(S, 112, 4, 88, 8, 6, 5, -1), mark: marks(M.back(k.back, .3), M.bars([.24, .34, .44, .54, .64], dark(k.back, .45), 4, 6, .55), M.spots(6, 2.4, dark(k.back, .6), 'bar', { from: .1, to: .42, hi: .6, lo: .75 })) }));
add('Needlefish', (S, k) => { const f = bony(S, k, { L: 78, H: 11, ped: 3.5, nose: 'beak', dorsal: 'none', pelvic: false, anal: false, tail: 'fork', tl: .8, mouth: false, er: 4.6, gill: true, gx: .5, scale: 4, mark: marks(M.back(k.back, .34), M.band(.5, k.acc, 2.4, 0)),
    under: ({ S, k, top, bot }) => { fin(S, k, [-30, top(-30) + 3], [[-42, -24]], [-56, top(-56) + 3]); fin(S, k, [-30, bot(-30) - 3], [[-42, 23]], [-56, bot(-56) - 3]); } });
  for (const s of [-1, 1]) limb(S, k, [[74, 1 + s * 2], [110, 2 + s * 1.6], [148, 3 + s * .3]], [4.6, 3, 1], { line: 1, grad: false }); fangs(S, 86, 3, 126, 3, 9, 2.6, 1); });
add('Wahoo', (S, k) => bony(S, k, { L: 108, H: 19, ped: 4.5, nose: 'long', tail: 'crescent', dorsal: 'long', dh: .9, finlets: 6, ml: .3, scale: 4,
  mark: marks(M.back(k.back, .42), M.bars([.16, .23, .3, .37, .44, .51, .58, .65], k.acc, 4.4, 7, .85), M.lateral(lite(k.side, .7))) }));
add('Pike', (S, k) => bony(S, k, { L: 100, H: 21, ped: 8, nose: 'long', dorsal: 'none', second: true, dh: 1.5, anal: true, tail: 'fork', tl: .95, ml: .34, ex: .7, ey: -8,
  under: ({ S }) => fangs(S, 104, 5, 84, 8, 5, 4.5, -1), mark: marks(M.back(k.back, .34), M.spots(34, 3, k.acc, 'pike', { from: .06, to: .7, hi: .2, lo: .7, op: .8 })) }));
add('Arowana', (S, k) => bony(S, k, { L: 104, H: 23, ped: 9, nose: 'under', ml: .26, droop: 9, lip: 2, tail: 'fan', tl: .85, dorsal: 'none', anal: 'long', second: false, scale: 17, er: 7,
  under: ({ S, k, top }) => { fin(S, k, [-20, top(-20) + 4], [[-52, -36], [-86, -24]], [-90, -5], { rays: 10 }); barbel(S, k, [108, -4], [122, -6], [126, -16], 3); }, mark: marks(M.back(k.back, .26), M.lateral(k.acc)) }));
add('Tarpon', (S, k) => bony(S, k, { L: 98, H: 32, ped: 7, nose: 'under', ml: .26, droop: 12, lip: 1, dorsal: 'tri', tail: 'fork', tl: 1.1, er: 9, scale: 13,
  under: ({ S, k, top }) => limb(S, k, [[-10, top(-10) + 4], [-34, -38], [-66, -34]], [5, 2.5, .8], { fill: k.fin, line: 1 }), mark: marks(M.back(k.back, .28), M.lateral('#ffffff')) }));

// 2. Deep-bodied and reef fish
add('Blue Tang', (S, k) => bony(S, k, { L: 72, H: 46, hx: .1, ped: 8, nose: 'round', tail: 'square', tl: .72, dorsal: 'long', dh: .55, anal: 'long', ah: .55, scale: 5, ex: .66, ey: -12,
  tailTip: undefined, mark: ({ S, clip }) => { S.path('M58 -18C30 -44 -30 -38 -52 -10C-30 -20 -6 -22 4 -8C14 6 -8 14 -16 4C-22 -4 -10 -10 -4 -4C-20 -18 -44 4 -20 18C10 32 36 4 24 -14C36 -24 50 -20 58 -10Z', { fill: k.acc, clip }); S.path('M-72 -10Q-52 0 -72 10Z', { fill: '#ffd21e', clip }); } }));
add('Yellow Tang', (S, k) => bony(S, k, { L: 66, H: 50, hx: .02, ped: 7, nose: 'long', tail: 'square', tl: .66, dorsal: 'long', dh: .8, anal: 'long', ah: .7, ex: .56, gx: .34, ey: -16, pout: true, ml: .08, droop: 1, scale: 5,
  mark: marks(M.band(.5, lite(k.side, .45), 4, 2, .7), M.spots(1, 3, '#ffffff', 'y', { from: .08, to: .12, hi: .5, lo: .5 })) }));
add('Surgeonfish', (S, k) => { const f = bony(S, k, { L: 74, H: 41, ped: 7, nose: 'blunt', tail: 'crescent', tl: .7, dorsal: 'long', dh: .5, anal: 'long', ah: .5, ey: -13, pout: true, ml: .09, scale: 4.5,
    mark: marks(M.band(.46, k.acc, 12, 8, .9), M.back(k.fin, .14, .75)) });
  S.path('M-62 -1Q-52 -5 -42 0Q-52 3 -62 -1Z', { fill: '#fdf6c8', stroke: k.line, sw: 1 }); });
add('Angelfish', (S, k) => bony(S, k, { L: 54, H: 52, hx: .05, ped: 8, nose: 'long', tail: 'fan', tl: .62, dorsal: 'sweep', dh: 1.2, anal: true, ah: 1.2, pelvic: 'long', ex: .54, gx: .28, ey: -10, ml: .1, scale: 6,
  mark: marks(M.bars([.3, .56, .84], k.acc, 9, 3, .92), M.bars([.43, .7], k.acc, 2.6, 3, .55)) }));
add('Clownfish', (S, k) => bony(S, k, { L: 70, H: 36, ped: 11, nose: 'round', tail: 'fan', tl: .9, dorsal: 'long', dh: .55, anal: true, ah: .8, er: 8.6, ey: -10, pout: true, ml: .1, gill: false, scale: 6, ps: 1.3, tailTip: '#10141c',
  mark: M.clown([.14, .46, .76], 12) }));
add('Damselfish', B(k => ({ L: 62, H: 40, ped: 8, nose: 'round', tail: 'fork', tl: .72, dorsal: 'long', dh: .5, anal: true, ey: -10, ml: .12, pout: true, scale: 9,
  mark: marks(M.bars([.3, .48, .66], k.acc, 7, 5, .8), M.spots(10, 1.8, '#dff1ff', 'dam')) })));
add('Triggerfish', (S, k) => bony(S, k, { L: 74, H: 45, hx: -.02, ped: 7, nose: 'long', tail: 'square', tl: .68, dorsal: 'none', anal: false, pelvic: false, ex: .36, ey: -22, gx: .12, gh: .5, pout: true, ml: .08, scale: 9,
  under: ({ S, k, top, bot }) => { fin(S, k, [22, top(22) + 4], [[14, -68, 1], [2, -52]], [-4, top(-4) + 4], { rays: 4, scallop: 1 }); fin(S, k, [-10, top(-10) + 5], [[-32, -62], [-54, -34]], [-52, top(-52) + 4]); fin(S, k, [-10, bot(-10) - 5], [[-32, 62], [-54, 34]], [-52, bot(-52) - 4]); },
  mark: marks(M.spots(14, 4.6, '#eef8ff', 'trig', { from: .06, to: .6, hi: .56, lo: .84 }), M.bars([.77, .83], k.acc, 3.6, -7), M.back(dark(k.back, .1), .32, .6), M.spots(9, 1.6, k.acc, 'trig2', { hi: .2, lo: .45 })) }));
add('Moorish Idol', (S, k) => bony(S, k, { L: 56, H: 52, ped: 7, nose: 'long', tail: 'square', tl: .6, dorsal: 'filament', dh: 1.05, anal: true, ah: 1, pelvic: true, ex: .52, gx: .26, ey: -16, pout: true, ml: .08, scale: 5,
  mark: marks(M.bars([.4], k.acc, 24, 6, 1), M.bars([.77], k.acc, 9, 4, 1), M.bars([.08], k.acc, 16, 3, 1), M.patches([[.9, .46, .07, .1]], ['#f07a18'])) }));
add('Parrotfish', (S, k) => bony(S, k, { L: 90, H: 36, ped: 11, nose: 'blunt', tail: 'crescent', tl: .7, dorsal: 'long', dh: .48, anal: true, ml: .14, scale: 15, ey: -10,
  mark: marks(M.back(k.fin, .2, .55), M.waves(k.acc, 2, 3, .6)) })) ;
add('Mandarinfish', (S, k) => bony(S, k, { L: 72, H: 30, ped: 8, nose: 'round', tail: 'fan', tl: 1.2, dorsal: 'sail', dh: .9, second: true, anal: true, ah: 1.1, ps: 1.45, er: 8, ey: -14, scale: 0,
  mark: marks(M.waves(k.acc, 4, 5.4, .95), M.waves(lite(k.back, .1), 3, 1.8, .8), M.spots(12, 2.6, k.acc, 'mand', { hi: .5, lo: .85 })), tailTip: k.acc }));
add('Ocean Sunfish', (S, k) => { fin(S, k, [6, -46], [[-12, -88], [-30, -112, 1], [-34, -76]], [-42, -38], { rays: 10, scallop: 1, op: .95 }); fin(S, k, [6, 46], [[-12, 88], [-30, 112, 1], [-34, 76]], [-42, 38], { rays: 10, scallop: 1, op: .95 });
  const b = bodyOf(S, [[70, 4], [62, -26], [32, -52], [-6, -55], [-40, -46], [-56, -30], [-50, -12], [-62, 2], [-50, 16], [-58, 32], [-40, 48], [-4, 56], [34, 50], [62, 30]], k, { scale: 0, wet: true,
    mark: marks(M.spots(30, 3.4, lite(k.belly, .2), 'mola', { from: .06, to: .82, hi: .12, lo: .88, op: .5 }), M.marble(dark(k.side, .14), 'molam')) });
  gill(S, k, b, 20, .26); mouth(S, k, 69, 4, 9, 1, true); eye(S, k, 46, -12, 7.5); fin(S, k, [18, 2], [[2, -8], [-8, 8], [4, 16]], [16, 12], { rays: 6 }); });
add('Opah', (S, k) => bony(S, k, { L: 74, H: 56, hx: .08, ped: 7, nose: 'round', tail: 'crescent', tl: .72, dorsal: 'sweep', dh: .82, anal: 'long', ah: .3, pelvic: 'long', er: 10, ey: -18, ps: 1.3, scale: 0, pout: true,
  mark: marks(M.back(dark(k.back, .05), .3, .5), M.spots(34, 3.8, '#fff6f8', 'opah', { from: .08, to: .7, hi: .14, lo: .86 })) }));
add('Sea Bream', (S, k) => bony(S, k, { L: 80, H: 40, ped: 8, nose: 'blunt', dorsal: 'spiny', dh: .6, tail: 'fork', tl: .82, scale: 9, ey: -12,
  mark: marks(M.back(k.back, .24, .5), M.bars([.3, .45, .6], dark(k.side, .2), 8, 6, .28), ({ S, clip }) => S.path('M50 -30Q62 -24 74 -20', { stroke: k.acc, sw: 7, clip }), M.lateral(k.acc, .42)) }));
add('Porcupinefish', (S, k) => bony(S, k, { L: 72, H: 46, hx: 0, ped: 9, nose: 'blunt', tail: 'fan', tl: .62, dorsal: 'none', pelvic: false, anal: false, er: 11, ey: -16, ex: .66, gx: .34, gh: .4, ml: .12, scale: 0,
  under: ({ S, k, top, bot }) => { fin(S, k, [-34, top(-34) + 5], [[-48, -54], [-58, -36]], [-54, -18]); fin(S, k, [-34, bot(-34) - 5], [[-48, 54], [-58, 36]], [-54, 18]);
    for (let i = 0; i < 9; i++) { const x = 44 - i * 12; for (const [y, s] of [[top(x), -1], [bot(x), 1]]) S.path(`M${R(x - 3)} ${R(y - s * 3)}L${R(x - 7)} ${R(y + s * 11)}L${R(x + 4)} ${R(y - s * 3)}Z`, { fill: lite(k.side, .2), stroke: k.line, sw: 1.2 }); } },
  mark: marks(M.belly(k.belly, .62), M.spots(16, 4, k.acc, 'porc', { hi: .1, lo: .55 }), ({ S, clip }) => { for (let i = 0; i < 18; i++) { const x = 34 - (i % 6) * 17 - (i > 5 ? 8 : 0), y = -22 + Math.floor(i / 6) * 19; S.path(`M${x} ${y}L${x - 9} ${y - 3}`, { stroke: k.line, sw: 1.6, clip }); } }) }));
add('Pufferfish', (S, k) => { const balls = Array.from({ length: 26 }, (_, i) => { const a = i / 26 * Math.PI * 2; return [Math.cos(a) * 58, Math.sin(a) * 50]; });
  fin(S, k, [-48, -14], [[-78, -26], [-84, 0], [-78, 26]], [-48, 14]); fin(S, k, [-26, -40], [[-40, -66], [-52, -50]], [-48, -28]); fin(S, k, [-26, 40], [[-40, 66], [-52, 50]], [-48, 28]);
  balls.forEach(([x, y], i) => { const a = i / 26 * Math.PI * 2; if (x < 44) S.path(`M${R(x - Math.sin(a) * 4)} ${R(y + Math.cos(a) * 4)}L${R(x * 1.17)} ${R(y * 1.19)}L${R(x + Math.sin(a) * 4)} ${R(y - Math.cos(a) * 4)}Z`, { fill: k.side, stroke: k.line, sw: 1.2 }); });
  bodyOf(S, balls, k, { scale: 0, mark: marks(M.belly(k.belly, .6), M.spots(30, 3, dark(k.back, .35), 'puff', { from: .08, to: .85, hi: .1, lo: .52 })) });
  mouth(S, k, 58, 6, 11, 2, true); eye(S, k, 30, -16, 12); fin(S, k, [6, 4], [[-14, -6], [-22, 12], [-8, 22]], [6, 18]); });
add('Boxfish', (S, k) => { fin(S, k, [-56, -8], [[-86, -28], [-92, 0], [-86, 24]], [-56, 8]); fin(S, k, [-22, -36], [[-30, -58], [-46, -46]], [-44, -30]); fin(S, k, [-20, 32], [[-30, 52], [-46, 40]], [-44, 26]);
  const b = bodyOf(S, [[72, 14], [62, 6], [50, -8], [44, -36, 1], [6, -40], [-34, -36], [-60, -10], [-60, 10], [-42, 32], [0, 38], [46, 34, 1], [64, 24]], k, { scale: 0,
    mark: marks(({ S, clip }) => { for (let r = 0; r < 4; r++) for (let c = 0; c < 8; c++) { const x = -48 + c * 14 + (r % 2) * 7, y = -28 + r * 18; S.path(smooth(starShape(x, y, 8, 7)), { stroke: dark(k.side, .35), sw: 1, sop: .55, clip }); S.circle(x, y, 3.4, { fill: k.acc, clip }); } }, M.belly(k.belly, .76, .7)) });
  gill(S, k, b, 30, .4); mouth(S, k, 72, 16, 8, 1, true); eye(S, k, 42, -14, 9.5); fin(S, k, [24, 4], [[6, -4], [0, 12], [10, 18]], [22, 14]); });
add('Perch', B(k => ({ L: 80, H: 35, ped: 9, nose: 'point', dorsal: 'spiny', tail: 'fork', tl: .8, scale: 7, mark: marks(M.back(k.back, .24, .6), M.bars([.22, .35, .48, .61, .74], k.acc, 8, -4, .72)) })));
add('Tilapia', B(k => ({ L: 78, H: 39, ped: 11, nose: 'round', dorsal: 'spiny', dh: .7, tail: 'fan', tl: .76, scale: 9, pout: true, mark: marks(M.bars([.24, .38, .52, .66], k.acc, 6, 4, .55), M.belly(k.belly, .76, .7)) })));
add('Goby', (S, k) => bony(S, k, { L: 80, H: 22, ped: 8, nose: 'blunt', tail: 'fan', tl: 1, dorsal: 'tri', second: true, anal: 'long', ah: .8, er: 8.6, ey: -13, ex: .7, ps: 1.4, scale: 6,
  mark: marks(M.spots(16, 4, k.acc, 'goby', { hi: .12, lo: .6, op: .7 }), M.spots(20, 1.6, '#f4f0e0', 'goby2', { hi: .3, lo: .7 })) }));
add('Wrasse', (S, k) => bony(S, k, { L: 90, H: 30, ped: 10, nose: 'long', tail: 'fan', tl: .85, dorsal: 'long', dh: .55, anal: 'long', ah: .4, pout: true, ml: .11, droop: 1, scale: 8, tailTip: k.acc,
  mark: marks(M.back(dark(k.back, .05), .3, .55), M.band(.48, k.acc, 7, 2), M.waves(lite(k.side, .4), 3, 1.4, .7), ({ S, clip }) => { for (const d of ['M84 -4Q60 -16 44 -6', 'M80 6Q62 0 46 10']) S.path(d, { stroke: k.fin, sw: 3, clip }); }) }));
add('Cod', (S, k) => { bony(S, k, { L: 96, H: 28, hx: .35, ped: 6, nose: 'round', tail: 'square', tl: .85, dorsal: 'none', anal: false, pelvic: true, ml: .24, scale: 4.5,
    under: ({ S, k, top, bot }) => { for (const [a, b, h] of [[40, 8, 24], [2, -30, 21], [-38, -68, 17]]) fin(S, k, [a, top(a) + 4], [[(a + b) / 2 + 4, top((a + b) / 2) - h], [b, top(b) - h * .55]], [b, top(b) + 4], { rays: 7 });
      for (const [a, b, h] of [[-4, -34, 18], [-40, -68, 15]]) fin(S, k, [a, bot(a) - 4], [[(a + b) / 2, bot((a + b) / 2) + h], [b, bot(b) + h * .5]], [b, bot(b) - 4], { rays: 6 }); },
    mark: marks(M.spots(42, 2.6, k.acc, 'cod', { from: .08, to: .72, hi: .08, lo: .6 }), ({ S, clip }) => S.path('M70 -10Q30 -14 -20 0Q-60 4 -92 0', { stroke: '#f6f1da', sw: 2.4, clip })) });
  barbel(S, k, [86, 12], [88, 22], [84, 29], 3); });
add('Haddock', (S, k) => { bony(S, k, { L: 94, H: 27, hx: .3, ped: 6, nose: 'point', tail: 'fork', tl: .9, dorsal: 'tri', dh: 1.2, second: true, ml: .18, scale: 4.5,
    mark: marks(M.back(k.back, .3, .6), ({ S, clip }) => S.path('M58 -12Q10 -12 -90 -1', { stroke: k.acc, sw: 4, clip }), M.patches([[.66, .4, .035, .11]], ['#15131c'])) });
  barbel(S, k, [84, 11], [86, 21], [82, 27], 3); });
add('Pollock', B(k => ({ L: 100, H: 24, ped: 5, nose: 'under', ml: .24, droop: 6, lip: 2, tail: 'fork', dorsal: 'tri', second: true, anal: 'long', ah: .6, scale: 4.5, mark: marks(M.back(k.back, .42), M.lateral(k.acc, .44), M.belly(k.belly, .72, .8)) })));
add('Sablefish', B(k => ({ L: 102, H: 22, ped: 6, nose: 'point', tail: 'fork', tl: .95, dorsal: 'spiny', dh: .65, anal: true, scale: 4, mark: marks(M.back(dark(k.back, .3), .4, .7), M.spots(22, 3.2, k.acc, 'sable', { hi: .18, lo: .5, op: .55 })) })));
add('Red Snapper', (S, k) => bony(S, k, { L: 86, H: 37, ped: 9, nose: 'point', sn: 8, tail: 'fork', tl: .8, dorsal: 'spiny', dh: .65, ml: .26, droop: 2, er: 8.4, ey: -12, scale: 9,
  under: ({ S }) => fangs(S, 80, 12, 68, 13, 2, 6, 1), mark: marks(M.back(k.back, .3, .6), M.band(.56, lite(k.side, .45), 3, 6, .6)) }));
add('Grouper', (S, k) => bony(S, k, { L: 92, H: 40, ped: 13, nose: 'under', sn: 6, ml: .36, droop: 13, lip: 4, pout: true, tail: 'fan', tl: .72, dorsal: 'spiny', dh: .5, anal: true, er: 7, ey: -16, scale: 4.5, ps: 1.2,
  mark: marks(M.spots(30, 6, k.acc, 'grp', { from: .06, to: .74, hi: .1, lo: .74, op: .72 }), M.spots(36, 2, dark(k.back, .5), 'grp2', { to: .9 })) }));
add('Giant Trevally', (S, k) => bony(S, k, { L: 88, H: 40, hx: .24, ped: 4.5, nose: 'blunt', sn: 8, tail: 'crescent', tl: 1, dorsal: 'sweep', dh: .48, anal: true, ah: .4, ml: .2, droop: 5, lip: 2, scale: 4, er: 7.6, ey: -10,
  mark: marks(M.back(k.back, .34, .6), ({ S, clip }) => { for (let i = 0; i < 8; i++) S.path(`M${-78 + i * 7} ${-1 + i * .2}L${-74 + i * 7} ${1}`, { stroke: k.line, sw: 3, clip }); }, M.spots(18, 1.4, k.line, 'gt', { hi: .15, lo: .5 }), M.lateral('#ffffff')) }));
DRAW['Piranha'] = (S, k) => { bony(S, k, { L: 68, H: 45, hx: .05, ped: 9, nose: 'under', sn: 8, ml: .32, droop: 7, lip: 5, tail: 'square', tl: .72, dorsal: 'tri', dh: .72, adipose: true, anal: 'long', ah: .5, er: 8, ey: -16, ex: .66, gx: .28, scale: 5,
  mark: marks(M.belly(k.acc, .6), M.back(k.back, .34, .55), M.spots(30, 1.6, '#eef4ff', 'pir', { from: .1, to: .7, hi: .15, lo: .55 })) }); fangs(S, 66, 3, 48, 13, 5, 7, 1); fangs(S, 60, 14, 46, 19, 4, 6, -1); };
add('Hatchetfish', (S, k) => bony(S, k, { L: 52, H: 46, hx: .3, ped: 4, nose: 'beak', sn: -8, tail: 'fork', tl: .6, dorsal: 'tri', dh: .5, anal: true, ah: .4, pelvic: false, er: 12, ey: -18, ex: .58, gx: .28, ml: .16, droop: 9, scale: 7, wet: false,
  mark: marks(M.back(k.back, .26, .7), M.bars([.44, .56, .68], '#ffffff', 2, 4, .45), M.photo(7, .84)) }));
add('Lanternfish', (S, k) => bony(S, k, { L: 80, H: 23, ped: 6, nose: 'blunt', tail: 'fork', dorsal: 'tri', adipose: true, er: 11, ex: .72, ey: -5, gx: .42, ml: .26, droop: 6, scale: 8,
  mark: marks(M.back(k.back, .34, .6), M.photo(9, .78), M.spots(5, 2.2, k.glow, 'lant', { from: .15, to: .5, hi: .5, lo: .6 })) }));

// 8. Goldfish, betta, koi and carp
add('Goldfish', (S, k) => bony(S, k, { L: 66, H: 38, hx: .05, ped: 11, nose: 'round', tail: 'veil', tl: .82, dorsal: 'lobe', dh: 1.25, anal: true, ah: 1.2, er: 10, ey: -12, pout: true, ml: .1, scale: 10, ps: 1.35,
  mark: marks(M.back(dark(k.back, .02), .3, .5), M.belly(k.belly, .72, .7)) }));
add('Betta', (S, k) => bony(S, k, { L: 58, H: 24, ped: 10, nose: 'point', sn: -4, tail: 'veil', tl: 1.55, dorsal: 'none', anal: false, pelvic: 'long', er: 6.4, ey: -8, scale: 6, ps: 1.3,
  under: ({ S, k, top, bot }) => { fin(S, k, [14, top(14) + 4], [[0, -58], [-42, -66], [-78, -44], [-58, -22]], [-44, top(-44) + 4], { rays: 14, scallop: 4 }); fin(S, k, [16, bot(16) - 4], [[-2, 58], [-40, 74], [-82, 56], [-62, 24]], [-48, bot(-48) - 4], { rays: 15, scallop: 4 }); },
  mark: marks(M.back(k.back, .42, .8), M.spots(14, 2, lite(k.fin, .4), 'betta')) }));
const carp = (name, extra) => (S, k) => { bony(S, k, { L: 90, H: 31, hx: .25, ped: 10, nose: 'round', tail: 'fork', tl: .9, dorsal: 'long', dh: .66, anal: true, pout: true, ml: .09, droop: 3, er: 7, scale: name === 'koi' ? 9 : 12, mark: extra(k) });
  barbel(S, k, [86, 8], [96, 16], [92, 27], 3.6); barbel(S, k, [80, 11], [84, 20], [76, 27], 3); };
add('Koi', carp('koi', k => marks(M.patches([[.8, .2, .12, .3], [.5, .14, .15, .34], [.24, .5, .1, .28]], [k.acc]), M.patches([[.38, .36, .06, .14], [.62, .46, .035, .08]], [k.spot]))));
add('Carp', carp('carp', k => marks(M.back(k.back, .28, .7), M.belly(k.belly, .68))));
add('Catfish', (S, k) => { bony(S, k, { L: 98, H: 24, hx: .4, ped: 8, nose: 'blunt', sn: 4, tail: 'fork', tl: .95, dorsal: 'tri', dh: .9, adipose: true, anal: 'long', ah: .7, er: 5, ey: -9, ex: .74, ml: .26, droop: 2, scale: 0, wet: true,
    mark: marks(M.back(k.back, .4, .75), M.belly(k.belly, .68), M.spots(10, 1.8, dark(k.back, .5), 'cat', { to: .7 })) });
  barbel(S, k, [92, 3], [118, -8], [104, -30], 4); barbel(S, k, [92, 8], [112, 24], [92, 34], 4); barbel(S, k, [84, 16], [88, 30], [74, 36], 3); barbel(S, k, [74, 18], [72, 30], [60, 33], 2.6); });
add('Sturgeon', (S, k) => { bony(S, k, { L: 106, H: 20, hx: .25, ped: 6, nose: 'long', sn: -2, tail: 'none', dorsal: 'none', anal: true, mouth: false, er: 4.2, ey: -5, ex: .76, ml: .1, scale: 0,
    under: ({ S, k, top }) => { fin(S, k, [-98, -5], [[-118, -20], [-150, -42, 1], [-126, -8], [-118, 6], [-124, 20, 1], [-108, 10]], [-96, 6], { rays: 9, scallop: 0 }); fin(S, k, [-44, top(-44) + 4], [[-64, -36, 1], [-72, -18]], [-70, top(-70) + 4]); },
    mark: marks(M.back(k.back, .4, .7), M.belly(k.belly, .66)) });
  for (const [y, s, n] of [[-17, 7, 10], [1, 5, 11]]) for (let i = 0; i < n; i++) { const x = 54 - i * 13.5, yy = y + (y < 0 ? Math.abs(i - 3) * (i > 3 ? 1.8 : .6) : i * .1); S.path(smooth([[x - s, yy, 1], [x, yy - s * .75, 1], [x + s, yy, 1], [x, yy + s * .45, 1]]), { fill: k.acc, stroke: k.line, sw: 1 }); }
  S.path('M86 9Q94 13 100 8', { stroke: k.line, sw: 2 });
  for (let i = 0; i < 4; i++) barbel(S, k, [102 - i * 5, 1], [104 - i * 5, 14], [100 - i * 5, 22], 2.2); });
add('Coelacanth', (S, k) => { const lobe = (x, y, dx, dy) => { limb(S, k, [[x, y], [x + dx * .55, y + dy * .6]], [15, 10]); fin(S, k, [x + dx * .5 + 6, y + dy * .55], [[x + dx + 4, y + dy], [x + dx - 8, y + dy * 1.14], [x + dx * .5 - 14, y + dy * .9]], [x + dx * .5 - 6, y + dy * .55], { rays: 7 }); };
  lobe(8, -26, -26, -34); lobe(-44, -20, -28, -30); lobe(-42, 22, -28, 30);
  bony(S, k, { L: 90, H: 33, hx: .2, ped: 14, nose: 'blunt', tail: 'none', dorsal: 'tri', dh: .7, anal: false, pelvic: false, pect: false, er: 8, ey: -10, ml: .24, droop: 3, scale: 11,
    under: ({ S, k }) => { fin(S, k, [-76, -14], [[-112, -38], [-128, -18]], [-112, -4], { rays: 9 }); fin(S, k, [-76, 14], [[-112, 38], [-128, 18]], [-112, 4], { rays: 9 }); fin(S, k, [-90, -7], [[-138, -10], [-146, 0], [-138, 10]], [-90, 7]); },
    mark: M.spots(34, 3.2, '#eaf4ff', 'coel', { from: .06, to: .8, hi: .12, lo: .85 }) });
  lobe(34, 16, -26, 34); });

// 3. Billfish
const billfish = (dorsal, dh, H, extra) => (S, k) => { bony(S, k, { L: 94, H, hx: .3, ped: 4, nose: 'bill', tail: 'crescent', tl: 1.15, dorsal, dh, anal: true, ah: .5, pelvic: false, ex: .6, gx: .38, ey: -7, mouth: false, scale: 4,
    mark: marks(M.back(dark(k.back, .1), .42, .7), extra(k), M.lateral(lite(k.side, .6))) });
  limb(S, k, [[78, -4], [118, -3], [165, -4]], [12, 5, 1], { fill: k.back, line: 1.4 });
  S.path('M86 3Q76 8 66 9', { stroke: dark(k.back, .6), sw: 1.8 });
  fin(S, k, [30, H * .36], [[2, H * .9], [-22, H + 30, 1], [8, H * .82]], [24, H * .6], { rays: 4, scallop: 0 }); };
add('Marlin', billfish('marlin', 1.25, 27, k => M.bars([.22, .32, .42, .52, .62], k.acc, 4, 5, .85)));
add('Sailfish', billfish('sail', 1.75, 22, k => marks(M.bars([.2, .28, .36, .44, .52, .6], k.acc, 2.4, 4, .75), M.spots(14, 1.6, k.acc, 'sail'))));
add('Swordfish', (S, k) => { bony(S, k, { L: 90, H: 27, hx: .34, ped: 4, nose: 'bill', tail: 'crescent', tl: 1.25, dorsal: 'none', anal: false, pelvic: false, er: 9.5, ex: .62, ey: -6, gx: .36, mouth: false, scale: 0, wet: true,
    under: ({ S, k, top, bot }) => { fin(S, k, [34, top(34) + 4], [[8, -58], [-14, -68, 1], [6, -42]], [4, top(4) + 4], { rays: 6, scallop: 0 }); fin(S, k, [-52, bot(-52) - 3], [[-68, 24, 1], [-64, 10]], [-66, bot(-66) - 3], { rays: 3, scallop: 0 }); },
    mark: marks(M.back(dark(k.back, .15), .46, .85), M.belly(k.belly, .64)) });
  limb(S, k, [[72, -3], [130, -1], [196, -2]], [13, 6, 1], { fill: k.back, line: 1.4 });
  S.path('M84 5Q72 12 60 11', { stroke: dark(k.back, .6), sw: 1.8 });
  fin(S, k, [24, 9], [[-6, 24], [-36, 44, 1], [-2, 26]], [18, 18], { rays: 4, scallop: 0 }); });
add('Mahi-Mahi', (S, k) => bony(S, k, { L: 96, H: 33, hx: .5, ped: 6, nose: 'blunt', sn: 16, tail: 'fork', tl: 1.15, dorsal: 'none', anal: 'long', ah: .4, ml: .14, lip: -1, ey: 2, ex: .76, er: 6, gx: .5, scale: 4,
  under: ({ S, k, top }) => fin(S, k, [78, top(78) + 5], [[62, -52], [30, -52], [-20, -38], [-72, -18]], [-74, -5], { rays: 22, col: k.back }),
  mark: marks(M.belly(k.belly, .66), M.spots(26, 2.4, k.acc, 'mahi', { from: .08, to: .72, hi: .2, lo: .76 })) }));
DRAW['Flying Fish'] = (S, k) => { bony(S, k, { L: 86, H: 17, ped: 5, nose: 'round', tail: 'fork', tl: 1.6, dorsal: 'soft', dh: .7, pelvic: false, pect: false, er: 8, ey: -4, ex: .74, scale: 5,
    mark: marks(M.back(k.back, .4, .85), M.belly(k.belly, .66)) });
  fin(S, k, [34, 2], [[2, -38], [-36, -74], [-84, -82, 1], [-56, -42], [-34, -6]], [10, 8], { rays: 10, scallop: 1, col: lite(k.side, .4), op: .8 });
  fin(S, k, [30, 8], [[0, 32], [-44, 54, 1], [-20, 28]], [8, 10], { rays: 7, scallop: 1, col: lite(k.side, .4), op: .8 }); };

// 4. Sharks, one silhouette per genus
const counter = k => marks(M.back(dark(k.back, .1), .42, .65), M.belly(k.belly, .62));
add('Great White Shark', (S, k) => { const s = shark(S, k, { L: 100, H: 30, upper: 1.5, lower: 1.15, dh: 1.3, mark: marks(M.back(k.back, .44, .7), ({ S, clip }) => S.path('M108 6L86 10L68 2L50 12L30 4L8 14L-20 6L-50 10L-100 0L-100 40L108 40Z', { fill: k.belly, clip })) }); sharkFace(S, k, s.L, s.H); });
add('Tiger Shark', (S, k) => { const s = shark(S, k, { L: 100, H: 27, snout: 'blunt', upper: 1.9, mark: marks(counter(k), M.bars([.24, .31, .38, .45, .52, .59, .66], dark(k.back, .5), 5, 5, .6)) }); sharkFace(S, k, s.L, s.H, { ex: .74 }); });
add('Megalodon', (S, k) => { const s = shark(S, k, { L: 98, H: 38, snout: 'blunt', upper: 1.5, lower: 1.25, dh: 1.15, mark: marks(counter(k), ({ S, clip }) => { for (const d of ['M54 -30L36 -6', 'M62 -28L46 -4', 'M-4 -20L-34 -12', 'M2 -12L-22 -4', 'M-48 2L-62 16']) { S.path(d, { stroke: lite(k.belly, .35), sw: 2.6, clip }); S.path(d, { stroke: dark(k.back, .5), sw: .8, clip }); } }) });
  S.path(smooth([[96, 12], [78, 16], [58, 27], [70, 31], [88, 24]]), { fill: '#3a0d14', stroke: k.line, sw: 1.6 }); fangs(S, 93, 13, 62, 27, 8, 10, 1); fangs(S, 88, 24, 66, 31, 6, 8, -1); eye(S, k, 76, -9, 5.6); });
add('Hammerhead Shark', (S, k) => { const s = shark(S, k, { L: 90, H: 25, snout: 'hammer', upper: 2, dh: 1.55, pl: .8, mark: counter(k) });
  bodyOf(S, [[76, -8], [90, -22], [98, -42], [112, -46], [116, -22], [110, -4], [116, 20], [112, 42], [98, 40], [90, 18], [76, 8]], k, { wet: true, scale: 0, mark: M.back(k.back, .4, .5) });
  eye(S, k, 107, -39, 5.4); eye(S, k, 107, 35, 4.6); S.path('M84 12Q76 18 64 20', { stroke: dark(k.back, .65), sw: 2.2 }); fangs(S, 82, 13, 68, 18, 4, 4, 1); });
add('Thresher Shark', (S, k) => { limb(S, k, [[-72, -3], [-108, -22], [-150, -56], [-196, -76]], [13, 10, 6, 1], { fill: k.back, line: 1.6 });
  const s = shark(S, k, { L: 84, H: 25, upper: .5, lower: 1, dh: 1.3, pl: 1.3, mark: counter(k) }); sharkFace(S, k, s.L, s.H, { ex: .76, er: 7.4 }); });
add('Goblin Shark', (S, k) => { const s = shark(S, k, { L: 90, H: 24, snout: 'goblin', upper: 1.9, lower: .45, dh: .8, pl: .65, mark: marks(M.back(k.back, .36, .5), M.belly(k.belly, .66), M.spots(10, 3, '#f7b8b8', 'gob', { op: .4 })) });
  S.path(smooth([[92, -1], [108, 2], [110, 8], [88, 12], [68, 16], [74, 7]]), { fill: '#6d2430', stroke: k.line, sw: 1.8 }); fangs(S, 106, 3, 76, 7, 8, 8, 1); fangs(S, 106, 8, 72, 15, 7, 6, -1); eye(S, k, 70, -7, 4.2); });
add('Greenland Shark', (S, k) => { const s = shark(S, k, { L: 102, H: 29, snout: 'blunt', upper: 1.15, lower: .9, dh: .65, pl: .6, mark: marks(counter(k), M.marble(dark(k.side, .22), 'green'), M.spots(20, 2.2, lite(k.side, .35), 'green2', { op: .6 })) }); sharkFace(S, k, s.L, s.H, { ex: .72, er: 4.4 }); });
add('Basking Shark', (S, k) => { const s = shark(S, k, { L: 104, H: 30, snout: 'point', upper: 1.6, lower: 1, dh: 1.2, gills: 0, mark: marks(counter(k), M.marble(lite(k.side, .12), 'bask')) });
  for (let i = 0; i < 5; i++) { const x = 58 - i * 9; S.path(`M${x + 2} -24Q${x - 10} 0 ${x - 2} 24`, { stroke: dark(k.back, .5), sw: 2.2 }); }
  S.path(smooth([[101, 2], [86, 6], [66, 8], [72, 24], [90, 20]]), { fill: '#2a1620', stroke: k.line, sw: 2 }); for (let i = 0; i < 4; i++) S.path(`M${92 - i * 6} 8Q${88 - i * 6} 15 ${90 - i * 6} 21`, { stroke: '#e9d8d2', sw: 1.2, sop: .7 }); eye(S, k, 84, -10, 4.4); });
add('Whale Shark', (S, k) => { const s = shark(S, k, { L: 104, H: 32, snout: 'flat', upper: 1.6, lower: 1.05, dh: .95, gills: 5, mark: marks(M.back(k.back, .5, .6), ({ S, clip }) => { for (let i = 0; i < 11; i++) { const x = 66 - i * 15; S.path(`M${x} -34Q${x + 4} -8 ${x - 2} 12`, { stroke: lite(k.belly, .1), sw: 1.2, sop: .5, clip }); } for (const y of [-22, -9, 4]) S.path(`M104 ${y}Q10 ${y - 4} -100 ${y / 4}`, { stroke: lite(k.belly, .1), sw: 1.1, sop: .45, clip }); for (let r = 0; r < 4; r++) for (let i = 0; i < 13; i++) S.circle(82 - i * 14 + (r % 2) * 7, -27 + r * 12, r === 3 ? 1.6 : 2.6, { fill: '#f2f8fc', op: .92, clip }); }, M.belly(k.belly, .7)) });
  S.path('M103 5Q88 14 66 11', { stroke: dark(k.back, .7), sw: 4.4 }); eye(S, k, 90, -5, 4); });
add('Sawfish', (S, k) => { for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { const x = 98 + i * 9; S.path(`M${x - 2.6} ${2 + s * 4}L${x - 4} ${2 + s * (13 - i * .3)}L${x + 2.6} ${2 + s * 4}Z`, { fill: '#f1ead8', stroke: k.line, sw: 1 }); }
  limb(S, k, [[78, 2], [132, 2], [182, 2]], [16, 11, 7], { fill: k.side, line: 1.6 });
  const s = shark(S, k, { L: 90, H: 21, snout: 'flat', upper: 1.9, lower: .5, dh: 1.5, gills: 0, pl: .9, mark: counter(k) }); eye(S, k, 70, -8, 4.6); S.path('M82 8Q70 12 60 11', { stroke: dark(k.back, .6), sw: 1.8 });
  fin(S, k, [46, 8], [[20, 28], [-6, 40, 1], [6, 20]], [26, 14], { rays: 6, scallop: 0 }); });
add('Frilled Shark', (S, k) => { const path = [[-112, 22], [-78, 34], [-36, -8], [6, -18], [46, 16], [82, 4], [108, -8]], w = [3, 16, 27, 31, 31, 30, 27];
  const tail = ribbon(path, w); fin(S, k, [-112, 20], [[-134, 14], [-142, 34], [-116, 34]], [-92, 34]);
  fin(S, k, [-50, 14], [[-60, -20], [-76, -6]], [-68, 24]); fin(S, k, [-52, 26], [[-62, 56], [-30, 34]], [-28, 14]);
  const s = serpentine(S, k, path, w, counter(k));
  for (let i = 0; i < 6; i++) { const x = 62 - i * 5.5; S.path(`M${x + 2} -4Q${x - 7} 4 ${x - 3} 20Q${x + 2} 14 ${x + 1} 18`, { stroke: k.fin, sw: 2.6 }); }
  S.path('M110 2Q92 10 72 8', { stroke: dark(k.back, .7), sw: 3 }); fangs(S, 106, 3, 76, 9, 8, 4.6, 1); eye(S, k, 93, -9, 5.4);
  fin(S, k, [46, 24], [[34, 48], [18, 42]], [28, 22]); });

// 5. Rays and skates
add('Stingray', (S, k) => { limb(S, k, [[-40, 0], [-92, 6], [-140, -4], [-186, 10]], [11, 6, 3, .8], { fill: k.back });
  S.path('M-92 3L-130 -14L-108 4Z', { fill: '#e8dcc0', stroke: k.line, sw: 1.2 });
  bodyOf(S, [[78, 0, 1], [44, -14], [14, -46], [-8, -60], [-26, -42], [-46, -16], [-56, 0], [-46, 16], [-26, 42], [-8, 60], [14, 46], [44, 14]], k, { scale: 0, wet: true,
    mark: marks(M.marble(dark(k.side, .2), 'sting'), ({ S, clip }) => { for (const s of [-1, 1]) for (let i = 0; i < 9; i++) S.path(`M${4 - i * 3} ${s * 5}Q${20 - i * 9} ${s * 26} ${26 - i * 12} ${s * (56 - Math.abs(i - 3) * 4)}`, { stroke: lite(k.side, .3), sw: 1, sop: .5, clip }); S.path('M60 0L-54 0', { stroke: dark(k.back, .25), sw: 6, sop: .6, clip }); }, M.spots(22, 3.2, k.acc, 'sting2', { hi: .2, lo: .8, to: .7 })) });
  for (const s of [-1, 1]) { S.path(`M32 ${s * 17}Q40 ${s * 22} 47 ${s * 16}`, { stroke: dark(k.back, .5), sw: 3 }); eye(S, k, 47, s * 11, 5.4); } });
add('Manta Ray', (S, k) => { limb(S, k, [[-38, 0], [-90, -3], [-150, 4]], [7, 3, .8], { fill: k.back });
  for (const s of [-1, 1]) limb(S, k, [[38, s * 16], [62, s * 24], [76, s * 16], [74, s * 8]], [13, 9, 6, 3], { fill: k.back });
  bodyOf(S, [[46, -18], [30, -34], [2, -64], [-26, -102, 1], [-22, -58], [-34, -20], [-46, 0], [-34, 20], [-22, 58], [-26, 102, 1], [2, 64], [30, 34], [46, 18], [40, 0]], k, { scale: 0, wet: true,
    mark: marks(M.patches([[.74, .3, .12, .09], [.74, .7, .12, .09]], [k.belly]), M.marble(dark(k.back, .15), 'manta'), ({ S, clip }) => { for (const s of [-1, 1]) for (let i = 0; i < 6; i++) S.path(`M${8 - i * 3} ${s * 8}Q${10 - i * 8} ${s * 40} ${-12 - i * 4} ${s * (90 - i * 9)}`, { stroke: lite(k.side, .28), sw: 1.1, sop: .45, clip }); }) });
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) S.path(`M${18 - i * 8} ${s * 12}Q${22 - i * 8} ${s * 19} ${17 - i * 8} ${s * 26}`, { stroke: dark(k.back, .5), sw: 1.6 });
  for (const s of [-1, 1]) eye(S, k, 36, s * 25, 4.8); });
add('Electric Ray', (S, k) => { fin(S, k, [-96, -8], [[-132, -28], [-126, 0], [-132, 28]], [-96, 8]);
  limb(S, k, [[-30, 0], [-72, 0], [-102, 0]], [30, 18, 12], { fill: k.side });
  fin(S, k, [-44, -16], [[-64, -38], [-70, -22]], [-66, -8]); fin(S, k, [-44, 16], [[-64, 38], [-70, 22]], [-66, 8]);
  bodyOf(S, [[62, 0], [56, -30], [32, -52], [0, -56], [-30, -40], [-42, -14], [-42, 14], [-30, 40], [0, 56], [32, 52], [56, 30]], k, { scale: 0, wet: true,
    mark: marks(M.marble(dark(k.back, .25), 'torpedo2'), M.spots(26, 2.6, lite(k.side, .3), 'torpedo3', { from: .08, to: .92, hi: .1, lo: .9, op: .55 }), ({ S, clip }) => { const rnd = seeded('veins'); for (const s of [-1, 1]) { S.circle(6, s * 25, 24, { fill: S.rad([[0, k.glow, .65], [1, k.glow, 0]]), clip }); for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2 + rnd() * .5; let x = 6, y = s * 25, d = `M${x} ${y}`, fork = ''; for (let j = 1; j <= 3; j++) { x += Math.cos(a + rnd() - .5) * 9; y += Math.sin(a + rnd() - .5) * 9; d += `L${R(x)} ${R(y)}`; if (j === 2) fork = `M${R(x)} ${R(y)}L${R(x + Math.cos(a + 1.1) * 8)} ${R(y + Math.sin(a + 1.1) * 8)}`; } S.path(d + fork, { stroke: k.acc, sw: 3.6, sop: .35, clip }); S.path(d + fork, { stroke: lite(k.acc, .5), sw: 1.2, clip }); } } }) });
  for (const s of [-1, 1]) eye(S, k, 40, s * 12, 4.6); S.path('M50 -4Q56 0 50 4', { stroke: k.line, sw: 2 }); });

// 6. Eels and serpents
add('Moray Eel', (S, k) => { const path = [[-140, 14], [-96, -14], [-50, 16], [-6, 18], [34, -16], [70, -24]], w = [3, 17, 27, 33, 34, 38];
  const r = ribbon(path, w); crest(S, k, r, w, .08, .93, 9, 10, -1);
  serpentine(S, k, path, w, M.spots(52, 3.4, k.acc, 'moray', { from: .06, to: .94, hi: .08, lo: .92, op: .75 }));
  bodyOf(S, [[62, -43], [86, -42], [108, -34], [118, -27, 1], [90, -22], [82, -19, 1], [110, -13], [110, -6], [84, -3], [60, -8]], k, { scale: 0, wet: true });
  S.path('M118 -27L84 -20L112 -12Z', { fill: '#4a1420' }); fangs(S, 115, -26, 90, -21, 6, 6, 1); fangs(S, 108, -13, 90, -17, 4, 5, -1); eye(S, k, 90, -34, 5); S.path('M110 -36L118 -41', { stroke: k.side, sw: 4 });
  S.circle(62, -18, 3, { fill: dark(k.back, .6) }); });
add('Sea Snake', (S, k) => { const path = [[-128, 8], [-88, -18], [-44, 14], [0, 16], [40, -16], [86, -14], [112, -6]], w = [3, 14, 17, 18, 17, 14, 15];
  fin(S, k, [-124, 2], [[-148, -2], [-146, 22]], [-118, 14], { rays: 6 });
  const s = serpentine(S, k, path, w, ({ S, clip }) => { const line = sample(path, false, 14); for (let i = 1; i < 14; i++) { const p = along(line, i / 14.4); S.path(`M${R(p.x - p.ty * 16)} ${R(p.y + p.tx * 16)}L${R(p.x + p.ty * 16)} ${R(p.y - p.tx * 16)}`, { stroke: k.back, sw: 7.4, clip }); } });
  S.path('M122 -2L136 0L144 -6M136 0L144 5', { stroke: '#d8324a', sw: 1.8 });
  bodyOf(S, [[92, -22], [110, -18], [124, -6], [120, 2], [104, 4], [90, -8]], k, { scale: 6 }); eye(S, k, 108, -10, 4.2); });
add('Oarfish', (S, k) => { const path = [[-150, 16], [-110, 28], [-66, -4], [-18, -6], [30, 22], [72, 2], [104, -10]], w = [2, 9, 17, 21, 24, 28, 30];
  const r = ribbon(path, w); crest(S, k, r, w, .03, .93, 22, 11, -1, k.acc);
  for (const [x, y] of [[132, -74], [112, -82], [90, -76]]) limb(S, k, [[100, -18], [(x + 100) / 2, y + 14], [x, y]], [5, 3, 1], { fill: k.acc, line: 1 });
  serpentine(S, k, path, w, marks(M.spots(22, 2.4, dark(k.side, .35), 'oar', { from: .1, to: .9, hi: .3, lo: .75, op: .6 }), ({ S, clip }) => S.path(smooth(path, false), { stroke: '#ffffff', sw: 6, sop: .45, clip })));
  bodyOf(S, [[92, -24], [116, -18], [128, -2], [122, 8], [104, 8], [90, 0]], k, { scale: 0, wet: true });
  mouth(S, k, 127, 0, 13, 4); eye(S, k, 112, -8, 6.4); limb(S, k, [[92, 4], [74, 32], [48, 44]], [4, 2.4, .8], { fill: k.acc, line: 1 }); });
add('Gulper Eel', (S, k) => { limb(S, k, [[20, 4], [-28, -18], [-70, 22], [-116, 26], [-150, 0]], [30, 15, 9, 5, 2], { fill: k.back });
  S.circle(-150, 0, 11, { fill: S.rad([[0, k.glow, .95], [1, k.glow, 0]]) }); S.circle(-150, 0, 3.4, { fill: '#ffffff' });
  bodyOf(S, [[10, -8], [34, -34], [76, -42], [118, -32], [140, -18, 1], [88, -6], [72, 2], [96, 16], [136, 30, 1], [104, 46], [60, 48], [26, 30]], k, { scale: 0, wet: true, mark: M.marble(dark(k.side, .2), 'gulp') });
  S.path(smooth([[137, -17, 1], [90, -6], [72, 2], [98, 16], [132, 29, 1], [118, 8], [122, -6]]), { fill: S.lin([[0, '#1a0612'], [1, '#5a1c3c']], 1, 0), stroke: k.line, sw: 1.6 });
  fangs(S, 134, -16, 92, -6, 9, 4, 1); fangs(S, 130, 28, 98, 17, 7, 4, -1); eye(S, k, 108, -28, 4.4); fin(S, k, [42, 14], [[30, 30], [22, 14]], [36, 8], { rays: 4 }); });

// 7. Abyssal hunters
add('Anglerfish', (S, k) => { fin(S, k, [-52, -10], [[-86, -30], [-94, 0], [-86, 30]], [-52, 14]); fin(S, k, [-22, -44], [[-40, -66], [-58, -46]], [-48, -26]); fin(S, k, [-18, 42], [[-36, 66], [-54, 44]], [-42, 28]);
  bodyOf(S, [[70, -18, 1], [52, -40], [18, -52], [-20, -44], [-52, -16], [-62, 2], [-48, 22], [-14, 46], [28, 54], [66, 42], [88, 14, 1], [66, 20], [38, 16], [34, 2], [52, -10]], k, { scale: 0,
    mark: marks(M.marble(dark(k.side, .28), 'angler'), M.spots(20, 2.6, lite(k.side, .18), 'angler2', { op: .5, to: .6 })) });
  S.path(smooth([[70, -18, 1], [88, 14, 1], [66, 20], [38, 16], [34, 2], [52, -10]]), { fill: '#220a18', stroke: k.line, sw: 1.6 });
  fangs(S, 68, -16, 36, 2, 7, 13, 1, '#eef9ff'); fangs(S, 86, 14, 38, 17, 9, 16, -1, '#eef9ff');
  eye(S, k, 30, -26, 6.4); lure(S, k, [[34, -48], [58, -84], [96, -78], [102, -50]], 6.4);
  fin(S, k, [6, 14], [[-18, 16], [-22, 34], [-4, 36]], [8, 26], { rays: 7, scallop: 3 }); });
add('Frogfish', (S, k) => { fin(S, k, [-48, -8], [[-80, -30], [-88, 2], [-78, 28]], [-48, 14]); fin(S, k, [12, -40], [[2, -64], [-26, -62], [-48, -46], [-40, -30]], [-38, -24], { rays: 10, scallop: 3 });
  bodyOf(S, [[60, -16], [44, -40], [10, -46], [-28, -36], [-52, -10], [-52, 12], [-30, 36], [6, 46], [40, 40], [60, 20], [66, 2]], k, { scale: 0,
    mark: marks(M.patches([[.6, .3, .14, .16], [.28, .55, .12, .18]], [lite(k.side, .28)]), M.spots(34, 2.8, k.acc, 'frog', { from: .06, to: .8, hi: .12, lo: .86 }), M.marble(dark(k.side, .2), 'frog2')) });
  for (let i = 0; i < 16; i++) { const x = -36 + (i * 37) % 82, y = -30 + (i * 23) % 60; S.path(`M${x} ${y}Q${x - 2} ${y - 4} ${x + 1} ${y - 6}`, { stroke: dark(k.side, .35), sw: 1.6 }); }
  S.path('M66 2Q52 -4 44 8Q38 18 24 16', { stroke: dark(k.back, .65), sw: 2.6 }); eye(S, k, 40, -20, 7.4); lure(S, k, [[34, -40], [46, -66], [70, -64], [78, -46]], 5);
  for (const [x, y] of [[16, 30], [-30, 28]]) { limb(S, k, [[x, y - 8], [x + 8, y + 14], [x + 2, y + 26]], [18, 12, 9]); for (let i = 0; i < 3; i++) limb(S, k, [[x + 2, y + 25], [x + 10 - i * 8, y + 34]], [6, 2], { line: 1 }); } });
const fanged = o => (S, k) => { const f = bony(S, k, { mouth: false, gill: true, scale: 0, wet: true, pelvic: false, ...o.body(k) }); o.jaws(S, k, f); };
add('Viperfish', fanged({ body: k => ({ L: 98, H: 20, hx: .5, ped: 4, nose: 'under', tail: 'fork', tl: .8, dorsal: 'none', adipose: true, er: 7.6, ex: .74, ey: -7, gx: .48, mark: marks(M.photo(11, .78), M.spots(16, 1.2, k.glow, 'vip', { op: .7 })) }),
  jaws: (S, k) => { S.path('M102 -2Q84 6 62 6', { stroke: k.line, sw: 2.2 }); fangs(S, 101, -3, 70, 5, 6, 15, 1); fangs(S, 104, 5, 74, 11, 5, 18, -1); lure(S, k, [[24, -19], [46, -50], [88, -52], [116, -32]], 4.2); } }));
add('Dragonfish', fanged({ body: k => ({ L: 112, H: 16, hx: .55, ped: 3.5, nose: 'blunt', sn: 2, tail: 'fork', tl: .7, dorsal: 'none', anal: 'long', ah: .5, er: 6, ex: .76, ey: -5, gx: .56, mark: marks(M.band(.46, k.acc, 3, 2, .8), M.photo(14, .76)) }),
  jaws: (S, k) => { S.path('M113 4Q100 9 84 8', { stroke: k.line, sw: 2 }); fangs(S, 112, 3, 88, 8, 6, 9, 1); fangs(S, 108, 10, 88, 11, 5, 8, -1); barbel(S, k, [96, 13], [104, 34], [126, 40], 2.6); S.circle(127, 40, 8, { fill: S.rad([[0, k.glow, .95], [1, k.glow, 0]]) }); S.circle(127, 40, 2.6, { fill: k.glow }); } }));
add('Bristlemouth', fanged({ body: k => ({ L: 88, H: 17, ped: 4, nose: 'under', tail: 'fork', dorsal: 'tri', er: 6.4, ex: .72, ey: -6, gx: .42, mark: marks(M.back(k.back, .32, .6), M.photo(13, .78)) }),
  jaws: (S, k) => { S.path('M92 -1Q72 8 46 8', { stroke: k.line, sw: 2 }); fangs(S, 90, 0, 50, 8, 14, 5, 1); fangs(S, 92, 5, 56, 11, 12, 5, -1); } }));
add('Fangtooth', fanged({ body: k => ({ L: 62, H: 42, hx: .42, ped: 7, nose: 'blunt', sn: 4, tail: 'fork', tl: .66, dorsal: 'tri', dh: .5, anal: true, er: 7, ex: .62, ey: -18, gx: .18, scale: 6, wet: false, mark: marks(M.spots(24, 3, dark(k.side, .35), 'fang', { to: .6 })) }),
  jaws: (S, k) => { S.path(smooth([[62, 0, 1], [44, 4], [26, 16], [34, 26], [58, 20]]), { fill: '#230a12', stroke: k.line, sw: 1.8 }); fangs(S, 60, 2, 30, 14, 5, 15, 1); fangs(S, 58, 19, 36, 25, 4, 17, -1); } }));
add('Tripodfish', (S, k) => { for (const [from, knee, foot] of [[[24, 8], [34, 44], [52, 84]], [[14, 10], [0, 46], [-16, 84]], [[-82, 4], [-112, 36], [-126, 84]]]) limb(S, k, [from, knee, foot], [3.6, 2.4, 1.4], { fill: k.fin, line: .9 });
  bony(S, k, { L: 88, H: 14, ped: 4, nose: 'under', tail: 'fork', tl: 1.1, dorsal: 'tri', dh: 1.3, pelvic: false, pect: false, er: 3.4, ex: .76, ey: -4, ml: .22, droop: 5, scale: 5, mark: M.back(k.back, .34, .6) });
  for (let i = 0; i < 4; i++) limb(S, k, [[42, 0], [28 - i * 8, -26 - i * 3], [-8 - i * 16, -38 + i * 3]], [2.4, 1.6, .7], { fill: k.fin, line: .7 }); });
add('Blobfish', (S, k) => { fin(S, k, [-54, -2], [[-88, -16], [-92, 12], [-86, 34]], [-54, 24], { scallop: 3 });
  bodyOf(S, [[58, -30], [24, -48], [-18, -34], [-52, -6], [-66, 14], [-50, 36], [-8, 50], [34, 56], [66, 46], [80, 22], [74, -6]], k, { scale: 0, wet: true, mark: marks(M.belly(k.belly, .7, .6), M.spots(16, 3, dark(k.side, .18), 'blob', { op: .5 })) });
  bodyOf(S, [[70, -4], [84, 6], [90, 22], [82, 34], [74, 28], [70, 14]], k, { scale: 0, line: 1.8, wet: true });
  eye(S, k, 56, -10, 6.6); eye(S, k, 72, -5, 4.4); S.path('M48 -20Q58 -24 68 -17', { stroke: k.line, sw: 2.4 });
  S.path('M44 36Q66 20 86 40', { stroke: dark(k.back, .55), sw: 3.4 }); fin(S, k, [6, 20], [[-18, 24], [-16, 46], [6, 44]], [18, 30], { scallop: 3 }); });
add('Chimaera', (S, k) => { limb(S, k, [[-50, 2], [-100, 6], [-146, -2], [-182, 8]], [16, 9, 4, .8], { fill: k.side });
  fin(S, k, [-54, 6], [[-96, 24], [-130, 8]], [-112, 4]);
  bony(S, k, { L: 76, H: 29, hx: .45, ped: 8, nose: 'blunt', tail: 'none', dorsal: 'none', anal: false, pelvic: false, pect: false, er: 9.6, ex: .66, ey: -7, gx: .3, mouth: false, scale: 0, wet: true,
    under: ({ S, k, top }) => { fin(S, k, [30, top(30) + 5], [[14, -64], [0, -70, 1], [-12, -36]], [-12, top(-12) + 4], { rays: 6 }); fin(S, k, [-18, top(-18) + 4], [[-40, -34], [-72, -20]], [-70, top(-70) + 3], { rays: 12 }); },
    mark: marks(M.back(k.back, .3, .5), M.band(.5, k.acc, 4, 6, .9), M.marble(dark(k.side, .16), 'chim')) });
  S.path('M74 8Q68 16 58 13', { stroke: k.line, sw: 2 }); S.path('M72 -2Q52 6 40 -4Q34 -10 40 -20', { stroke: dark(k.back, .3), sw: 1.2, sop: .7 });
  fin(S, k, [30, 6], [[6, 22], [-26, 54, 1], [6, 40]], [22, 18], { rays: 9, scallop: 2 }); });
add('Rattail', (S, k) => { limb(S, k, [[-34, 2], [-84, 8], [-130, 4], [-176, 14]], [20, 11, 5, .8], { fill: k.side }); fin(S, k, [-40, 8], [[-96, 24], [-152, 14]], [-140, 6], { rays: 18, scallop: 1 }); fin(S, k, [-44, -6], [[-96, -8], [-150, 2]], [-138, 6], { rays: 14, scallop: 1 });
  bony(S, k, { L: 70, H: 29, hx: .45, ped: 9, nose: 'under', ml: .24, droop: 3, lip: 4, tail: 'none', dorsal: 'none', anal: false, pelvic: true, er: 11, ex: .66, ey: -7, gx: .28, scale: 7,
    under: ({ S, k, top }) => fin(S, k, [30, top(30) + 5], [[14, -62, 1], [-10, -40]], [-6, top(-6) + 4], { rays: 7 }), mark: M.back(k.back, .34, .5) });
  barbel(S, k, [58, 18], [60, 28], [54, 34], 2.6); });
add('Snailfish', (S, k) => { fin(S, k, [20, -28], [[-30, -46], [-92, -24], [-134, -2]], [-100, 2], { rays: 22, scallop: 1 }); fin(S, k, [10, 24], [[-36, 38], [-94, 20], [-134, -2]], [-100, -2], { rays: 20, scallop: 1 });
  bodyOf(S, [[74, 4], [62, -26], [30, -36], [-6, -28], [-50, -10], [-118, -3], [-118, 3], [-50, 10], [-6, 26], [34, 30], [64, 22]], k, { scale: 0, wet: true, op: .9, mark: marks(M.belly(k.belly, .66), ({ S, clip }) => { for (let i = 0; i < 8; i++) S.path(`M${20 - i * 14} -20Q${8 - i * 14} 0 ${20 - i * 14} 18`, { stroke: dark(k.side, .2), sw: 1, sop: .4, clip }); }) });
  mouth(S, k, 73, 8, 16, 3, true); eye(S, k, 50, -9, 5.6); for (let i = 0; i < 6; i++) limb(S, k, [[34, 14], [14 - i * 4, 30 + i * 3], [4 - i * 9, 40 + i]], [3, 1.8, .6], { fill: k.belly, line: .8 }); });
add('Wolffish', (S, k) => { const f = bony(S, k, { L: 100, H: 28, hx: .5, ped: 7, nose: 'blunt', sn: 4, tail: 'fan', tl: .65, dorsal: 'long', dh: .6, anal: 'long', ah: .5, pelvic: false, er: 6.4, ex: .72, ey: -13, gx: .46, mouth: false, scale: 0, wet: true,
    mark: marks(M.bars([.2, .32, .44, .56, .68], k.acc, 9, -6, .75), M.marble(dark(k.side, .15), 'wolf')) });
  S.path(smooth([[100, 4, 1], [82, 4], [62, 12], [76, 20], [94, 17]]), { fill: '#3a0f18', stroke: k.line, sw: 1.8 }); fangs(S, 98, 5, 70, 10, 5, 10, 1); fangs(S, 93, 17, 74, 19, 4, 9, -1); S.path('M100 3Q90 -4 78 0', { stroke: dark(k.back, .5), sw: 3 }); });

// 8. Flatfish and bottom dwellers
add('Flounder', (S, k) => { const rim = [[80, 2], [66, -24], [28, -46], [-14, -48], [-52, -30], [-72, -8], [-72, 8], [-52, 30], [-14, 48], [28, 46], [66, 26]];
  fin(S, k, [-66, -8], [[-100, -24], [-108, 0], [-100, 24]], [-66, 8]);
  fin(S, k, [62, -20], [[36, -56], [0, -64], [-38, -52], [-70, -24]], [-58, -14], { rays: 24, scallop: 2.6 }); fin(S, k, [58, 24], [[34, 56], [0, 64], [-38, 52], [-70, 24]], [-58, 14], { rays: 24, scallop: 2.6 });
  const b = bodyOf(S, rim, k, { scale: 5, mark: marks(M.patches([[.3, .34, .08, .1], [.55, .68, .1, .1], [.66, .3, .06, .08]], [dark(k.side, .2)]), M.spots(30, 3, k.acc, 'flat', { from: .08, to: .76, hi: .12, lo: .88 }), M.spots(18, 2, lite(k.side, .4), 'flat2', { to: .8, hi: .15, lo: .85 })) });
  S.path('M50 -4Q10 -14 -10 -2Q-30 6 -68 0', { stroke: dark(k.side, .35), sw: 1.6, sop: .8 }); gill(S, k, b, 40, .46); mouth(S, k, 79, 4, 14, 6, true); eye(S, k, 60, -13, 6.8); eye(S, k, 46, -25, 6);
  fin(S, k, [30, 4], [[10, -4], [2, 10], [14, 16]], [28, 12], { rays: 6 }); });
add('Lionfish', (S, k) => { const ray = (from, mid, end, band) => { limb(S, k, [from, mid, end], [5.4, 3.4, 1.2], { fill: k.belly, line: 1 }); S.path(smooth([from, mid, end], false), { stroke: k.back, sw: 2.6, op: .8 }); };
  const fanFin = (ox, oy, ends) => { fin(S, k, [ox + 10, oy], ends.map(([x, y]) => [ox + (x - ox) * .72, oy + (y - oy) * .72]), [ox - 10, oy], { rays: 0, scallop: 5, op: .6 }); for (const [x, y] of ends) ray([ox, oy], [(ox + x) / 2 + 3, (oy + y) / 2], [x, y]); };
  for (let i = 0; i < 9; i++) { const x = 34 - i * 10; ray([x, -20], [x - 8, -52 - (i < 5 ? 8 : 0)], [x - 22, -76 + Math.abs(i - 3) * 5]); }
  bony(S, k, { L: 70, H: 30, ped: 8, nose: 'point', sn: -2, tail: 'fan', tl: 1.1, dorsal: 'none', anal: true, ah: 1, pect: false, er: 8, ey: -9, ml: .2, scale: 6,
    mark: marks(M.bars([.16, .27, .38, .5, .61, .72, .83], k.back, 6, 4, .95), M.bars([.215, .33, .44, .555, .665], k.acc, 1.6, 4, .9)) });
  fanFin(26, 8, [[46, 62], [20, 72], [-10, 68], [-36, 56], [-54, 38]]);
  for (const x of [54, 66]) barbel(S, k, [x - 3, 0], [x + 3, 20], [x, 30], 2.6); barbel(S, k, [52, -20], [58, -34], [54, -44], 3); });

// 33. Seahorse
add('Seahorse', (S, k) => { const path = [[16, -44], [4, -16], [22, 14], [12, 46], [-8, 62], [-26, 58], [-30, 40], [-14, 34], [-6, 44], [-14, 48]], w = [20, 34, 32, 20, 14, 11, 9, 7, 5, 3];
  fin(S, k, [2, -2], [[-24, -8], [-30, 14], [-6, 26]], [6, 20], { rays: 10 });
  const r = serpentine(S, k, path, w, ({ S, clip }) => { const line = sample(path, false, 14); for (let i = 1; i < 24; i++) { const p = along(line, i / 24); S.path(`M${R(p.x - p.ty * 20)} ${R(p.y + p.tx * 20)}Q${R(p.x - p.tx * 3)} ${R(p.y - p.ty * 3)} ${R(p.x + p.ty * 20)} ${R(p.y - p.tx * 20)}`, { stroke: dark(k.side, .3), sw: 1.4, sop: .8, clip }); } S.path(smooth([[22, -30], [20, -6], [30, 16], [18, 42]], false), { stroke: k.belly, sw: 13, clip }); }).r;
  limb(S, k, [[24, -55], [46, -48], [66, -44]], [16, 9, 8], { fill: k.side });
  bodyOf(S, [[10, -72], [28, -72], [40, -60], [36, -46], [20, -38], [6, -46], [4, -60]], k, { scale: 0, mark: M.spots(8, 2, lite(k.side, .45), 'sh') });
  fin(S, k, [10, -68], [[4, -88], [14, -80], [20, -92], [24, -78]], [26, -70], { rays: 4, scallop: 1 });
  for (const [x, y] of [[-8, -20], [-6, -2], [4, 34], [22, -36]]) limb(S, k, [[x + 8, y], [x - 6, y - 3]], [7, 2], { line: 1 });
  mouth(S, k, 66, -42, 7, 1); eye(S, k, 25, -59, 6.6); });

// 9. Cephalopods
const arm = (S, k, pts, w, n) => limb(S, k, pts, [w, w * .66, w * .36, 2], { suckers: n });
add('Octopus', (S, k) => { const behind = { ...k, side: dark(k.side, .18) };
  for (const p of [[[-20, 8], [-54, 34], [-86, 30], [-92, 6]], [[-10, 16], [-30, 54], [-58, 74], [-84, 62]], [[14, 16], [30, 56], [60, 74], [86, 58]], [[24, 8], [58, 32], [90, 28], [94, 2]]]) arm(S, behind, p, 17, 9);
  for (const p of [[[-24, 12], [-44, 46], [-34, 76], [-56, 92]], [[-6, 20], [-12, 54], [4, 78], [-14, 98]], [[10, 20], [22, 52], [10, 80], [32, 94]], [[24, 14], [48, 46], [70, 48], [76, 76]]]) arm(S, k, p, 19, 10);
  bodyOf(S, [[-30, 14], [-40, -20], [-34, -56], [-4, -76], [30, -66], [42, -36], [34, -6], [30, 16], [2, 26]], k, { scale: 0, wet: true, mark: marks(M.spots(22, 4, lite(k.side, .3), 'octo', { hi: .06, lo: .6, op: .7 }), M.marble(dark(k.side, .14), 'octo2')) });
  eye(S, k, 24, -12, 9); eye(S, k, -12, -14, 8); S.path('M-2 8Q8 14 18 8', { stroke: k.line, sw: 2 }); });
add('Dumbo Octopus', (S, k) => { for (const s of [-1, 1]) fin(S, k, [s * 26, -46], [[s * 62, -74], [s * 86, -52], [s * 68, -26]], [s * 34, -20], { rays: 8, scallop: 3 });
  const arms = [[-30, -62, 56], [-14, -36, 66], [2, -4, 72], [16, 30, 68], [30, 60, 54]];
  fin(S, k, [-38, 14], [[-60, 50], [-30, 52], [-8, 64], [10, 54], [32, 64], [46, 48], [62, 48]], [40, 14], { rays: 8, scallop: 5 });
  for (const [x, e, y] of arms) limb(S, k, [[x, 8], [(x + e) / 2, y - 18], [e, y]], [17, 10, 3], { suckers: 5 });
  bodyOf(S, [[-40, 12], [-46, -30], [-26, -64], [6, -74], [34, -60], [48, -28], [42, 14], [2, 26]], k, { scale: 0, wet: true, mark: marks(M.spots(16, 3.6, dark(k.side, .28), 'dumbo', { hi: .05, lo: .5, op: .7 }), M.belly(k.belly, .76, .6)) });
  eye(S, k, -16, -8, 10); eye(S, k, 20, -8, 10); S.path('M-4 9Q2 15 9 9', { stroke: k.line, sw: 2 }); });
add('Cuttlefish', (S, k) => { for (const [y, ey] of [[-10, -28], [-3, -10], [4, 10], [10, 28]]) limb(S, k, [[50, y], [80, y + (ey - y) * .3], [106, ey], [118, ey + 8]], [13, 8, 4, 1.4], { suckers: 6 });
  const skirt = Array.from({ length: 15 }, (_, i) => [-72 + i * 9.6, 0]);
  fin(S, k, [-74, -6], skirt.map(([x], i) => [x, -38 - (i % 2) * 7 + Math.abs(i - 7) * 2.2]), [66, -10], { rays: 30, scallop: 2, col: lite(k.side, .25) });
  fin(S, k, [-74, 6], skirt.map(([x], i) => [x, 36 + (i % 2) * 7 - Math.abs(i - 7) * 2.2]), [66, 10], { rays: 30, scallop: 2, col: lite(k.side, .25) });
  bodyOf(S, [[62, -18], [30, -32], [-20, -32], [-62, -20], [-86, 0], [-62, 20], [-20, 30], [30, 30], [62, 18]], k, { scale: 0, wet: true, mark: marks(M.bars([.16, .28, .4, .52, .64], dark(k.back, .2), 6, 11, .75), M.spots(26, 2.4, k.belly, 'cuttle', { hi: .15, lo: .8, op: .8 })) });
  bodyOf(S, [[46, -22], [72, -18], [80, 0], [72, 18], [46, 22], [38, 0]], k, { scale: 0, line: 1.8 });
  eye(S, k, 62, -9, 9.4); S.path('M54 -8Q58 -14 62 -9Q66 -4 70 -10', { stroke: '#0a0a10', sw: 2.6 }); });
const squid = big => (S, k) => { const n = big ? [[-15, -34], [-10, -22], [-6, -10], [-2, 2], [2, 13], [6, 24], [11, 35], [15, 46]] : [[-9, -24], [-6, -14], [-3, -6], [0, 2], [3, 10], [6, 18], [9, 26], [12, 34]];
  for (const [y, ey] of [[-14, big ? -58 : -44], [14, big ? 66 : 52]]) { limb(S, k, [[44, y * .6], [92, y * 2], [130, ey * .55], [164, ey]], [7, 4.4, 3.4, 3], { fill: k.fin, line: 1.2 });
    bodyOf(S, [[154, ey], [170, ey - 9], [190, ey], [170, ey + 9]], k, { scale: 0, line: 1.4 }); for (let i = 0; i < 4; i++) S.circle(164 + i * 6, ey, 2, { fill: k.belly, stroke: k.line, sw: .6 }); }
  n.forEach(([y, ey], i) => limb(S, k, [[44, y], [74, ey * .62 + (i % 2) * 7], [104, ey * 1.2 - (i % 2) * 6], [130 - (i % 3) * 9, ey * 1.25 + (i % 2) * 8]], [big ? 13 : 10, big ? 9 : 7, 5, 1.2], { suckers: 9 }));
  fin(S, k, [-62, -18], [[-84, -52], [-112, -30], [-138, 0]], [-98, -2], { rays: 14, scallop: 2 }); fin(S, k, [-62, 18], [[-84, 52], [-112, 30], [-138, 0]], [-98, 2], { rays: 14, scallop: 2 });
  bodyOf(S, [[28, -24], [-30, big ? -31 : -26], [-84, -19], [-136, 0, 1], [-84, 19], [-30, big ? 31 : 26], [28, 24]], k, { scale: 0, wet: true, mark: marks(M.spots(big ? 44 : 30, big ? 3.2 : 2.6, k.acc, 'squid', { from: .1, to: .9, hi: .1, lo: .7 }), ({ S, clip }) => S.path('M20 0Q-50 -8 -128 0', { stroke: dark(k.back, .3), sw: 3, sop: .6, clip })) });
  bodyOf(S, [[20, -22], [50, -24], [62, -8], [62, 8], [50, 24], [20, 22]], k, { scale: 0, line: 1.8, wet: true });
  eye(S, k, 42, -9, big ? 13 : 10); };
add('Squid', squid(false)); add('Giant Squid', squid(false)); add('Colossal Squid', squid(true));
add('Kraken', (S, k) => { const behind = { ...k, side: dark(k.side, .25) };
  for (const s of [-1, 1]) { limb(S, behind, [[s * 24, 4], [s * 78, -4], [s * 92, -52], [s * 62, -74], [s * 54, -52]], [22, 17, 11, 6, 2], { suckers: 13 });
    limb(S, behind, [[s * 20, 16], [s * 74, 36], [s * 118, 22], [s * 112, -12], [s * 130, -24]], [23, 17, 11, 6, 2], { suckers: 13 });
    limb(S, k, [[s * 16, 24], [s * 46, 66], [s * 90, 72], [s * 118, 52], [s * 102, 38]], [24, 18, 11, 6, 2], { suckers: 13 });
    limb(S, k, [[s * 6, 26], [s * 14, 66], [s * 46, 92], [s * 24, 108], [s * 12, 94]], [22, 16, 10, 5, 2], { suckers: 11 }); }
  bodyOf(S, [[-32, 30], [-48, -2], [-52, -48], [-30, -92], [0, -108], [30, -92], [52, -48], [48, -2], [32, 30], [0, 40]], k, { scale: 0, wet: true, mark: marks(M.marble(dark(k.side, .25), 'krak'), M.spots(30, 4.4, k.acc, 'krak2', { hi: .04, lo: .55, op: .7 }), ({ S, clip }) => { for (const d of ['M0 -108Q-6 -70 0 -36', 'M-28 -88Q-30 -60 -18 -30', 'M28 -88Q30 -60 18 -30']) { S.path(d, { stroke: k.glow, sw: 5, sop: .25, clip }); S.path(d, { stroke: k.glow, sw: 1.6, clip }); } }) });
  for (const s of [-1, 1]) { eye(S, k, s * 24, -4, 11.5); S.path(`M${s * 40} -22Q${s * 24} -24 ${s * 8} -10`, { stroke: k.line, sw: 5 }); } });

// 10. Crustaceans and other invertebrates
const legs = (S, k, list, w) => { for (const p of list) limb(S, k, p, [w, w * .8, w * .55, 1.4], { line: 1.4 }); };
const crab = king => (S, k) => {
  for (const s of [-1, 1]) legs(S, k, [0, 1, 2, ...(king ? [3] : [])].map(i => [[s * 30, i * 7 - 2], [s * (64 + i * 6), i * 14 - 26], [s * (86 + i * 2), i * 20 - 6], [s * (78 - i * 6), i * 18 + 26]]), king ? 12 : 10);
  for (const s of [-1, 1]) { limb(S, k, [[s * 30, -8], [s * 62, -16], [s * 56, -42]], [15, 12, 11]); claw(S, k, s * 56, -46, king ? 1.05 : 1.15, -s); }
  const shell = king ? [[0, -34], [26, -30], [46, -20, 1], [44, -6], [54, 6, 1], [40, 14], [22, 32], [0, 36], [-22, 32], [-40, 14], [-54, 6, 1], [-44, -6], [-46, -20, 1], [-26, -30]]
    : [[0, -26], [30, -26], [46, -20], [62, -4, 1], [46, 4], [34, 24], [0, 30], [-34, 24], [-46, 4], [-62, -4, 1], [-46, -20], [-30, -26]];
  bodyOf(S, shell, k, { scale: 0, mark: marks(M.spots(40, king ? 3.4 : 2.4, dark(k.side, .28), 'crab', { from: .08, to: .9, hi: .1, lo: .7 }), ({ S, clip }) => { S.path('M-30 -6Q-14 8 0 -4Q14 8 30 -6M-18 18Q0 8 18 18', { stroke: dark(k.side, .35), sw: 2.4, clip }); }) });
  if (king) for (const [x, y] of [[-26, -18], [0, -24], [26, -18], [-12, -2], [12, -2], [-38, 2], [38, 2], [0, 14]]) S.path(`M${x - 4} ${y + 3}L${x} ${y - 8}L${x + 4} ${y + 3}Z`, { fill: lite(k.side, .35), stroke: k.line, sw: 1.1 });
  for (const s of [-1, 1]) { limb(S, k, [[s * 10, -24], [s * 14, -38]], [6, 5], { line: 1.2 }); eye(S, k, s * 14, -40, 6); }
  for (const s of [-1, 1]) S.path(`M${s * 3} 25Q${s * 9} 34 ${s * 2} 38`, { stroke: k.line, sw: 2 }); };
add('Blue Crab', crab(false)); add('King Crab', crab(true));
add('Hermit Crab', (S, k) => { const shellK = { ...k, back: mix('#8a5a2c', k.side, .18), side: mix('#d9a066', k.side, .12), belly: '#f6e0b8', fin: '#b98048' };
  legs(S, k, [[[30, 18], [58, 22], [72, 44], [68, 60]], [[18, 26], [36, 44], [36, 58], [28, 68]]], 10);
  limb(S, k, [[36, 6], [62, -4], [74, 6]], [16, 13, 12]);
  spiralShell(S, shellK, -18, -2, 56, marks(M.waves(dark(shellK.side, .25), 5, 4, .45), M.spots(26, 2.4, shellK.back, 'shell', { hi: .1, lo: .9, to: .9 })), false);
  bodyOf(S, [[20, -10], [42, -18], [56, -8], [54, 14], [32, 26], [18, 14]], k, { scale: 0 });
  limb(S, k, [[42, -12], [44, -36]], [6, 5], { line: 1.2 }); limb(S, k, [[54, -8], [64, -30]], [6, 5], { line: 1.2 }); eye(S, k, 44, -39, 6); eye(S, k, 65, -33, 6);
  barbel(S, k, [52, -4], [88, -38], [112, -32], 2.6); barbel(S, k, [50, 0], [96, -14], [116, 4], 2.6);
  claw(S, k, 82, 12, 1.2, 1); legs(S, k, [[[46, 18], [66, 30], [82, 46], [92, 62]]], 9); });
add('Shrimp', (S, k) => { for (let i = 0; i < 6; i++) { const x = -18 + i * 13; limb(S, k, [[x, -8], [x - 6, 24], [x - 14 + i * 2, 40]], [4, 3, 1], { line: .9 }); }
  fin(S, k, [-62, 28], [[-92, 24], [-98, 44], [-86, 58], [-68, 56]], [-58, 40], { rays: 7, scallop: 2 });
  const path = [[-62, 34], [-52, 4], [-24, -16], [12, -18], [46, -10], [62, -6]], w = [12, 20, 30, 38, 34, 24];
  serpentine(S, k, path, w, ({ S, clip }) => { const line = sample(path, false, 14); for (let i = 1; i < 7; i++) { const p = along(line, i / 8.6); S.path(`M${R(p.x - p.ty * 24)} ${R(p.y + p.tx * 24)}Q${R(p.x + p.tx * 9)} ${R(p.y + p.ty * 9)} ${R(p.x + p.ty * 24)} ${R(p.y - p.tx * 24)}`, { stroke: dark(k.side, .28), sw: 2.2, clip }); } S.path(smooth(path, false), { stroke: k.back, sw: 3, sop: .5, clip }); });
  bodyOf(S, [[34, -28], [62, -26], [104, -30, 1], [78, -16], [72, 4], [48, 10], [30, 4]], k, { scale: 0 });
  eye(S, k, 68, -16, 6); barbel(S, k, [74, -10], [120, -40], [70, -58], 2.4); barbel(S, k, [74, -6], [118, -8], [132, 26], 2.4);
  for (let i = 0; i < 3; i++) limb(S, k, [[48 + i * 7, 4], [58 + i * 10, 22], [52 + i * 12, 36]], [3, 2, .8], { line: .8 }); });
add('Lobster', (S, k) => { legs(S, k, [0, 1, 2, 3].map(i => [[24 - i * 13, 8], [34 - i * 16, 30], [40 - i * 22, 40], [34 - i * 24, 52]]), 6);
  fin(S, k, [-76, -8], [[-104, -28], [-124, -12], [-118, 0], [-124, 14], [-104, 30]], [-76, 10], { rays: 10, scallop: 3 });
  for (let i = 3; i >= 0; i--) bodyOf(S, [[-34 - i * 14, -18 + i * 1.5], [-12 - i * 14, -16 + i * 1.5], [-10 - i * 14, 4], [-16 - i * 14, 16 - i], [-34 - i * 14, 14 - i], [-38 - i * 14, -2]], k, { scale: 0, line: 1.8 });
  bodyOf(S, [[-26, -20], [8, -26], [38, -18], [62, -10, 1], [44, -2], [40, 14], [8, 20], [-24, 16], [-30, -2]], k, { scale: 0, mark: marks(M.spots(30, 2, dark(k.side, .4), 'lob', { to: .8 }), ({ S, clip }) => S.path('M8 -26Q-4 -4 6 20', { stroke: dark(k.side, .4), sw: 2, clip })) });
  eye(S, k, 38, -16, 5.4); barbel(S, k, [46, -14], [56, -62], [-50, -54], 2.8); barbel(S, k, [48, -12], [96, -50], [44, -68], 2.8); barbel(S, k, [52, -8], [80, -18], [96, -36], 2);
  legs(S, k, [[[24, 6], [52, 18], [66, 8], [80, 4]]], 12); claw(S, k, 92, 0, 1.35, 1); limb(S, k, [[16, 12], [42, 36], [66, 36]], [11, 9, 8]); claw(S, k, 76, 36, 1.05, 1); });
add('Giant Isopod', (S, k) => { for (let i = 0; i < 6; i++) { const x = 44 - i * 18; limb(S, k, [[x, 14], [x + 6, 36], [x - 6, 48]], [9, 6, 2], { fill: k.fin, line: 1.2 }); }
  fin(S, k, [-64, -4], [[-90, -10], [-96, 8], [-92, 26], [-72, 28]], [-58, 14], { rays: 6, scallop: 3 });
  bodyOf(S, [[72, 6], [62, -20], [34, -36], [-8, -40], [-46, -28], [-70, -4], [-68, 14], [-30, 20], [20, 20], [62, 22]], k, { scale: 0, wet: false, mark: ({ S, clip }) => { for (let i = 0; i < 8; i++) { const x = 40 - i * 14; S.path(`M${x} -44Q${x - 12} -8 ${x - 4} 26`, { stroke: dark(k.side, .4), sw: 2.6, clip }); S.path(`M${x + 3} -44Q${x - 9} -8 ${x - 1} 26`, { stroke: '#ffffff', sw: 1.6, sop: .45, clip }); } } });
  eye(S, k, 54, -8, 8); barbel(S, k, [66, -12], [96, -42], [116, -20], 3.4); barbel(S, k, [70, 2], [92, -2], [102, 18], 3); });
add('Starfish', (S, k) => { const tips = [-90, -18, 54, 126, 198].map(a => a * Math.PI / 180), pts = [];
  for (const a of tips) { const at = (d, r, c) => [Math.cos(a + d) * r, Math.sin(a + d) * r, c]; pts.push(at(-.34, 36), at(-.09, 72), at(0, 79), at(.09, 72), at(.34, 36)); }
  bodyOf(S, pts, k, { scale: 0, fill: S.rad([[0, lite(k.side, .25)], [.55, k.side], [1, dark(k.back, .1)]]), mark: ({ S, clip }) => { const rnd = seeded('star'); for (const a of tips) { for (let i = 1; i < 8; i++) { const r = i * 9.4, x = Math.cos(a) * r, y = Math.sin(a) * r; S.circle(x, y, 4.2 - i * .34, { fill: lite(k.belly, .2), stroke: dark(k.side, .25), sw: .8, clip }); for (const s of [-1, 1]) S.circle(x - Math.sin(a) * s * (12 - i), y + Math.cos(a) * s * (12 - i), 1.7, { fill: lite(k.side, .4), clip }); } } for (let i = 0; i < 70; i++) S.circle(rnd() * 120 - 60, rnd() * 120 - 60, 1.1, { fill: dark(k.side, .3), clip }); } });
  eye(S, k, -9, -3, 5); eye(S, k, 9, -3, 5); S.path('M-5 7Q0 11 5 7', { stroke: k.line, sw: 1.8 }); });
add('Sea Urchin', (S, k) => { const rnd = seeded('urchin');
  for (let i = 0; i < 74; i++) { const a = i / 74 * Math.PI * 2 + rnd() * .1, r = (i % 2 ? 76 : 58) + rnd() * 10, c = Math.cos(a), s = Math.sin(a); S.path(`M${R(c * 26 - s * 3.6)} ${R(s * 26 + c * 3.6)}L${R(c * r)} ${R(s * r)}L${R(c * 26 + s * 3.6)} ${R(s * 26 - c * 3.6)}Z`, { fill: i % 2 ? k.back : k.side, stroke: k.line, sw: .8 }); }
  bodyOf(S, Array.from({ length: 14 }, (_, i) => [Math.cos(i / 14 * Math.PI * 2) * 37, Math.sin(i / 14 * Math.PI * 2) * 35]), k, { scale: 0, mark: ({ S, clip }) => { for (let i = 0; i < 46; i++) S.circle(rnd() * 70 - 35, rnd() * 66 - 33, 1.5 + rnd() * 1.6, { fill: lite(k.side, .5), op: .8, clip }); } });
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2 + .2; S.path(`M${R(Math.cos(a) * 24)} ${R(Math.sin(a) * 22)}L${R(Math.cos(a) * 47)} ${R(Math.sin(a) * 45)}`, { stroke: lite(k.side, .25), sw: 1.6 }); }
  eye(S, k, -10, -4, 6); eye(S, k, 11, -4, 6); S.path('M-4 9Q1 13 6 9', { stroke: k.line, sw: 2 }); });
add('Jellyfish', (S, k) => { const nettle = k.name === 'Sea Nettle';
  for (let i = 0; i < 9; i++) { const x = -48 + i * 12; spine(S, [[x, 0], [x - 9, 28], [x + 7, 52], [x - 7, 78], [x + 3, 100 + (i % 3) * 14]], mix(k.fin, k.side, .5), nettle ? 1.8 : 1.3); }
  for (let i = 0; i < 4; i++) { const x = -24 + i * 16; limb(S, k, [[x, -6], [x - 12, 22], [x + 8, 46], [x - 8, 70], [x + 2, 92 + (i % 2) * 12]], [13, 11, 8, 5, 1.6], { fill: k.fin, line: 1, op: .78 }); }
  const bell = [[-58, 4], [-54, -30], [-30, -56], [0, -64], [30, -56], [54, -30], [58, 4], [44, -3], [29, 6], [15, -2], [0, 7], [-15, -2], [-29, 6], [-44, -3]];
  bodyOf(S, bell, k, { scale: 0, wet: true, op: .8, mark: ({ S, clip }) => { for (let i = 0; i < 9; i++) { const x = -48 + i * 12; S.path(`M0 -62Q${x * .8} -44 ${x} 6`, { stroke: nettle ? k.acc : '#ffffff', sw: nettle ? 3.4 : 1.6, sop: .6, clip }); } for (let i = 0; i < 4; i++) S.path(smooth([[-22 + i * 15, -34], [-17 + i * 15, -40], [-10 + i * 15, -34], [-16 + i * 15, -24]]), { stroke: dark(k.fin, .15), sw: 3, sop: .7, clip }); } });
  eye(S, k, -15, -13, 6.6); eye(S, k, 15, -13, 6.6); });
add('Nautilus', (S, k) => { for (let i = 0; i < 9; i++) { const y = -2 + i * 5.6; limb(S, k, [[34, y * .5 + 14], [62, y + 6], [86 - (i % 2) * 10, y + 2 + (i % 3) * 8], [98 - (i % 3) * 12, y + 14]], [8, 6, 4, 1.4], { fill: mix(k.belly, k.side, .4), line: 1.1 }); }
  const shellK = { ...k, back: lite(k.side, .55), side: lite(k.belly, .35), belly: '#fffaf0' };
  spiralShell(S, shellK, -18, -4, 62, ({ S, clip }) => { for (let i = 0; i < 11; i++) { const a = 2.5 + i * .34, x = -23 + Math.cos(a) * 64, y = -1 + Math.sin(a) * 60; S.path(`M${R(x)} ${R(y)}Q${R(-18 + Math.cos(a + .45) * 40)} ${R(-4 + Math.sin(a + .45) * 38)} ${R(-18 + Math.cos(a + .2) * 16)} ${R(-4 + Math.sin(a + .2) * 16)}`, { stroke: k.side, sw: 8, sop: .9, clip }); } }, true);
  bodyOf(S, [[24, -4], [44, -12], [60, 0], [58, 26], [38, 38], [18, 28]], k, { scale: 0, mark: M.spots(10, 2.6, dark(k.side, .25), 'naut') });
  eye(S, k, 41, 6, 9); });

// 11. Mammals and reptiles
add('Orca', (S, k) => { const s = whale(S, k, { L: 100, H: 33, head: 'round', dorsal: 0, fl: .9, mark: marks(({ S, clip }) => { S.path('M108 12Q70 14 40 16Q10 18 -4 6Q-26 -8 -46 -2Q-30 8 -16 12Q-40 22 -52 40L110 40Z', { fill: '#f6f9fc', clip }); S.path(smooth([[44, -6], [56, -16], [74, -18], [72, -9], [58, -4]]), { fill: '#f6f9fc', clip }); S.path('M-20 -30Q-40 -18 -52 -24Q-36 -30 -20 -30Z', { fill: '#9fb0c4', clip }); }) });
  fin(S, k, [14, -30], [[-4, -68], [-22, -88, 1], [-18, -56], [-26, -34]], [-22, -27], { rays: 6, scallop: 0, op: .98 });
  S.path('M100 11Q84 17 66 15', { stroke: k.line, sw: 2.4 }); s.flipper(); eye(S, k, 70, 0, 4.4); });
add('Sperm Whale', (S, k) => { const s = whale(S, k, { L: 104, H: 34, head: 'square', dorsal: .45, fl: .55, mark: marks(counter(k), ({ S, clip }) => { for (let i = 0; i < 9; i++) S.path(`M${20 - i * 11} -34Q${11 - i * 11} -20 ${20 - i * 11} -8Q${29 - i * 11} 6 ${18 - i * 11} 22`, { stroke: dark(k.side, .28), sw: 1.4, sop: .7, clip }); for (const d of ['M84 -20L60 -12', 'M94 -6L76 -2', 'M70 -26L56 -24']) S.path(d, { stroke: lite(k.side, .4), sw: 1.6, sop: .8, clip }); }) });
  S.path('M96 15Q74 17 52 14', { stroke: '#f1e9e4', sw: 4 }); fangs(S, 94, 15, 62, 14, 8, 4, 1); S.path('M94 -30Q98 -35 102 -31', { stroke: k.line, sw: 2 }); s.flipper(); eye(S, k, 46, 8, 4.2); });
add('Humpback Whale', (S, k) => { const s = whale(S, k, { L: 102, H: 32, head: 'round', dorsal: .4, fl: 1.5, pleats: 7, mark: marks(M.back(dark(k.back, .1), .5, .7), M.belly(k.belly, .66), M.spots(8, 2.4, '#e8f0f6', 'hump', { op: .7, to: .6 })) });
  S.path('M102 7Q70 -2 46 16', { stroke: dark(k.back, .6), sw: 2.4 }); for (const [x, y] of [[92, -6], [84, -13], [74, -18], [96, 3], [64, -23]]) S.circle(x, y, 2.8, { fill: lite(k.back, .15), stroke: k.line, sw: 1 });
  s.flipper(); eye(S, k, 50, 7, 4.2); });
const toothed = tusk => (S, k) => { if (tusk) { const t = [[82, -4], [190, -44]]; limb(S, k, [t[0], [140, -24], t[1]], [8, 5, 1], { fill: '#f1e6c8', line: 1.2 }); for (let i = 1; i < 16; i++) { const x = 94 + i * 6, y = -6 - i * 2.37, w = 4 * (1 - i / 18); S.path(`M${R(x - w)} ${R(y - w * .2)}Q${R(x + 1)} ${R(y - 1)} ${R(x + w * .4)} ${R(y + w)}`, { stroke: '#8c7a52', sw: 1.2 }); } }
  const s = whale(S, k, { L: 90, H: 30, head: 'melon', dorsal: 0, fl: .5, mark: marks(counter(k), tusk && M.spots(56, 3, dark(k.back, .45), 'nar', { from: .04, to: .82, hi: .04, lo: .6, op: .7 }), !tusk && M.belly(k.belly, .72, .5)) });
  if (!tusk) S.path('M-20 -30Q0 -36 16 -31', { stroke: k.line, sw: 1.6, sop: .7 });
  S.path('M86 13Q76 18 64 14', { stroke: dark(k.back, .6), sw: 2.2 }); s.flipper(); eye(S, k, 68, 3, 4.4); };
add('Narwhal', toothed(true)); add('Beluga', toothed(false));
add('Sea Turtle', (S, k) => { const leather = /Leatherback/.test(k.name), skin = { ...k, back: k.fin, side: lite(k.fin, .2), belly: k.belly };
  const flipper = pts => bodyOf(S, pts, skin, { scale: 8, line: 1.8, mark: M.spots(18, 3, dark(k.fin, .35), 'flip', { from: .05, to: .9, hi: .1, lo: .85 }) });
  flipper([[18, -6], [44, -38], [14, -74], [-28, -86], [-4, -52], [-6, -14]]); flipper([[-44, -2], [-66, -28], [-96, -32], [-76, -6], [-56, 8]]); flipper([[-58, 8], [-82, 6], [-98, 14, 1], [-76, 22]]);
  bodyOf(S, [[52, -2], [70, -20], [96, -20], [112, -6, 1], [104, 8], [78, 12], [54, 14]], skin, { scale: 9, mark: M.spots(14, 3, dark(k.fin, .35), 'head', { to: .7 }) });
  bodyOf(S, [[60, 8], [42, -26], [6, -46], [-34, -40], [-62, -14], [-70, 8, 1], [-30, 18], [20, 22]], k, { scale: 0, mark: ({ S, clip }) => {
    if (leather) for (const y of [-34, -22, -10, 2]) { const d = `M58 ${y / 3 + 8}Q0 ${y * 1.5} -72 8`; S.path(d, { stroke: dark(k.back, .4), sw: 4, clip }); S.path(d, { stroke: lite(k.side, .35), sw: 1.6, clip }); }
    else for (const [x, y, r] of [[30, -12, 15], [2, -24, 18], [-30, -18, 17], [-52, -2, 12], [-16, 2, 15], [18, 6, 13], [44, 4, 10]]) { const hex = starShape(x, y, r, r * .9); S.path(smooth(hex.map(p => [p[0], p[1], 1])), { stroke: dark(k.back, .45), sw: 2.2, clip }); S.path(smooth(starShape(x, y, r * .55, r * .48)), { stroke: lite(k.side, .35), sw: 1.4, sop: .8, clip }); } } });
  S.path('M-70 8Q-20 30 60 9', { stroke: mix(k.belly, k.fin, .3), sw: 7 }); S.path('M-70 8Q-20 30 60 9', { stroke: k.line, sw: 1.4 });
  flipper([[26, 12], [30, 44], [0, 68], [-42, 70], [-12, 46], [4, 14]]);
  S.path('M110 0Q98 4 88 2', { stroke: k.line, sw: 2 }); eye(S, k, 92, -8, 6); });

// 12. Prehistoric and mythic
add('Dunkleosteus', (S, k) => { fin(S, k, [-58, -5], [[-96, -26], [-132, -58, 1], [-112, -12], [-104, 2], [-116, 30, 1], [-90, 20]], [-56, 10], { rays: 11, scallop: 1.4 });
  fin(S, k, [-4, -38], [[-24, -70, 1], [-34, -46]], [-38, -30]); fin(S, k, [-30, 28], [[-52, 54, 1], [-52, 30]], [-50, 18]);
  bodyOf(S, [[36, -40], [-6, -42], [-44, -24], [-70, -8], [-70, 8], [-42, 24], [-2, 34], [34, 32]], k, { scale: 10, mark: marks(M.back(k.back, .34, .7), M.marble(dark(k.side, .2), 'dunk')) });
  const plate = { ...k, back: dark(k.side, .25), side: lite(k.side, .12), belly: k.acc };
  bodyOf(S, [[18, -44], [52, -48], [86, -32], [96, -12, 1], [62, -6], [44, 6], [30, 2], [14, -18]], plate, { scale: 0, line: 2.6 });
  bodyOf(S, [[10, -20], [30, -2], [46, 8], [58, 24], [50, 38], [26, 36], [8, 16], [2, -6]], plate, { scale: 0, line: 2.6 });
  S.path(smooth([[95, -12, 1], [62, -6], [46, 6], [58, 24], [88, 26, 1], [74, 8]]), { fill: '#2b0c12', stroke: k.line, sw: 1.8 });
  bodyOf(S, [[48, 26], [70, 20], [90, 24, 1], [78, 40], [56, 44], [42, 36]], plate, { scale: 0, line: 2.4 });
  S.path('M95 -12L84 6L80 -10L70 2L66 -7L52 1L50 -1L63 -10Z', { fill: '#e9e2cf', stroke: k.line, sw: 1.2 }); S.path('M89 25L78 8L74 23L66 14L62 23L52 22L56 28L86 29Z', { fill: '#e9e2cf', stroke: k.line, sw: 1.2 });
  for (const d of ['M20 -42Q26 -22 14 -18', 'M50 -46Q52 -30 40 -22', 'M30 2Q20 14 26 34', 'M62 -6L78 -36', 'M38 -30L30 -24L34 -16']) S.path(d, { stroke: dark(k.back, .45), sw: 2.2 });
  for (const [x, y] of [[28, -36], [72, -38], [86, -22], [18, 6], [34, 28], [66, 38]]) S.circle(x, y, 2, { fill: lite(k.side, .4), stroke: k.line, sw: .8 });
  eye(S, k, 62, -26, 8); S.circle(62, -26, 11.4, { stroke: dark(k.back, .3), sw: 3.4 });
  fin(S, k, [20, 20], [[-4, 34], [-22, 56, 1], [8, 46]], [22, 32], { rays: 7 }); });
add('Plesiosaur', (S, k) => { const skin = { ...k, back: k.fin, side: lite(k.fin, .18) };
  const paddle = pts => bodyOf(S, pts, skin, { scale: 0, wet: true, line: 1.8 });
  paddle([[20, 2], [30, 34], [8, 62], [-18, 72], [-6, 44], [-8, 12]]); paddle([[-44, 2], [-56, 28], [-84, 44], [-106, 44], [-82, 24], [-66, -2]]);
  limb(S, k, [[-56, -2], [-92, -4], [-122, 6], [-146, -2]], [22, 12, 6, 1], { fill: k.side });
  limb(S, k, [[18, -8], [66, -20], [68, -66], [96, -92], [116, -88]], [34, 21, 16, 14, 13], { fill: k.side });
  bodyOf(S, [[40, -4], [22, -28], [-14, -34], [-52, -24], [-72, -2], [-52, 18], [-10, 24], [26, 16]], k, { scale: 7, mark: marks(M.back(k.back, .34, .7), M.belly(k.belly, .68), M.spots(18, 4, k.acc, 'ples', { hi: .2, lo: .55, op: .7 })) });
  bodyOf(S, [[104, -100], [124, -102], [146, -88], [144, -80], [122, -78], [106, -80]], k, { scale: 6 });
  S.path('M146 -86Q132 -80 118 -83', { stroke: k.line, sw: 1.8 }); fangs(S, 144, -85, 126, -81, 5, 5, 1); eye(S, k, 123, -92, 5);
  paddle([[4, 6], [2, 40], [-28, 64], [-56, 68], [-36, 44], [-26, 10]]); paddle([[-36, 10], [-42, 30], [-66, 48], [-86, 46], [-66, 30], [-56, 8]]); });
add('Hippocampus', (S, k) => { const tail = [[10, 4], [-30, 22], [-74, 34], [-106, 10], [-92, -20], [-68, -14], [-72, 4], [-84, 2]];
  fin(S, k, [-92, -16], [[-132, -44], [-126, -10], [-140, 14], [-102, 2]], [-90, 2], { rays: 12, scallop: 3 });
  fin(S, k, [-28, 18], [[-58, -18], [-30, -12], [-18, -28], [-6, -4]], [-4, 14], { rays: 10 });
  serpentine(S, k, tail, [40, 34, 24, 15, 11, 8, 6, 3], marks(({ S, clip }) => { const line = sample(tail, false, 14); for (let i = 1; i < 22; i++) { const p = along(line, i / 22); S.path(`M${R(p.x - p.ty * 22)} ${R(p.y + p.tx * 22)}Q${R(p.x + p.tx * 7)} ${R(p.y + p.ty * 7)} ${R(p.x + p.ty * 22)} ${R(p.y - p.tx * 22)}`, { stroke: k.acc, sw: 1.4, sop: .75, clip }); } }));
  const leg = (p, c) => { limb(S, c, p, [17, 9, 7]); const [x, y] = p[2]; fin(S, k, [x - 5, y - 3], [[x - 12, y + 18], [x + 2, y + 24], [x + 16, y + 14]], [x + 5, y - 3], { rays: 6, scallop: 3 }); };
  leg([[28, 12], [52, 22], [52, 46]], { ...k, side: dark(k.side, .22) });
  bodyOf(S, [[-10, -14], [20, -24], [38, -48], [50, -66], [68, -68], [64, -40], [56, -8], [44, 18], [14, 24], [-10, 16]], k, { scale: 7, mark: marks(M.belly(k.belly, .7, .7), M.spots(8, 3, k.acc, 'hippo', { hi: .4, lo: .7 })) });
  fin(S, k, [54, -72], [[22, -84], [30, -62], [2, -56], [24, -44], [-2, -26], [24, -24]], [32, -34], { rays: 16, scallop: 4 });
  bodyOf(S, [[46, -68], [60, -84], [78, -80], [106, -56], [108, -44], [96, -40], [80, -48], [66, -48], [50, -52]], k, { scale: 6 });
  for (const x of [60, 70]) fin(S, k, [x - 5, -78], [[x - 8, -100, 1]], [x + 5, -77], { rays: 3, scallop: 0 });
  S.circle(101, -49, 2, { fill: k.line }); S.path('M106 -44Q96 -42 88 -47', { stroke: k.line, sw: 1.8 }); eye(S, k, 72, -65, 6.4); leg([[34, 8], [66, 10], [76, 34]], k); });
add('Sea Serpent', (S, k) => { const path = [[-150, 30], [-118, -8], [-78, -18], [-48, 34], [-10, 38], [20, -30], [52, -52], [86, -34]], w = [3, 13, 20, 26, 28, 28, 27, 26];
  const r = ribbon(path, w); crest(S, k, r, w, .08, .94, 17, 17, -1);
  fin(S, k, [-148, 28], [[-184, 14], [-166, 34], [-180, 56]], [-142, 36], { rays: 9, scallop: 3 }); fin(S, k, [-52, 28], [[-76, 60], [-46, 56]], [-32, 36]);
  serpentine(S, k, path, w, marks(({ S, clip }) => { S.path(smooth(path.map(p => [p[0] + 2, p[1] + 8]), false), { stroke: k.belly, sw: 9, clip }); const line = sample(path, false, 14); for (let i = 1; i < 34; i++) { const p = along(line, i / 34); S.path(`M${R(p.x - p.ty * 14)} ${R(p.y + p.tx * 14)}Q${R(p.x + p.tx * 8)} ${R(p.y + p.ty * 8)} ${R(p.x + p.ty * 14)} ${R(p.y - p.tx * 14)}`, { stroke: dark(k.side, .35), sw: 1.2, sop: .6, clip }); } }), { wet: false });
  fin(S, k, [84, -44], [[54, -74], [70, -46], [50, -36], [76, -28]], [86, -26], { rays: 8 });
  bodyOf(S, [[76, -46], [96, -54], [118, -44], [140, -32, 1], [116, -28], [100, -24], [134, -16], [128, -8], [100, -8], [78, -20]], k, { scale: 6 });
  S.path('M140 -32L100 -24L134 -16Z', { fill: '#4a0f1c' }); fangs(S, 136, -31, 106, -25, 5, 7, 1); fangs(S, 132, -16, 108, -22, 4, 6, -1);
  for (const [a, b] of [[[96, -50], [72, -82]], [[106, -48], [96, -80]]]) limb(S, k, [a, [(a[0] + b[0]) / 2 + 2, (a[1] + b[1]) / 2 - 6], b], [8, 5, 1], { fill: k.fin, line: 1.2 });
  barbel(S, k, [130, -12], [136, 8], [116, 22], 3); eye(S, k, 101, -40, 6); });
const dragon = (S, k) => { const frost = /Frost/.test(k.name), ember = /Ember/.test(k.name), v = frost ? '#e8fdff' : ember ? '#ffb02e' : k.glow;
  const path = [[-156, -8], [-120, 30], [-74, 26], [-44, -26], [-2, -30], [28, 26], [66, 34], [92, 4]], w = [3, 13, 21, 28, 33, 32, 29, 28];
  const r = ribbon(path, w); crest(S, k, r, w, .06, .95, 13, 23, -1);
  if (!frost && !ember) for (let i = 0; i < 7; i++) { const p = along(r.line, .12 + i * .1); limb(S, { ...k, line: '#05030c' }, [[p.x, p.y], [p.x - 16, p.y + 30], [p.x - 40, p.y + 32], [p.x - 44, p.y + 50]], [8, 5, 3, .6], { fill: k.back, op: .7, line: .8 }); }
  const wing = (x, y, c) => { fin(S, c, [x + 16, y], [[x + 6, y - 46], [x - 16, y - 76, 1], [x - 24, y - 48], [x - 52, y - 58, 1], [x - 46, y - 32], [x - 72, y - 30, 1], [x - 44, y - 6]], [x - 20, y + 6], { rays: 9, scallop: 0, op: .82 }); for (const e of [[x - 16, y - 76], [x - 52, y - 58], [x - 72, y - 30]]) spine(S, [[x + 6, y - 6], [x - 4, y - 36], e], dark(k.fin, .45), 2.6); };
  wing(10, -38, { ...k, fin: dark(k.fin, .3) });
  fin(S, k, [-156, -6], [[-188, -34], [-170, -6], [-192, 12]], [-148, 4], { rays: 8 });
  serpentine(S, k, path, w, marks(({ S, clip }) => { S.path(smooth(path.map(p => [p[0] + 1, p[1] + 10]), false), { stroke: k.belly, sw: 9, sop: .7, clip }); const line = sample(path, false, 14); for (let i = 1; i < 36; i++) { const p = along(line, i / 36); S.path(`M${R(p.x - p.ty * 17)} ${R(p.y + p.tx * 17)}Q${R(p.x + p.tx * 9)} ${R(p.y + p.ty * 9)} ${R(p.x + p.ty * 17)} ${R(p.y - p.tx * 17)}`, { stroke: dark(k.side, .45), sw: 1.4, sop: .7, clip }); }
    const rnd = seeded('veins'); for (let i = 2; i < 17; i++) { const p = along(line, i / 18), d = `M${R(p.x - 7)} ${R(p.y - 9 + rnd() * 6)}L${R(p.x + rnd() * 5)} ${R(p.y)}L${R(p.x - 3 + rnd() * 8)} ${R(p.y + 5)}L${R(p.x + 9)} ${R(p.y + 10 - rnd() * 8)}`; S.path(d, { stroke: v, sw: 4.5, sop: .3, clip }); S.path(d, { stroke: v, sw: 1.4, clip }); } }), { wet: false });
  if (frost) for (let i = 0; i < 12; i++) { const p = along(r.line, .1 + i * .068), x = p.x, y = p.y - 11; S.path(`M${R(x - 5)} ${R(y + 4)}L${R(x - 1)} ${R(y - 18 - (i % 3) * 5)}L${R(x + 3)} ${R(y - 6)}L${R(x + 7)} ${R(y + 4)}Z`, { fill: S.lin([[0, '#ffffff'], [1, '#6fc8ee']]), stroke: '#2e6f94', sw: 1, op: .92 }); }
  wing(28, 26, k);
  bodyOf(S, [[76, -14], [96, -28], [122, -22], [156, -8, 1], [126, -2], [106, 4], [150, 14, 1], [126, 30], [96, 34], [76, 20]], k, { scale: 7, mark: ({ S, clip }) => { S.path('M84 -6L98 -12L112 -8L128 -12', { stroke: v, sw: 1.6, clip }); } });
  S.path('M156 -8L106 4L150 14Z', { fill: ember ? '#7a1c05' : '#240a20' }); fangs(S, 152, -7, 112, 2, 6, 9, 1); fangs(S, 146, 14, 114, 7, 5, 8, -1);
  S.circle(122, 7, 13, { fill: S.rad([[0, v, .75], [1, v, 0]]) });
  for (const [a, m, b] of [[[98, -24], [82, -54], [52, -62]], [[112, -22], [106, -50], [86, -68]]]) limb(S, k, [a, m, b], [11, 7, 1], { fill: frost ? '#bfeaff' : ember ? '#3a1a12' : k.fin, line: 1.4 });
  for (const e of [[138, -40], [166, -22]]) barbel(S, k, [144, -10], [e[0] - 8, e[1] + 4], e, 3.4);
  eye(S, k, 104, -13, 6.4); S.path('M90 -22Q102 -26 116 -16', { stroke: k.line, sw: 4 }); };
add('Abyss Dragon', dragon);
add('Leviathan', (S, k) => { const v = k.glow;
  fin(S, k, [-122, -6], [[-152, -26], [-196, -66, 1], [-176, -14], [-164, 0, 1], [-178, 22], [-192, 52, 1], [-150, 26]], [-120, 10], { rays: 12, scallop: 3 });
  const spineTop = [[40, -52], [14, -54], [-12, -52], [-38, -46], [-62, -36], [-84, -26]];
  for (const [x, y] of spineTop) fin(S, k, [x + 14, y + 8], [[x - 6, y - 34, 1], [x - 8, y - 6]], [x - 12, y + 12], { rays: 4, scallop: 0 });
  bodyOf(S, [[118, -12, 1], [112, -38], [84, -54], [30, -58], [-30, -50], [-86, -28], [-132, -9], [-132, 11], [-80, 24], [-26, 42], [30, 46], [66, 40], [112, 30, 1], [78, 22], [58, 10], [74, -2]], k, { scale: 0, wet: true,
    mark: marks(M.back(dark(k.back, .2), .34, .7), M.marble(dark(k.side, .25), 'levi'), ({ S, clip }) => { for (let i = 0; i < 8; i++) S.path(`M${70 - i * 4} ${22 + i * 4.4}Q${0 - i * 8} ${38 + i * 2} ${-90 - i * 6} ${14 + i}`, { stroke: k.belly, sw: 1.5, sop: .7, clip }); for (const d of ['M60 -40L44 -22L52 -12L30 6', 'M8 -46L-6 -24L4 -10L-18 8', 'M-48 -34L-58 -18L-48 -6L-70 6']) { S.path(d, { stroke: v, sw: 6, sop: .28, clip }); S.path(d, { stroke: v, sw: 1.8, clip }); } }) });
  S.path(smooth([[118, -12, 1], [74, -2], [58, 10], [78, 22], [112, 30, 1], [102, 8]]), { fill: '#1c0610', stroke: k.line, sw: 2 });
  fangs(S, 116, -11, 64, 6, 9, 14, 1); fangs(S, 110, 29, 66, 14, 8, 12, -1);
  bodyOf(S, [[76, -50], [98, -48], [112, -38], [104, -30], [80, -36]], k, { scale: 0, line: 2.2, wet: true });
  eye(S, k, 90, -27, 7.4); S.path('M76 -40Q92 -42 106 -30', { stroke: k.line, sw: 4.6 }); S.circle(72, -22, 3.6, { fill: v }); S.circle(63, -17, 2.6, { fill: v });
  for (const [a, b] of [[[86, -48], [62, -82]], [[100, -44], [96, -76]]]) limb(S, k, [a, [(a[0] + b[0]) / 2 + 4, (a[1] + b[1]) / 2 - 4], b], [12, 7, 1], { fill: lite(k.side, .25), line: 1.4 });
  fin(S, k, [30, 30], [[2, 62], [-30, 92, 1], [-12, 66], [-20, 58], [2, 46]], [6, 34], { rays: 9, scallop: 3 }); });

// ---- Colours: back, flank, belly, fins, accent ----
const PALETTE = `
Goldfish:#d9540a,#ff8c14,#ffd37a,#ffa02e,#c2410c
Rainbow Trout:#3f5f34,#9fb98a,#eef0dc,#7d9a5a,#e76f8e
Clownfish:#c2410c,#f97316,#ffb45e,#fb7a1e,#ffffff
Flounder:#7a6a4e,#a8967a,#ded3bd,#94836a,#5e4f38
Catfish:#35475a,#66798d,#dbe3e8,#4d6176,#24344a
Betta:#1e1b7a,#3544b8,#8d86e8,#d92f4a,#ff6a7a
Seahorse:#b4740a,#f2b01e,#ffe28a,#f6c53c,#7a4a00
Yellow Tang:#d9a300,#ffd11a,#fff08a,#ffdc3a,#fff6b0
Blue Tang:#0a2f9e,#1466e0,#63b4ff,#1f5fd6,#0a0f2e
Koi:#d9dde4,#f6f4ef,#ffffff,#eceae6,#ee5a14
Angelfish:#8794a8,#dfe6ee,#ffffff,#f4d35e,#14192a
Salmon:#3d5266,#98abbc,#f2eee8,#728599,#e9928a
Pufferfish:#c9961a,#f4d24a,#fff6c8,#eab62a,#7a5200
Moorish Idol:#d8dde6,#fbfbf4,#ffffff,#f7d038,#101626
Parrotfish:#0a7a70,#17b8a0,#b8f0d8,#e24fa0,#f58ac0
Mandarinfish:#0c5fa0,#f2781c,#ffc04a,#1a8fd0,#12c4d8
Lionfish:#8a1c1c,#e8d9d0,#fff4ee,#d8574a,#ffffff
Barracuda:#3e4f62,#92a3b4,#e8eef2,#66788c,#22303f
Moray Eel:#3d6b0c,#77ac18,#cfe26a,#5c8f10,#d9ec7a
Yellowfin Tuna:#0b2e6e,#2f66b8,#e6eef6,#2a55a0,#ffcc12
Manta Ray:#0f1a2c,#24344f,#f0f4f8,#1a2740,#dfe7f0
Swordfish:#122a70,#3560c0,#e4ecf8,#1c3a8c,#9fc0ff
Ocean Sunfish:#66798f,#b6c4d4,#eef2f7,#8a9bb0,#4d5f75
Hammerhead Shark:#44566a,#7c8ea2,#eef1f4,#66788c,#2c3a4c
Great White Shark:#38485c,#6b7f96,#fbfcfd,#56697f,#22303f
Sardine:#1f4a72,#9fc0d8,#f4fafd,#6f93ae,#2f7fb0
Shrimp:#d9553c,#ff9478,#ffd8c8,#ff7f62,#b4432f
Starfish:#c9500c,#ff8c32,#ffd29c,#ff9c46,#ffe3bc
Blue Crab:#17538c,#3d8fd0,#cde6f8,#e8603c,#0f3a66
Mackerel:#0c5f5a,#6fc0b4,#eef8f6,#2f8a80,#0a3432
Sea Urchin:#3f168c,#6d2fd6,#b79cff,#7c3aed,#d8c4ff
Jellyfish:#c9509c,#f4a6d8,#ffe0f2,#f08cc8,#c43a86
Lobster:#8c1a12,#d93a2e,#ffa890,#e85040,#5a0c08
Cod:#6d5c30,#b09c62,#efe6c6,#8d7b48,#5a4a22
Red Snapper:#a81e1a,#ee5a4c,#ffd0c4,#dc4438,#ffb0a0
Cuttlefish:#8a5230,#d0976a,#f8e0c8,#c4885a,#5c3018
Octopus:#a82448,#e8567a,#ffc0cc,#d84468,#ffd6de
Squid:#c9583c,#f8957a,#ffd8c8,#f07c60,#a83a24
Stingray:#5c4630,#9c7e58,#e4d2ae,#8a6c48,#efdcb0
Flying Fish:#144a92,#4a94dc,#eef8ff,#a8d4ff,#ffffff
Grouper:#43542a,#80945a,#d6e0b4,#6b7f48,#4a5c2c
Lanternfish:#1a2450,#48589c,#9aa8dc,#3a4a86,#7ff0ff
Nautilus:#c4672c,#e8a46c,#fff2da,#e0945a,#a8481c
Mahi-Mahi:#0f7a8c,#8fcc3a,#ffe24a,#1a8fb0,#1470a8
Anglerfish:#2c1c38,#5c4468,#8a6c8c,#4c3658,#fff59a
Blobfish:#c98a88,#f0bcb8,#fbe0dc,#e0a4a0,#9a5a56
Marlin:#0f1f66,#2c54b4,#dfe9fb,#22387e,#8ec4ff
Oarfish:#8fa0b8,#d4deea,#f8fbff,#d63b30,#e8463c
Whale Shark:#26425e,#4a6e92,#e8eff5,#3c5c7c,#f2f8fc
Giant Squid:#7a1c38,#c0425f,#f2a8b4,#b03654,#7a1430
Boxfish:#c99400,#ffd030,#fff0a0,#f2b400,#26345e
Hermit Crab:#8f2f17,#e8603c,#ffc0a0,#d85030,#7a2410
Needlefish:#1f6458,#7cc8b8,#e8faf4,#4a9c8c,#2f7d70
Sea Snake:#2c3444,#e8e2c4,#fffbe8,#c8c2a4,#141a26
Sea Turtle:#3c5220,#6c8c38,#e0d8a0,#7ea850,#263612
Sawfish:#6a5f4c,#a89c82,#eee8d8,#8e8370,#4f4636
Coelacanth:#1e3660,#44689c,#a8c0e0,#34527c,#e8f1ff
Gulper Eel:#18122a,#423864,#6e609a,#342a50,#ff9ecb
Narwhal:#5c7288,#a4b8ca,#f0f4f8,#7890a6,#46586c
Orca:#0a101c,#1c2638,#f6f9fc,#182032,#f6f9fc
Anchovy:#3f6a80,#a4c4d6,#f4fafc,#7aa0b8,#dff4ff
Herring:#2c5654,#86aeaa,#eaf6f4,#5e8c88,#cfeeea
Perch:#4f5e14,#a4b640,#f2eca8,#e8792c,#3a460c
Goby:#70501e,#c29a62,#f0e0bc,#a87c46,#6a4a22
Wrasse:#0f5c40,#3cae80,#c8f0d0,#e89c34,#f7d65c
Damselfish:#202a80,#5266e0,#b4c0ff,#3c4cc4,#c4ccff
Sprat:#506a7c,#c0d0da,#fafcfd,#94aabb,#4f86ac
Hatchetfish:#2c3448,#b4bece,#eef2f8,#7c8aa0,#7ff0ff
Bristlemouth:#10131f,#3c4258,#6a7090,#545c7a,#8ff5ff
Snailfish:#b47c94,#e8c2d2,#fbeef4,#d4a0b6,#8a5a6e
Carp:#5a4214,#ac8842,#f0dca8,#c87434,#6a5020
Pike:#24360c,#66862e,#e4eab4,#b4862c,#e0eca0
Tilapia:#3c4c44,#8ea098,#e0e8e2,#728680,#3a4a42
Sea Bream:#54607a,#d4dae4,#fbfbfd,#e88466,#f2b830
Triggerfish:#7a5008,#dea632,#fbe8a8,#3a78c0,#1c3c6c
Surgeonfish:#0f4c7c,#2c90d4,#98d8ff,#f2c200,#0a2c4a
Haddock:#3c374c,#968fa6,#e8e6f0,#726c86,#201c2c
Pollock:#2c3a20,#748662,#e4ecd8,#566a46,#eef4e0
Sablefish:#10141a,#3c4854,#8a9aaa,#4c5866,#9cb0c0
Rattail:#3a3350,#887e9e,#d0cae0,#6a607e,#d8d0ec
Tripodfish:#514b3c,#b0a894,#eae6d8,#8c846e,#5c5440
Giant Isopod:#6a5274,#b8a4c0,#eee4f0,#9c84a6,#4a3652
Arowana:#6e5400,#cca624,#fbeaa0,#dcb850,#fff0a8
Piranha:#232e3a,#83909e,#dfe4ea,#4f5c6a,#e8482c
Frogfish:#8a3608,#e8702c,#ffc890,#c4561c,#ffe0b8
Porcupinefish:#6a5418,#d2bc7c,#faf0d0,#bca45c,#4a3a10
Tarpon:#2c4a64,#b4c6d6,#f6fafd,#84a0b6,#6890ac
Sturgeon:#38322a,#7c7264,#e8e0cc,#605648,#cfc4ac
Wahoo:#0c2c50,#376a9c,#e0f0fc,#224c78,#96d4f8
Viperfish:#081a22,#28485a,#54808e,#3c6c7e,#7ff0ff
Fangtooth:#180c0c,#48343a,#6c504c,#5c4244,#b45c50
Dragonfish:#06050e,#211e38,#403c60,#3c3866,#ff5c84
King Crab:#6a1004,#c43c22,#ffb08c,#dc5434,#ffd0b4
Chimaera:#3a3060,#968cb4,#e8e4f4,#72649c,#f0eaff
Giant Trevally:#2c3e50,#a4b6c4,#f4f8fa,#6c869a,#ffffff
Sailfish:#0a1c4c,#2a58ac,#dce8fc,#2048a0,#b8d4ff
Tiger Shark:#36443a,#7e8e7e,#eef2ea,#64746a,#26322a
Electric Ray:#3a2450,#7e5c92,#d8c4e4,#664880,#ffd84a
Thresher Shark:#222c48,#54668e,#e8ecf6,#445478,#1c2440
Wolffish:#242c34,#75828e,#d0d8de,#5a6672,#2c3640
Goblin Shark:#9c5c5c,#e0a29e,#fbe4e0,#d08c8c,#7c3838
Beluga:#aec0cc,#e4ecf2,#ffffff,#c4d4de,#8098a8
Frilled Shark:#34241c,#765c4e,#c8b0a0,#98503c,#e06c4c
Dumbo Octopus:#c45c38,#f0926a,#ffd8c4,#f8a888,#7a2c14
Basking Shark:#2c323c,#6a7280,#dce0e6,#545c6a,#8a929e
Opah:#8c1c40,#e65078,#ffc4cc,#e02c3c,#ffffff
Humpback Whale:#0c1a2c,#36506e,#e4eef6,#263c58,#e8f0f6
Greenland Shark:#38322a,#7a7268,#c4bcb0,#645c52,#a8a094
Sperm Whale:#20262e,#5a626e,#a8aeb8,#484f5a,#c0c6ce
Colossal Squid:#4c0816,#ac223c,#ec8094,#c23c56,#f49cac
Hippocampus:#0c5a54,#32b8aa,#d4fff6,#7462ec,#bff8ee
Megalodon:#141822,#464c5a,#d6dae2,#363c48,#9aa0ac
Plesiosaur:#1c4824,#569660,#d4eab0,#3e7a46,#b8e090
Sea Serpent:#08463a,#22a084,#c4f8dc,#f0ae30,#8ce8c4
Dunkleosteus:#22303a,#647886,#c4d2dc,#4a5e6a,#d0dce4
Kraken:#360c3e,#883a8a,#d890cc,#9c4c9e,#f4a0dc
Abyss Dragon:#0b0818,#322c50,#6a5a8c,#d84c48,#ffb444
Leviathan:#041c26,#1c5064,#8cd0c4,#2a6a7a,#9cf0e0
`;
const PAL = Object.fromEntries(PALETTE.trim().split('\n').map(l => { const [n, c] = l.split(':'); return [n, c.split(',')]; }));
const METALS = { gold: ['#8a5a00', '#eeb422', '#fff0a8', '#e8ac20', '#fff8d0'], silver: ['#4c5c6c', '#aebccb', '#eef4f8', '#98a8b8', '#ffffff'], bronze: ['#4e2a10', '#b06c34', '#f0c898', '#9a5a28', '#ffe0b8'], platinum: ['#66707e', '#ccd6e0', '#ffffff', '#b8c4d2', '#ffffff'] };

function palette(f, base, coat) {
  const n = f.name;
  let c = PAL[base.name], metal = null;
  if (/Platinum/.test(n)) metal = 'platinum';
  else if (/Bronze/.test(n)) metal = 'bronze';
  else if (coat === 'gold' || /Golden|Ogon/.test(n)) metal = 'gold';
  else if (coat === 'silver' && !/Blobfish|Snowflake/.test(n)) metal = 'silver';
  const ghost = /Ghost|Spectral/.test(n), albino = !ghost && !metal && coat === 'albino';
  const pale = coat === 'ice' && !ghost;
  if (metal) c = METALS[metal];
  else if (ghost) c = ['#6fa8c4', '#bfe6f2', '#f2feff', '#a8dcee', '#e8ffff'];
  else if (albino) c = ['#e6c4bc', '#f8e4da', '#fffaf4', '#f2c8c0', '#f4aaa4'];
  else if (coat) c = c.map((hex, i) => i === 4 ? (['black', 'brown'].includes(coat) ? lite(recolour(hex, COATS[coat]), .45) : recolour(hex, COATS[coat])) : recolour(hex, COATS[coat]));
  const [back, side, belly, fin, acc] = c;
  const deep = base.z0 >= 60 || ['Anglerfish', 'Lanternfish', 'Gulper Eel'].includes(base.name);
  const special = f.r === 5 || /Ancient|Ember|Abyss|Frost/.test(n);
  const glow = /Ember/.test(n) ? '#ff8a1e' : /Frost/.test(n) ? '#c8f6ff' : ghost ? '#aef4ff' : { Anglerfish: '#fff27a', Frogfish: '#fff27a', Viperfish: '#ffe98a', 'Gulper Eel': '#ff8ccc', 'Electric Ray': '#8fe8ff', Dragonfish: '#ff5a7a', Megalodon: '#ff5a3c', Kraken: '#ff8ad8', 'Abyss Dragon': '#b06cff', Leviathan: '#5affd8', Dunkleosteus: '#ffc04a', Plesiosaur: '#c8ff6a', 'Sea Serpent': '#8affc0', Hippocampus: '#9ffcf0' }[base.name] || '#7ff4ff';
  return {
    name: n, back, side, belly, fin, acc, metal, ghost, albino, special, glow,
    line: ghost ? '#3f7f9c' : albino ? '#a8766e' : mix(dark(back, .62), '#101828', .25),
    spot: coat ? dark(back, .5) : '#1d2433',
    glowEye: ghost || deep,
    iris: ghost ? '#3fd8f0' : metal === 'gold' ? '#d97a08' : deep ? glow : base.name.includes('Shark') ? '#4a5a6a' : ['#e8a21c', '#d8dee8', '#e86a1c', '#5cc48c'][n.length % 4],
    pale,
  };
}

// Weathering, frost, embers and the light of old things, laid over the finished drawing.
function finishing(S, k, f) {
  const rnd = seeded(f.name), n = f.name;
  const b = S.main;
  if (k.metal) for (let i = 0; i < 4; i++) { const x = b.x0 + b.w * (.25 + rnd() * .55), y = b.y0 + b.h * (.25 + rnd() * .35), a = 3 + rnd() * 3; S.path(`M${R(x - a)} ${R(y)}Q${R(x)} ${R(y)} ${R(x)} ${R(y - a)}Q${R(x)} ${R(y)} ${R(x + a)} ${R(y)}Q${R(x)} ${R(y)} ${R(x)} ${R(y + a)}Q${R(x)} ${R(y)} ${R(x - a)} ${R(y)}Z`, { fill: '#ffffff', clip: b.clip }); }
  if (/Frost/.test(n) && !/Dragon/.test(n)) for (let i = 0; i < 9; i++) { const x = -60 + i * 13, y = -26 + Math.abs(i - 4) * 2; S.path(`M${x - 4} ${y + 8}L${x} ${y - 8 - (i % 3) * 4}L${x + 5} ${y + 8}Z`, { fill: '#e8fbff', stroke: '#4a93b8', sw: 1, op: .9 }); }
  if (/Ancient/.test(n)) for (let i = 0; i < 7; i++) { const x = -60 + rnd() * 120, y = -14 + rnd() * 28; S.path(`M${R(x)} ${R(y)}L${R(x - 9)} ${R(y + 4)}L${R(x - 15)} ${R(y + 2)}`, { stroke: '#d8d0b8', sw: 1.6, sop: .85 }); }
  if (k.ghost) for (let i = 0; i < 14; i++) S.circle(b.x0 + b.w * rnd(), b.y0 + b.h * rnd(), 1 + rnd() * 2, { fill: '#e8ffff', op: .8, clip: b.clip });
}

function illustrate(f) {
  const base = f.base || f, coat = f.base && (VARIANTS[base.name] || []).find(v => v[0] === f.name)?.[1];
  const S = sheet(), k = palette(f, base, coat);
  DRAW[base.name](S, k);
  finishing(S, k, f);
  return S.done();
}
const started = performance.now();
for (const f of FISH) ART[f.art] = illustrate(f);
window.fishArtMs = Math.round(performance.now() - started);

// ---------- The angler, the bucket and everything dragged off the sea floor ----------
const mat = (back, side, belly, extra) => ({ back, side, belly, fin: side, acc: belly, line: mix(dark(back, .6), '#101828', .25), glow: '#fff6b0', iris: '#8a5a2a', ...extra });
const shape = (S, k, pts, opts = {}) => bodyOf(S, pts, k, { scale: 0, ...opts });
const corners = list => list.map(([x, y]) => [x, y, 1]);
const stroke = (S, d, colour, sw, sop, clip) => S.path(d, { stroke: colour, sw, sop, clip });
const gleam = (S, x, y, r) => S.path(`M${x - r} ${y}Q${x} ${y} ${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Z`, { fill: '#ffffff' });
const flecks = (S, clip, seed, n, x0, y0, w, h, colour, r, op = .7) => { const rnd = seeded(seed); for (let i = 0; i < n; i++) S.circle(x0 + rnd() * w, y0 + rnd() * h, r * (.5 + rnd()), { fill: colour, op, clip }); };

// The angler faces right with the rod hand at (118, 170) and boots ending at y 284, on a 200 x 288 sheet.
{
  const S = sheet();
  const coat = mat('#c94300', '#ff6b1a', '#ffa35c'), trousers = mat('#173a9c', '#2563eb', '#5b90f5'), boot = mat('#4a3210', '#805920', '#b5873f'),
    skin = mat('#d98e62', '#ffd2a8', '#ffe6cf'), hat = mat('#c48f00', '#facc15', '#ffe877'), hair = mat('#3c2210', '#6e421e', '#96602f');
  const leg = pts => shape(S, trousers, pts, { line: 6, mark: ({ clip, x0, y0, w, h }) => { stroke(S, `M${x0 + w * .55} ${y0}Q${x0 + w * .4} ${y0 + h * .5} ${x0 + w * .5} ${y0 + h}`, dark(trousers.side, .35), 3, .7, clip); stroke(S, `M${x0} ${y0 + h * .62}Q${x0 + w * .5} ${y0 + h * .74} ${x0 + w} ${y0 + h * .6}`, lite(trousers.side, .3), 3, .6, clip); } });
  leg([[56, 208], [88, 210], [86, 246], [84, 266], [58, 266], [54, 240]]); leg([[94, 208], [128, 206], [136, 244], [138, 266], [110, 268], [102, 244]]);
  for (const [x, y] of [[50, 258], [104, 260]]) shape(S, boot, [[x + 8, y, 1], [x + 34, y, 1], [x + 37, y + 12], [x + 54, y + 16], [x + 56, y + 25, 1], [x + 2, y + 25, 1], [x + 3, y + 10]], { line: 6, mark: ({ clip }) => { stroke(S, `M${x} ${y + 21}L${x + 60} ${y + 21}`, '#2a1c08', 7, 1, clip); stroke(S, `M${x + 6} ${y + 6}L${x + 36} ${y + 6}`, lite(boot.side, .35), 4, .9, clip); } });
  // far arm, tucked behind the coat
  limb(S, { ...coat, side: dark(coat.side, .25) }, [[62, 150], [44, 180], [52, 204]], [24, 20, 16], { line: 6 });
  S.circle(53, 208, 10, { fill: skin.side, stroke: skin.line, sw: 5 });
  shape(S, coat, [[62, 132], [96, 124], [122, 134], [136, 164], [140, 196], [134, 220, 1], [96, 226], [52, 218, 1], [46, 186], [50, 154]], { line: 7, mark: ({ clip }) => {
    for (const d of ['M70 126Q62 170 72 230', 'M112 128Q122 172 114 232']) { stroke(S, d, '#c8d4de', 15, 1, clip); stroke(S, d, '#ffffff', 9, 1, clip); stroke(S, d, '#b9c8d6', 2, .9, clip); }
    stroke(S, 'M94 132Q100 176 96 228', dark(coat.side, .45), 3.5, .9, clip);
    for (const y of [152, 176, 200]) S.circle(100, y, 3.6, { fill: '#ffe08a', stroke: coat.line, sw: 1.6, clip });
    stroke(S, 'M40 200Q96 214 144 198', dark(coat.side, .35), 9, .85, clip);
    stroke(S, 'M54 190Q66 196 76 190M112 190Q122 196 132 188', dark(coat.side, .45), 3, .9, clip);
  } });
  // hood and collar
  shape(S, coat, [[62, 132], [80, 118], [112, 118], [126, 134], [104, 142], [82, 142]], { line: 6 });
  // back of the head, hair and face
  shape(S, hair, [[60, 66], [96, 56], [108, 92], [88, 124], [66, 118], [54, 92]], { line: 6, mark: ({ clip }) => { for (let i = 0; i < 5; i++) stroke(S, `M${58 + i * 8} 62Q${50 + i * 8} 92 ${62 + i * 8} 122`, lite(hair.side, .25), 2.6, .8, clip); } });
  shape(S, skin, [[78, 62], [112, 60], [130, 76], [132, 88], [142, 97], [132, 102], [128, 118], [110, 132], [90, 128], [76, 108], [74, 82]], { line: 6 });
  shape(S, skin, [[78, 86], [88, 84], [90, 98], [82, 104], [76, 96]], { line: 4 });
  stroke(S, 'M81 92Q87 92 83 99', skin.back, 2.4, 1);
  S.circle(114, 108, 7, { fill: '#ff8f7a', op: .4 });
  stroke(S, 'M108 76Q117 71 126 76', hair.back, 4.4, 1);
  eye(S, skin, 117, 87, 8);
  stroke(S, 'M111 115Q120 121 128 113', '#8a3b22', 3.6, 1);
  stroke(S, 'M132 101Q129 104 126 102', skin.back, 2.4, 1);
  // rain hat: brim, crown, band
  shape(S, hat, [[36, 72], [66, 54], [118, 50], [164, 60, 1], [140, 68], [104, 68], [70, 76], [48, 90], [34, 86, 1]], { line: 6 });
  shape(S, hat, [[62, 58], [64, 30], [82, 14], [108, 15], [124, 32], [128, 56], [96, 58]], { line: 6, mark: ({ clip }) => { stroke(S, 'M58 49Q96 40 132 47', '#2f6f9e', 10, 1, clip); stroke(S, 'M58 45Q96 36 132 43', '#7ab8dc', 2, .9, clip); stroke(S, 'M96 16Q90 30 92 46', dark(hat.side, .22), 2.6, .8, clip); } });
  S.path('M70 42Q62 36 66 28Q74 32 70 42Z', { fill: '#e0483c', stroke: hat.line, sw: 2.4 });
  // near arm reaching to the rod
  stroke(S, 'M70 148Q66 196 112 188', '#5a1c00', 9, .55);
  limb(S, { ...coat, side: '#ff8a3a' }, [[84, 148], [84, 178], [110, 172]], [32, 25, 19], { line: 8 });
  stroke(S, 'M101 165Q105 174 102 183', '#ffffff', 7, 1);
  shape(S, skin, [[106, 162], [118, 159], [130, 164], [131, 176], [122, 182], [108, 180]], { line: 5 });
  stroke(S, 'M118 165Q126 165 129 169M118 172Q126 171 130 174', skin.back, 2.2, .9);
  stroke(S, 'M108 165Q114 156 122 160', skin.line, 7, 1); stroke(S, 'M108 165Q114 156 122 160', skin.side, 3.4, 1);
  ART.angler = S.done([0, 0, 200, 288]);
}
{ // a galvanised bait bucket, on a 64 x 74 sheet
  const S = sheet(), tin = mat('#5c6b7d', '#a7b6c6', '#dfe7ee', { metal: 'silver' });
  stroke(S, 'M9 30Q32 -16 55 30', '#2f3b4a', 5.5, 1); stroke(S, 'M9 30Q32 -16 55 30', '#c4d0da', 2, 1);
  shape(S, tin, corners([[6, 27], [58, 27], [50, 70], [14, 70]]), { line: 4, mark: ({ clip }) => { for (const y of [40, 60]) { stroke(S, `M4 ${y}Q32 ${y + 5} 60 ${y}`, '#5c6b7d', 2.6, .9, clip); stroke(S, `M4 ${y - 2.6}Q32 ${y + 2.4} 60 ${y - 2.6}`, '#ffffff', 1.4, .8, clip); } } });
  shape(S, mat('#22303f', '#31465a', '#4a6278'), [[7, 27], [18, 21], [46, 21], [57, 27], [46, 33], [18, 33]], { line: 3 });
  // a catch peeping out
  S.path('M36 25Q40 8 52 5Q49 13 55 17Q46 17 45 27Z', { fill: '#f7921e', stroke: '#8a3608', sw: 2.4 });
  stroke(S, 'M6 27Q32 40 58 27', '#eef3f7', 3, 1);
  S.circle(9, 30, 3, { fill: '#56667a' }); S.circle(55, 30, 3, { fill: '#56667a' });
  ART.bucket = S.done([0, 0, 64, 74]);
}

const FINDS = {
  junk_boot(S) {
    const leather = mat('#4a2a12', '#8a5a33', '#c08a58'), sole = mat('#1c1209', '#4a2d17', '#6e4a2c');
    shape(S, leather, [[58, 22, 1], [120, 18, 1], [122, 66], [134, 94], [174, 104], [212, 122], [220, 148], [206, 160, 1], [62, 162, 1], [52, 120], [60, 70]], { line: 4, mark: ({ clip }) => {
      flecks(S, clip, 'boot', 110, 50, 20, 170, 140, dark(leather.side, .45), 1.5, .55);
      stroke(S, 'M66 40Q64 100 76 160M140 98Q128 130 132 162', dark(leather.side, .45), 3, .9, clip);
      for (const d of ['M70 42Q68 100 80 158', 'M62 30Q90 38 120 27', 'M176 108Q166 130 170 160']) S.path(d, { stroke: '#e8d3a8', sw: 1.8, sop: .9, clip, fill: 'none' });
      stroke(S, 'M96 118Q112 126 128 112M100 132Q112 136 122 128', dark(leather.side, .5), 2.4, .8, clip);
      S.path('M184 118Q200 112 208 130Q196 124 190 140Q188 126 176 128Z', { fill: '#2a1608', clip }); } });
    shape(S, sole, corners([[52, 156], [214, 152], [222, 168], [206, 178], [56, 180]]), { line: 4 });
    for (let x = 62; x < 210; x += 17) S.path(`M${x} 178L${x + 3} 169L${x + 10} 169L${x + 11} 178Z`, { fill: sole.back });
    shape(S, mat('#24160b', '#3a2414', '#5a3a20'), [[58, 22], [88, 12], [120, 18], [90, 29]], { line: 4 });
    for (let i = 0; i < 4; i++) { const y = 48 + i * 17, x = 106 + i * 5; stroke(S, `M${x - 16} ${y}Q${x} ${y + 12} ${x + 14} ${y + 8}M${x - 14} ${y + 13}Q${x} ${y + 2} ${x + 12} ${y - 4}`, '#ead9b4', 3.6, 1); for (const [a, b] of [[x - 16, y], [x + 13, y + 8]]) S.circle(a, b, 3.6, { fill: '#c9d2da', stroke: '#3c4650', sw: 1.4 }); }
    stroke(S, 'M121 92Q146 84 140 108Q136 122 152 126', '#ead9b4', 3.6, 1);
    limb(S, mat('#1f4d1c', '#4a8a3a', '#8fc46a'), [[66, 30], [40, 52], [48, 88], [30, 116]], [9, 7, 2], { line: 2 });
  },
  junk_rock(S) {
    const stone = mat('#525b66', '#8d949c', '#c2c8ce'), rock = corners([[20, 140], [40, 78], [92, 30], [166, 40], [222, 98], [208, 154], [136, 172], [72, 168]]);
    const b = shape(S, stone, rock, { line: 4.4 });
    for (const [pts, c] of [[[[40, 78], [92, 30], [120, 84], [70, 108]], '#aeb6bf'], [[[92, 30], [166, 40], [120, 84]], '#c8ced5'], [[[166, 40], [222, 98], [160, 112], [120, 84]], '#8a929b'], [[[222, 98], [208, 154], [160, 112]], '#656d77'], [[[160, 112], [208, 154], [136, 172]], '#59616b'], [[[70, 108], [160, 112], [136, 172], [72, 168]], '#7b838d']])
      S.path('M' + pts.map(p => p.join(' ')).join('L') + 'Z', { fill: c, stroke: '#4d545c', sw: 1.6, op: .82, clip: b.clip });
    flecks(S, b.clip, 'rock', 150, 20, 30, 200, 140, '#3f4650', 1.6, .55); flecks(S, b.clip, 'rock2', 60, 20, 30, 200, 140, '#f0f3f6', 1.3, .8);
    stroke(S, 'M120 84L108 112L122 128L112 156M166 40L158 66L176 82', '#353b43', 2.6, 1, b.clip);
    stroke(S, rock && smooth(rock), '#2e353d', 4.4, 1);
    shape(S, mat('#2f5a1e', '#5c8f36', '#a2c96a'), [[52, 66], [92, 30], [132, 36], [120, 52], [104, 46], [94, 64], [78, 56], [68, 74]], { line: 2 });
    for (const [x, y, r] of [[182, 138, 10], [198, 124, 7], [168, 154, 6]]) { S.circle(x, y, r, { fill: '#e6dfd0', stroke: '#6d6450', sw: 2 }); S.circle(x, y, r * .35, { fill: '#5a5040' }); }
  },
  junk_can(S) {
    const tin = mat('#59636e', '#b9c3cc', '#eef2f5', { metal: 'silver' }), can = corners([[28, 36], [132, 36], [132, 168], [110, 180], [80, 183], [50, 180], [28, 168]]);
    shape(S, tin, can, { line: 4, fill: S.lin([[0, '#6b7682'], [.22, '#eef3f7'], [.4, '#aab5c0'], [.62, '#dbe2e8'], [.82, '#8e99a5'], [1, '#5d6772']], 1, 0), mark: ({ clip }) => {
      S.path('M24 70Q80 92 136 70L136 140Q80 162 24 140Z', { fill: S.lin([[0, '#7e2415'], [.25, '#e8715a'], [.45, '#c8452f'], [1, '#6e1e12']], 1, 0), clip });
      stroke(S, 'M24 96Q48 82 70 100T118 98T138 92', '#ffe9b8', 8, 1, clip);
      S.path('M68 118Q84 104 100 118Q84 132 68 118ZM100 118L112 108L110 128Z', { fill: '#ffe9b8', clip });
      for (const y of [50, 58, 164]) stroke(S, `M24 ${y}Q80 ${y + 20} 136 ${y}`, '#66717d', 2.4, .8, clip);
      stroke(S, 'M112 84Q96 108 114 130', '#4a1008', 4, .6, clip); stroke(S, 'M117 84Q101 108 119 130', '#ffb4a4', 2, .8, clip);
      flecks(S, clip, 'rust', 40, 26, 140, 110, 40, '#8a4a1c', 2.2, .75); stroke(S, 'M46 40L44 176', '#ffffff', 7, .55, clip); } });
    shape(S, tin, [[28, 36], [48, 22], [80, 18], [112, 22], [132, 36], [112, 50], [80, 54], [48, 50]], { line: 4 });
    shape(S, mat('#1c232c', '#3a444f', '#66717d'), [[40, 36], [56, 27], [80, 25], [104, 27], [120, 36], [104, 45], [80, 47], [56, 45]], { line: 2.4 });
    shape(S, tin, [[92, 30], [110, 6], [134, 8], [140, 22], [118, 30], [100, 40]], { line: 3.4 });
  },
  junk_bottle(S) {
    const plastic = mat('#3f8ea3', '#bfe8f2', '#effbfe'), body = [[22, 50], [40, 30], [96, 34], [118, 26], [170, 30], [200, 48], [232, 54], [232, 86], [200, 92], [170, 108], [118, 112], [96, 104], [40, 108], [22, 90], [30, 70]];
    shape(S, plastic, body, { line: 4, op: .84, mark: ({ clip }) => {
      S.path('M74 20L140 20Q132 70 140 124L74 124Q82 70 74 20Z', { fill: S.lin([[0, '#3f9a4c'], [.4, '#8fe07a'], [1, '#2f7038']]), clip });
      stroke(S, 'M84 70Q96 52 108 70T132 68', '#f4fff0', 7, 1, clip); S.circle(106, 90, 7, { fill: '#f4fff0', clip });
      for (const x of [52, 64, 156, 170]) stroke(S, `M${x} 24Q${x - 10} 70 ${x} 118`, '#3f8ea3', 2.4, .6, clip);
      stroke(S, 'M30 46Q120 36 214 58', '#ffffff', 9, .85, clip); stroke(S, 'M40 96Q110 102 190 88', '#ffffff', 3.4, .8, clip);
      for (const [x, y, r] of [[170, 76, 4], [184, 62, 2.6], [58, 80, 3], [46, 62, 2]]) { S.circle(x, y, r, { fill: '#dff6fc', stroke: '#3f8ea3', sw: 1.2, clip }); S.circle(x - r * .3, y - r * .3, r * .35, { fill: '#ffffff', clip }); } } });
    shape(S, mat('#1c4f88', '#2f7fd0', '#7ab8f0'), corners([[229, 52], [260, 52], [260, 88], [229, 88]]), { line: 3.6 });
    for (let x = 236; x < 258; x += 6) stroke(S, `M${x} 55L${x} 85`, '#14406e', 2.2, 1);
    shape(S, plastic, corners([[220, 48], [231, 48], [231, 92], [220, 92]]), { line: 2.6 });
  },
  junk_weed(S) {
    const green = mat('#1f4d1c', '#4a8f36', '#9ed06a'), olive = mat('#3c4a12', '#748a24', '#c4d466');
    const fronds = [[olive, [[104, 170], [60, 140], [88, 100], [48, 70], [52, 22]], [20, 26, 22, 18, 4]], [green, [[110, 172], [106, 126], [138, 96], [104, 52], [116, 10]], [22, 28, 24, 18, 4]], [olive, [[118, 170], [166, 150], [140, 110], [184, 70], [172, 26]], [20, 26, 22, 16, 3]], [green, [[100, 174], [54, 172], [44, 128], [18, 108], [20, 76]], [16, 20, 16, 12, 3]], [green, [[120, 174], [172, 176], [182, 134], [208, 118], [204, 88]], [16, 20, 16, 12, 3]]];
    for (const [k, path, w] of fronds) { const r = limb(S, k, path, w, { line: 3 }); spine(S, path, lite(k.side, .4), 2);
      for (let i = 1; i < 9; i++) { const p = along(r.line, i / 9.5), side = i % 2 ? 1 : -1; stroke(S, `M${R(p.x)} ${R(p.y)}Q${R(p.x - p.ty * side * 7)} ${R(p.y + p.tx * side * 7)} ${R(p.x - p.ty * side * 10 + p.tx * 6)} ${R(p.y + p.tx * side * 10 + p.ty * 6)}`, dark(k.side, .35), 1.6, .9); if (i % 3 === 0) { S.circle(p.x - p.ty * side * 9, p.y + p.tx * side * 9, 6, { fill: S.rad([[0, lite(k.belly, .5)], [.6, k.side], [1, k.back]]), stroke: k.line, sw: 2 }); S.circle(p.x - p.ty * side * 9 - 2, p.y + p.tx * side * 9 - 2, 1.6, { fill: '#ffffff' }); } } }
    shape(S, mat('#46505a', '#7b848d', '#b4bcc4'), [[70, 176], [88, 160], [122, 158], [150, 176], [128, 190], [92, 190]], { line: 3 });
  },
  junk_tyre(S) {
    const rubber = mat('#0e1116', '#343a44', '#525965'), ring = (r, rev) => { const p = Array.from({ length: 16 }, (_, i) => [100 + Math.cos(i * Math.PI / 8) * r, 100 + Math.sin(i * Math.PI / 8) * r]); return smooth(rev ? p.reverse() : p); };
    for (let i = 0; i < 22; i++) { const a = i * Math.PI / 11, c = Math.cos(a), s = Math.sin(a), P = (r, d) => `${R(100 + c * r - s * d)} ${R(100 + s * r + c * d)}`; S.path(`M${P(84, -8)}L${P(96, -6)}L${P(96, 7)}L${P(84, 9)}Z`, { fill: '#232830', stroke: '#07090c', sw: 3 }); }
    const d = ring(88) + ring(46, true);
    S.path(d, { fill: S.rad([[.45, '#1a1e25'], [.68, '#4a515e'], [.85, '#2b3039'], [1, '#14171d']]), stroke: '#07090c', sw: 4 });
    for (const [r, c, w] of [[76, '#636b78', 2.4], [60, '#11141a', 4], [54, '#59616e', 2]]) S.path(ring(r), { stroke: c, sw: w });
    stroke(S, 'M42 56Q64 30 100 24', '#ffffff', 7, .28); stroke(S, 'M136 164Q160 148 170 122', '#ffffff', 3, .22);
    for (let i = 0; i < 26; i++) { const a = -2.4 + i * .075; stroke(S, `M${R(100 + Math.cos(a) * 64)} ${R(100 + Math.sin(a) * 64)}L${R(100 + Math.cos(a) * 71)} ${R(100 + Math.sin(a) * 71)}`, '#9aa3b0', 2, .8); }
    limb(S, mat('#1f4d1c', '#4a8a3a', '#8fc46a'), [[44, 150], [22, 130], [34, 96], [16, 70]], [9, 7, 2], { line: 2 });
    for (const [x, y] of [[132, 164], [148, 156]]) { S.circle(x, y, 7, { fill: '#e6dfd0', stroke: '#6d6450', sw: 2 }); S.circle(x, y, 2.4, { fill: '#5a5040' }); }
  },
  find_clam(S) {
    const shell = mat('#9a7048', '#e9d3b4', '#fff5e4'), low = mat('#7c5834', '#cfb08a', '#ecd9bc');
    const fanPts = [[16, 118, 1], [24, 72], [52, 36], [92, 16], [120, 12], [148, 16], [188, 36], [216, 72], [224, 118, 1], [178, 140], [120, 148], [62, 140]];
    shape(S, low, [[30, 122], [120, 140], [210, 122], [186, 158], [120, 172], [54, 158]], { line: 4 });
    shape(S, shell, fanPts, { line: 4, mark: ({ clip }) => {
      for (let i = -5; i <= 5; i++) { const d = `M120 154Q${120 + i * 14} 92 ${120 + i * 23} ${16 + i * i * 3.6}`; stroke(S, d, '#a57c52', 3.4, .85, clip); stroke(S, `M126 154Q${126 + i * 14} 92 ${126 + i * 23} ${16 + i * i * 3.6}`, '#ffffff', 2.4, .65, clip); }
      for (const r of [34, 62, 90]) stroke(S, `M${120 - r} ${150 - r * .45}Q120 ${150 - r * 1.75} ${120 + r} ${150 - r * .45}`, '#b9906a', 2, .75, clip);
      flecks(S, clip, 'clam', 60, 24, 20, 190, 110, '#8a6440', 1.6, .5); } });
    shape(S, shell, corners([[84, 138], [156, 138], [146, 164], [94, 164]]), { line: 3.4 });
    gleam(S, 74, 54, 9);
  },
  find_dollar(S) {
    const sand = mat('#8c7450', '#eddfbc', '#fdf6e2'), disc = Array.from({ length: 18 }, (_, i) => { const a = i * Math.PI / 9, r = 86 - (i % 2) * 1.5; return [100 + Math.cos(a) * r, 100 + Math.sin(a) * r]; });
    const b = shape(S, sand, disc, { line: 4, fill: S.rad([[0, '#fdf4dc'], [.65, '#eddfbc'], [1, '#c2a878']]) });
    flecks(S, b.clip, 'dollar', 190, 14, 14, 172, 172, '#a8906a', 1.3, .6);
    for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * Math.PI * .4, P = (r, o = 0) => [100 + Math.cos(a + o) * r, 100 + Math.sin(a + o) * r], petal = [P(10), P(36, -.26), P(58, -.12), P(62), P(58, .12), P(36, .26)];
      S.path(smooth(petal), { fill: '#d6c194', stroke: '#8c7450', sw: 2.4 }); for (let j = 1; j < 6; j++) for (const s of [-1, 1]) { const q = P(14 + j * 8, s * (.17 - j * .012)); S.circle(q[0], q[1], 1.7, { fill: '#77603c' }); }
      const slot = [P(70, .628 - .07), P(80, .628), P(70, .628 + .07), P(66, .628)]; S.path(smooth(slot), { fill: '#7d6540', stroke: '#5f4a2c', sw: 1.6 }); }
    S.circle(100, 100, 5, { fill: '#8c7450' });
    stroke(S, 'M40 66Q60 34 98 26', '#ffffff', 6, .6);
  },
  find_conch(S) {
    const shell = mat('#a5563a', '#f4b08a', '#ffe3cc'), pink = mat('#c4586a', '#ff9fa8', '#ffd9d0');
    for (const [x, y, dx, dy] of [[78, 48, -10, -28], [112, 34, -2, -30], [148, 34, 8, -28], [182, 48, 18, -22]]) shape(S, shell, [[x - 16, y + 10], [x + dx, y + dy, 1], [x + 16, y + 8]], { line: 3 });
    shape(S, shell, [[14, 96, 1], [46, 72], [74, 46], [128, 30], [180, 44], [214, 74], [222, 112], [190, 140], [134, 154], [96, 148], [70, 124], [40, 112]], { line: 4, mark: ({ clip }) => {
      for (const [x, b] of [[62, 24], [90, 34], [126, 40], [164, 38], [196, 28]]) { stroke(S, `M${x} 24Q${x + b} 92 ${x + b * .3} 164`, '#b8663f', 4, .85, clip); stroke(S, `M${x + 7} 24Q${x + b + 7} 92 ${x + b * .3 + 7} 164`, '#ffe9d6', 3, .8, clip); }
      for (let i = 0; i < 4; i++) stroke(S, `M30 ${62 + i * 22}Q122 ${44 + i * 24} 224 ${74 + i * 18}`, '#d9805a', 2, .7, clip);
      flecks(S, clip, 'conch', 46, 30, 36, 190, 110, '#8a3c22', 2.4, .55); } });
    shape(S, pink, [[78, 128], [118, 98], [166, 88], [208, 108], [196, 132], [160, 144], [112, 146]], { line: 3.4, wet: true, mark: ({ clip }) => S.path('M104 134Q140 108 198 112Q170 136 104 134Z', { fill: '#b8405c', op: .75, clip }) });
    stroke(S, 'M46 100Q38 90 46 82Q58 82 56 96Q50 110 34 104', '#8a3c22', 3, .9);
    gleam(S, 110, 56, 8);
  },
  find_oyster(S) {
    const rough = mat('#47525f', '#8f9bab', '#c3ccd8'), pearly = mat('#b7a8cc', '#ece6f6', '#ffffff');
    const ridges = (clip, y0, y1, seed) => { const rnd = seeded(seed); for (let i = 0; i < 9; i++) stroke(S, `M${10 + i * 4} ${y0 + rnd() * (y1 - y0)}Q${70 + i * 8} ${y0 + rnd() * (y1 - y0)} ${228 - i * 3} ${y0 + rnd() * (y1 - y0)}`, i % 2 ? '#56616f' : '#cdd6e2', 2.4, .75, clip); flecks(S, clip, seed + 'f', 50, 16, y0, 208, y1 - y0, '#3c4654', 2, .5); };
    shape(S, rough, [[20, 110, 1], [22, 66], [50, 32], [92, 14], [128, 22], [164, 16], [204, 40], [222, 72], [220, 110, 1], [168, 124], [72, 124]], { line: 4, mark: ({ clip }) => ridges(clip, 16, 100, 'oy1') });
    shape(S, pearly, [[36, 108], [46, 66], [78, 40], [122, 36], [170, 40], [200, 68], [206, 108], [164, 120], [78, 120]], { line: 2.6, wet: true, mark: ({ clip }) => { stroke(S, 'M46 92Q82 38 180 56', '#b9e4ee', 9, .7, clip); stroke(S, 'M56 108Q100 66 198 92', '#f4c6de', 7, .65, clip); } });
    shape(S, rough, [[14, 118, 1], [70, 126], [120, 132], [170, 126], [228, 118, 1], [212, 150], [176, 176], [120, 184], [64, 176], [28, 150]], { line: 4, mark: ({ clip }) => ridges(clip, 132, 178, 'oy2') });
    shape(S, pearly, [[24, 118], [70, 108], [120, 112], [170, 108], [218, 118], [170, 140], [120, 146], [70, 140]], { line: 3, wet: true });
    S.circle(120, 106, 40, { fill: S.rad([[0, '#fff6ff', .8], [1, '#fff6ff', 0]]) });
    S.circle(120, 108, 26, { fill: S.rad([[0, '#ffffff'], [.45, '#f6f0fb'], [.8, '#cfc0e4'], [1, '#9c8abc']]), stroke: '#8a78a8', sw: 2.4 });
    S.circle(110, 98, 7, { fill: '#ffffff' }); S.circle(130, 119, 3.6, { fill: '#ffffff', op: .8 }); gleam(S, 146, 82, 11);
  },
  find_chest(S) {
    const wood = mat('#54300f', '#9c5c2a', '#c88a4c'), gold = mat('#8a5a00', '#eeb422', '#fff0a8', { metal: 'gold' });
    const grain = (clip, ys) => ys.forEach(y => { stroke(S, `M20 ${y}Q80 ${y - 4} 120 ${y}T220 ${y - 2}`, '#5a3210', 3, .9, clip); stroke(S, `M30 ${y + 9}Q90 ${y + 5} 130 ${y + 10}T214 ${y + 7}`, '#d89a5c', 1.4, .7, clip); });
    const coin = (x, y, r) => { S.circle(x, y, r, { fill: S.rad([[0, '#fff3b0'], [.6, '#f2bc28'], [1, '#a86e00']]), stroke: '#6e4800', sw: 2 }); S.circle(x, y, r * .55, { stroke: '#a86e00', sw: 1.4 }); };
    const band = d => { S.path(d, { stroke: '#6e4800', sw: 17 }); S.path(d, { stroke: S.lin([[0, '#fff0a8'], [.5, '#eeb422'], [1, '#9a6600']]), sw: 11 }); };
    shape(S, wood, [[30, 84, 1], [34, 48], [66, 22], [120, 14], [174, 22], [206, 48], [210, 84, 1], [120, 90]], { line: 4.4, mark: ({ clip }) => grain(clip, [38, 62]) });
    band('M66 26Q60 50 62 84'); band('M174 26Q180 50 178 84');
    shape(S, mat('#22140a', '#3a2412', '#5a3a1e'), corners([[30, 80], [210, 80], [206, 108], [34, 108]]), { line: 3 });
    for (const [x, y, r] of [[52, 94, 11], [72, 88, 12], [92, 94, 13], [112, 85, 13], [134, 92, 12], [154, 86, 13], [174, 95, 12], [190, 90, 10], [102, 102, 11], [144, 102, 11], [66, 104, 10], [182, 106, 9]]) coin(x, y, r);
    S.path('M122 70L136 84L122 98L108 84Z', { fill: S.lin([[0, '#ffb0c0'], [.5, '#e0305a'], [1, '#8a0c30']]), stroke: '#5a0820', sw: 2.4 });
    shape(S, wood, corners([[28, 104], [212, 104], [206, 180], [34, 180]]), { line: 4.4, mark: ({ clip }) => grain(clip, [126, 152]) });
    band('M36 110L204 110'); band('M38 172L202 172'); band('M64 108L66 176'); band('M176 108L174 176');
    for (const x of [44, 92, 148, 196]) for (const y of [110, 172]) S.circle(x, y, 3.4, { fill: '#fff0a8', stroke: '#6e4800', sw: 1.4 });
    shape(S, gold, [[100, 112, 1], [140, 112, 1], [140, 136], [120, 152], [100, 136]], { line: 3 });
    S.circle(120, 128, 5.4, { fill: '#2a1a00' }); S.path('M117 130L123 130L125 142L115 142Z', { fill: '#2a1a00' });
    coin(28, 178, 11); coin(46, 184, 10); coin(208, 180, 11);
    gleam(S, 70, 92, 10); gleam(S, 160, 84, 8); gleam(S, 56, 46, 7);
  },
};
window.drawFinds = list => { for (const j of list) { const S = sheet(); FINDS[j.art](S); ART[j.art] = S.done(); } };
}

// ---------- Sprite bitmaps ----------
// The ocean redraws dozens of fish every frame, so each picture is painted once per size and reused.
const SPRITES = new Map(), VECTORS = new Map();
// Lists show hundreds of small pictures, so each is flattened to a bitmap in spare moments after loading.
// The vector original is kept for the large swimming fish.
const whenIdle = window.requestIdleCallback ? fn => requestIdleCallback(fn, { timeout: 500 }) : fn => setTimeout(fn, 30);
async function flatten(list, i = 0) {
  if (i >= list.length) return;
  const art = list[i].art, img = IMG[art];
  try {
    await img.decode();
    const k = 420 / Math.max(img.naturalWidth, img.naturalHeight), c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    const blob = await new Promise(done => c.toBlob(done));
    const small = new Image(); small.src = URL.createObjectURL(blob);
    await small.decode();
    VECTORS.set(art, img); IMG[art] = small;
  } catch (e) { /* the vector picture stays in use */ }
  whenIdle(() => flatten(list, i + 1));
}
addEventListener('load', () => flatten(FISH));
function spriteBitmap(art, width, scale) {
  const img = VECTORS.get(art) || IMG[art], want = Math.min(1024, Math.max(32, 32 * Math.ceil(width * scale / 32)));
  const key = art + '@' + want;
  let c = SPRITES.get(key);
  if (!c) {
    c = document.createElement('canvas');
    c.width = want; c.height = Math.max(1, Math.round(want * img.naturalHeight / img.naturalWidth));
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    if (SPRITES.size > 700) SPRITES.clear();
    SPRITES.set(key, c);
  }
  return c;
}
