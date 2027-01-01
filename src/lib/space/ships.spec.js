import { describe, it, expect } from 'vitest';
import { buildShips, shipRenderer, react, FLIGHT, SLOTS } from './ships.js';

const W = 110, H = 34;
const ships = buildShips();

function frame(camZ, excite) {
  const r = shipRenderer(ships);
  r.setSize(W, H);
  return { r, f: r.render(2, camZ, excite) };
}
const visibleShips = (f) => new Set(Array.from(f.ids).filter((id) => id >= 0));

describe('ASCII ship field', () => {
  it('builds the four ships in slot order', () => {
    expect(ships).toHaveLength(SLOTS.length);
    for (const s of ships) expect(s.n).toBeGreaterThan(5000);
  });

  it('brings every ship into view somewhere along the flight', () => {
    const seen = new Set();
    for (let s = 0; s <= FLIGHT; s += 1) for (const id of visibleShips(frame(-s).f)) seen.add(id);
    expect([...seen].sort()).toEqual([0, 1, 2, 3]);
  });

  it('flies every ship through the frame on a portrait phone screen', () => {
    const r = shipRenderer(ships);
    r.setSize(70, 75); // 375x812 at the small-screen glyph size
    const cells = [0, 0, 0, 0];
    for (let s = 0; s <= FLIGHT; s += 0.5) for (const id of r.render(2, -s).ids) if (id >= 0) cells[id]++;
    for (const n of cells) expect(n).toBeGreaterThan(3000);
  });

  it('keeps the last ship on screen at the bottom of the page', () => {
    expect(visibleShips(frame(-FLIGHT).f).has(3)).toBe(true);
  });

  it('finds the hovered ship and eases the reaction in and out', () => {
    const { r, f } = frame(-4);
    const cell = Array.from(f.ids).indexOf(0);
    expect(cell).toBeGreaterThanOrEqual(0);
    expect(r.hovered(cell % W, Math.floor(cell / W))).toBe(0);
    expect(r.hovered(0, 0)).toBe(-1);

    const excite = [0, 0, 0, 0];
    for (let i = 0; i < 60; i++) react(excite, 0, 1 / 30);
    expect(excite[0]).toBeGreaterThan(0.9);
    expect(Math.max(...excite.slice(1))).toBe(0);
    for (let i = 0; i < 150; i++) react(excite, -1, 1 / 30);
    expect(excite[0]).toBeLessThan(0.05);
  });

  it('stays faint behind the reading column and clearer at the sides', () => {
    const brightest = (f, x0, x1) => {
      let m = 0;
      for (let y = 0; y < H; y++) for (let x = x0; x < x1; x++) m = Math.max(m, f.fg[(y * W + x) * 3], f.fg[(y * W + x) * 3 + 2]);
      return m;
    };
    let centre = 0, sides = 0;
    for (let s = 0; s <= FLIGHT; s += 2) {
      const { f } = frame(-s);
      centre = Math.max(centre, brightest(f, 45, 65));
      sides = Math.max(sides, brightest(f, 0, 12), brightest(f, W - 12, W));
    }
    expect(centre).toBeLessThanOrEqual(80);
    expect(sides).toBeGreaterThan(centre);
  });
});
