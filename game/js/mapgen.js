// mapgen.js — the branching sky-tram route: 15 stops from the first dock
// to the Fog Mother's terminus. Seeded, so a run seed rebuilds the same map.
"use strict";
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const NODE_KINDS = {
  battle: { glyph:"⚔", label:"Battle — fog-wraiths board here" },
  elite:  { glyph:"♛", label:"Elite — a stronger foe, earns a relic" },
  rest:   { glyph:"☕", label:"Rest stop — heal or upgrade a card" },
  shop:   { glyph:"◉", label:"Toll shop — spend gold" },
  event:  { glyph:"?", label:"Mystery — something glitters in the fog" },
  treasure:{ glyph:"✦", label:"Treasure — a free relic" },
  boss:   { glyph:"☠", label:"Terminus — THE FOG MOTHER waits" }
};
const MAP_ROWS = 15;
function generateMap(rng) {
  const rows = [];
  for (let r = 0; r < MAP_ROWS; r++) {
    if (r === MAP_ROWS - 1) { rows.push([{ kind:"boss", x:0.5, next:[] }]); continue; }
    const count = r === 0 ? 3 : 3 + Math.floor(rng() * 2);
    const row = [];
    for (let i = 0; i < count; i++) {
      let kind = "battle";
      const roll = rng();
      if (r === 7) kind = i === 1 ? "treasure" : roll < 0.5 ? "battle" : "event";
      else if (r === MAP_ROWS - 2) kind = "rest";
      else if (r >= 3 && roll < 0.16) kind = "elite";
      else if (r >= 2 && roll < 0.30) kind = "event";
      else if (r >= 2 && roll < 0.42) kind = "shop";
      else if (r >= 3 && roll < 0.54) kind = "rest";
      row.push({ kind, x:(i + 0.5 + (rng() - 0.5) * 0.35) / count, next:[] });
    }
    if (r > 0 && !row.some(n => n.kind === "battle" || n.kind === "elite")) row[0].kind = "battle";
    rows.push(row);
  }
  // Wire each node to the one or two nearest nodes on the next row, then
  // guarantee every node is reachable from somewhere on the row before.
  for (let r = 0; r < MAP_ROWS - 1; r++) {
    const cur = rows[r], nxt = rows[r + 1];
    cur.forEach((node, i) => {
      const sorted = nxt.map((n, j) => [Math.abs(n.x - node.x), j]).sort((a, b) => a[0] - b[0]);
      node.next = [sorted[0][1]];
      if (sorted[1] && rng() < 0.55) node.next.push(sorted[1][1]);
      node.next.sort((a, b) => a - b);
      void i;
    });
    nxt.forEach((node, j) => {
      if (!cur.some(c => c.next.includes(j))) {
        let best = 0, bd = 9;
        cur.forEach((c, i) => { const d = Math.abs(c.x - node.x); if (d < bd) { bd = d; best = i; } });
        cur[best].next.push(j); cur[best].next.sort((a, b) => a - b);
      }
    });
  }
  return rows;
}
function shuffle(rng, arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const t = a[i]; a[i] = a[j]; a[j] = t;
  }
  return a;
}
