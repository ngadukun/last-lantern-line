// cards.js — the card pool, relics and potions of The Last Lantern Line.
// Every card is data: an effect bag the combat engine interprets, plus an
// upgraded ("+") version of the same bag. Keywords: Exhaust removes the
// card for the rest of the fight; Fading (ethereal) exhausts it if it is
// still in hand at end of turn; Innate starts in your opening hand.
"use strict";
const KEYWORD_HELP = {
  exhaust: "Exhaust: removed for the rest of this fight after use.",
  fading: "Fading: if still in hand at end of turn, it exhausts itself.",
  innate: "Innate: always in your opening hand.",
  burn: "Burn: takes that much damage at the start of its turn, then Burn falls by 1.",
  dazzle: "Dazzle: its attacks deal 25% less damage.",
  exposed: "Exposed: takes 50% more damage from attacks.",
  might: "Might: attacks deal that much extra damage.",
  ward: "Ward: that much Block is kept between turns instead of expiring."
};
// fx fields: dmg, hits, all (hits every enemy), block, draw, energy, burn,
// dazzle, exposed, might, ward, heal, gold, selfBlockLoss, exhaust, fading,
// innate, target ("enemy" needs a click on a foe, "none" plays at once)
const CARDS = [
  { id:"flare", name:"Lantern Flare", cost:1, type:"attack", rarity:"starter", glyph:"✦", target:"enemy",
    text:"Deal 6 damage.", fx:{dmg:6}, up:{dmg:9}, upText:"Deal 9 damage." },
  { id:"shroud", name:"Fog Shroud", cost:1, type:"skill", rarity:"starter", glyph:"☁", target:"none",
    text:"Gain 5 Block.", fx:{block:5}, up:{block:8}, upText:"Gain 8 Block." },
  { id:"swing", name:"Tram-Cable Swing", cost:1, type:"attack", rarity:"starter", glyph:"⚓", target:"enemy",
    text:"Deal 8 damage. Draw 1 card.", fx:{dmg:8,draw:1}, up:{dmg:11,draw:1}, upText:"Deal 11 damage. Draw 1 card." },
  { id:"ember", name:"Ember Toss", cost:0, type:"attack", rarity:"common", glyph:"♨", target:"enemy",
    text:"Deal 4 damage. Apply 2 Burn.", fx:{dmg:4,burn:2}, up:{dmg:6,burn:3}, upText:"Deal 6 damage. Apply 3 Burn." },
  { id:"oil", name:"Spilled Lamp Oil", cost:1, type:"skill", rarity:"common", glyph:"◍", target:"enemy",
    text:"Apply 4 Burn.", fx:{burn:4}, up:{burn:6}, upText:"Apply 6 Burn." },
  { id:"dazzle", name:"Mirror Flash", cost:1, type:"skill", rarity:"common", glyph:"✧", target:"enemy",
    text:"Apply 2 Dazzle. Draw 1 card.", fx:{dazzle:2,draw:1}, up:{dazzle:3,draw:1}, upText:"Apply 3 Dazzle. Draw 1 card." },
  { id:"mark", name:"Chalk the Hull", cost:1, type:"skill", rarity:"common", glyph:"✎", target:"enemy",
    text:"Apply 2 Exposed.", fx:{exposed:2}, up:{exposed:3}, upText:"Apply 3 Exposed." },
  { id:"brace", name:"Brace the Rails", cost:1, type:"skill", rarity:"common", glyph:"⛨", target:"none",
    text:"Gain 8 Block.", fx:{block:8}, up:{block:12}, upText:"Gain 12 Block." },
  { id:"stoke", name:"Stoke the Wick", cost:0, type:"skill", rarity:"common", glyph:"♧", target:"none",
    text:"Gain 1 Energy. Exhaust.", fx:{energy:1,exhaust:true}, up:{energy:2,exhaust:true}, upText:"Gain 2 Energy. Exhaust." },
  { id:"sweep", name:"Gondola Sweep", cost:1, type:"attack", rarity:"common", glyph:"≋", target:"all",
    text:"Deal 5 damage to ALL enemies.", fx:{dmg:5,all:true}, up:{dmg:8,all:true}, upText:"Deal 8 damage to ALL enemies." },
  { id:"double", name:"Twin Signal Lamps", cost:1, type:"attack", rarity:"common", glyph:"✦✦", target:"enemy",
    text:"Deal 4 damage twice.", fx:{dmg:4,hits:2}, up:{dmg:6,hits:2}, upText:"Deal 6 damage twice." },
  { id:"chart", name:"Read the Tide Chart", cost:1, type:"skill", rarity:"common", glyph:"✉", target:"none",
    text:"Draw 2 cards.", fx:{draw:2}, up:{draw:3}, upText:"Draw 3 cards." },
  { id:"tea", name:"Keeper's Tea", cost:1, type:"skill", rarity:"common", glyph:"☕", target:"none",
    text:"Heal 4 HP. Exhaust.", fx:{heal:4,exhaust:true}, up:{heal:7,exhaust:true}, upText:"Heal 7 HP. Exhaust." },
  { id:"hook", name:"Boarding Hook", cost:2, type:"attack", rarity:"uncommon", glyph:"⚓", target:"enemy",
    text:"Deal 14 damage.", fx:{dmg:14}, up:{dmg:19}, upText:"Deal 19 damage." },
  { id:"backdraft", name:"Backdraft", cost:2, type:"attack", rarity:"uncommon", glyph:"♨", target:"all",
    text:"Deal 9 damage to ALL enemies. Apply 2 Burn to ALL.", fx:{dmg:9,all:true,burn:2},
    up:{dmg:12,all:true,burn:3}, upText:"Deal 12 damage to ALL enemies. Apply 3 Burn to ALL." },
  { id:"aegis", name:"Harbour Aegis", cost:2, type:"skill", rarity:"uncommon", glyph:"⛨", target:"none",
    text:"Gain 14 Block. Draw 1 card.", fx:{block:14,draw:1}, up:{block:19,draw:1}, upText:"Gain 19 Block. Draw 1 card." },
  { id:"bright", name:"Brighten the Beam", cost:1, type:"power", rarity:"uncommon", glyph:"☀", target:"none",
    text:"Gain 2 Might.", fx:{might:2}, up:{might:3}, upText:"Gain 3 Might." },
  { id:"wardlamp", name:"Storm Ward", cost:1, type:"power", rarity:"uncommon", glyph:"◈", target:"none",
    text:"Gain 3 Ward (keep 3 Block each turn).", fx:{ward:3}, up:{ward:5}, upText:"Gain 5 Ward (keep 5 Block each turn)." },
  { id:"flaregun", name:"Signal Flare Gun", cost:2, type:"attack", rarity:"uncommon", glyph:"✺", target:"enemy",
    text:"Deal 10 damage. Apply 2 Exposed and 2 Dazzle.", fx:{dmg:10,exposed:2,dazzle:2},
    up:{dmg:14,exposed:3,dazzle:3}, upText:"Deal 14 damage. Apply 3 Exposed and 3 Dazzle." },
  { id:"rush", name:"Downhill Rush", cost:0, type:"attack", rarity:"uncommon", glyph:"➤", target:"enemy",
    text:"Deal 7 damage. Fading.", fx:{dmg:7,fading:true}, up:{dmg:10,fading:true}, upText:"Deal 10 damage. Fading." },
  { id:"secondwind", name:"Second Wind", cost:1, type:"skill", rarity:"uncommon", glyph:"❋", target:"none",
    text:"Gain 6 Block. Gain 1 Energy. Draw 1 card.", fx:{block:6,energy:1,draw:1},
    up:{block:9,energy:1,draw:2}, upText:"Gain 9 Block. Gain 1 Energy. Draw 2 cards." },
  { id:"toll", name:"Collect the Toll", cost:1, type:"attack", rarity:"uncommon", glyph:"◉", target:"enemy",
    text:"Deal 8 damage. Gain 12 gold.", fx:{dmg:8,gold:12}, up:{dmg:11,gold:20}, upText:"Deal 11 damage. Gain 20 gold." },
  { id:"meteor", name:"Bottled Meteor", cost:3, type:"attack", rarity:"rare", glyph:"☄", target:"all",
    text:"Deal 18 damage to ALL enemies. Exhaust.", fx:{dmg:18,all:true,exhaust:true},
    up:{dmg:25,all:true,exhaust:true}, upText:"Deal 25 damage to ALL enemies. Exhaust." },
  { id:"sunrise", name:"False Sunrise", cost:2, type:"skill", rarity:"rare", glyph:"☀", target:"all",
    text:"Apply 3 Dazzle and 3 Exposed to ALL enemies.", fx:{dazzle:3,exposed:3,all:true},
    up:{dazzle:4,exposed:4,all:true}, upText:"Apply 4 Dazzle and 4 Exposed to ALL enemies." },
  { id:"heart", name:"Heart of the Line", cost:2, type:"power", rarity:"rare", glyph:"♥", target:"none",
    text:"Innate. Gain 3 Might and 3 Ward.", fx:{might:3,ward:3,innate:true},
    up:{might:4,ward:5,innate:true}, upText:"Innate. Gain 4 Might and 5 Ward." },
  { id:"phoenix", name:"Phoenix Wick", cost:2, type:"attack", rarity:"rare", glyph:"♆", target:"enemy",
    text:"Deal 12 damage. Apply 6 Burn. Heal 3 HP.", fx:{dmg:12,burn:6,heal:3},
    up:{dmg:16,burn:8,heal:5}, upText:"Deal 16 damage. Apply 8 Burn. Heal 5 HP." },
  { id:"anchorfall", name:"Anchorfall", cost:3, type:"attack", rarity:"rare", glyph:"⚓", target:"enemy",
    text:"Deal 26 damage.", fx:{dmg:26}, up:{dmg:34}, upText:"Deal 34 damage." },
  { id:"glasshouse", name:"Glasshouse Guard", cost:1, type:"skill", rarity:"rare", glyph:"⬢", target:"none",
    text:"Gain 10 Block. Draw 2 cards. Exhaust.", fx:{block:10,draw:2,exhaust:true},
    up:{block:14,draw:3,exhaust:true}, upText:"Gain 14 Block. Draw 3 cards. Exhaust." }
];
const CARD_BY_ID = {};
for (const c of CARDS) CARD_BY_ID[c.id] = c;
function starterDeck() {
  const ids = ["flare","flare","flare","flare","flare","shroud","shroud","shroud","shroud","swing"];
  return ids.map(id => ({ id, up:false }));
}
function rewardPool() { return CARDS.filter(c => c.rarity !== "starter"); }
function cardFx(inst) {
  const def = CARD_BY_ID[inst.id];
  return inst.up && def.up ? def.up : def.fx;
}
function cardText(inst) {
  const def = CARD_BY_ID[inst.id];
  return inst.up && def.upText ? def.upText : def.text;
}
function cardName(inst) {
  const def = CARD_BY_ID[inst.id];
  return def.name + (inst.up ? "+" : "");
}
// Relics: earned from elites, treasure and shops; hooks live in combat.js.
const RELICS = [
  { id:"brasskey", name:"Brass Conductor's Key", glyph:"⚷", text:"Start each fight with 6 Block." },
  { id:"oilskin", name:"Oilskin Coat", glyph:"⛨", text:"Gain 12 max HP when taken, and heal 12." },
  { id:"timetable", name:"Charred Timetable", glyph:"◷", text:"Draw 1 extra card on the first turn of each fight." },
  { id:"dynamo", name:"Pocket Dynamo", glyph:"ϟ", text:"Gain 1 extra Energy on the first turn of each fight." },
  { id:"ledger", name:"Toll Ledger", glyph:"▤", text:"Gain 25% more gold from fights." },
  { id:"emberheart", name:"Ember Heart", glyph:"♥", text:"Start each fight with 1 Might." },
  { id:"kettle", name:"Self-Boiling Kettle", glyph:"☕", text:"Heal 4 HP after every fight." },
  { id:"prism", name:"Fog Prism", glyph:"◆", text:"Your first attack each fight applies 3 Burn." },
  { id:"bellrope", name:"Bell Rope", glyph:"♪", text:"Start each fight with 2 Ward." },
  { id:"starjar", name:"Jar of Starlight", glyph:"✦", text:"Heal 2 HP at the start of each fight." }
];
const RELIC_BY_ID = {};
for (const r of RELICS) RELIC_BY_ID[r.id] = r;
// Potions: two belt slots, clicked to use during combat.
const POTIONS = [
  { id:"emberflask", name:"Ember Flask", glyph:"♨", text:"Deal 14 damage to ALL enemies." },
  { id:"tonic", name:"Starlight Tonic", glyph:"✚", text:"Heal 12 HP." },
  { id:"surge", name:"Surge Draught", glyph:"ϟ", text:"Gain 2 Energy and draw 2 cards." },
  { id:"ironmist", name:"Ironmist Vial", glyph:"☁", text:"Gain 14 Block." }
];
const POTION_BY_ID = {};
for (const p of POTIONS) POTION_BY_ID[p.id] = p;
