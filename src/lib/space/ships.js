// Browser port of space.py: four spacecraft and a 3D star field rendered as ASCII, shaded like the lily.
// Differences from the terminal version: the camera flies forward (toward -z) as the page scrolls, so each
// ship approaches from the distance and slides out past its side of the screen; ships are faint behind the
// reading column and clearer in the side margins, with no haze characters, so page text stays readable; the lamp follows the camera; there is no violet (the hero lily fills that role).
import { blob, unit, rng, boxPass, clamp01, RAMP, NEON, TINT, LIFT } from '../lily/lily.js';

const FOCAL = 1 / Math.tan((22.5 * Math.PI) / 180); // three.js PerspectiveCamera default fov 45
const LIGHT = unit([-2, 3, 2]); // the old scene's DirectionalLight
const LAMP = [10, 10, 10]; // the old scene's PointLight, here relative to the camera
const SHIP_SCALE = 1.8; // space.py uses 2.3 for a full terminal; smaller on a page of text
// Brightness across the screen: faint over the text column, full in the empty side margins.
const DIM_TEXT = 0.22, DIM_MARGIN = 1;

const WHITE = [0.93, 0.93, 0.96], BLACK = [0.1, 0.1, 0.13], GREY = [0.55, 0.55, 0.6];
const STEEL = [0.78, 0.8, 0.86], GLASS = [0.12, 0.16, 0.28], DARK = [0.3, 0.3, 0.34];
const HYDROLOX = [0.55, 0.75, 1.0], METHALOX = [1.0, 0.5, 0.2]; // exhaust tints: pale blue / orange

// Where each ship waits along the flight path (world units). Alternating sides keeps the page centre clear.
export const SLOTS = [
  [2.4, -0.4, -10], // X-33 VentureStar
  [-2.5, 0.2, -21], // Starship
  [2.3, -0.6, -32], // New Shepard
  [-3.6, -0.5, -43], // ASCA 3.0: rests in the left margin beside Contact at the end of the page
];
export const FLIGHT = 35; // camera travel over the page; the last ship is still in view at the bottom
const WIDE_VIEW = 0.89; // half-width of the view per unit of distance on a 1920x895 screen; SLOTS were placed for it

// ------------------------------------------------------------ small 3x3 matrix helpers
const mul = (A, B) => A.map((r) => [0, 1, 2].map((j) => r[0] * B[0][j] + r[1] * B[1][j] + r[2] * B[2][j]));
const app = (R, v) => [0, 1, 2].map((i) => R[i][0] * v[0] + R[i][1] * v[1] + R[i][2] * v[2]);

/** three.js Euler 'XYZ' order: R = Rx @ Ry @ Rz. */
export function euler(rx, ry, rz) {
  const cx = Math.cos(rx), sx = Math.sin(rx), cy = Math.cos(ry), sy = Math.sin(ry), cz = Math.cos(rz), sz = Math.sin(rz);
  return mul(mul([[1, 0, 0], [0, cx, -sx], [0, sx, cx]], [[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]]), [[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]]);
}

/** Rocket orientation: spin about its own axis, stand nose-up (-z -> +y), tip back by tilt, lean sideways. */
const standing = ({ roll = 0, lean = 0, tilt = 0.3 } = {}) => mul(mul(euler(0, 0, lean), euler(Math.PI / 2 - tilt, 0, 0)), euler(0, 0, roll));

const lin = (a, b, k) => Array.from({ length: k }, (_, i) => a + ((b - a) * i) / (k - 1));

// ------------------------------------------------------------ geometry (nose toward -z, engines at +z)
function piece() {
  const P = [], N = [], C = [], E = [];
  return {
    P, N, C, E,
    add(p, n, c, e = 0) { P.push(p[0], p[1], p[2]); N.push(n[0], n[1], n[2]); C.push(c[0], c[1], c[2]); E.push(e); },
  };
}

/** Push a rows x cols surface grid with normals like np.gradient (central inside, one-sided at edges). */
function pushGrid(out, G, rows, cols, colorAt, emit = 0) {
  const at = (i, j) => G[i * cols + j];
  for (let i = 0; i < rows; i++) {
    const i0 = Math.max(i - 1, 0), i1 = Math.min(i + 1, rows - 1);
    for (let j = 0; j < cols; j++) {
      const j0 = Math.max(j - 1, 0), j1 = Math.min(j + 1, cols - 1);
      const a = at(i, j1), b = at(i, j0), c = at(i1, j), d = at(i0, j);
      const g1 = [0, 1, 2].map((k) => (a[k] - b[k]) / (j1 - j0 || 1));
      const g0 = [0, 1, 2].map((k) => (c[k] - d[k]) / (i1 - i0 || 1));
      const n = unit([g1[1] * g0[2] - g1[2] * g0[1], g1[2] * g0[0] - g1[0] * g0[2], g1[0] * g0[1] - g1[1] * g0[0]]);
      const p = at(i, j);
      out.add(p, n, colorAt(p[0], p[1], p[2], i / Math.max(rows - 1, 1)), emit);
    }
  }
}

