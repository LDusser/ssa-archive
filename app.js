"use strict";
let D = null;
const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
const norm = s => String(s || "").normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const slug = s => norm(s).replace(/ /g, "-");
const money = v => !v ? "—" : v >= 1e6 ? "€" + (v / 1e6).toFixed(v >= 1e8 ? 0 : 1).replace(/\.0$/, "") + "M" : "€" + Math.round(v / 1e3) + "K";
const ovrCls = o => o >= 90 ? "o90" : o >= 85 ? "o85" : o >= 80 ? "o80" : o >= 75 ? "o75" : o >= 70 ? "o70" : "";
const ovr = o => `<span class="ovr ${ovrCls(o)}">${o ?? "–"}</span>`;
const date = t => t ? new Date(t * 1000).toLocaleDateString("en-GB", {day: "numeric", month: "short", year: "numeric"}) : "";
const LEAGUES = ["Premier League", "La Liga", "Serie A", "Bundesliga", "Ligue 1", "Süperlig"];
const POS_ORDER = ["GK", "RB", "RWB", "CB", "LB", "LWB", "CDM", "CM", "RM", "LM", "CAM", "RW", "LW", "CF", "ST"];

let byName = {}, clubByName = {};
function idx() {
  byName = {}; clubByName = {};
  for (const p of D.players) { byName[norm(p.name)] = p; }
  for (const c of D.clubs) clubByName[norm(c.name)] = c;
}
const findP = n => byName[norm(n)] || null;
const pLink = n => { const p = findP(n); return p ? `<a href="#/player/${encodeURIComponent(p.id)}">${esc(p.name)}</a>` : esc(n); };
const cLink = n => { if (!n || n === "Free Agent") return `<span class="mute">${esc(n || "Free Agent")}</span>`; const c = clubByName[norm(n)]; return c ? `<a href="#/club/${encodeURIComponent(c.id)}">${esc(c.name)}</a>` : esc(n); };
function hue(name) { let h = 0; for (const ch of name || "") h = (h * 31 + ch.charCodeAt(0)) | 0; return Math.abs(h) % 360; }
const clubColor = n => !n || n === "Free Agent" ? "#5b6488" : `hsl(${hue(n)} 55% 36%)`;
function sticker(p) {
  const ini = (p.name || "?").replace(/["“”].*?["“”]/g, " ").split(/\s+/).filter(w => /^[A-Za-zÀ-ÿ]/.test(w)).map(w => w[0]).join("").slice(0, 2).toUpperCase();
  const t = p.ovr >= 90 ? "t-gold" : p.ovr >= 80 ? "t-silver" : "t-bronze";
  return `<a class="stk ${t}" href="#/player/${encodeURIComponent(p.id)}" aria-label="${esc(p.name)}, ${p.ovr} rated ${esc(p.pos || "")}"><div class="stk-in">
    <div class="stk-face" style="--club:${clubColor(p.club)}"><span class="stk-ovr">${p.ovr ?? "–"}<small>${esc(p.pos || "")}</small></span><span class="stk-ini">${esc(ini)}</span><span class="stk-nat">${esc((p.nation || "").split("/")[0].trim())}</span></div>
    <div class="stk-name">${esc(p.name)}</div><div class="stk-club">${esc(p.club || "Free Agent")}</div></div></a>`;
}
function crest(name) {
  const ini = (name || "?").split(/\s+/).filter(w => /^[A-Za-zÀ-ÿ]/.test(w)).map(w => w[0]).join("").slice(0, 3).toUpperCase();
  return `<span class="crest" style="background:${clubColor(name)}" aria-hidden="true">${esc(ini)}</span>`;
}
// Discord-ish markdown -> html
function md(t) {
  return esc(t).split("\n").map(line => {
    let small = false;
    if (line.startsWith("-# ")) { small = true; line = line.slice(3); }
    line = line.replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/__(.+?)__/g, "<u>$1</u>").replace(/\*(.+?)\*/g, "<i>$1</i>").replace(/`(.+?)`/g, "<code>$1</code>");
    return small ? `<span class="smallp">${line}</span>` : line;
  }).join("<br>");
}
function playerTable(list, opts = {}) {
  const cols = opts.cols || ["ovr", "name", "pos", "club", "nation", "age", "value"];
  const H = {ovr: ["OVR", "n"], name: ["Player", ""], pos: ["Pos", ""], club: ["Club", ""], nation: ["Nation", ""], age: ["Age", "n"], value: ["Value", "n"]};
  const cell = (p, c) => c === "ovr" ? `<td>${ovr(p.ovr)}</td>` : c === "name" ? `<td>${pLink(p.name)}${p.retired ? ' <span class="tag">retired</span>' : ""}${p.for_sale ? ' <span class="tag red">for sale</span>' : ""}</td>`
    : c === "pos" ? `<td class="mono">${esc(p.pos || "")}</td>` : c === "club" ? `<td>${cLink(p.club)}</td>` : c === "nation" ? `<td>${esc(p.nation)}</td>`
    : c === "age" ? `<td class="n">${p.age ?? "—"}</td>` : `<td class="n">${money(p.value)}</td>`;
  return `<div class="scroll"><table class="tbl"><thead><tr>${cols.map(c => `<th class="${H[c][1]} ${opts.sortable ? "sort" : ""} ${opts.sortKey === c ? "sorted" : ""}" data-k="${c}">${H[c][0]}</th>`).join("")}</tr></thead>
  <tbody>${list.map(p => `<tr>${cols.map(c => cell(p, c)).join("")}</tr>`).join("") || `<tr><td colspan="9" class="empty">Nobody here.</td></tr>`}</tbody></table></div>`;
}
function leagueTable(rows, compact) {
  const n = rows.length;
  return `<div class="scroll"><table class="tbl"><thead><tr><th class="pos">#</th><th>Club</th>${compact ? "" : "<th class='n'>W</th><th class='n'>D</th><th class='n'>L</th><th class='n'>GF</th><th class='n'>GA</th>"}<th class="n">P</th><th class="n">GD</th><th class="n">Pts</th></tr></thead><tbody>
  ${rows.map((r, i) => `<tr class="${i === 0 ? "lead ucl" : i < 4 ? "ucl" : i >= n - 1 && n > 6 ? "rel" : ""}"><td class="pos">${i + 1}</td><td>${crest(r.team)}${cLink(r.team)}</td>${compact ? "" : `<td class="n">${r.W}</td><td class="n">${r.D}</td><td class="n">${r.L}</td><td class="n">${r.GF}</td><td class="n">${r.GA}</td>`}<td class="n">${r.P}</td><td class="n">${r.GD > 0 ? "+" : ""}${r.GD}</td><td class="n pts">${r.PTS}</td></tr>`).join("")}</tbody></table></div>`;
}
function matchCard(m) {
  const ev = side => m.events.filter(e => e.side === side && /goal/.test(e.t)).map(e => `⚽ ${pLink(e.who)} ${e.min}'${e.assist ? ` <span class="mute">(${esc(e.assist)})</span>` : ""}`)
    .concat(m.events.filter(e => e.side === side && e.t === "red").map(e => `🟥 ${pLink(e.who)} ${e.min}'`)).join("<br>");
  return `<div class="card"><h3><span>${esc(m.comp)}</span><span class="mute">${date(m.t)}</span></h3>
  <div class="match"><div class="t h">${cLink(m.home)}</div><div class="score">${m.score.home} – ${m.score.away}</div><div class="t a">${cLink(m.away)}</div></div>
  <div class="evts"><div class="h">${ev("home")}</div><div>${ev("away")}</div></div>
  ${m.motm ? `<div class="motm">Player of the match: ${pLink(typeof m.motm === "string" ? m.motm : m.motm.name || "")}</div>` : ""}</div>`;
}
const latestStats = () => { const ks = Object.keys(D.stats || {}); return ks.length ? [ks[ks.length - 1], D.stats[ks[ks.length - 1]]] : [null, []]; };
function leaders(rows, key, n = 5, fmt = v => v) {
  return rows.filter(r => r[key]).sort((a, b) => b[key] - a[key] || a.apps - b.apps).slice(0, n)
    .map((r, i) => `<tr><td class="pos">${i + 1}</td><td>${pLink(r.name)}<br><small class="mute">${esc(r.club || "")}</small></td><td class="n pts">${fmt(r[key])}</td></tr>`).join("");
}

