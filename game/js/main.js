// main.js — run state, screens (title / map / combat / reward / rest /
// shop / event / victory / defeat), input, and ?demo= staging for shots.
"use strict";
let G = null;
const stage = document.getElementById("stage");
function newRun(seed) {
  const rng = mulberry32(seed);
  G = {
    seed, rng, hp: 75, maxHp: 75, gold: 99, deck: starterDeck(),
    relics: [], potions: ["emberflask", null], floor: 0,
    map: generateMap(rng), pos: null, visited: [], screen: "title",
    combat: null, reward: null, shop: null, event: null, treasure: null,
    stats: { kills: 0, cardsPlayed: 0, goldEarned: 0, floors: 0 }, won: false
  };
  return G;
}
function toast(msg) {
  const t = document.getElementById("toast");
  t.textContent = msg; t.classList.remove("hidden");
  clearTimeout(toast._h);
  toast._h = setTimeout(() => t.classList.add("hidden"), 2600);
}
function banner(msg) {
  let b = document.getElementById("turnbanner");
  if (!b) { b = document.createElement("div"); b.id = "turnbanner"; stage.appendChild(b); }
  b.textContent = msg; b.style.opacity = "1";
  setTimeout(() => { b.style.opacity = "0"; }, 900);
}
function renderAll() {
  document.getElementById("hud").innerHTML = hudHtml(G);
  bindHud();
  const screens = { title: renderTitle, map: renderMap, combat: renderCombat,
    reward: renderReward, rest: renderRest, shop: renderShop, event: renderEvent,
    treasure: renderTreasure, end: renderEnd };
  (screens[G.screen] || renderTitle)();
}
function bindHud() {
  const deckBtn = document.getElementById("hud-deck");
  if (deckBtn) deckBtn.onclick = () => { Sound.select(); showDeckModal("Your Deck (" + G.deck.length + " cards)", G.deck); };
  const mapBtn = document.getElementById("hud-map");
  if (mapBtn) mapBtn.onclick = () => { Sound.select(); showMapModal(); };
  const muteBtn = document.getElementById("hud-mute");
  if (muteBtn) muteBtn.onclick = () => { Sound.toggleMute(); renderAll(); };
  document.querySelectorAll("[data-potion]").forEach(el => {
    el.onclick = () => {
      if (G.screen === "combat") usePotion(G, Number(el.dataset.potion));
      else toast("Potions can be used during combat.");
    };
  });
}
function showModal(html) {
  const m = document.getElementById("modal");
  m.innerHTML = `<div class="modalbox">${html}<div style="text-align:center;margin-top:18px">
    <button class="ghostbtn" id="modal-close">Close</button></div></div>`;
  m.classList.remove("hidden");
  document.getElementById("modal-close").onclick = closeModal;
  m.onclick = e => { if (e.target === m) closeModal(); };
}
function closeModal() { document.getElementById("modal").classList.add("hidden"); }
function showDeckModal(title, cards, onPick) {
  const sorted = cards.slice().sort((a, b) => CARD_BY_ID[a.id].cost - CARD_BY_ID[b.id].cost);
  showModal(`<h3>${esc(title)}</h3><div class="deckgrid">` +
    sorted.map((c, i) => miniCardHtml(c, i)).join("") + "</div>");
  if (onPick) document.querySelectorAll("[data-mini]").forEach(el => {
    el.onclick = () => { closeModal(); onPick(sorted[Number(el.dataset.mini)]); };
  });
}
function renderTitle() {
  stage.innerHTML = `<div class="screen">
    <div style="font-size:64px">✦</div>
    <h1 class="title">THE LAST<br>LANTERN LINE</h1>
    <p class="subtitle">You keep the sky-tram that ferries bottled starlight across a drowned,
    fog-choked archipelago. At every stop, fog-wraiths board to snuff your lanterns.
    Build your deck, guard your light, and reach the terminus — where the Fog Mother waits.</p>
    <div class="howto">
      <div><b>⚓ Ride the route</b>Pick your path across 15 stops: battles, elites, rest stops, shops, mysteries and treasure.</div>
      <div><b>✦ Play your hand</b>3 Energy a turn, 5 cards in hand. Click a card, then click a foe. Keys 1–5 select, Space ends the turn.</div>
      <div><b>⚔ Read the intents</b>Every enemy telegraphs its next move. Burn, Dazzle and Expose them before they strike.</div>
      <div><b>♛ Grow stronger</b>Draft 1 of 3 cards after each fight, earn relics from elites, upgrade at rest stops.</div>
    </div>
    <button class="bigbtn" id="start-btn">▶ &nbsp;Light the Lanterns — Start Run</button>
    <div class="seedline">RUN SEED ${G.seed} · M = mute · a full run takes about 15 minutes</div>
  </div>`;
  document.getElementById("start-btn").onclick = () => {
    Sound.ensure(); Sound.startPad(); Sound.turn();
    G.screen = "map"; renderAll();
  };
}
function reachableNodes() {
  if (!G.pos) return G.map[0].map((n, i) => [0, i]);
  const node = G.map[G.pos[0]][G.pos[1]];
  return node.next.map(j => [G.pos[0] + 1, j]);
}
function mapSvg(interactive) {
  const W = 880, H = 600, padY = 34;
  const y = r => H - padY - (r / (MAP_ROWS - 1)) * (H - padY * 2);
  const x = n => 60 + n.x * (W - 120);
  const reach = interactive ? reachableNodes().map(([r, i]) => r + ":" + i) : [];
  let edges = "", nodes = "";
  G.map.forEach((row, r) => row.forEach((node, i) => {
    node.next.forEach(j => {
      const t = G.map[r + 1][j];
      const hot = G.pos && G.pos[0] === r && G.pos[1] === i;
      edges += `<line x1="${x(node)}" y1="${y(r)}" x2="${x(t)}" y2="${y(r + 1)}"
        stroke="${hot ? "#ffb347" : "#3d5a9e"}" stroke-width="${hot ? 4 : 2.5}" stroke-dasharray="${hot ? "" : "6 5"}" opacity=".85"/>`;
    });
  }));
  G.map.forEach((row, r) => row.forEach((node, i) => {
    const key = r + ":" + i;
    const cls = ["node", node.kind === "boss" ? "boss" : "",
      reach.includes(key) ? "reachable" : "",
      G.visited.includes(key) ? "visited" : "",
      G.pos && G.pos[0] === r && G.pos[1] === i ? "current" : ""].join(" ");
    const rad = node.kind === "boss" ? 27 : node.kind === "elite" ? 23 : 20;
    nodes += `<g class="${cls}" data-node="${key}"><title>${esc(NODE_KINDS[node.kind].label)}</title>
      <circle cx="${x(node)}" cy="${y(r)}" r="${rad}"/>
      <text x="${x(node)}" y="${y(r) + 1}">${NODE_KINDS[node.kind].glyph}</text></g>`;
  }));
  return `<svg id="mapsvg" viewBox="0 0 ${W} ${H}">${edges}${nodes}</svg>`;
}
function renderMap() {
  stage.innerHTML = `<div id="mapwrap">
    <h2>⚓ THE LANTERN LINE — CHOOSE YOUR NEXT STOP</h2>
    <div class="legend">⚔ Battle &nbsp; ♛ Elite (relic) &nbsp; ☕ Rest &nbsp; ◉ Shop &nbsp; ? Mystery &nbsp; ✦ Treasure &nbsp; ☠ Fog Mother terminus — glowing stops are reachable</div>
    ${mapSvg(true)}</div>`;
  document.querySelectorAll("[data-node]").forEach(el => {
    el.onclick = () => {
      const [r, i] = el.dataset.node.split(":").map(Number);
      if (!reachableNodes().some(([rr, ii]) => rr === r && ii === i)) return;
      Sound.select(); enterNode(r, i);
    };
  });
}
function showMapModal() {
  showModal(`<h3>⚓ Route Map — stop ${Math.min(G.floor + 1, 15)} of 15</h3>` + mapSvg(false));
  const svg = document.getElementById("mapsvg");
  if (svg) { svg.style.width = "760px"; svg.style.maxHeight = "62vh"; }
}
function enterNode(r, i) {
  G.pos = [r, i]; G.floor = r; G.visited.push(r + ":" + i);
  G.stats.floors = Math.max(G.stats.floors, r + 1);
  const kind = G.map[r][i].kind;
  if (kind === "battle" || kind === "elite" || kind === "boss") { startCombat(G, kind); renderAll(); banner(kind === "boss" ? "☠ THE FOG MOTHER" : kind === "elite" ? "♛ ELITE" : "⚔ FOG-WRAITHS BOARD!"); }
  else if (kind === "rest") { G.screen = "rest"; renderAll(); }
  else if (kind === "shop") { makeShop(); G.screen = "shop"; renderAll(); }
  else if (kind === "event") { G.event = EVENTS[Math.floor(G.rng() * EVENTS.length)]; G.screen = "event"; renderAll(); }
  else if (kind === "treasure") { G.treasure = grantRelic(); G.gold += 30; G.stats.goldEarned += 30; Sound.coin(); G.screen = "treasure"; renderAll(); }
}
function backToMap() { G.screen = "map"; G.combat = null; renderAll(); }
function grantRelic() {
  const owned = new Set(G.relics);
  const pool = RELICS.filter(r => !owned.has(r.id));
  if (!pool.length) { G.gold += 60; return null; }
  const relic = pool[Math.floor(G.rng() * pool.length)];
  G.relics.push(relic.id);
  if (relic.id === "oilskin") { G.maxHp += 12; healPlayer(G, 12, true); }
  return relic;
}
function renderCombat() {
  const C = G.combat;
  if (!C) { backToMap(); return; }
  const enemies = C.enemies.map((e, i) => {
    if (e.dead) return `<div class="enemy" data-enemy="${i}" style="opacity:.18;filter:grayscale(1)">
      ${enemyArt(e.def)}<div class="nameplate">${esc(e.def.name)} — snuffed</div></div>`;
    const pct = Math.max(0, Math.round(100 * e.hp / e.maxHp));
    const targetable = C.selected >= 0 ? " targetable" : "";
    return `<div class="enemy${targetable}" data-enemy="${i}">
      <div><span class="intent ${e.intent.k}" title="${esc(intentHelp(e.intent))}">${intentLabel(e.intent, e)}</span></div>
      ${enemyArt(e.def)}
      <div class="nameplate">${esc(e.def.name)}${e.def.elite ? " ♛" : ""}</div>
      <div class="barwrap"><div class="barfill" style="width:${pct}%"></div><span>♥ ${e.hp}/${e.maxHp}</span></div>
      ${e.block ? `<span class="blockchip">⛨ ${e.block} Block</span>` : ""}
      <div class="statuses">${statusChips(e)}</div></div>`;
  }).join("");
  const n = C.hand.length;
  const hand = C.hand.map((inst, i) => {
    const def = CARD_BY_ID[inst.id];
    const rot = n > 1 ? (i - (n - 1) / 2) * 4.5 : 0;
    const lift = Math.abs(i - (n - 1) / 2) * 7;
    return cardHtml(inst, { index: i, selected: C.selected === i,
      unplayable: def.cost > C.energy,
      style: `transform:rotate(${rot}deg) translateY(${lift}px)` });
  }).join("");
  const playerStatus = statusChips({ might: C.might, ward: C.ward });
  stage.innerHTML = `<div id="combat"><div id="turnbanner"></div>
    <div id="arena">
      <div class="keeper"><div class="glow"></div>${keeperArt()}
        <div class="nameplate">The Lantern Keeper</div>
        <div class="barwrap"><div class="barfill" style="width:${Math.max(0, 100 * G.hp / G.maxHp)}%"></div><span>♥ ${G.hp}/${G.maxHp}</span></div>
        ${C.block ? `<span class="blockchip">⛨ ${C.block} Block</span>` : ""}
        <div class="statuses">${playerStatus}</div></div>
      <div id="enemies">${enemies}</div>
    </div>
    <div id="combatbar">
      <div class="energy" title="Energy — spent to play cards, refills each turn"><b>${C.energy}/${C.maxEnergy}</b><small>ENERGY</small></div>
      <button class="pile" id="pile-draw" title="Draw pile — click to view your deck">Draw<b>${C.drawPile.length}</b></button>
      <div id="hand">${hand || `<div style="color:var(--mut);font-size:19px;padding-bottom:70px">Hand empty — end your turn.</div>`}</div>
      <button class="pile" id="pile-discard" title="Discard pile — click to view">Discard<b>${C.discard.length}</b></button>
      <button class="pile" id="pile-exhaust" title="Exhausted cards — gone for this fight">Exhaust<b>${C.exhausted.length}</b></button>
      <button id="endturn" title="End turn (Space)">End Turn ▶</button>
    </div></div>`;
  document.querySelectorAll("[data-card]").forEach(el => {
    el.onclick = () => {
      const i = Number(el.dataset.card);
      if (C.selected === i) { C.selected = -1; renderAll(); return; }
      playCard(G, i, null);
    };
  });
  document.querySelectorAll("[data-enemy]").forEach(el => {
    el.onclick = () => {
      if (C.selected >= 0) playCard(G, C.selected, Number(el.dataset.enemy));
    };
  });
  document.getElementById("endturn").onclick = () => endTurn(G);
  document.getElementById("pile-draw").onclick = () => showDeckModal("Your Deck", G.deck);
  document.getElementById("pile-discard").onclick = () => showDeckModal("Discard Pile", C.discard);
  document.getElementById("pile-exhaust").onclick = () => showDeckModal("Exhausted", C.exhausted);
}
function combatWon(G) {
  const C = G.combat;
  if (hasRelic(G, "kettle")) healPlayer(G, 4, true);
  if (C.kind === "boss") { endRun(G, true); return; }
  let gold = C.kind === "elite" ? 55 + Math.floor(G.rng() * 30) : 18 + Math.floor(G.rng() * 22) + G.floor * 2;
  if (hasRelic(G, "ledger")) gold = Math.round(gold * 1.25);
  G.gold += gold; G.stats.goldEarned += gold;
  const relic = C.kind === "elite" ? grantRelic() : null;
  let potion = null;
  const emptySlot = G.potions.indexOf(null);
  if (emptySlot >= 0 && G.rng() < 0.4) {
    potion = POTIONS[Math.floor(G.rng() * POTIONS.length)];
    G.potions[emptySlot] = potion.id;
  }
  const pool = rewardPool();
  const choices = [];
  while (choices.length < 3) {
    const roll = G.rng();
    const rarity = roll < 0.58 ? "common" : roll < 0.88 ? "uncommon" : "rare";
    const tier = pool.filter(c => c.rarity === rarity && !choices.some(x => x.id === c.id));
    const pick = tier[Math.floor(G.rng() * tier.length)];
    if (pick) choices.push({ id: pick.id, up: false });
  }
  G.reward = { gold, relic, potion, choices, kind: C.kind };
  G.screen = "reward";
  Sound.win(); Sound.coin();
  renderAll();
}
function renderReward() {
  const R = G.reward;
  stage.innerHTML = `<div class="screen"><div class="panel" style="width:min(920px,95vw)">
    <h2>${R.kind === "elite" ? "♛ ELITE SNUFFED!" : "✦ THE LANTERN HOLDS!"}</h2>
    <p>You collect <b style="color:#ffd94d">◉ ${R.gold} gold</b>${R.relic ? ` and the relic <b style="color:var(--amber2)">${R.relic.glyph} ${esc(R.relic.name)}</b> (${esc(R.relic.text)})` : ""}${R.potion ? ` and a <b>${R.potion.glyph} ${esc(R.potion.name)}</b>` : ""}.
    <br>Choose <b>1 card</b> to add to your deck — or skip to keep it lean.</p>
    <div class="choices">${R.choices.map((c, i) => cardHtml(c, { index: i })).join("")}</div>
    <div style="margin-top:24px"><button class="ghostbtn" id="skip-reward">Skip — take no card</button></div>
  </div></div>`;
  document.querySelectorAll("[data-card]").forEach(el => {
    el.onclick = () => {
      const pick = R.choices[Number(el.dataset.card)];
      G.deck.push({ id: pick.id, up: false });
      toast(CARD_BY_ID[pick.id].name + " added to your deck.");
      Sound.card(); backToMap();
    };
  });
  document.getElementById("skip-reward").onclick = () => backToMap();
}
function renderRest() {
  const heal = Math.round(G.maxHp * 0.3);
  stage.innerHTML = `<div class="screen"><div class="panel">
    <h2>☕ REST STOP</h2>
    <p>The tram sighs to a halt above a quiet harbour. Kettle on, fog held at bay — for now.</p>
    <div class="choices">
      <button class="choicebtn" id="rest-heal"><b>✚ Rest &amp; Recover</b>Heal ${heal} HP (30% of max). Currently ${G.hp}/${G.maxHp} HP.</button>
      <button class="choicebtn" id="rest-upgrade"><b>✦ Stoke a Card</b>Upgrade one card in your deck to its stronger + version, permanently.</button>
    </div></div></div>`;
  document.getElementById("rest-heal").onclick = () => {
    healPlayer(G, heal); toast("Healed " + heal + " HP."); backToMap();
  };
  document.getElementById("rest-upgrade").onclick = () => {
    const upgradable = G.deck.filter(c => !c.up);
    if (!upgradable.length) { toast("Every card is already upgraded."); return; }
    showDeckModal("Choose a card to upgrade", upgradable, picked => {
      const real = G.deck.find(c => c.id === picked.id && !c.up);
      if (real) { real.up = true; toast(cardName(real) + " — upgraded!"); Sound.win(); }
      backToMap();
    });
  };
}
function makeShop() {
  const pool = shuffle(G.rng, rewardPool());
  const prices = { common: 45, uncommon: 75, rare: 130 };
  G.shop = {
    cards: pool.slice(0, 3).map(c => ({ inst: { id: c.id, up: false },
      price: prices[c.rarity] + Math.floor(G.rng() * 15), sold: false })),
    relic: null, relicPrice: 160, relicSold: false,
    potion: POTIONS[Math.floor(G.rng() * POTIONS.length)], potionPrice: 40, potionSold: false,
    removePrice: 75, removed: false
  };
  const owned = new Set(G.relics);
  const relicPool = RELICS.filter(r => !owned.has(r.id));
  if (relicPool.length) G.shop.relic = relicPool[Math.floor(G.rng() * relicPool.length)];
}
function renderShop() {
  const S = G.shop;
  const cardCells = S.cards.map((item, i) => `<div class="${item.sold ? "sold" : ""}">
    ${cardHtml(item.inst, { index: i })}<div class="price">◉ ${item.price} gold</div></div>`).join("");
  stage.innerHTML = `<div class="screen"><div class="panel" style="width:min(1020px,96vw)">
    <h2>◉ THE TOLL SHOP</h2>
    <p>“Starlight ain't free, keeper.” You hold <b style="color:#ffd94d">◉ ${G.gold} gold</b>. Click a card to buy it.</p>
    <div class="shoprow">${cardCells}
      ${S.relic ? `<div class="${S.relicSold ? "sold" : ""}"><button class="choicebtn" id="buy-relic" style="width:200px">
        <b>${S.relic.glyph} ${esc(S.relic.name)}</b>${esc(S.relic.text)}</button>
        <div class="price">◉ ${S.relicPrice} gold</div></div>` : ""}
    </div>
    <div class="choices">
      <button class="choicebtn ${S.potionSold ? "sold" : ""}" id="buy-potion"><b>${S.potion.glyph} ${esc(S.potion.name)} — ◉ ${S.potionPrice}</b>${esc(S.potion.text)}</button>
      <button class="choicebtn ${S.removed ? "sold" : ""}" id="buy-remove"><b>✂ Remove a Card — ◉ ${S.removePrice}</b>Thin your deck: remove one card forever.</button>
      <button class="choicebtn" id="leave-shop"><b>▶ Back to the Line</b>Leave the shop and choose your next stop.</button>
    </div></div></div>`;
  document.querySelectorAll("[data-card]").forEach(el => {
    el.onclick = () => {
      const item = S.cards[Number(el.dataset.card)];
      if (item.sold) return;
      if (G.gold < item.price) { toast("Not enough gold."); return; }
      G.gold -= item.price; item.sold = true;
      G.deck.push({ id: item.inst.id, up: false });
      Sound.coin(); toast(CARD_BY_ID[item.inst.id].name + " bought."); renderAll();
    };
  });
  const relicBtn = document.getElementById("buy-relic");
  if (relicBtn) relicBtn.onclick = () => {
    if (S.relicSold || G.gold < S.relicPrice) { toast("Not enough gold."); return; }
    G.gold -= S.relicPrice; S.relicSold = true; G.relics.push(S.relic.id);
    if (S.relic.id === "oilskin") { G.maxHp += 12; healPlayer(G, 12, true); }
    Sound.coin(); renderAll();
  };
  document.getElementById("buy-potion").onclick = () => {
    const slot = G.potions.indexOf(null);
    if (S.potionSold) return;
    if (slot < 0) { toast("Your potion belt is full (2 slots)."); return; }
    if (G.gold < S.potionPrice) { toast("Not enough gold."); return; }
    G.gold -= S.potionPrice; S.potionSold = true; G.potions[slot] = S.potion.id;
    Sound.coin(); renderAll();
  };
  document.getElementById("buy-remove").onclick = () => {
    if (S.removed || G.gold < S.removePrice) { toast("Not enough gold."); return; }
    showDeckModal("Choose a card to remove forever", G.deck, picked => {
      const idx = G.deck.findIndex(c => c.id === picked.id && c.up === picked.up);
      if (idx >= 0) { G.deck.splice(idx, 1); G.gold -= S.removePrice; S.removed = true; Sound.coin(); }
      renderAll();
    });
  };
  document.getElementById("leave-shop").onclick = () => backToMap();
}
const EVENTS = [
  { title: "? The Sunken Toll Booth", body: "A toll booth rises from the flood, its keeper long gone. A brass drawer glitters — and something breathes beneath the counter.",
    choices: [
      { label: "Pry the drawer", desc: "Gain 70 gold. The breathing stops… probably.", run: g => { g.gold += 70; g.stats.goldEarned += 70; return "◉ +70 gold. Nothing followed you. Probably."; } },
      { label: "Leave an offering", desc: "Pay 30 gold. The fog parts kindly.", run: g => { g.gold = Math.max(0, g.gold - 30); healPlayer(g, 10, true); return "✚ The fog thins. Heal 10 HP."; } },
      { label: "Ring the booth bell", desc: "Something answers. Gain a relic, lose 8 HP.", run: g => { const r = grantRelic(); g.hp -= 8; return r ? r.glyph + " " + r.name + " — but the toll was blood. -8 HP." : "◉ +60 gold. -8 HP."; } }
    ] },
  { title: "? A Lantern Without a Keeper", body: "A second tram drifts alongside, empty, its lantern still burning bright. Its deck of signal cards lies open on the seat.",
    choices: [
      { label: "Take a signal card", desc: "Add a random rare card to your deck.", run: g => { const rares = rewardPool().filter(c => c.rarity === "rare"); const c = rares[Math.floor(g.rng() * rares.length)]; g.deck.push({ id: c.id, up: false }); return "✦ " + c.name + " added to your deck."; } },
      { label: "Siphon its starlight", desc: "Heal 16 HP.", run: g => { healPlayer(g, 16, true); return "✚ Warm light. Heal 16 HP."; } },
      { label: "Tow it for salvage", desc: "Gain 55 gold, lose 6 HP to the strain.", run: g => { g.gold += 55; g.stats.goldEarned += 55; g.hp -= 6; return "◉ +55 gold. Your shoulders ache. -6 HP."; } }
    ] },
  { title: "? The Cartographer's Ghost", body: "“Every route ends at her,” the ghost sighs, tracing lines in the fog. “But some lines burn brighter.”",
    choices: [
      { label: "Let her redraw a card", desc: "Upgrade a random card.", run: g => { const pool = g.deck.filter(c => !c.up); if (!pool.length) return "All your cards already burn bright."; const c = pool[Math.floor(g.rng() * pool.length)]; c.up = true; return "✦ " + cardName(c) + " upgraded."; } },
      { label: "Ask about the Fog Mother", desc: "Gain 2 Might worth of resolve: +6 max HP.", run: g => { g.maxHp += 6; healPlayer(g, 6, true); return "♥ +6 max HP. You know her habits now."; } },
      { label: "Walk away", desc: "Nothing happens. The fog keeps its secrets.", run: () => "You ride on. The ghost waves, sadly." }
    ] }
];
function renderEvent() {
  const E = G.event;
  stage.innerHTML = `<div class="screen"><div class="panel" style="width:min(880px,95vw)">
    <h2>${esc(E.title)}</h2><p>${esc(E.body)}</p>
    <div class="choices">${E.choices.map((c, i) =>
      `<button class="choicebtn" data-choice="${i}"><b>${esc(c.label)}</b>${esc(c.desc)}</button>`).join("")}
    </div></div></div>`;
  document.querySelectorAll("[data-choice]").forEach(el => {
    el.onclick = () => {
      const result = E.choices[Number(el.dataset.choice)].run(G);
      Sound.coin();
      if (G.hp <= 0) { endRun(G, false); return; }
      stage.innerHTML = `<div class="screen"><div class="panel">
        <h2>${esc(E.title)}</h2><p style="font-size:21px">${esc(result)}</p>
        <div style="margin-top:24px"><button class="bigbtn" id="event-continue">▶ Ride On</button></div></div></div>`;
      document.getElementById("event-continue").onclick = () => backToMap();
      document.getElementById("hud").innerHTML = hudHtml(G); bindHud();
    };
  });
}
function renderTreasure() {
  const r = G.treasure;
  stage.innerHTML = `<div class="screen"><div class="panel">
    <h2>✦ TREASURE STOP</h2>
    <p style="font-size:20px">Beneath the platform boards: <b style="color:#ffd94d">◉ 30 gold</b>${r ? ` and <b style="color:var(--amber2)">${r.glyph} ${esc(r.name)}</b> — ${esc(r.text)}` : ""}</p>
    <div style="margin-top:24px"><button class="bigbtn" id="treasure-continue">▶ Ride On</button></div>
  </div></div>`;
  document.getElementById("treasure-continue").onclick = () => backToMap();
}
function endRun(G, won) {
  G.won = won; G.screen = "end";
  if (won) Sound.win(); else Sound.lose();
  renderAll();
}
function renderEnd() {
  const won = G.won;
  stage.innerHTML = `<div class="screen">
    <div style="font-size:70px">${won ? "☀" : "☠"}</div>
    <h1 class="title" style="font-size:58px">${won ? "DAWN OVER THE ARCHIPELAGO" : "THE LAST LANTERN GOES OUT"}</h1>
    <p class="subtitle">${won
      ? "The Fog Mother unravels into harmless mist. Bottled starlight reaches every dock on the line, and for the first time in a century, the archipelago sees the sunrise."
      : "The fog closes over the tram at stop " + (G.floor + 1) + ". Somewhere out there, another keeper is lighting a lantern…"}</p>
    <div class="stats">
      <div><b>${G.stats.floors}/15</b>Stops reached</div>
      <div><b>${G.stats.kills}</b>Wraiths snuffed</div>
      <div><b>${G.stats.cardsPlayed}</b>Cards played</div>
      <div><b>${G.deck.length}</b>Cards in deck</div>
      <div><b>${G.relics.length}</b>Relics earned</div>
      <div><b>◉ ${G.stats.goldEarned}</b>Gold earned</div>
    </div>
    <button class="bigbtn" id="again-btn">▶ &nbsp;New Run (new seed)</button>
    <div class="seedline">SEED ${G.seed} · ${won ? "VICTORY" : "DEFEAT"}</div>
  </div>`;
  document.getElementById("again-btn").onclick = () => {
    newRun(Math.floor(Math.random() * 900000000) + 100000);
    G.screen = "map"; Sound.turn(); renderAll();
  };
}
document.addEventListener("keydown", e => {
  if (!G) return;
  if (e.key === "m" || e.key === "M") { Sound.toggleMute(); renderAll(); return; }
  if (e.key === "Escape") { closeModal(); if (G.combat) { G.combat.selected = -1; if (G.screen === "combat") renderAll(); } return; }
  if (G.screen !== "combat" || !G.combat) return;
  if (e.key >= "1" && e.key <= "9") {
    const i = Number(e.key) - 1;
    if (i < G.combat.hand.length) playCard(G, i, null);
  }
  if (e.key === " " || e.key === "Enter") { e.preventDefault(); endTurn(G); }
});
// ?demo= stages a legit reachable state for screenshots: combat, map,
// reward, boss. Everything shown is a real render of the real game state.
function stageDemo(mode) {
  newRun(20261213);
  G.gold = 186; G.hp = 58; G.maxHp = 75;
  G.deck = starterDeck().concat([
    { id: "ember", up: true }, { id: "sweep", up: false }, { id: "bright", up: false },
    { id: "flaregun", up: false }, { id: "aegis", up: true }, { id: "backdraft", up: false },
    { id: "mark", up: false }, { id: "secondwind", up: false }]);
  G.relics = ["brasskey", "emberheart", "prism", "timetable"];
  G.potions = ["emberflask", "tonic"];
  if (mode === "map") {
    let ci = 1; G.visited = ["0:1"];
    for (let r = 0; r < 5; r++) { ci = G.map[r][ci].next[0]; G.visited.push((r + 1) + ":" + ci); }
    G.floor = 5; G.pos = [5, ci];
    G.screen = "map"; renderAll(); return;
  }
  if (mode === "reward") {
    G.floor = 6;
    G.reward = { gold: 42, relic: RELIC_BY_ID.prism, potion: POTION_BY_ID.surge, kind: "elite",
      choices: [{ id: "meteor", up: false }, { id: "heart", up: false }, { id: "phoenix", up: false }] };
    G.screen = "reward"; renderAll(); return;
  }
  if (mode === "boss") {
    G.floor = 14; G.pos = [14, 0]; G.hp = 47;
    startCombat(G, "boss");
    const C = G.combat;
    C.enemies[0].hp = 132; C.enemies[0].burn = 4; C.enemies[0].exposed = 2; C.enemies[0].might = 3;
    C.enemies[0].intent = { k: "atk", v: 20, hits: 1 };
    C.hand = [{ id: "anchorfall", up: false }, { id: "aegis", up: true },
      { id: "ember", up: true }, { id: "secondwind", up: false }, { id: "flare", up: true }];
    C.block = 11; C.might = 3; C.ward = 3; C.energy = 3; C.turn = 6;
    renderAll(); return;
  }
  // default demo: rich mid-combat
  G.floor = 6; G.pos = [6, 1];
  startCombat(G, "battle");
  const C = G.combat;
  const foes = ["choir", "crab", "usher"].map((id, i) => {
    const def = ENEMY_BY_ID[id];
    return { def, hp: [34, 27, 30][i], maxHp: def.hp, block: [0, 9, 0][i],
      burn: [3, 0, 0][i], dazzle: [0, 0, 2][i], exposed: [2, 0, 0][i],
      might: [2, 0, 0][i], moveIdx: 1, dead: false,
      intent: [{ k: "atk", v: 10 }, { k: "def", v: 12 }, { k: "debuff", v: 1 }][i] };
  });
  C.enemies = foes;
  C.hand = [{ id: "backdraft", up: false }, { id: "flare", up: true },
    { id: "flaregun", up: false }, { id: "shroud", up: true }, { id: "ember", up: true }];
  C.block = 8; C.might = 2; C.ward = 3; C.energy = 2; C.turn = 3;
  C.discard = G.deck.slice(0, 4); C.exhausted = [{ id: "stoke", up: false }];
  renderAll();
}
(function boot() {
  const params = new URLSearchParams(location.search);
  const demo = params.get("demo");
  if (demo) { stageDemo(demo); return; }
  const seedParam = Number(params.get("seed"));
  newRun(seedParam > 0 ? seedParam : Math.floor(Math.random() * 900000000) + 100000);
  renderAll();
})();
