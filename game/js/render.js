// render.js — all art is drawn here as layered SVG silhouettes (no image
// files), plus the HTML for cards, the HUD and status chips.
"use strict";
function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;"); }
function enemyArt(def) {
  const c1 = def.c1, c2 = def.c2, eye = def.eye;
  const eyes = (x1, x2, y, r) =>
    `<circle cx="${x1}" cy="${y}" r="${r}" fill="${eye}"/><circle cx="${x2}" cy="${y}" r="${r}" fill="${eye}"/>` +
    `<circle cx="${x1}" cy="${y}" r="${r * 0.45}" fill="#10102a"/><circle cx="${x2}" cy="${y}" r="${r * 0.45}" fill="#10102a"/>`;
  const kinds = {
    moth: `<ellipse cx="52" cy="96" rx="50" ry="74" fill="${c2}" opacity=".85" transform="rotate(-24 52 96)"/>
      <ellipse cx="168" cy="96" rx="50" ry="74" fill="${c2}" opacity=".85" transform="rotate(24 168 96)"/>
      <circle cx="52" cy="84" r="15" fill="${c1}"/><circle cx="168" cy="84" r="15" fill="${c1}"/>
      <ellipse cx="110" cy="128" rx="34" ry="66" fill="${c1}"/><circle cx="110" cy="66" r="27" fill="${c1}"/>
      <path d="M96 44 Q70 8 44 16 M124 44 Q150 8 176 16" stroke="${c1}" stroke-width="6" fill="none" stroke-linecap="round"/>
      ${eyes(99, 121, 64, 7)}<path d="M96 88 Q110 97 124 88" stroke="#10102a" stroke-width="4" fill="none"/>`,
    eel: `<path d="M30 210 Q20 110 80 78 Q150 40 138 96 Q128 140 178 128 Q205 122 198 88" fill="none" stroke="${c1}" stroke-width="42" stroke-linecap="round"/>
      <path d="M30 210 Q20 110 80 78" fill="none" stroke="${c2}" stroke-width="14" stroke-linecap="round" opacity=".6"/>
      <circle cx="196" cy="82" r="27" fill="${c1}"/><path d="M214 92 L238 104 L212 112 Z" fill="#fff"/>
      ${eyes(188, 206, 74, 6)}<path d="M60 150 l-24 16 M84 104 l-26 4 M128 70 l-14 -22" stroke="${c2}" stroke-width="7" stroke-linecap="round"/>`,
    bell: `<path d="M110 26 a16 16 0 1 1 .1 0 M58 78 Q58 40 110 40 Q162 40 162 78 L176 168 Q110 190 44 168 Z" fill="${c1}"/>
      <path d="M58 78 Q58 40 110 40 L110 182 Q76 178 44 168 Z" fill="${c2}" opacity=".55"/>
      <circle cx="110" cy="196" r="17" fill="${c2}"/><rect x="44" y="158" width="132" height="13" rx="6" fill="${c2}"/>
      ${eyes(90, 130, 104, 8)}<path d="M84 140 Q110 124 136 140" stroke="#10102a" stroke-width="5" fill="none"/>`,
    crab: `<ellipse cx="110" cy="140" rx="66" ry="46" fill="${c1}"/><ellipse cx="110" cy="126" rx="52" ry="34" fill="${c2}" opacity=".5"/>
      <circle cx="34" cy="96" r="30" fill="${c1}"/><path d="M34 96 L8 66 L46 62 Z" fill="${c2}"/>
      <circle cx="186" cy="96" r="30" fill="${c1}"/><path d="M186 96 L212 66 L174 62 Z" fill="${c2}"/>
      <path d="M56 180 l-30 26 M84 188 l-16 28 M164 180 l30 26 M136 188 l16 28" stroke="${c2}" stroke-width="9" stroke-linecap="round"/>
      <path d="M92 104 L88 72 M128 104 L132 72" stroke="${c2}" stroke-width="7" stroke-linecap="round"/>${eyes(88, 132, 66, 9)}`,
    wraith: `<path d="M110 22 Q168 22 168 96 L176 214 L146 188 L124 218 L104 188 L80 218 L62 188 L44 214 L52 96 Q52 22 110 22Z" fill="${c1}" opacity=".94"/>
      <path d="M110 22 Q168 22 168 96 L176 214 L146 188 L124 218 L110 190 Z" fill="${c2}" opacity=".55"/>
      <ellipse cx="110" cy="84" rx="36" ry="42" fill="#10102a" opacity=".82"/>${eyes(96, 124, 78, 7)}
      <ellipse cx="110" cy="112" rx="9" ry="15" fill="${eye}" opacity=".85"/>
      <path d="M56 130 Q22 150 30 186 M164 130 Q198 150 190 186" stroke="${c1}" stroke-width="13" fill="none" stroke-linecap="round"/>`,
    statue: `<rect x="66" y="96" width="88" height="104" rx="16" fill="${c1}"/><rect x="78" y="34" width="64" height="66" rx="14" fill="${c1}"/>
      <rect x="78" y="34" width="30" height="66" rx="14" fill="${c2}" opacity=".55"/>
      <path d="M66 116 L26 168 M154 116 L194 168" stroke="${c2}" stroke-width="24" stroke-linecap="round"/>
      <path d="M84 52 l14 18 M128 46 l-8 20 M96 150 l20 -16" stroke="${c2}" stroke-width="4"/>
      ${eyes(94, 126, 66, 6)}<rect x="92" y="84" width="36" height="6" rx="3" fill="#10102a"/>
      <circle cx="110" cy="140" r="15" fill="${eye}" opacity=".9"/>`,
    kite: `<path d="M110 18 L196 108 L110 222 L24 108 Z" fill="${c1}"/><path d="M110 18 L196 108 L110 222 Z" fill="${c2}" opacity=".55"/>
      <path d="M24 108 L196 108 M110 18 L110 222" stroke="${c2}" stroke-width="4"/>
      <path d="M110 222 q-16 22 4 30 q18 8 8 26" stroke="${eye}" stroke-width="5" fill="none"/>
      ${eyes(88, 132, 96, 8)}<path d="M84 138 Q110 122 136 138" stroke="#10102a" stroke-width="5" fill="none"/>`,
    squid: `<path d="M110 24 Q172 24 172 104 Q172 150 140 158 L146 216 L122 178 L104 220 L92 178 L70 214 L78 156 Q48 146 48 104 Q48 24 110 24Z" fill="${c1}"/>
      <path d="M110 24 Q172 24 172 104 Q172 150 140 158 L146 216 L122 178 L110 196 Z" fill="${c2}" opacity=".5"/>
      ${eyes(84, 136, 104, 13)}<path d="M96 140 Q110 150 124 140" stroke="#10102a" stroke-width="4" fill="none"/>
      <circle cx="76" cy="66" r="7" fill="${eye}" opacity=".7"/><circle cx="146" cy="56" r="5" fill="${eye}" opacity=".7"/>`,
    choir: `<circle cx="66" cy="96" r="34" fill="${c1}"/><circle cx="154" cy="96" r="34" fill="${c1}"/><circle cx="110" cy="70" r="40" fill="${c1}"/>
      <path d="M40 220 Q44 140 66 128 Q88 140 92 220 Z M128 220 Q132 140 154 128 Q176 140 180 220 Z M72 226 Q78 126 110 112 Q142 126 148 226 Z" fill="${c2}"/>
      ${eyes(96, 124, 64, 6)}<ellipse cx="110" cy="92" rx="10" ry="14" fill="#10102a"/>
      ${eyes(56, 76, 92, 4)}${eyes(144, 164, 92, 4)}`,
    hound: `<ellipse cx="104" cy="142" rx="72" ry="42" fill="${c1}"/><circle cx="178" cy="104" r="34" fill="${c1}"/>
      <path d="M196 118 L232 132 L194 146 Z" fill="${c2}"/><path d="M162 76 L150 34 L186 62 Z" fill="${c2}"/>
      <path d="M40 128 Q6 108 14 70" stroke="${c1}" stroke-width="15" fill="none" stroke-linecap="round"/>
      <path d="M66 178 L58 222 M140 178 L150 222" stroke="${c2}" stroke-width="14" stroke-linecap="round"/>
      ${eyes(172, 192, 98, 6)}<path d="M206 140 l6 12 M220 138 l4 10" stroke="#fff" stroke-width="4"/>`,
    boss: `<path d="M110 8 Q196 8 196 118 L208 232 L168 200 L140 238 L114 202 L88 238 L62 200 L30 232 L26 118 Q26 8 110 8Z" fill="${c1}"/>
      <path d="M110 8 Q196 8 196 118 L208 232 L168 200 L140 238 L114 202 L110 214 Z" fill="${c2}" opacity=".6"/>
      <path d="M52 44 Q20 2 2 22 M168 44 Q200 2 218 22" stroke="${c1}" stroke-width="11" fill="none" stroke-linecap="round"/>
      <ellipse cx="110" cy="92" rx="46" ry="54" fill="#0a0620"/>${eyes(90, 130, 84, 9)}
      <path d="M78 132 Q110 108 142 132 L132 150 L118 134 L104 152 L90 134 Z" fill="${eye}"/>
      <circle cx="110" cy="196" r="17" fill="#ffd94d"/><circle cx="110" cy="196" r="8" fill="#fff3c4"/>`
  };
  return `<svg viewBox="0 0 220 240" role="img" aria-label="${esc(def.name)}">${kinds[def.art] || kinds.wraith}</svg>`;
}
function keeperArt() {
  return `<svg viewBox="0 0 220 260" role="img" aria-label="The Lantern Keeper">
    <path d="M110 58 Q152 58 156 130 L166 248 L54 248 L64 130 Q68 58 110 58Z" fill="#1d3a6e"/>
    <path d="M110 58 Q152 58 156 130 L166 248 L110 248 Z" fill="#12264a"/>
    <circle cx="110" cy="52" r="30" fill="#f2c79b"/>
    <path d="M76 44 Q82 12 110 12 Q138 12 144 44 Z" fill="#e07f1f"/><ellipse cx="110" cy="46" rx="44" ry="9" fill="#b85e05"/>
    <circle cx="99" cy="52" r="4" fill="#20203a"/><circle cx="121" cy="52" r="4" fill="#20203a"/>
    <path d="M98 66 Q110 73 122 66" stroke="#8a5a34" stroke-width="3.5" fill="none" stroke-linecap="round"/>
    <path d="M148 128 Q186 118 192 92" stroke="#1d3a6e" stroke-width="19" fill="none" stroke-linecap="round"/>
    <line x1="192" y1="92" x2="192" y2="108" stroke="#8a6a34" stroke-width="5"/>
    <rect x="172" y="108" width="40" height="52" rx="9" fill="#3a2a10" stroke="#ffb347" stroke-width="3.5"/>
    <circle cx="192" cy="134" r="14" fill="#ffd98a"/><circle cx="192" cy="134" r="7" fill="#fff7dd"/>
    <path d="M72 132 Q44 160 52 196" stroke="#12264a" stroke-width="19" fill="none" stroke-linecap="round"/>
    <rect x="86" y="120" width="48" height="12" rx="6" fill="#ffb347"/>
    <circle cx="110" cy="150" r="9" fill="#37e0c8"/></svg>`;
}
function statusChips(st) {
  let out = "";
  if (st.burn) out += `<span class="status st-burn" title="${KEYWORD_HELP.burn}">♨ Burn ${st.burn}</span>`;
  if (st.dazzle) out += `<span class="status st-dazzle" title="${KEYWORD_HELP.dazzle}">✧ Dazzle ${st.dazzle}</span>`;
  if (st.exposed) out += `<span class="status st-exposed" title="${KEYWORD_HELP.exposed}">◎ Exposed ${st.exposed}</span>`;
  if (st.might) out += `<span class="status st-might" title="${KEYWORD_HELP.might}">⬆ Might ${st.might}</span>`;
  if (st.ward) out += `<span class="status st-ward" title="${KEYWORD_HELP.ward}">◈ Ward ${st.ward}</span>`;
  return out;
}
function keywordLine(inst) {
  const fx = cardFx(inst), words = [];
  if (fx.exhaust) words.push("Exhaust");
  if (fx.fading) words.push("Fading");
  if (fx.innate) words.push("Innate");
  return words.length ? `<div class="kw">${words.join(" · ")}</div>` : "";
}
function cardHtml(inst, opts) {
  const def = CARD_BY_ID[inst.id];
  const o = opts || {};
  const style = o.style ? ` style="${o.style}"` : "";
  const cls = "card " + def.type + " " + def.rarity + (o.unplayable ? " unplayable" : "") + (o.selected ? " selected" : "");
  const tip = def.name + " — " + cardText(inst) +
    (cardFx(inst).exhaust ? " " + KEYWORD_HELP.exhaust : "") +
    (cardFx(inst).fading ? " " + KEYWORD_HELP.fading : "");
  return `<div class="${cls}"${style} data-card="${o.index == null ? "" : o.index}" title="${esc(tip)}">
    <div class="cost">${def.cost}</div>
    <div class="cname">${esc(cardName(inst))}</div>
    <div class="glyph">${def.glyph}</div>
    <div class="ctype">${def.type} · ${def.rarity}</div>
    <div class="ctext">${esc(cardText(inst))}</div>${keywordLine(inst)}</div>`;
}
function miniCardHtml(inst, index) {
  const def = CARD_BY_ID[inst.id];
  return `<div class="minicard ${def.type}" data-mini="${index}" title="${esc(cardText(inst))}">
    <b>${def.cost} · ${esc(cardName(inst))}</b><div class="glyph">${def.glyph}</div>${esc(cardText(inst))}</div>`;
}
function hudHtml(G) {
  const pct = Math.max(0, Math.round(100 * G.hp / G.maxHp));
  const relics = G.relics.map(id => {
    const r = RELIC_BY_ID[id];
    return `<span class="relic" title="${esc(r.name)} — ${esc(r.text)}">${r.glyph}</span>`;
  }).join("");
  const potions = [0, 1].map(i => {
    const p = G.potions[i] ? POTION_BY_ID[G.potions[i]] : null;
    return p
      ? `<button class="potion" data-potion="${i}" title="${esc(p.name)} — ${esc(p.text)} (click to use in combat)">${p.glyph}</button>`
      : `<span class="potion empty" title="Empty potion slot">·</span>`;
  }).join("");
  return `<span class="brand">✦ THE LAST LANTERN LINE</span>
    <span class="stat" title="Health">♥ <b>${G.hp}/${G.maxHp}</b> <span class="hpbar"><span class="hpfill" style="display:block;width:${pct}%"></span></span></span>
    <span class="stat" title="Gold">◉ <b>${G.gold}</b> gold</span>
    <span class="stat" title="Current stop">⚓ Stop <b>${Math.min(G.floor + 1, 15)}/15</b></span>
    <span>${relics}</span><span>${potions}</span>
    <span class="spacer"></span>
    <button class="hudbtn" id="hud-deck" title="View your whole deck">▤ Deck (${G.deck.length})</button>
    <button class="hudbtn" id="hud-map" title="View the route map">⚓ Map</button>
    <button class="hudbtn" id="hud-mute" title="Toggle sound (M)">${Sound.muted ? "🔇" : "🔊"}</button>`;
}
function floatNumber(x, y, text, cls) {
  const el = document.createElement("div");
  el.className = "floatnum " + (cls || "");
  el.textContent = text;
  el.style.left = x + "px"; el.style.top = y + "px";
  document.getElementById("fx").appendChild(el);
  setTimeout(() => el.remove(), 1100);
}
function sparkBurst(x, y, n) {
  const fx = document.getElementById("fx");
  for (let i = 0; i < (n || 12); i++) {
    const s = document.createElement("div");
    s.className = "spark";
    s.style.left = x + "px"; s.style.top = y + "px";
    s.style.setProperty("--dx", (Math.random() * 170 - 85) + "px");
    s.style.setProperty("--dy", (Math.random() * 150 - 95) + "px");
    fx.appendChild(s);
    setTimeout(() => s.remove(), 750);
  }
}
function centerOf(el) {
  if (!el) return { x: innerWidth / 2, y: innerHeight / 2 };
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}