/* ---------------- pages ---------------- */
const V = {};
V.home = () => {
  const [ss, rows] = latestStats();
  const top = D.players.filter(p => !p.retired).sort((a, b) => b.ovr - a.ovr).slice(0, 10);
  const tr = [...D.transfers].sort((a, b) => b.t - a.t).slice(0, 6);
  const gd = D.game_date ? new Date(D.game_date + "T12:00:00").toLocaleDateString("en-GB", {day: "numeric", month: "long", year: "numeric"}) : "";
  return `<section class="hero"><div class="cover">
    <div class="season"><span>Season</span>${esc(D.season)}</div>
    <p>Every footballer, club, table, trophy and transfer from the SSA FC roleplay. ${gd ? `In the story it's ${esc(gd)}.` : ""}</p>
    <div class="facts"><span class="chip ${D.window_open ? "go" : "stop"}">Transfer window ${D.window_open ? "open" : "closed"}</span><span class="chip">${D.players.filter(p => !p.retired).length} players</span><span class="chip">${D.clubs.filter(c => c.league).length} clubs</span><span class="chip">${D.cabinet.length} trophies</span></div>
    <div class="strip">${top.map(sticker).join("")}</div>
  </div></section>

  <h2 class="sec">League tables <a class="more" href="#/leagues">See full tables</a></h2>
  <div class="grid g3">${LEAGUES.filter(l => D.tables[l]).map(l => `<div class="card"><h3><span>${l}</span><a href="#/leagues/${slug(l)}">Full table</a></h3>${leagueTable(D.tables[l].slice(0, 4), true)}</div>`).join("")}</div>

  <div class="grid g2" style="margin-top:4px">
   <div><h2 class="sec">Top scorers ${ss ? `<small>${esc(ss)}</small>` : ""} <a class="more" href="#/stats">All stats</a></h2>
    <div class="card"><table class="tbl"><tbody>${leaders(rows, "goals", 6)}</tbody></table></div></div>
   <div><h2 class="sec">Latest transfers <a class="more" href="#/transfers">All transfers</a></h2>
    <div class="card"><table class="tbl"><tbody>${tr.map(t => `<tr><td>${pLink(t.player)}<br><small class="mute">${esc(t.from)} to ${esc(t.to)}</small></td><td class="n fee">${t.fee ? money(t.fee) : "Free"}</td></tr>`).join("")}</tbody></table></div></div>
  </div>
  ${D.matches.length ? `<h2 class="sec">Latest results <a class="more" href="#/results">All results</a></h2><div class="grid g2">${D.matches.slice(-2).reverse().map(matchCard).join("")}</div>` : ""}`;
};

V.leagues = (lg) => {
  const cur = LEAGUES.find(l => slug(l) === lg) || LEAGUES[0];
  const arch = Object.keys(D.tables_archive || {});
  return `<h1 class="page">League tables</h1><p class="sub">Season ${esc(D.season)}. The top four qualify for the Champions League.</p>
  <div class="chips">${LEAGUES.map(l => `<a class="${l === cur ? "on" : ""}" href="#/leagues/${slug(l)}">${l}</a>`).join("")}</div>
  <div class="card">${D.tables[cur] ? leagueTable(D.tables[cur]) : '<div class="empty">No table yet.</div>'}</div>
  ${arch.map(s => D.tables_archive[s][cur] ? `<h2 class="sec">${esc(s)} final table</h2><div class="card">${leagueTable(D.tables_archive[s][cur])}</div>` : "").join("")}`;
};

V.clubs = () => {
  const by = {};
  for (const c of D.clubs) (by[c.league || "Other"] ||= []).push(c);
  const order = [...LEAGUES, ...Object.keys(by).filter(k => !LEAGUES.includes(k))];
  return `<h1 class="page">Clubs</h1><p class="sub">${D.clubs.length} clubs across the SSA leagues.</p>
  ${order.filter(l => by[l]).map(l => `<h2 class="sec">${esc(l)}</h2><div class="grid g4">${by[l].sort((a, b) => a.name.localeCompare(b.name)).map(c => {
    const n = D.players.filter(p => norm(p.club) === norm(c.name) && !p.retired).length;
    return `<a class="card clubcard" href="#/club/${encodeURIComponent(c.id)}">${crest(c.name)}<span><b>${esc(c.name)}</b><small>${n} players${c.manager ? " · " + esc(c.manager) : ""}</small></span></a>`;
  }).join("")}</div>`).join("")}`;
};

V.club = (id) => {
  const c = D.clubs.find(x => x.id === decodeURIComponent(id));
  if (!c) return `<div class="empty">Club not found.</div>`;
  const squad = D.players.filter(p => norm(p.club) === norm(c.name) && !p.retired)
    .sort((a, b) => POS_ORDER.indexOf(a.pos) - POS_ORDER.indexOf(b.pos) || b.ovr - a.ovr);
  const avg = squad.length ? Math.round(squad.reduce((s, p) => s + (p.ovr || 0), 0) / squad.length) : 0;
  const tro = D.cabinet.filter(e => norm(e.club) === norm(c.name));
  const tin = D.transfers.filter(t => norm(t.to) === norm(c.name)), tout = D.transfers.filter(t => norm(t.from) === norm(c.name));
  const row = D.tables[c.league]?.findIndex(r => norm(r.team) === norm(c.name));
  return `<h1 class="page">${crest(c.name)}${esc(c.name)}</h1>
  <p class="sub">${row >= 0 ? `<b>${row + 1}${["st", "nd", "rd"][row] || "th"}</b> in the ${esc(c.league)}. ` : c.league ? esc(c.league) + ". " : ""}${c.manager ? `Managed by <b>${esc(c.manager)}</b>. ` : ""}${squad.length} players with an average rating of ${avg || "—"}${c.budget ? `, and ${money(c.budget)} to spend` : ""}.</p>
  <div class="grid g2">
   <div class="card"><h3>Squad</h3>${playerTable(squad, {cols: ["ovr", "name", "pos", "nation", "age", "value"]})}</div>
   <div>${c.lineup && c.lineup.players ? `<div class="card"><h3><span>Lineup</span><span class="mono">${esc(c.lineup.formation || "")}</span></h3>${pitch(c.lineup)}</div>` : ""}
    <div class="card" style="margin-top:16px"><h3>Trophy cabinet</h3>${tro.length ? tro.map(trophyRow).join("") : '<div class="empty">No trophies on record yet.</div>'}</div>
    <div class="card" style="margin-top:16px"><h3>Transfers</h3>${transferRows([...tin.map(t => ({...t, dir: "in"})), ...tout.map(t => ({...t, dir: "out"}))].sort((a, b) => b.t - a.t))}</div>
   </div></div>`;
};
function pitch(lu) {
  // rows by role band, GK at the bottom
  const band = s => /GK/.test(s) ? 0 : /(CB|RB|LB|WB)/.test(s) ? 1 : /CDM|DM/.test(s) ? 2 : /^(CM|RM|LM)$/.test(s) ? 3 : /CAM|AM/.test(s) ? 4 : /(RW|LW)/.test(s) ? 5 : 6;
  const rows = {};
  (lu.shape || []).forEach((s, i) => (rows[band(s)] ||= []).push([s, lu.players[i]]));
  const ys = {0: 92, 1: 76, 2: 62, 3: 50, 4: 36, 5: 24, 6: 12};
  let out = "";
  for (const [b, arr] of Object.entries(rows)) {
    const side = s => /^(L)/.test(s) ? 0 : /^(R)/.test(s) ? 2 : 1;
    arr.sort((a, b2) => side(a[0]) - side(b2[0]));
    arr.forEach(([s, n], i) => {
      const x = (i + 1) / (arr.length + 1) * 100;
      out += `<div class="dot" style="left:${x}%;top:${ys[b]}%"><b>${esc(s)}</b>${pLink(n || "")}</div>`;
    });
  }
  return `<div class="pitch">${out}</div>`;
}
const trophyRow = e => `<div class="trophy"><span class="yr">${esc(e.season)}</span><span><b>${esc(e.trophy)}</b><small>${e.kind === "team" || !e.kind ? cLink(e.club || e.nation) : (e.players || []).map(pLink).join(", ")}${e.note ? " · " + esc(e.note) : ""}</small></span></div>`;
function transferRows(list) {
  if (!list.length) return '<div class="empty">No transfers on record.</div>';
  return `<div class="scroll"><table class="tbl"><tbody>${list.map(t => `<tr><td>${t.dir ? `<span class="tag ${t.dir === "in" ? "in" : "red"}">${t.dir === "in" ? "In" : "Out"}</span>` : ""}${pLink(t.player)}${t.loan ? ' <span class="tag">loan</span>' : ""}</td><td>${cLink(t.from)} to ${cLink(t.to)}</td><td class="n fee">${t.fee ? money(t.fee) : "Free"}</td><td class="n mute">${date(t.t)}</td></tr>`).join("")}</tbody></table></div>`;
}

const SET = (() => { try { return Object.assign({theme: "system", accent: "blue", view: "album", league: ""}, JSON.parse(localStorage.getItem("ssa-settings") || "{}")); } catch (e) { return {theme: "system", accent: "blue", view: "album", league: ""}; } })();
function saveSet() {
  try { localStorage.setItem("ssa-settings", JSON.stringify(SET)); } catch (e) {}
  const r = document.documentElement;
  if (SET.theme === "system") delete r.dataset.theme; else r.dataset.theme = SET.theme;
  if (SET.accent === "blue") delete r.dataset.accent; else r.dataset.accent = SET.accent;
}
let PS = {q: "", pos: "", league: SET.league === "FA" ? "" : SET.league, nation: "", sort: "ovr", dir: -1, ret: false, view: SET.view};
V.players = () => {
  const nations = [...new Set(D.players.map(p => p.nation).filter(Boolean))].sort();
  return `<h1 class="page">Players</h1><p class="sub">Every footballer in SSA. Gold stickers are rated 90 and up, silver 80 to 89.</p>
  <div class="filters">
    <input id="f-q" placeholder="Search a player, club or nation…" value="${esc(PS.q)}">
    <select id="f-pos"><option value="">All positions</option>${POS_ORDER.map(p => `<option ${PS.pos === p ? "selected" : ""}>${p}</option>`).join("")}</select>
    <select id="f-league"><option value="">All leagues</option>${LEAGUES.map(l => `<option ${PS.league === l ? "selected" : ""}>${l}</option>`).join("")}<option value="FA" ${PS.league === "FA" ? "selected" : ""}>Free agents</option></select>
    <select id="f-nation"><option value="">All nations</option>${nations.map(n => `<option ${PS.nation === n ? "selected" : ""}>${esc(n)}</option>`).join("")}</select>
    <label style="display:flex;align-items:center;gap:6px;font-size:14px"><input type="checkbox" id="f-ret" ${PS.ret ? "checked" : ""}> Show retired</label>
    <span class="seg"><button data-v="album" class="${PS.view === "album" ? "on" : ""}">Album</button><button data-v="table" class="${PS.view === "table" ? "on" : ""}">Table</button></span>
  </div><div id="plist"></div>`;
};
function drawPlayers() {
  const leagueOf = {}; D.clubs.forEach(c => leagueOf[norm(c.name)] = c.league);
  const q = norm(PS.q);
  let list = D.players.filter(p => (PS.ret || !p.retired)
    && (!q || norm(p.name + " " + p.club + " " + p.nation).includes(q))
    && (!PS.pos || p.pos === PS.pos || (p.alt || []).includes(PS.pos))
    && (!PS.league || (PS.league === "FA" ? p.club === "Free Agent" : leagueOf[norm(p.club)] === PS.league))
    && (!PS.nation || p.nation === PS.nation));
  const k = PS.sort;
  list.sort((a, b) => { const x = a[k], y = b[k]; if (typeof x === "number" || typeof y === "number") return ((x ?? -1) - (y ?? -1)) * PS.dir; return String(x || "").localeCompare(String(y || "")) * PS.dir; });
  const count = `<p class="mute" style="margin:0 0 10px">${list.length} player${list.length === 1 ? "" : "s"}</p>`;
  $("#plist").innerHTML = PS.view === "album" ? count + `<div class="album">${list.map(sticker).join("") || '<div class="empty">No players match these filters.</div>'}</div>`
    : `<div class="card">${count}${playerTable(list, {sortable: true, sortKey: k})}</div>`;
  $("#plist").querySelectorAll("th.sort").forEach(th => th.onclick = () => { const kk = th.dataset.k; PS.dir = PS.sort === kk ? -PS.dir : (["name", "club", "nation", "pos"].includes(kk) ? 1 : -1); PS.sort = kk; drawPlayers(); });
}

V.player = (id) => {
  const p = D.players.find(x => x.id === decodeURIComponent(id));
  if (!p) return `<div class="empty">Player not found.</div>`;
  const A = p.attrs || {}, labels = {pace: "Pace", shooting: "Shooting", passing: "Passing", dribbling: "Dribbling", defending: "Defending", physical: "Physical", diving: "Diving", handling: "Handling", kicking: "Kicking", reflexes: "Reflexes", speed: "Speed", positioning: "Positioning"};
  const bar = (k, v) => `<div><span>${labels[k] || esc(k)}</span><span class="bar"><i class="${v >= 90 ? "top" : v >= 80 ? "hi" : v < 50 ? "lo" : ""}" style="width:${Math.max(0, Math.min(99, v))}%"></i></span><b class="mono">${v}</b></div>`;
  const stats = Object.entries(D.stats || {}).map(([s, rows]) => [s, rows.find(r => norm(r.name) === norm(p.name))]).filter(x => x[1]);
  const tro = D.cabinet.filter(e => (e.players || []).some(n => norm(n) === norm(p.name)));
  const tr = D.transfers.filter(t => norm(t.player) === norm(p.name)).sort((a, b) => b.t - a.t);
  const sub = Object.entries(p.sub || {});
  const meta = [cLink(p.club), esc(p.nation || ""), p.age ? p.age + " years old" : "", esc(p.height || ""), p.foot ? esc(p.foot) + " foot" : ""].filter(Boolean).join(", ");
  return `<div class="phead">${sticker(p)}
    <div><h1 class="page">${esc(p.name)}</h1><div class="meta">${meta}. Valued at <b>${money(p.value)}</b>${p.pot ? `, potential ${p.pot}` : ""}.</div>
    <div style="margin-top:10px">${(p.alt || []).length ? `<span class="tag blue">Also plays ${(p.alt || []).map(esc).join(", ")}</span>` : ""}${p.tier ? `<span class="tag">${esc(p.tier)}</span>` : ""}${p.retired ? '<span class="tag red">Retired</span>' : ""}${p.for_sale ? '<span class="tag red">For sale</span>' : ""}${p.regen ? `<span class="tag">Regen of ${esc(p.regen)}</span>` : ""}</div></div></div>
  ${p.farewell ? `<p class="farewell">“${esc(p.farewell)}”</p>` : ""}
  <div class="grid g2" style="margin-top:16px">
    <div class="card"><h3>Attributes</h3><div class="bars">${Object.entries(A).map(([k, v]) => bar(k, v)).join("") || '<div class="empty">No attributes yet.</div>'}</div>
      ${sub.length ? `<h3 style="margin-top:20px">Detailed attributes</h3><div class="subattrs">${sub.map(([k, v]) => `<div><span>${esc(k.replace(/_/g, " "))}</span><b class="mono">${v}</b></div>`).join("")}</div>` : ""}</div>
    <div>
      ${p.personality ? `<div class="card"><h3>Personality</h3><p class="quote">${esc(p.personality)}</p></div>` : ""}
      <div class="card" style="margin-top:${p.personality ? 16 : 0}px"><h3>Traits and playstyles</h3>${p.traits.map(t => `<span class="tag">${esc(t)}</span>`).join("") || '<span class="mute">—</span>'}<div style="margin-top:6px">${p.playstyles.map(t => `<span class="tag blue">${esc(t)}</span>`).join("")}</div></div>
      ${stats.length ? `<div class="card" style="margin-top:16px"><h3>Season stats</h3><table class="tbl"><thead><tr><th>Season</th><th class="n">Apps</th><th class="n">G</th><th class="n">A</th>${p.pos === "GK" ? '<th class="n">CS</th>' : ""}<th class="n">Rtg</th></tr></thead><tbody>${stats.map(([s, r]) => `<tr><td>${esc(s)} <small class="mute">${esc(r.club || "")}</small></td><td class="n">${r.apps}</td><td class="n">${r.goals}</td><td class="n">${r.assists}</td>${p.pos === "GK" ? `<td class="n">${r.cs}</td>` : ""}<td class="n">${r.rating != null ? r.rating.toFixed(2) : "—"}</td></tr>`).join("")}</tbody></table></div>` : ""}
      ${p.form.length ? `<div class="card" style="margin-top:16px"><h3>Recent form</h3><table class="tbl"><tbody>${p.form.slice().reverse().map(f => `<tr><td>${esc(f.m)}</td><td class="n">${f.g ? "⚽".repeat(Math.min(f.g, 5)) : ""}${f.a ? " 🅰️" + (f.a > 1 ? "×" + f.a : "") : ""}</td><td class="n pts">${f.r}</td></tr>`).join("")}</tbody></table></div>` : ""}
      ${tro.length ? `<div class="card" style="margin-top:16px"><h3>Honours</h3>${tro.map(trophyRow).join("")}</div>` : ""}
      ${tr.length ? `<div class="card" style="margin-top:16px"><h3>Transfer history</h3>${transferRows(tr)}</div>` : ""}
    </div></div>`;
};

let SS = {season: null, league: ""};
V.stats = () => {
  const seasons = Object.keys(D.stats || {});
  if (!seasons.length) return `<h1 class="page">Stats</h1><div class="empty">No season stats yet.</div>`;
  SS.season ||= seasons[seasons.length - 1];
  const rows = (D.stats[SS.season] || []).filter(r => !SS.league || r.league === SS.league);
  const board = (t, k, fmt) => `<div class="card"><h3>${t}</h3><table class="tbl"><tbody>${leaders(rows.filter(r => k !== "rating" || r.apps >= 10), k, 10, fmt)}</tbody></table></div>`;
  return `<h1 class="page">Stats</h1><p class="sub">Season ${esc(SS.season)}, from every logged and simulated game.</p>
  <div class="tabs">${seasons.map(s => `<button data-s="${esc(s)}" class="${s === SS.season ? "on" : ""}">${esc(s)}</button>`).join("")}</div>
  <div class="chips"><a href="#/stats" data-l="" class="${!SS.league ? "on" : ""}">All leagues</a>${LEAGUES.map(l => `<a href="#/stats" data-l="${l}" class="${SS.league === l ? "on" : ""}">${l}</a>`).join("")}</div>
  <div class="grid g2">${board("Goals", "goals")}${board("Assists", "assists")}${board("Clean sheets", "cs")}${board("Average rating, 10+ games", "rating", v => v.toFixed(2))}${board("Yellow cards", "yel")}</div>`;
};

V.results = () => `<h1 class="page">Results</h1><p class="sub">Matches simmed live in the server, newest first.</p>
  <div class="grid g2">${D.matches.slice().reverse().map(matchCard).join("") || '<div class="empty">No matches yet.</div>'}</div>`;

V.transfers = () => {
  const list = [...D.transfers].sort((a, b) => b.t - a.t);
  const top = [...D.transfers].filter(t => t.fee).sort((a, b) => b.fee - a.fee).slice(0, 10);
  return `<h1 class="page">Transfers</h1><p class="sub">The transfer window is ${D.window_open ? "open" : "closed"}. ${list.length} moves on record.</p>
  <div class="grid g2"><div class="card"><h3>Biggest fees</h3><table class="tbl"><tbody>${top.map((t, i) => `<tr><td class="pos">${i + 1}</td><td>${pLink(t.player)}<br><small class="mute">${esc(t.from)} to ${esc(t.to)}</small></td><td class="n fee">${money(t.fee)}</td></tr>`).join("")}</tbody></table></div>
  <div class="card"><h3>All moves</h3>${transferRows(list)}</div></div>`;
};

V.trophies = () => {
  const by = {};
  for (const e of D.cabinet) (by[e.season] ||= []).push(e);
  const seasons = Object.keys(by).sort().reverse();
  const count = {}; D.cabinet.filter(e => e.club && (e.kind === "team" || !e.kind)).forEach(e => count[e.club] = (count[e.club] || 0) + 1);
  const most = Object.entries(count).sort((a, b) => b[1] - a[1]).slice(0, 8);
  return `<h1 class="page">Trophy cabinet</h1><p class="sub">${D.cabinet.length} honours on record.</p>
  <div class="grid g2"><div>${seasons.map(s => `<h2 class="sec">${esc(s)}</h2><div class="card">${by[s].map(trophyRow).join("")}</div>`).join("")}</div>
  <div><h2 class="sec">Most decorated clubs</h2><div class="card"><table class="tbl"><tbody>${most.map(([c, n], i) => `<tr><td class="pos">${i + 1}</td><td>${crest(c)}${cLink(c)}</td><td class="n pts">${n}</td></tr>`).join("")}</tbody></table></div></div></div>`;
};

V.nations = (n) => {
  const names = Object.keys(D.nations || {}).filter(k => D.nations[k].squad.length).sort((a, b) => D.nations[b].squad.length - D.nations[a].squad.length);
  const cur = n ? decodeURIComponent(n) : names[0];
  const sq = (D.nations[cur]?.squad || []).map(s => ({...s, p: findP(s.name)})).sort((a, b) => (b.p?.ovr || 0) - (a.p?.ovr || 0));
  return `<h1 class="page">National teams</h1><p class="sub">${names.length} nations with registered players.</p>
  <div class="chips">${names.map(k => `<a class="${k === cur ? "on" : ""}" href="#/nations/${encodeURIComponent(k)}">${esc(k)} <span class="mute">${D.nations[k].squad.length}</span></a>`).join("")}</div>
  <div class="card"><h3><span>${esc(cur || "")}</span><span class="mute">${D.nations[cur]?.manager ? "Manager: " + esc(D.nations[cur].manager) : ""}</span></h3>
  <div class="scroll"><table class="tbl"><thead><tr><th>OVR</th><th>Player</th><th>Pos</th><th>Club</th></tr></thead><tbody>${sq.map(s => `<tr><td>${ovr(s.p?.ovr)}</td><td>${pLink(s.name)}${s.c ? ' <span class="tag red">C</span>' : ""}</td><td class="mono">${esc(s.pos || s.p?.pos || "")}</td><td>${cLink(s.p?.club || "")}</td></tr>`).join("")}</tbody></table></div></div>`;
};

V.history = (ch) => {
  const C = D.chapters || [];
  const cur = C.find(c => c.id === ch) || C[0];
  if (!cur) return `<h1 class="page">History</h1><div class="empty">No history written yet.</div>`;
  return `<h1 class="page">History</h1><p class="sub">The SSA history book, chapter by chapter.</p>
  <div class="chips">${C.map(c => `<a class="${c === cur ? "on" : ""}" href="#/history/${c.id}">${esc(c.label)}</a>`).join("")}</div>
  <div class="grid g2"><div class="card chapter"><h3>${esc(cur.label)}</h3>${cur.text ? `<p>${md(cur.text)}</p>` : ""}${cur.fields.map(f => `<div class="fld"><h4>${md(f[0])}</h4><div>${md(f[1])}</div></div>`).join("")}</div>
  <div class="card"><h3>Timeline</h3>${D.timeline.slice().reverse().slice(0, 40).map(h => `<div class="trophy">${h.season ? `<span class="yr">${esc(h.season)}</span>` : ""}<span><b>${h.who && !norm(h.text).includes(norm(h.who)) ? pLink(h.who) + " · " : ""}${esc(h.text)}</b><small>${[h.club, date(h.t)].filter(Boolean).map(esc).join(" · ")}</small></span></div>`).join("")}</div></div>`;
};

V.settings = () => {
  const opt = (k, v, label, extra = "") => `<button class="opt ${SET[k] === v ? "on" : ""}" data-k="${k}" data-v="${v}" aria-pressed="${SET[k] === v}">${extra}${label}</button>`;
  const sw = c => `<span class="sw" style="background:${c}"></span>`;
  return `<h1 class="page">Settings</h1><p class="sub">These are saved in this browser only, so set them again on another device.</p>
  <div class="set">
   <div class="card"><h3>Theme</h3><p>Light, dark, or match your device.</p><div class="opts">
    ${opt("theme", "system", "Match device", '<span class="prev" style="background:linear-gradient(90deg,#eef2f8 50%,#0d1430 50%)"></span>')}
    ${opt("theme", "light", "Light", '<span class="prev" style="background:#eef2f8"></span>')}
    ${opt("theme", "dark", "Dark", '<span class="prev" style="background:#0d1430"></span>')}</div></div>
   <div class="card"><h3>Colour</h3><p>The colour of the top bar, buttons and links.</p><div class="opts">
    ${opt("accent", "blue", "Album blue", sw("#2346b0"))}${opt("accent", "red", "Red card", sw("#c22b36"))}${opt("accent", "green", "Pitch green", sw("#168a57"))}${opt("accent", "purple", "Purple", sw("#6233c2"))}${opt("accent", "slate", "Slate", sw("#2c3550"))}</div></div>
   <div class="card"><h3>Players page</h3><p>How the player list opens.</p><div class="opts">
    ${opt("view", "album", "Sticker album")}${opt("view", "table", "Table")}</div></div>
   <div class="card"><h3>Favourite league</h3><p>The Players page starts filtered to this league.</p><div class="opts">
    ${opt("league", "", "All leagues")}${LEAGUES.map(l => opt("league", l, l)).join("")}</div></div>
  </div>`;
};

/* ---------------- router ---------------- */
function route() {
  const [, page = "", arg] = (location.hash || "#/").split("/");
  const fn = V[page || "home"] || V.home;
  $("#app").innerHTML = fn(arg);
  document.querySelectorAll("nav a").forEach(a => { const h = a.getAttribute("href").split("/")[1]; a.classList.toggle("on", h === page || (h === "players" && page === "player") || (h === "clubs" && page === "club")); });
  $("#nav").classList.remove("open");
  if (page === "players") {
    drawPlayers();
    $("#f-q").oninput = e => { PS.q = e.target.value; drawPlayers(); };
    $("#f-pos").onchange = e => { PS.pos = e.target.value; drawPlayers(); };
    $("#f-league").onchange = e => { PS.league = e.target.value; drawPlayers(); };
    $("#f-nation").onchange = e => { PS.nation = e.target.value; drawPlayers(); };
    $("#f-ret").onchange = e => { PS.ret = e.target.checked; drawPlayers(); };
    document.querySelectorAll(".seg button").forEach(b => b.onclick = () => { PS.view = b.dataset.v; document.querySelectorAll(".seg button").forEach(x => x.classList.toggle("on", x === b)); drawPlayers(); });
  }
  if (page === "settings") {
    document.querySelectorAll(".opt").forEach(b => b.onclick = () => {
      SET[b.dataset.k] = b.dataset.v; saveSet();
      if (b.dataset.k === "view") PS.view = SET.view;
      if (b.dataset.k === "league") PS.league = SET.league;
      const y = window.scrollY; route(); window.scrollTo(0, y);
    });
  }
  if (page === "stats") {
    document.querySelectorAll(".tabs button").forEach(b => b.onclick = () => { SS.season = b.dataset.s; route(); });
    document.querySelectorAll(".chips a[data-l]").forEach(a => a.onclick = e => { e.preventDefault(); SS.league = a.dataset.l; route(); });
  }
  window.scrollTo(0, 0);
}
$("#burger").onclick = () => { const o = $("#nav").classList.toggle("open"); $("#burger").setAttribute("aria-expanded", o); };
window.addEventListener("hashchange", route);
fetch("data.json", {cache: "no-cache"}).then(r => r.json()).then(d => {
  D = d; idx();
  $("#season-line").textContent = `Season ${d.season} · ${d.game_date}`;
  $("#built").textContent = "Last updated " + new Date(d.built * 1000).toLocaleString("en-GB", {dateStyle: "medium", timeStyle: "short"});
  route();
}).catch(e => { $("#app").innerHTML = `<div class="empty">Couldn't load the archive (${esc(e.message)}).</div>`; });