/** Body along z: slice k is an ellipse of half-width w[k], height ht[k] above the axis and hb[k] below. */
function loft(out, z, w, ht, hb, colorAt, m = 72) {
  const G = [];
  for (let k = 0; k < z.length; k++) {
    for (let j = 0; j < m; j++) {
      const th = (2 * Math.PI * j) / (m - 1), s = Math.sin(th);
      G.push([w[k] * Math.cos(th), s * (s > 0 ? ht[k] : hb[k]), z[k]]);
    }
  }
  pushGrid(out, G, z.length, m, colorAt);
}

/** Flat elliptical end plate at z0, same cross-section as loft(). */
function cap(out, z0, w, ht, hb, color, k = 14) {
  loft(out, Array(k).fill(z0), lin(w, 1e-3, k), lin(ht, 1e-3, k), lin(hb, 1e-3, k), () => color);
}

/** Flat fin / flap / wing: a->b root chord, d->c tip chord; `edge` paints the a-d leading edge. */
function panel(out, a, b, c, d, color, edge = null, { nu = 40, nv = 30, mirror = false } = {}) {
  if (mirror) [a, b, c, d] = [a, b, c, d].map((p) => [-p[0], p[1], p[2]]); // render is two-sided, so this mirrors cleanly
  const G = [];
  for (let i = 0; i < nu; i++) {
    const u = i / (nu - 1);
    for (let j = 0; j < nv; j++) {
      const v = j / (nv - 1);
      G.push([0, 1, 2].map((k) => (1 - v) * ((1 - u) * a[k] + u * b[k]) + v * ((1 - u) * d[k] + u * c[k])));
    }
  }
  pushGrid(out, G, nu, nv, (x, y, z, u) => (edge && u < 0.18 ? edge : color));
}

function flame(out, x, y, z0, r, length, tint) {
  blob({ add: (p, n, c) => out.add(p, n, c, 1) }, [x, y, z0 + length * 0.8], [r, r, length], [1, 1, 0.95], tint, 28);
}

/** Freeze a piece: turn it to its resting orientation and scale it. */
function assemble(out, R) {
  const n = out.E.length;
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const p = app(R, [out.P[i * 3], out.P[i * 3 + 1], out.P[i * 3 + 2]]);
    const q = app(R, [out.N[i * 3], out.N[i * 3 + 1], out.N[i * 3 + 2]]);
    for (let k = 0; k < 3; k++) { P[i * 3 + k] = p[k] * SHIP_SCALE; N[i * 3 + k] = q[k]; }
  }
  return { P, N, C: Float32Array.from(out.C), E: Float32Array.from(out.E), n };
}

/** Lockheed Martin X-33 VentureStar: triangular lifting body, canted twin fins, linear aerospike. */
function venturestar() {
  const o = piece();
  const t = lin(0, 1, 120);
  const z = t.map((v) => -0.8 + 1.4 * v);
  const w = t.map((v) => 0.035 + 0.5 * v ** 0.85);
  const ht = t.map((v) => 0.025 + 0.19 * v ** 0.5 * (1 - 0.25 * v));
  const hb = t.map((v) => 0.02 + 0.07 * v ** 0.5);
  loft(o, z, w, ht, hb, (x, y, zz) =>
    Math.abs(x + 0.18) < 0.025 ? [0.2, 0.3, 0.7] : zz < -0.74 ? GREY : y < -0.01 ? BLACK : WHITE); // blue livery stripe
  cap(o, 0.6, w[119], ht[119], hb[119], DARK);
  const fin = [[0.22, 0.14, 0.33], [0.24, 0.14, 0.6], [0.37, 0.43, 0.65], [0.33, 0.43, 0.5]];
  const wing = [[0.38, -0.02, 0.3], [0.42, -0.02, 0.6], [0.8, 0.22, 0.63], [0.75, 0.22, 0.52]];
  for (const mirror of [false, true]) {
    panel(o, ...fin, WHITE, BLACK, { mirror });
    panel(o, ...wing, WHITE, BLACK, { mirror });
  }
  blob({ add: (p, n, c) => o.add(p, n, c, 1) }, [0, 0.03, 0.84], [0.36, 0.06, 0.3], [1, 1, 0.95], HYDROLOX, 32); // aerospike sheet
  return assemble(o, euler(1.1, -2.2, 0));
}

