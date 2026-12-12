// combat.js — turn-based card combat: energy, hand, piles, intents,
// statuses (Burn / Dazzle / Exposed / Might / Ward), relic hooks, potions.
"use strict";
function hasRelic(G, id) { return G.relics.includes(id); }
function startCombat(G, kind) {
  const ids = pickEncounter(G.rng, G.floor, kind);
  const scale = 1 + Math.max(0, G.floor - 6) * 0.05;
  const enemies = ids.map(id => {
    const def = ENEMY_BY_ID[id];
    const hp = Math.round(def.hp * (def.boss || def.elite ? 1 : scale) * (0.92 + G.rng() * 0.16));
    return { def, hp, maxHp: hp, block: 0, burn: 0, dazzle: 0, exposed: 0,
             might: 0, moveIdx: Math.floor(G.rng() * def.moves.length), intent: null, dead: false };
  });
  const deck = shuffle(G.rng, G.deck.map(c => ({ id: c.id, up: c.up })));
  const innate = deck.filter(c => cardFx(c).innate);
  const rest = deck.filter(c => !cardFx(c).innate);
  G.combat = {
    kind, enemies, hand: [], drawPile: rest.concat(innate), discard: [], exhausted: [],
    energy: 3, maxEnergy: 3, block: 0, might: 0, ward: 0, turn: 0,
    selected: -1, sapped: false, busy: false, firstAttackDone: false, over: false
  };
  const C = G.combat;
  if (hasRelic(G, "brasskey")) C.block += 6;
  if (hasRelic(G, "emberheart")) C.might += 1;
  if (hasRelic(G, "bellrope")) C.ward += 2;
  if (hasRelic(G, "starjar")) healPlayer(G, 2, true);
  enemies.forEach(e => chooseIntent(G, e));
  G.screen = "combat";
  startPlayerTurn(G, true);
}
function chooseIntent(G, e) {
  e.intent = e.def.moves[e.moveIdx % e.def.moves.length];
  e.moveIdx++;
  // The Fog Mother enrages in her second phase.
  if (e.def.boss && e.hp <= e.maxHp / 2 && e.intent.k === "atk") {
    e.intent = { k: "atk", v: e.intent.v + 4, hits: e.intent.hits };
  }
  void G;
}
function drawCards(G, n) {
  const C = G.combat;
  for (let i = 0; i < n; i++) {
    if (!C.drawPile.length) {
      if (!C.discard.length) return;
      C.drawPile = shuffle(G.rng, C.discard);
      C.discard = [];
    }
    if (C.hand.length >= 10) return;
    C.hand.push(C.drawPile.pop());
  }
}
function startPlayerTurn(G, first) {
  const C = G.combat;
  C.turn++;
  C.block = Math.min(C.block, C.ward); // Block expires, Ward keeps some
  C.energy = C.maxEnergy + (first && hasRelic(G, "dynamo") ? 1 : 0);
  C.selected = -1;
  let draw = 5 + (first && hasRelic(G, "timetable") ? 1 : 0);
  if (C.sapped) { draw = Math.max(1, draw - 1); C.sapped = false; }
  drawCards(G, draw);
  C.busy = false;
}
function healPlayer(G, n, silent) {
  G.hp = Math.min(G.maxHp, G.hp + n);
  if (!silent) Sound.heal();
}
function damageEnemy(G, e, base, opts) {
  const C = G.combat;
  let dmg = base + C.might;
  if (e.exposed > 0) dmg = Math.floor(dmg * 1.5);
  dmg = Math.max(0, dmg);
  const blocked = Math.min(e.block, dmg);
  e.block -= blocked;
  const dealt = dmg - blocked;
  e.hp -= dealt;
  const el = document.querySelector(`[data-enemy="${C.enemies.indexOf(e)}"]`);
  const c = centerOf(el);
  if (el) { el.classList.remove("hit"); void el.offsetWidth; el.classList.add("hit"); }
  floatNumber(c.x - 20, c.y - 70, dealt > 0 ? "-" + dealt : "Blocked", dealt > 0 ? "" : "block");
  sparkBurst(c.x, c.y - 30, dealt >= 14 ? 20 : 11);
  if (dealt >= 14) Sound.bigHit(); else Sound.hit();
  if (hasRelic(G, "prism") && !C.firstAttackDone && !(opts && opts.noPrism)) {
    e.burn += 3; C.firstAttackDone = true;
  }
  if (e.hp <= 0 && !e.dead) { e.hp = 0; e.dead = true; G.stats.kills++; }
  return dealt;
}
function damagePlayer(G, base, attacker) {
  const C = G.combat;
  let dmg = base + (attacker ? attacker.might : 0);
  if (attacker && attacker.dazzle > 0) dmg = Math.floor(dmg * 0.75);
  dmg = Math.max(0, dmg);
  const blocked = Math.min(C.block, dmg);
  C.block -= blocked;
  const dealt = dmg - blocked;
  G.hp -= dealt;
  const el = document.querySelector(".keeper");
  const c = centerOf(el);
  floatNumber(c.x - 16, c.y - 90, dealt > 0 ? "-" + dealt : "Blocked", dealt > 0 ? "hurt" : "block");
  if (dealt > 0) { Sound.hit(); sparkBurst(c.x, c.y - 40, 9); } else Sound.block();
  return dealt;
}
function applyFxToEnemy(G, e, fx) {
  if (fx.burn) { e.burn += fx.burn; Sound.burn(); }
  if (fx.dazzle) e.dazzle += fx.dazzle;
  if (fx.exposed) e.exposed += fx.exposed;
}
function livingEnemies(G) { return G.combat.enemies.filter(e => !e.dead); }
function playCard(G, handIndex, targetIndex) {
  const C = G.combat;
  if (C.busy || C.over) return false;
  const inst = C.hand[handIndex];
  if (!inst) return false;
  const def = CARD_BY_ID[inst.id];
  const fx = cardFx(inst);
  if (def.cost > C.energy) { toast("Not enough Energy for " + def.name + "."); return false; }
  if (def.target === "enemy" && (targetIndex == null || !C.enemies[targetIndex] || C.enemies[targetIndex].dead)) {
    C.selected = handIndex; Sound.select(); renderAll(); return false;
  }
  C.energy -= def.cost;
  C.hand.splice(handIndex, 1);
  C.selected = -1;
  Sound.card();
  flyCardTo(handIndex, targetIndex);
  const targets = def.target === "all" ? livingEnemies(G)
    : def.target === "enemy" ? [C.enemies[targetIndex]] : [];
  if (fx.dmg) {
    const hits = fx.hits || 1;
    for (let h = 0; h < hits; h++) targets.forEach(e => { if (!e.dead) damageEnemy(G, e, fx.dmg); });
  }
  targets.forEach(e => { if (!e.dead) applyFxToEnemy(G, e, fx); });
  if (fx.block) { C.block += fx.block; Sound.block(); }
  if (fx.energy) C.energy += fx.energy;
  if (fx.might) C.might += fx.might;
  if (fx.ward) C.ward += fx.ward;
  if (fx.heal) healPlayer(G, fx.heal);
  if (fx.gold) { G.gold += fx.gold; Sound.coin(); }
  if (fx.draw) drawCards(G, fx.draw);
  if (fx.exhaust || def.type === "power") C.exhausted.push(inst); else C.discard.push(inst);
  G.stats.cardsPlayed++;
  renderAll();
  checkCombatEnd(G);
  return true;
}
function usePotion(G, slot) {
  const C = G.combat;
  if (!C || C.busy || C.over || !G.potions[slot]) return;
  const id = G.potions[slot];
  G.potions[slot] = null;
  Sound.card();
  if (id === "emberflask") livingEnemies(G).forEach(e => damageEnemy(G, e, 14, { noPrism: true }));
  if (id === "tonic") healPlayer(G, 12);
  if (id === "surge") { C.energy += 2; drawCards(G, 2); }
  if (id === "ironmist") { C.block += 14; Sound.block(); }
  toast(POTION_BY_ID[id].name + " used.");
  renderAll();
  checkCombatEnd(G);
}
function checkCombatEnd(G) {
  const C = G.combat;
  if (!C || C.over) return;
  if (G.hp <= 0) { C.over = true; setTimeout(() => endRun(G, false), 700); return; }
  if (!livingEnemies(G).length) {
    C.over = true;
    setTimeout(() => combatWon(G), 650);
  }
}
function endTurn(G) {
  const C = G.combat;
  if (C.busy || C.over) return;
  C.busy = true; C.selected = -1;
  // Fading cards burn away; the rest go to the discard pile.
  C.hand.forEach(inst => {
    if (cardFx(inst).fading) C.exhausted.push(inst); else C.discard.push(inst);
  });
  C.hand = [];
  Sound.turn();
  renderAll();
  const foes = livingEnemies(G);
  let i = 0;
  const step = () => {
    if (G.hp <= 0 || !livingEnemies(G).length) { checkCombatEnd(G); return; }
    if (i >= foes.length) {
      livingEnemies(G).forEach(e => {
        if (e.dazzle > 0) e.dazzle--;
        if (e.exposed > 0) e.exposed--;
        chooseIntent(G, e);
      });
      startPlayerTurn(G, false);
      banner("YOUR TURN");
      renderAll();
      return;
    }
    const e = foes[i++];
    if (e.dead) { step(); return; }
    // Burn ticks at the start of the enemy's turn, ignoring Block.
    if (e.burn > 0) {
      e.hp -= e.burn;
      const el = document.querySelector(`[data-enemy="${C.enemies.indexOf(e)}"]`);
      const c = centerOf(el);
      floatNumber(c.x - 24, c.y - 80, "♨ -" + e.burn, "");
      Sound.burn();
      e.burn = Math.max(0, e.burn - 1);
      if (e.hp <= 0) { e.hp = 0; e.dead = true; G.stats.kills++; }
      renderAll();
      if (!livingEnemies(G).length) { checkCombatEnd(G); return; }
    }
    e.block = 0; // enemy Block expires as it acts
    const intent = e.intent;
    if (intent.k === "atk") {
      const hits = intent.hits || 1;
      for (let h = 0; h < hits; h++) damagePlayer(G, intent.v, e);
    } else if (intent.k === "def") { e.block += intent.v; Sound.block(); }
    else if (intent.k === "buff") { e.might += intent.v; }
    else if (intent.k === "debuff") { C.block = 0; C.sapped = true; toast(e.def.name + " saps your lantern light!"); }
    renderAll();
    setTimeout(step, 620);
  };
  setTimeout(step, 420);
}
function flyCardTo(handIndex, targetIndex) {
  const cardEl = document.querySelector(`[data-card="${handIndex}"]`);
  const targetEl = targetIndex == null ? document.querySelector(".keeper")
    : document.querySelector(`[data-enemy="${targetIndex}"]`);
  if (!cardEl || !targetEl) return;
  const a = cardEl.getBoundingClientRect(), b = centerOf(targetEl);
  const ghost = document.createElement("div");
  ghost.className = "flycard";
  ghost.style.left = a.left + "px"; ghost.style.top = a.top + "px";
  document.getElementById("fx").appendChild(ghost);
  requestAnimationFrame(() => {
    ghost.style.left = (b.x - 35) + "px";
    ghost.style.top = (b.y - 60) + "px";
    ghost.style.transform = "rotate(14deg) scale(.55)";
    ghost.style.opacity = "0.25";
  });
  setTimeout(() => ghost.remove(), 430);
}
