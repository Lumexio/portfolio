// Browser port of the numpy ASCII renderer in orchid.py + lily.py.
// Differences from the terminal version: no scanlines or flicker, a zoom option, and the
// space backdrop fades to transparent in an ellipse so the canvas has no visible edge.

export const RAMP = '.,:;=+*#%@'; // surface brightness, dark -> bright
export const HAZE = ' .:-'; // glow-only cells around the flower
const DIST = 3.6;
const TILT = -0.8;
const SPIN = 0.55;
const LIGHT = unit([-0.45, 0.75, -0.5]);
export const NEON = [1.0, 0.25, 0.85];
export const TINT = [1.0, 0.8, 0.96];
export const LIFT = [0.05, 0.0, 0.035];
const SPEC = [1.0, 0.7, 0.95];
const SPACE_TOP = [0.07, 0.02, 0.12], SPACE_BOT = [0.02, 0.0, 0.05];

const THROAT = [0.8, 1.0, 0.55];
const BLUE = [0.5, 1.0, 0.9];
const DEEP = [1.0, 0.05, 0.5];
const SPOT = [0.45, 0.0, 0.22];
const FRECKLE = 0.8; // lily.py uses 0.72; fewer freckles keep the tepals readable at small sizes

export function unit(v) {
  const l = Math.hypot(v[0], v[1], v[2]) + 1e-9;
  return [v[0] / l, v[1] / l, v[2] / l];
}
export const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);

// ------------------------------------------------------------ geometry
function cloud() {
  const P = [], N = [], C = [];
  return { P, N, C, add(p, n, c) { P.push(p[0], p[1], p[2]); N.push(n[0], n[1], n[2]); C.push(c[0], c[1], c[2]); } };
}

/** Parametric petal in the XZ plane, pointing at angle phi, face up (+Y). */
function petal(out, phi, L, W, curl, cup, lift, c0, c1, o = {}) {
  const { p = 1, ruffle = 0, veins = 0, nu = 110, nv = 56, r0 = 0.05, rise = 0, shade } = o;
  const cp = Math.cos(phi), sp = Math.sin(phi);
  const pos = new Float64Array(nu * nv * 3);
  for (let i = 0; i < nu; i++) {
    const u = i / (nu - 1);
    const w = W * Math.sin(Math.PI * Math.max(u, 1e-3) ** p) + 0.012;
    const a = r0 + u * L;
    for (let j = 0; j < nv; j++) {
      const v = -1 + (2 * j) / (nv - 1);
      const b = v * w;
      const h = lift + rise * u + curl * u * u + cup * v * v * (w / W) + ruffle * Math.sin(13 * u + 3 * v) * Math.abs(v) ** 3;
      const k = (i * nv + j) * 3;
      pos[k] = a * cp - b * sp;
      pos[k + 1] = h;
      pos[k + 2] = a * sp + b * cp;
    }
  }
  const at = (i, j, c) => pos[(i * nv + j) * 3 + c];
  for (let i = 0; i < nu; i++) {
    const u = i / (nu - 1);
    const i0 = Math.max(i - 1, 0), i1 = Math.min(i + 1, nu - 1);
    for (let j = 0; j < nv; j++) {
      const v = -1 + (2 * j) / (nv - 1);
      const j0 = Math.max(j - 1, 0), j1 = Math.min(j + 1, nv - 1);
      // same as np.gradient: central differences inside, one-sided at the edges
      const gv = [0, 1, 2].map((c) => (at(i, j1, c) - at(i, j0, c)) / (j1 - j0));
      const gu = [0, 1, 2].map((c) => (at(i1, j, c) - at(i0, j, c)) / (i1 - i0));
      const n = unit([gv[1] * gu[2] - gv[2] * gu[1], gv[2] * gu[0] - gv[0] * gu[2], gv[0] * gu[1] - gv[1] * gu[0]]);
      const t = u ** 0.8;
      const vein = 1 - veins * (0.5 + 0.5 * Math.cos(v * 30));
      const edge = Math.abs(v) ** 8 * 0.45;
      let c = [0, 1, 2].map((k) => (c0[k] * (1 - t) + c1[k] * t) * vein + NEON[k] * edge);
      if (shade) c = shade(u, v, c);
      const k = (i * nv + j) * 3;
      out.add([pos[k], pos[k + 1], pos[k + 2]], n, c);
    }
  }
}