/** SpaceX Starship: steel barrel with ring seams, ogive nose, black tile side, 2+2 flaps, 3 Raptors. */
function starship() {
  const o = piece(), R = 0.13;
  const z = lin(-0.8, 0.8, 150);
  const r = z.map((v) => R * (1 - clamp01((-0.42 - v) / 0.38) ** 1.8) ** 0.55 + 0.003);
  loft(o, z, r, r, r, (x, y, zz) => {
    const seam = Math.sin(zz * 70) > 0.93, tiles = y < -0.025;
    return tiles && seam ? [0.2, 0.2, 0.24] : tiles ? BLACK : seam ? [0.55, 0.57, 0.62] : STEEL;
  });
  cap(o, 0.8, R, R, R, GREY);
  for (const mirror of [false, true]) {
    panel(o, [R - 0.01, -0.04, -0.55], [R - 0.01, -0.04, -0.3], [R + 0.15, -0.06, -0.33], [R + 0.12, -0.06, -0.46], DARK, STEEL, { mirror });
    panel(o, [R - 0.01, -0.04, 0.45], [R - 0.01, -0.04, 0.8], [R + 0.23, -0.06, 0.8], [R + 0.19, -0.06, 0.57], STEEL, DARK, { mirror });
  }
  for (const a of [90, 210, 330].map((d) => (d * Math.PI) / 180)) flame(o, 0.05 * Math.cos(a), 0.05 * Math.sin(a), 0.8, 0.045, 0.32, METHALOX);
  return assemble(o, standing({ roll: 1.2, lean: -0.5 }));
}

/** Blue Origin New Shepard: crew capsule with big windows on a white booster, ring fin, wedge fins. */
function newShepard() {
  const o = piece(), R = 0.115, Rc = 0.125;
  const zc = lin(-0.8, -0.25, 70);
  const rc = zc.map((v) => Rc * Math.sqrt(1 - (1 - clamp01((v + 0.8) / 0.22)) ** 2) + 0.003);
  loft(o, zc, rc, rc, rc, (x, y, z) => {
    const th = Math.atan2(y, x);
    if (z > -0.62 && z < -0.48 && Math.cos(5 * th) > 0.25) return GLASS;
    return z < -0.78 || z > -0.28 ? GREY : WHITE;
  });
  const zb = lin(-0.25, 0.8, 110), rb = zb.map(() => R);
  loft(o, zb, rb, rb, rb, (x, y, z) => {
    const th = Math.atan2(y, x);
    if (Math.abs(th - 1.2) < 0.12 && z > -0.1 && z < 0.5) return [0.15, 0.2, 0.45];
    return z > 0.62 ? [0.42, 0.4, 0.42] : WHITE; // sooty aft skirt
  });
  const zr = lin(-0.2, -0.12, 10), rr = zr.map(() => R + 0.035);
  loft(o, zr, rr, rr, rr, () => WHITE); // ring fin
  cap(o, 0.8, R, R, R, GREY);
  for (const a of [45, 135, 225, 315].map((d) => (d * Math.PI) / 180)) {
    const c = Math.cos(a), s = Math.sin(a);
    panel(o, [R * c, R * s, 0.6], [R * c, R * s, 0.8], [(R + 0.1) * c, (R + 0.1) * s, 0.8], [(R + 0.08) * c, (R + 0.08) * s, 0.72],
      WHITE, GREY, { nu: 20, nv: 16 });
  }
  flame(o, 0, 0, 0.8, 0.06, 0.34, METHALOX);
  return assemble(o, standing({ lean: 0.3, tilt: 0.15 }));
}

