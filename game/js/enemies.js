// enemies.js — the fog-wraith bestiary. Each foe has an art kind (drawn as
// layered SVG in render.js), a palette, and a repeating intent pattern so
// the player can plan around what is coming next.
"use strict";
// intent kinds: atk (damage), def (gain block), buff (gain might),
// debuff (saps the keeper: lose block / next hand smaller), summon-free.
const ENEMIES = [
  { id:"moth", name:"Gloam Moth", art:"moth", hp:26, c1:"#8a6fd6", c2:"#3c2a6e", eye:"#ffd94d",
    moves:[{k:"atk",v:6},{k:"atk",v:8},{k:"buff",v:1}] },
  { id:"eel", name:"Canal Eel", art:"eel", hp:34, c1:"#2fa8a0", c2:"#0d4d52", eye:"#b8fff2",
    moves:[{k:"atk",v:7},{k:"def",v:8},{k:"atk",v:10}] },
  { id:"bell", name:"Drowned Bell", art:"bell", hp:42, c1:"#c9a24d", c2:"#6e5220", eye:"#fff3c4",
    moves:[{k:"def",v:10},{k:"atk",v:9},{k:"debuff",v:1}] },
  { id:"crab", name:"Lantern Crab", art:"crab", hp:38, c1:"#e07a4d", c2:"#7a3418", eye:"#ffe2a0",
    moves:[{k:"atk",v:8},{k:"atk",v:8},{k:"def",v:12}] },
  { id:"usher", name:"Fog Usher", art:"wraith", hp:30, c1:"#a9c6e8", c2:"#40598a", eye:"#37e0c8",
    moves:[{k:"debuff",v:1},{k:"atk",v:9},{k:"atk",v:7}] },
  { id:"statue", name:"Tide Statue", art:"statue", hp:55, c1:"#7d9b8a", c2:"#33503f", eye:"#a8f5c8",
    moves:[{k:"def",v:14},{k:"atk",v:12},{k:"atk",v:9}] },
  { id:"kite", name:"Wreck Kite", art:"kite", hp:28, c1:"#e85c8a", c2:"#7a2447", eye:"#ffd9e8",
    moves:[{k:"atk",v:5,hits:2},{k:"buff",v:2},{k:"atk",v:7,hits:2}] },
  { id:"squid", name:"Ink Squid", art:"squid", hp:44, c1:"#5c6ee8", c2:"#232a6e", eye:"#c2ccff",
    moves:[{k:"debuff",v:1},{k:"atk",v:11},{k:"def",v:9}] },
  { id:"choir", name:"Sunken Choir", art:"choir", hp:48, c1:"#d6c2f0", c2:"#5c3d8a", eye:"#ffe28a",
    moves:[{k:"buff",v:2},{k:"atk",v:10},{k:"atk",v:13}] },
  { id:"hound", name:"Mist Hound", art:"hound", hp:36, c1:"#b8c4d6", c2:"#4d5c74", eye:"#ff9a5c",
    moves:[{k:"atk",v:9},{k:"atk",v:6,hits:2},{k:"atk",v:12}] }
];
const ELITES = [
  { id:"conductor", name:"The Pale Conductor", art:"wraith", hp:105, c1:"#f0e6ff", c2:"#6e5ca8", eye:"#ff5c8a", elite:true,
    moves:[{k:"atk",v:14},{k:"buff",v:2},{k:"atk",v:9,hits:2},{k:"debuff",v:1}] },
  { id:"leviathan", name:"Harbour Leviathan", art:"eel", hp:125, c1:"#37c8b8", c2:"#0a3d47", eye:"#ffd94d", elite:true,
    moves:[{k:"def",v:16},{k:"atk",v:17},{k:"atk",v:11,hits:2},{k:"buff",v:2}] }
];
const BOSS = { id:"fogmother", name:"THE FOG MOTHER", art:"boss", hp:210, c1:"#c2a8f0", c2:"#2c1a5c", eye:"#ff5c5c", boss:true,
  moves:[{k:"atk",v:16},{k:"debuff",v:1},{k:"atk",v:11,hits:2},{k:"def",v:20},{k:"buff",v:3},{k:"atk",v:22}] };
const ENEMY_BY_ID = {};
for (const e of ENEMIES.concat(ELITES, [BOSS])) ENEMY_BY_ID[e.id] = e;
// Encounter tables by route depth: early stops are gentle, late stops bite.
function pickEncounter(rng, floor, kind) {
  if (kind === "boss") return [BOSS.id];
  if (kind === "elite") return [ELITES[Math.floor(rng() * ELITES.length)].id];
  const easy = ["moth","usher","eel","kite","crab"];
  const mid = ["eel","bell","crab","statue","squid","hound","kite"];
  const hard = ["statue","choir","squid","hound","bell","usher"];
  const table = floor <= 4 ? easy : floor <= 9 ? mid : hard;
  const count = floor <= 2 ? 1 : rng() < 0.55 ? 2 : rng() < 0.25 ? 3 : 1;
  const out = [];
  for (let i = 0; i < count; i++) out.push(table[Math.floor(rng() * table.length)]);
  if (count === 3 && out.every(id => ENEMY_BY_ID[id].hp > 40)) out[2] = "moth";
  return out;
}
function intentLabel(intent, enemy) {
  const might = enemy ? enemy.might : 0;
  if (intent.k === "atk") {
    const per = Math.max(0, intent.v + might);
    return "⚔ " + per + (intent.hits > 1 ? "×" + intent.hits : "");
  }
  if (intent.k === "def") return "⛨ " + intent.v;
  if (intent.k === "buff") return "⬆ Might +" + intent.v;
  return "☠ Sap";
}
function intentHelp(intent) {
  if (intent.k === "atk") return "Intent: attacks for " + intent.v + (intent.hits > 1 ? " damage " + intent.hits + " times" : " damage") + " next turn.";
  if (intent.k === "def") return "Intent: gains " + intent.v + " Block next turn.";
  if (intent.k === "buff") return "Intent: gains " + intent.v + " Might (its attacks hit harder).";
  return "Intent: saps you — lose all Block and draw 1 fewer card next turn.";
}