/** Ellipsoid coloured c0 at the bottom to c1 at the tip. */
export function blob(out, center, radii, c0, c1, n = 40) {
  for (let i = 0; i < n; i++) {
    const th = (Math.PI * i) / (n - 1);
    for (let j = 0; j < 2 * n; j++) {
      const ph = (2 * Math.PI * j) / (2 * n - 1);
      const d = [Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph)];
      const t = (d[2] + 1) / 2;
      out.add(
        d.map((x, k) => center[k] + x * radii[k]),
        unit(d.map((x, k) => x / radii[k])),
        c0.map((x, k) => x * (1 - t) + c1[k] * t),
      );
    }
  }
}

/** Thin curved stalk along a quadratic Bezier (stamen filaments, pistil). */
function tube(out, p0, p1, p2, r, color, n = 60, m = 8) {
  const c = [];
  for (let i = 0; i < n; i++) {
    const s = i / (n - 1);
    c.push([0, 1, 2].map((k) => (1 - s) ** 2 * p0[k] + 2 * (1 - s) * s * p1[k] + s * s * p2[k]));
  }
  for (let i = 0; i < n; i++) {
    const a = c[Math.max(i - 1, 0)], b = c[Math.min(i + 1, n - 1)];
    const t = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
    const ref = Math.abs(t[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
    const n1 = unit([t[1] * ref[2] - t[2] * ref[1], t[2] * ref[0] - t[0] * ref[2], t[0] * ref[1] - t[1] * ref[0]]);
    const n2 = [t[1] * n1[2] - t[2] * n1[1], t[2] * n1[0] - t[0] * n1[2], t[0] * n1[1] - t[1] * n1[0]];
    for (let k = 0; k < m; k++) {
      const th = (2 * Math.PI * k) / m;
      const nn = [0, 1, 2].map((q) => Math.cos(th) * n1[q] + Math.sin(th) * n2[q]);
      out.add(c[i].map((x, q) => x + r * nn[q]), nn, color);
    }
  }
}

/** Lily tepal: sweeps up into a trumpet, then curls back at the tip. */
function tepal(out, phi, W, lift, ruffle) {
  petal(out, phi, 0.95, W, -1.0, 0.07, lift, THROAT, BLUE, {
    p: 0.9, rise: 1.2, ruffle, veins: 0.08, nu: 110, nv: 44,
    shade(u, v, c) {
      if (u > 0.12 && u < 0.55 && Math.sin(u * 97 + v * 13) * Math.sin(v * 41 - u * 29) > FRECKLE) return SPOT;
      const stripe = Math.exp(-((v / 0.35) ** 2)) * clamp01(u * 3);
      const rim = Math.abs(v) ** 3 * 0.35;
      return c.map((x, k) => x * (1 - 0.55 * stripe) + DEEP[k] * 0.55 * stripe + rim);
    },
  });
}

export function buildLily() {
  const out = cloud();
  for (let i = 0; i < 6; i++) {
    const phi = ((60 * i + 15) * Math.PI) / 180;
    const inner = i % 2 === 0;
    tepal(out, phi, inner ? 0.24 : 0.19, inner ? 0.0 : -0.03, inner ? 0.03 : 0.0);
    const tip = [0.42 * Math.cos(phi + 0.5), 0.55, 0.42 * Math.sin(phi + 0.5)];
    tube(out, [0, 0.03, 0], [0.12 * Math.cos(phi + 0.5), 0.45, 0.12 * Math.sin(phi + 0.5)], tip, 0.012, [0.85, 1.0, 0.7]);
    blob(out, tip, [0.035, 0.022, 0.035], [0.9, 0.35, 0.08], [0.7, 0.2, 0.05], 14);
  }
  tube(out, [0, 0.03, 0], [0.05, 0.4, 0.0], [0.03, 0.7, 0.02], 0.018, [0.8, 1.0, 0.6]);
  for (let k = 0; k < 3; k++) {
    const a = (2 * Math.PI * k) / 3;
    blob(out, [0.03 + 0.025 * Math.cos(a), 0.71, 0.02 + 0.025 * Math.sin(a)], [0.025, 0.02, 0.025], [0.6, 0.95, 0.5], [0.9, 1.0, 0.8], 12);
  }
  return { P: Float32Array.from(out.P), N: Float32Array.from(out.N), C: Float32Array.from(out.C), n: out.P.length / 3 };
}

// ------------------------------------------------------------ helpers
export function rng(seed) {
  // mulberry32: small seeded PRNG so motes and stars stay put between reloads
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeMotes(n = 70) {
  const r = rng(7);
  return Array.from({ length: n }, () => {
    const ang = r() * 2 * Math.PI, rad = 1.2 + r() * 0.9;
    return { x: rad * Math.cos(ang), y: -0.5 + r() * 1.4, z: rad * Math.sin(ang), ph: r() * 2 * Math.PI, spd: 1.5 + r() * 2.5 };
  });
}

/** Centered box mean with zero padding (numpy box() in orchid.py), 3 interleaved channels. */
export function boxPass(src, dst, W, H, r, horizontal) {
  const d = 2 * r + 1;
  const len = horizontal ? W : H, lines = horizontal ? H : W;
  for (let line = 0; line < lines; line++) {
    const idx = (p) => (horizontal ? line * W + p : p * W + line) * 3;
    for (let k = 0; k < 3; k++) {
      let s = 0;
      for (let p = 0; p <= Math.min(r, len - 1); p++) s += src[idx(p) + k];
      for (let p = 0; p < len; p++) {
        dst[idx(p) + k] = s / d;
        if (p + r + 1 < len) s += src[idx(p + r + 1) + k];
        if (p - r >= 0) s -= src[idx(p - r) + k];
      }
    }
  }
}

// ------------------------------------------------------------ renderer
export function lilyRenderer(model = buildLily(), { zoom = 1 } = {}) {
  const motes = makeMotes();
  let W = 0, H = 0;
  let zbuf, L, Col, surf, src, tmpA, tmpB, glowNear, glowFar, starMask, starPh;
  const out = { W: 0, H: 0, chars: [], fg: null, halo: null };

  // two box passes ~ gaussian; 2x wider horizontally because cells are tall
  function blur(a, r, dst) {
    boxPass(a, tmpA, W, H, 2 * r, true);
    boxPass(tmpA, tmpB, W, H, r, false);
    boxPass(tmpB, tmpA, W, H, 2 * r, true);
    boxPass(tmpA, dst, W, H, r, false);
  }

  function setSize(w, h) {
    W = Math.max(1, w); H = Math.max(1, h);
    const n = W * H;
    zbuf = new Float32Array(n); L = new Float32Array(n); surf = new Uint8Array(n);
    Col = new Float32Array(n * 3); src = new Float32Array(n * 3);
    tmpA = new Float32Array(n * 3); tmpB = new Float32Array(n * 3);
    glowNear = new Float32Array(n * 3); glowFar = new Float32Array(n * 3);
    const r = rng(W * 1000 + H);
    starMask = new Uint8Array(n); starPh = new Float32Array(n);
    for (let i = 0; i < n; i++) { starMask[i] = r() < 0.025 ? 1 : 0; starPh[i] = r() * 2 * Math.PI; }
    Object.assign(out, { W, H, chars: new Array(n).fill(' '), fg: new Uint8ClampedArray(n * 3), halo: new ImageData(W, H) });
  }

  // grade: pink filter, neon saturation, soft tone map (same curve as orchid.py); writes into g3out
  const g3out = new Float32Array(3);
  function grade(r, g, b, lift) {
    r = r * TINT[0] + (lift ? LIFT[0] : 0); g = g * TINT[1] + (lift ? LIFT[1] : 0); b = b * TINT[2] + (lift ? LIFT[2] : 0);
    const m = (r + g + b) / 3;
    g3out[0] = 1 - Math.exp(-Math.max(0, m + (r - m) * 1.7) * 2.4);
    g3out[1] = 1 - Math.exp(-Math.max(0, m + (g - m) * 1.7) * 2.4);
    g3out[2] = 1 - Math.exp(-Math.max(0, m + (b - m) * 1.7) * 2.4);
    return g3out;
  }

  /**
   * t in seconds; yaw/pitch in radians, added on top of the automatic spin and tilt.
   * view (optional, in cells): cx/cy flower centre, S scale, hw/hh half-size of the flower's box.
   * Vignette, backdrop and bloom follow the flower's box, so the canvas can be much larger than
   * the flower without visible edges. Without a view the flower fills the canvas as in orchid.py.
   */
  function render(t, yaw = 0, pitch = 0, view = {}) {
    const { P, N, C, n } = model;
    const chars = out.chars;
    const a = t * SPIN + yaw, tilt = TILT + 0.06 * Math.sin(t * 0.7) + pitch;
    const ca = Math.cos(a), sa = Math.sin(a), ct = Math.cos(tilt), st = Math.sin(tilt);
    // R = Rx(tilt) @ Ry(a)
    const r00 = ca, r02 = sa, r10 = st * sa, r11 = ct, r12 = -st * ca, r20 = -ct * sa, r21 = st, r22 = ct * ca;
    const oy = 0.08 * Math.sin(t * 1.1);
    const {
      cx = W / 2, cy = H / 2 + H * 0.04, S = Math.min(W * 0.62, H * 1.9) * zoom, hw = W / 2, hh = H / 2,
    } = view;

    zbuf.fill(Infinity); L.fill(0); Col.fill(0); surf.fill(0); chars.fill(' ');

    for (let i = 0; i < n; i++) {
      const q = i * 3, px = P[q], py = P[q + 1], pz = P[q + 2];
      const x = r00 * px + r02 * pz, y = r10 * px + r11 * py + r12 * pz + oy, z = r20 * px + r21 * py + r22 * pz + DIST;
      const ix = Math.trunc(cx + (x / z) * 2 * S), iy = Math.trunc(cy - (y / z) * S);
      if (ix < 0 || ix >= W || iy < 0 || iy >= H) continue;
      const cell = iy * W + ix;
      if (z >= zbuf[cell]) continue; // nearest point per cell wins
      let nx = r00 * N[q] + r02 * N[q + 2], ny = r10 * N[q] + r11 * N[q + 1] + r12 * N[q + 2], nz = r20 * N[q] + r21 * N[q + 1] + r22 * N[q + 2];
      const len = Math.hypot(x, y, z), vx = -x / len, vy = -y / len, vz = -z / len;
      let ndv = nx * vx + ny * vy + nz * vz;
      if (ndv + 1e-9 < 0) { nx = -nx; ny = -ny; nz = -nz; ndv = -ndv; } // two-sided petals
      const diff = clamp01(nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]);
      let hx = vx + LIGHT[0], hy = vy + LIGHT[1], hz = vz + LIGHT[2];
      const hl = Math.hypot(hx, hy, hz) + 1e-9; hx /= hl; hy /= hl; hz /= hl;
      const spec = clamp01(nx * hx + ny * hy + nz * hz) ** 24;
      const rim = (1 - ndv) ** 3;
      zbuf[cell] = z;
      L[cell] = 0.06 + 0.6 * diff ** 1.2 + 0.5 * spec + 0.3 * rim;
      const shade = 0.25 + 0.95 * diff, c3 = cell * 3;
      Col[c3] = C[q] * shade + spec * SPEC[0] * 0.8 + rim * NEON[0] * 0.8;
      Col[c3 + 1] = C[q + 1] * shade + spec * SPEC[1] * 0.8 + rim * NEON[1] * 0.8;
      Col[c3 + 2] = C[q + 2] * shade + spec * SPEC[2] * 0.8 + rim * NEON[2] * 0.8;
    }
    for (let c = 0; c < W * H; c++) {
      if (zbuf[c] < Infinity) { surf[c] = 1; chars[c] = RAMP[Math.min(RAMP.length - 1, Math.max(0, Math.floor(L[c] * RAMP.length)))]; }
    }

    // floating sparkles orbiting with the flower
    for (const m of motes) {
      const my0 = m.y + 0.12 * Math.sin(t * 0.9 + m.ph);
      const x = r00 * m.x + r02 * m.z, y = r10 * m.x + r11 * my0 + r12 * m.z + oy, z = r20 * m.x + r21 * my0 + r22 * m.z + DIST;
      const ix = Math.trunc(cx + (x / z) * 2 * S), iy = Math.trunc(cy - (y / z) * S);
      if (ix < 0 || ix >= W || iy < 0 || iy >= H || z <= 0.5) continue;
      const cell = iy * W + ix;
      if (z >= zbuf[cell]) continue;
      const tw = 0.5 + 0.5 * Math.sin(t * m.spd + m.ph);
      zbuf[cell] = z; surf[cell] = 1; L[cell] = tw;
      chars[cell] = tw > 0.85 ? '*' : tw > 0.5 ? '+' : '.';
      const b = 0.35 + 0.8 * tw;
      Col[cell * 3] = b; Col[cell * 3 + 1] = 0.75 * b; Col[cell * 3 + 2] = b;
    }

    // bloom: bright parts bleed light into neighbours
    for (let c = 0; c < W * H; c++) {
      const f = surf[c] ? 0.25 + clamp01(L[c] - 0.35) * 1.6 : 0;
      src[c * 3] = Col[c * 3] * f; src[c * 3 + 1] = Col[c * 3 + 1] * f; src[c * 3 + 2] = Col[c * 3 + 2] * f;
    }
    blur(src, 1, glowNear);
    blur(src, Math.max(2, Math.floor(hh / 5)), glowFar);

    const fg = out.fg, halo = out.halo.data;
    const top = cy - hh;
    for (let yy = 0; yy < H; yy++) {
      const dy = (yy - cy) / hh, ey = (yy - cy) / (hh * 1.6);
      const sky = clamp01((yy - top) / (2 * hh)); // space gradient runs down the flower's box
      for (let xx = 0; xx < W; xx++) {
        const c = yy * W + xx, g3 = c * 3, p4 = c * 4;
        const gr = glowNear[g3] * 0.55 + glowFar[g3] * 0.9;
        const gg = glowNear[g3 + 1] * 0.55 + glowFar[g3 + 1] * 0.9;
        const gb = glowNear[g3 + 2] * 0.55 + glowFar[g3 + 2] * 0.9;
        const g = Math.max(gr, gg, gb);
        const dx = (xx - cx) / hw;
        const vign = Math.min(1, Math.max(0.15, 1 - 0.6 * (dx * dx + dy * dy)));
        let r = 0, gn = 0, b = 0, v = vign, lit = true;
        if (surf[c]) {
          r = Col[g3] * 1.25 + gr * 0.35; gn = Col[g3 + 1] * 1.25 + gg * 0.35; b = Col[g3 + 2] * 1.25 + gb * 0.35;
        } else if (g > 0.1) {
          chars[c] = HAZE[Math.min(HAZE.length - 1, Math.floor(g * 4))];
          r = gr * 1.7; gn = gg * 1.7; b = gb * 1.7;
        } else {
          const sb = 0.5 + 0.5 * Math.sin(t * 1.7 + starPh[c]);
          if (starMask[c] && sb > 0.25) {
            chars[c] = sb > 0.9 ? '+' : sb > 0.6 ? "'" : '.';
            const k = 0.25 + 0.6 * sb;
            r = 0.75 * k; gn = 0.65 * k; b = k;
            v = Math.max(vign, 0.5); // stars stay faintly visible across the whole hero
          } else lit = false;
        }
        if (lit) {
          const o = grade(r, gn, b, true);
          fg[g3] = Math.floor((clamp01(o[0] * v) * 255) / 12) * 12;
          fg[g3 + 1] = Math.floor((clamp01(o[1] * v) * 255) / 12) * 12;
          fg[g3 + 2] = Math.floor((clamp01(o[2] * v) * 255) / 12) * 12;
        }
        // backdrop: space gradient + halo (dimmer behind glyphs), fading out in a wide ellipse around the flower
        const ex = (xx - cx) / (hw * 1.6);
        const fade = Math.max(0, 1 - ex * ex - ey * ey) ** 1.5;
        if (fade <= 0) { halo[p4 + 3] = 0; continue; }
        const f = surf[c] ? 0.1 : 0.22;
        const o = grade(
          SPACE_TOP[0] + (SPACE_BOT[0] - SPACE_TOP[0]) * sky + gr * f,
          SPACE_TOP[1] + (SPACE_BOT[1] - SPACE_TOP[1]) * sky + gg * f,
          SPACE_TOP[2] + (SPACE_BOT[2] - SPACE_TOP[2]) * sky + gb * f,
          true,
        );
        halo[p4] = clamp01(o[0] * vign) * 255; halo[p4 + 1] = clamp01(o[1] * vign) * 255; halo[p4 + 2] = clamp01(o[2] * vign) * 255;
        halo[p4 + 3] = fade * 255;
      }
    }
    return out;
  }

  return { setSize, render };
}