/** ASCA 3.0 space plane: compact white orbiter, black cockpit glass, delta wings, tail fin, 3 engines. */
function asca() {
  const o = piece();
  const t = lin(0, 1, 110);
  const z = t.map((v) => -0.75 + 1.3 * v);
  const nose = t.map((v) => Math.sqrt(1 - (1 - clamp01(v / 0.3)) ** 2));
  const w = nose.map((v) => 0.17 * v + 0.004), ht = nose.map((v) => 0.14 * v + 0.004), hb = nose.map((v) => 0.09 * v + 0.004);
  loft(o, z, w, ht, hb, (x, y, zz) => {
    if (y > 0.1 && Math.abs(x) < 0.006 && zz > -0.3) return GREY; // payload-door seam
    if (y > 0.05 && zz > -0.62 && zz < -0.47 && Math.abs(x) < 0.09) return GLASS;
    return y < -0.04 ? BLACK : WHITE;
  });
  cap(o, 0.55, w[109], ht[109], hb[109], DARK);
  for (const mirror of [false, true]) panel(o, [0.14, -0.04, -0.2], [0.16, -0.04, 0.52], [0.52, -0.05, 0.52], [0.5, -0.05, 0.36], WHITE, BLACK, { mirror });
  panel(o, [0, 0.12, 0.22], [0, 0.12, 0.55], [0, 0.38, 0.58], [0, 0.38, 0.45], WHITE, BLACK, { nu: 30, nv: 24 });
  for (const x0 of [-0.07, 0, 0.07]) flame(o, x0, 0, 0.55, 0.04, 0.26, HYDROLOX);
  return assemble(o, euler(1.1, 1.0, 0));
}

/** Build order matches SLOTS and spins(). */
export const buildShips = () => [venturestar(), starship(), newShepard(), asca()];

/** Per-ship euler xyz, animated as in space.py. */
function spins(t) {
  const wob = Math.cos(t * 0.3);
  return [
    [0.3, -0.1, 0.06 * wob],
    [0.04 * Math.cos(0.5 * t), -0.3, 0.04 * wob],
    [0.1, 0.4 + 0.3 * Math.sin(0.25 * t), 0.04 * wob],
    [0.2, 0.3, 0.04 * wob],
  ];
}

/** Hovered ship eases toward 1 over about a second; the rest ease back to 0. */
export function react(excite, hit, dt) {
  for (let i = 0; i < excite.length; i++) excite[i] += ((i === hit ? 1 : 0) - excite[i]) * Math.min(1, dt * 2.5);
}

// ------------------------------------------------------------ renderer
export function shipRenderer(ships = buildShips()) {
  const r = rng(3);
  const STARS = 3000;
  const starPos = new Float32Array(STARS * 3), starPh = new Float32Array(STARS);
  for (let i = 0; i < STARS; i++) {
    for (let k = 0; k < 3; k++) starPos[i * 3 + k] = (r() - 0.5) * 500; // randFloatSpread(500)
    starPh[i] = r() * 2 * Math.PI;
  }
  let W = 0, H = 0, zbuf, L, Col, surf, src, tmpA, tmpB, glowNear, glowFar;
  const out = { W: 0, H: 0, chars: [], fg: null, ids: null };

  function blur(a, rad, dst) {
    boxPass(a, tmpA, W, H, 2 * rad, true);
    boxPass(tmpA, tmpB, W, H, rad, false);
    boxPass(tmpB, tmpA, W, H, 2 * rad, true);
    boxPass(tmpA, dst, W, H, rad, false);
  }

  function setSize(w, h) {
    W = Math.max(1, w); H = Math.max(1, h);
    const n = W * H;
    zbuf = new Float32Array(n); L = new Float32Array(n); surf = new Uint8Array(n);
    Col = new Float32Array(n * 3); src = new Float32Array(n * 3);
    tmpA = new Float32Array(n * 3); tmpB = new Float32Array(n * 3);
    glowNear = new Float32Array(n * 3); glowFar = new Float32Array(n * 3);
    Object.assign(out, { W, H, chars: new Array(n).fill(' '), fg: new Uint8ClampedArray(n * 3), ids: new Int8Array(n) });
  }

  /**
   * t in seconds, camZ camera z (0 at the top of the flight, -FLIGHT at the bottom), excite per ship 0..1,
   * column: half-width of the page's text column as a fraction of half the screen (where margins begin).
   */
  function render(t, camZ, excite = [0, 0, 0, 0], column = 0.6) {
    const { chars, ids } = out;
    const S = (H / 2) * FOCAL, cx = W / 2, cy = H / 2;
    const lamp = [LAMP[0], LAMP[1], camZ + LAMP[2]];
    zbuf.fill(Infinity); L.fill(0); Col.fill(0); surf.fill(0); chars.fill(' '); ids.fill(-1);
    const sp = spins(t);
    // Portrait screens see a much narrower slice of the scene: pull the flight paths toward the centre and
    // shrink the ships a little so they fly through the frame instead of beside it. 1 on a wide desktop.
    const spread = Math.min(1, W / (4 * S) / WIDE_VIEW), size = 0.6 + 0.4 * spread;

    ships.forEach((m, si) => {
      const slot = SLOTS[si], pos = [slot[0] * spread, slot[1], slot[2]], dc = camZ - pos[2];
      if (dc < -4 || dc > 80) return; // wholly behind the camera or too far to matter
      const e = excite[si] || 0, k = size * (1 + 0.05 * e), G = 0.6 * e;
      const R = euler(sp[si][0] + 0.1 * e, sp[si][1], sp[si][2] + 0.25 * e);
      const { P, N, C, E, n } = m;
      for (let i = 0; i < n; i++) {
        const q = i * 3, px = P[q] * k, py = P[q + 1] * k, pz = P[q + 2] * k;
        const wx = R[0][0] * px + R[0][1] * py + R[0][2] * pz + pos[0];
        const wy = R[1][0] * px + R[1][1] * py + R[1][2] * pz + pos[1];
        const wz = R[2][0] * px + R[2][1] * py + R[2][2] * pz + pos[2];
        const x = wx, y = wy, z = wz - camZ, d = -z;
        if (d <= 0.4) continue;
        const ix = Math.trunc(cx + (x / d) * 2 * S), iy = Math.trunc(cy - (y / d) * S);
        if (ix < 0 || ix >= W || iy < 0 || iy >= H) continue;
        const cell = iy * W + ix;
        if (d >= zbuf[cell]) continue; // nearest point per cell wins
        let nx = R[0][0] * N[q] + R[0][1] * N[q + 1] + R[0][2] * N[q + 2];
        let ny = R[1][0] * N[q] + R[1][1] * N[q + 1] + R[1][2] * N[q + 2];
        let nz = R[2][0] * N[q] + R[2][1] * N[q + 1] + R[2][2] * N[q + 2];
        const len = Math.hypot(x, y, z), vx = -x / len, vy = -y / len, vz = -z / len;
        let ndv = nx * vx + ny * vy + nz * vz;
        if (ndv + 1e-9 < 0) { nx = -nx; ny = -ny; nz = -nz; ndv = -ndv; } // two-sided wings and fins
        let lx = lamp[0] - wx, ly = lamp[1] - wy, lz = lamp[2] - wz;
        const ll = Math.hypot(lx, ly, lz) + 1e-9; lx /= ll; ly /= ll; lz /= ll;
        const diff = clamp01(0.55 * clamp01(nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]) + 0.7 * clamp01(nx * lx + ny * ly + nz * lz));
        let hx = vx + LIGHT[0], hy = vy + LIGHT[1], hz = vz + LIGHT[2];
        const hl = Math.hypot(hx, hy, hz) + 1e-9; hx /= hl; hy /= hl; hz /= hl;
        const spec = clamp01(nx * hx + ny * hy + nz * hz) ** 24;
        const rim = (1 - ndv) ** 3;
        const c3 = cell * 3;
        zbuf[cell] = d; ids[cell] = si;
        if (E[i] > 0) {
          const flick = 0.9 + 0.1 * Math.sin(t * 9 + i * 1.7); // engine fire shimmer
          L[cell] = 0.15 + 0.85 * flick + 0.25 * G;
          for (let j = 0; j < 3; j++) Col[c3 + j] = C[q + j] * 1.4 * flick * (1 + G) + G * C[q + j] * 0.5;
        } else {
          L[cell] = 0.2 + 0.55 * diff ** 1.2 + 0.5 * spec + 0.3 * rim + 0.25 * G;
          const sh = 0.45 + 0.8 * diff;
          Col[c3] = C[q] * sh + spec * 0.7 + rim * NEON[0] * (0.7 + G) + G * C[q] * 0.5;
          Col[c3 + 1] = C[q + 1] * sh + spec * 0.8 * 0.7 + rim * NEON[1] * (0.7 + G) + G * C[q + 1] * 0.5;
          Col[c3 + 2] = C[q + 2] * sh + spec * 0.7 + rim * NEON[2] * (0.7 + G) + G * C[q + 2] * 0.5;
        }
      }
    });
    for (let c = 0; c < W * H; c++) {
      if (zbuf[c] < Infinity) { surf[c] = 1; chars[c] = RAMP[Math.min(RAMP.length - 1, Math.max(0, Math.floor(L[c] * RAMP.length)))]; }
    }

    // star field drifts slowly as a group
    const ox = 0.4 * Math.cos(0.15 * t), oy = 0.4 * Math.sin(0.15 * t);
    for (let i = 0; i < STARS; i++) {
      const sd = camZ - starPos[i * 3 + 2];
      if (sd <= 1) continue;
      const ix = Math.trunc(cx + ((starPos[i * 3] + ox) / sd) * 2 * S), iy = Math.trunc(cy - ((starPos[i * 3 + 1] + oy) / sd) * S);
      if (ix < 0 || ix >= W || iy < 0 || iy >= H) continue;
      const cell = iy * W + ix;
      if (sd >= zbuf[cell]) continue;
      const b = Math.min(1, Math.max(0.1, 1.15 - sd / 250)) * (0.65 + 0.35 * Math.sin(t * 0.6 + starPh[i]));
      chars[cell] = b > 0.75 ? '*' : b > 0.45 ? '+' : b > 0.2 ? "'" : '.';
      const v = 0.3 + 0.9 * clamp01(b);
      Col[cell * 3] = 0.85 * v; Col[cell * 3 + 1] = 0.85 * v; Col[cell * 3 + 2] = v;
      L[cell] = 0.3 * b; zbuf[cell] = sd; surf[cell] = 1; ids[cell] = -1;
    }

    // bloom: bright parts bleed light into neighbours
    for (let c = 0; c < W * H; c++) {
      const f = surf[c] ? 0.25 + clamp01(L[c] - 0.35) * 1.6 : 0;
      src[c * 3] = Col[c * 3] * f; src[c * 3 + 1] = Col[c * 3 + 1] * f; src[c * 3 + 2] = Col[c * 3 + 2] * f;
    }
    blur(src, 1, glowNear);
    blur(src, Math.max(2, Math.floor(H / 10)), glowFar);

    const fg = out.fg;
    for (let yy = 0; yy < H; yy++) {
      const dy = (yy - cy) / (H / 2);
      for (let xx = 0; xx < W; xx++) {
        const c = yy * W + xx, g3 = c * 3;
        const gr = glowNear[g3] * 0.55 + glowFar[g3] * 0.9, gg = glowNear[g3 + 1] * 0.55 + glowFar[g3 + 1] * 0.9, gb = glowNear[g3 + 2] * 0.55 + glowFar[g3 + 2] * 0.9;
        let rr, rg, rb;
        if (surf[c]) { rr = Col[g3] * 1.25 + gr * 0.35; rg = Col[g3 + 1] * 1.25 + gg * 0.35; rb = Col[g3 + 2] * 1.25 + gb * 0.35; }
        else continue; // no haze characters: they would add texture behind page text
        const dx = (xx - cx) / cx;
        const edge = Math.abs(dx), u = clamp01((edge - column) / 0.12); // ramps up only outside the text column
        const v = DIM_TEXT + (DIM_MARGIN - DIM_TEXT) * u * u * (3 - 2 * u) * (1 - 0.3 * dy * dy); // smoothstep into the margin
        // grade: pink filter, neon saturation, soft tone map, vignette, posterize (as orchid.py)
        rr = rr * TINT[0] + LIFT[0]; rg = rg * TINT[1] + LIFT[1]; rb = rb * TINT[2] + LIFT[2];
        const m = (rr + rg + rb) / 3;
        fg[g3] = Math.floor((clamp01((1 - Math.exp(-Math.max(0, m + (rr - m) * 1.7) * 2.4)) * v) * 255) / 12) * 12;
        fg[g3 + 1] = Math.floor((clamp01((1 - Math.exp(-Math.max(0, m + (rg - m) * 1.7) * 2.4)) * v) * 255) / 12) * 12;
        fg[g3 + 2] = Math.floor((clamp01((1 - Math.exp(-Math.max(0, m + (rb - m) * 1.7) * 2.4)) * v) * 255) / 12) * 12;
      }
    }
    return out;
  }

  /** Ship under a cell; a 5x3 cell window so sparse wings are easy to hit. -1 for none. */
  function hovered(x, y) {
    const votes = [0, 0, 0, 0];
    for (let j = Math.max(0, y - 1); j <= Math.min(H - 1, y + 1); j++)
      for (let i = Math.max(0, x - 2); i <= Math.min(W - 1, x + 2); i++) if (out.ids[j * W + i] >= 0) votes[out.ids[j * W + i]]++;
    const best = Math.max(...votes);
    return best ? votes.indexOf(best) : -1;
  }

  return { setSize, render, hovered };
}
