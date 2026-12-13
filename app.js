"use strict";
let D = null;
const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
const norm = s => String(s || "").normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const slug = s => norm(s).replace(/ /g, "-");
const money = v => !v ? "—" : (typeof SET !== "undefined" && SET.money === "full") ? "€" + Math.round(v).toLocaleString("en-GB") : v >= 1e9 ? "€" + (v / 1e9).toFixed(2).replace(/0$/, "") + "B" : v >= 1e6 ? "€" + (v / 1e6).toFixed(v >= 1e8 ? 0 : 1).replace(/\.0$/, "") + "M" : "€" + Math.round(v / 1e3) + "K";
const ovrCls = o => o >= 90 ? "o90" : o >= 85 ? "o85" : o >= 80 ? "o80" : o >= 75 ? "o75" : o >= 70 ? "o70" : "";
const ovr = o => `<span class="ovr ${ovrCls(o)}">${o ?? "–"}</span>`;
const date = t => t ? new Date(t * 1000).toLocaleDateString("en-GB", {day: "numeric", month: "short", year: "numeric"}) : "";
let LEAGUES = ["Premier League", "La Liga", "Serie A", "Bundesliga", "Ligue 1", "Süperlig"];
const POS_ORDER = ["GK", "RB", "RWB", "CB", "LB", "LWB", "CDM", "CM", "RM", "LM", "CAM", "RW", "LW", "CF", "ST"];

let byName = {}, clubByName = {};
// other spellings of the same club (same list the bot uses), so "Bayern Munich" players show up at Bayern München
const CLUB_ALIAS = {"bayern munich": "bayern munchen", "bayern": "bayern munchen", "fc bayern": "bayern munchen", "fc bayern munchen": "bayern munchen", "napoli": "ss napoli",
  "spurs": "tottenham hotspur", "tottenham": "tottenham hotspur", "birmingham": "birmingham city", "man united": "manchester united", "man utd": "manchester united",
  "man city": "manchester city", "villareal": "villarreal", "florentina": "fiorentina", "acf fiorentina": "fiorentina", "ogc nice": "nice", "inter": "inter milan",
  "barcelona": "fc barcelona", "barca": "fc barcelona", "psg": "paris saint germain", "dortmund": "borussia dortmund", "bvb": "borussia dortmund", "atletico": "atletico madrid"};
function idx() {
  byName = {}; clubByName = {};
  for (const p of D.players) { byName[norm(p.name)] = p; }
  // the same name written surname-first ("Tenjin Izumi") points to the same player, like the bot does
  for (const p of D.players) { const w = String(p.name || "").split(/\s+/); if (w.length === 2) { const k = norm(w[1] + " " + w[0]); if (!byName[k]) byName[k] = p; } }
  for (const c of D.clubs) clubByName[norm(c.name)] = c;
  for (const [a, b] of Object.entries(CLUB_ALIAS)) if (!clubByName[a] && clubByName[b]) clubByName[a] = clubByName[b];
  const canon = n => { const c = clubByName[norm(n)]; return c ? c.name : n; };
  for (const p of D.players) if (p.club && p.club !== "Free Agent") p.club = canon(p.club);
  for (const rows of Object.values(D.stats || {})) for (const r of rows) r.club = canon(r.club);
}
const findP = n => byName[norm(n)] || null;
const pLink = n => { const p = findP(n); return p ? `<a href="#/player/${encodeURIComponent(p.id)}">${esc(p.name)}</a>` : esc(n); };
const cLink = n => { if (!n || n === "Free Agent") return `<span class="mute">${esc(n || "Free Agent")}</span>`; const c = clubByName[norm(n)]; return c ? `<a href="#/club/${encodeURIComponent(c.id)}">${esc(c.name)}</a>` : esc(n); };
// a club counts if it's in a league, has players, or has a manager (some clubs have no league set in the bot yet)
const ACTIVE = c => !!(c && !c.shell && (c.league || c.m || D.players.some(p => !p.retired && norm(p.club) === norm(c.name))));
function hue(name) { let h = 0; for (const ch of name || "") h = (h * 31 + ch.charCodeAt(0)) | 0; return Math.abs(h) % 360; }
const clubColor = n => { if (!n || n === "Free Agent") return "#5b6488"; const c = clubByName[norm(n)]; return c && c.color ? c.color : `hsl(${hue(n)} 55% 36%)`; };
/* ---------------- nationality flags ---------------- */
const NATS = {afghanistan: ["af", "AFG"], albania: ["al", "ALB"], algeria: ["dz", "ALG"], antarctica: ["aq", "ATA"], argentina: ["ar", "ARG"], australia: ["au", "AUS"], austria: ["at", "AUT"],
  belgium: ["be", "BEL"], bolivia: ["bo", "BOL"], bosnia: ["ba", "BIH"], brazil: ["br", "BRA"], bulgaria: ["bg", "BUL"], cameroon: ["cm", "CMR"], canada: ["ca", "CAN"], chile: ["cl", "CHI"],
  china: ["cn", "CHN"], colombia: ["co", "COL"], "costa rica": ["cr", "CRC"], croatia: ["hr", "CRO"], cuba: ["cu", "CUB"], "czech republic": ["cz", "CZE"], denmark: ["dk", "DEN"],
  "dominican republic": ["do", "DOM"], ecuador: ["ec", "ECU"], egypt: ["eg", "EGY"], england: ["gb-eng", "ENG"], finland: ["fi", "FIN"], france: ["fr", "FRA"], germany: ["de", "GER"],
  ghana: ["gh", "GHA"], greece: ["gr", "GRE"], haiti: ["ht", "HAI"], "hong kong": ["hk", "HKG"], hungary: ["hu", "HUN"], iceland: ["is", "ISL"], india: ["in", "IND"], indonesia: ["id", "IDN"],
  iran: ["ir", "IRN"], iraq: ["iq", "IRQ"], ireland: ["ie", "IRL"], israel: ["il", "ISR"], italy: ["it", "ITA"], "ivory coast": ["ci", "CIV"], jamaica: ["jm", "JAM"], japan: ["jp", "JPN"],
  jordan: ["jo", "JOR"], kenya: ["ke", "KEN"], luxembourg: ["lu", "LUX"], malaysia: ["my", "MAS"], mexico: ["mx", "MEX"], morocco: ["ma", "MAR"], netherlands: ["nl", "NED"],
  "new zealand": ["nz", "NZL"], nigeria: ["ng", "NGA"], "north korea": ["kp", "PRK"], "northern ireland": ["gb-nir", "NIR"], norway: ["no", "NOR"], paraguay: ["py", "PAR"], peru: ["pe", "PER"],
  philippines: ["ph", "PHI"], poland: ["pl", "POL"], portugal: ["pt", "POR"], qatar: ["qa", "QAT"], romania: ["ro", "ROU"], russia: ["ru", "RUS"], "saudi arabia": ["sa", "KSA"],
  scotland: ["gb-sct", "SCO"], senegal: ["sn", "SEN"], serbia: ["rs", "SRB"], singapore: ["sg", "SGP"], slovakia: ["sk", "SVK"], slovenia: ["si", "SVN"], somalia: ["so", "SOM"],
  "south africa": ["za", "RSA"], "south korea": ["kr", "KOR"], spain: ["es", "ESP"], sweden: ["se", "SWE"], switzerland: ["ch", "SUI"], taiwan: ["tw", "TPE"], thailand: ["th", "THA"],
  trinidad: ["tt", "TRI"], "trinidad and tobago": ["tt", "TRI"], tunisia: ["tn", "TUN"], "türkiye": ["tr", "TUR"], ukraine: ["ua", "UKR"], uruguay: ["uy", "URU"], usa: ["us", "USA"],
  venezuela: ["ve", "VEN"], vietnam: ["vn", "VIE"], wales: ["gb-wls", "WAL"], narcia: ["", "NAR"]};
const NAT_ALIAS = {"united states": "usa", "united states of america": "usa", america: "usa", us: "usa", turkey: "türkiye", turkiye: "türkiye", korea: "south korea", "republic of korea": "south korea",
  holland: "netherlands", czechia: "czech republic", deutschland: "germany", "côte d'ivoire": "ivory coast", uk: "england", "great britain": "england"};
const natKey = n => { const k = String(n || "").trim().toLowerCase(); return NAT_ALIAS[k] || k; };
const natSplit = t => String(t || "").split(/\s*(?:\/|,|&|;|\+)\s*/).map(x => x.trim()).filter(Boolean);
const natName = n => { const k = natKey(n); return k === "usa" ? "USA" : k.replace(/\b\w/g, c => c.toUpperCase()).replace("Türkiye", "Türkiye"); };
function flagImg(n) {
  const v = NATS[natKey(n)];
  return v && v[0] ? `<img class="flag" src="https://flagcdn.com/${v[0]}.svg" onerror="if(!this.dataset.f){this.dataset.f=1;this.src='https://cdn.jsdelivr.net/npm/flag-icons/flags/4x3/${v[0]}.svg'}" alt="" loading="lazy" width="20" height="15">` : `<span class="flag none" aria-hidden="true"></span>`;
}
// mode: "name" flag + full name · "code" flag + FIFA code · "flag" flag only (name in the tooltip)
function natHtml(text, mode = SET.nat || "name", max = 3) {
  const ns = natSplit(text); if (!ns.length) return `<span class="mute">—</span>`;
  return `<span class="nat" title="${esc(ns.map(natName).join(" / "))}">${ns.slice(0, max).map(n => { const v = NATS[natKey(n)], lab = mode === "code" ? (v ? v[1] : natName(n).slice(0, 3).toUpperCase()) : mode === "flag" ? "" : natName(n);
    return `<span class="nat1">${flagImg(n)}${lab ? `<span>${esc(lab)}</span>` : ""}</span>`; }).join("")}${ns.length > max ? `<span class="mute">+${ns.length - max}</span>` : ""}</span>`;
}
// whose OC this is: the owner's Discord name, or NPC / unclaimed
const ownerOf = p => { const u = p && p.o && (D.users || {})[p.o]; return u ? {name: u.name, avatar: u.avatar || ""} : p && p.o ? {name: "Unknown owner", avatar: ""} : null; };
// every owner gets their own colour, so you can see whose OC is whose at a glance
const OWN_PAL = ["#e8463c", "#2f80ed", "#f2b705", "#27ae60", "#9b51e0", "#ff7ac6", "#00b8c4", "#f2994a", "#7ed957", "#8d6e63", "#5c6bc0", "#d4e157"];
let _ownc = null, _owncFor = null;
const ownerColors = () => {
  if (_ownc && _owncFor === D.players) return _ownc;
  const n = {}; D.players.forEach(p => { if (p.o && !p.retired) n[p.o] = (n[p.o] || 0) + 1; });
  _ownc = {}; Object.keys(n).sort((a, b) => a.localeCompare(b)).forEach((id, i) => _ownc[id] = OWN_PAL[i % OWN_PAL.length]); _owncFor = D.players;
  return _ownc;
};
const ownerColor = p => p && p.o ? ownerColors()[p.o] || "#8a93b8" : "";
const ownerTxt = p => { const o = ownerOf(p); return o ? o.name : p && p.npc ? "NPC" : "Unclaimed"; };
const ownerChip = (p, cls = "own-chip") => { const o = ownerOf(p); return `<span class="${cls}${o ? "" : " none"}" title="${o ? "Owned by " + esc(o.name) : esc(ownerTxt(p))}">${o && o.avatar ? `<img src="${esc(o.avatar)}" alt="" loading="lazy">` : `<i aria-hidden="true">👤</i>`}<span>${esc(ownerTxt(p))}</span></span>`; };
function sticker(p) {
  const ini = (p.name || "?").replace(/["“”].*?["“”]/g, " ").split(/\s+/).filter(w => /^[A-Za-zÀ-ÿ]/.test(w)).map(w => w[0]).join("").slice(0, 2).toUpperCase();
  const t = p.ovr >= 90 ? "t-gold" : p.ovr >= 80 ? "t-silver" : "t-bronze";
  const u_ = typeof me === "function" ? me() : null, mine_ = u_ && p.o && p.o === u_.id;
  return `<a class="stk ${t}${mine_ ? " mine" : ""}" style="--clubc:${clubColor(p.club)}" href="#/player/${encodeURIComponent(p.id)}" aria-label="${esc(p.name)}, ${p.ovr} rated ${esc(p.pos || "")}"><div class="stk-in">
    <div class="stk-face${p.img ? " has-img" : ""}" style="--club:${clubColor(p.club)}${p.img ? `;background-image:url('${esc(p.img)}')` : ""}"><span class="stk-ovr">${p.ovr ?? "–"}<small>${esc(p.pos || "")}</small></span>${p.img ? "" : `<span class="stk-ini">${esc(ini)}</span>`}<span class="stk-nat">${natHtml(p.nation, SET.nat === "flag" ? "flag" : "code", 2)}</span></div>
    <div class="stk-name">${esc(p.name)}</div><div class="stk-club">${esc(p.club || "Free Agent")}</div></div></a>`;
}
// Players page card: full portrait, rating and position, club and nation
function pcard(p) {
  const ini = (p.name || "?").replace(/["“”].*?["“”]/g, " ").split(/\s+/).filter(w => /^[A-Za-zÀ-ÿ]/.test(w)).map(w => w[0]).join("").slice(0, 2).toUpperCase();
  const t = p.ovr >= 90 ? "gold" : p.ovr >= 80 ? "silver" : "bronze", u_ = me(), mine_ = u_ && p.o && p.o === u_.id, fa = !p.club || p.club === "Free Agent";
  const oc_ = ownerColor(p);
  return `<a title="${esc(ownerTxt(p))}" class="plc plc-${t}${mine_ ? " mine" : ""}${p.retired ? " ret" : ""}${oc_ ? " owned" : ""}" style="--clubc:${clubColor(p.club)}${oc_ ? `;--ownc:${oc_}` : ""}" href="#/player/${encodeURIComponent(p.id)}" aria-label="${esc(p.name)}, ${p.ovr} rated ${esc(p.pos || "")}">
    <span class="plc-art${p.img ? "" : " none"}"${p.img ? ` style="background-image:url('${esc(p.img)}')"` : ""}>${p.img ? "" : `<span class="plc-ini">${esc(ini)}</span>${fa ? "" : `<span class="plc-wm">${crest(p.club)}</span>`}`}</span>
    <span class="plc-top"><span class="plc-ovr"><b>${p.ovr ?? "–"}</b><small>${esc(p.pos || "")}</small></span><span class="plc-nat">${natSplit(p.nation).slice(0, 2).map(n => flagImg(n)).join("")}</span></span>
    <span class="plc-foot">${mine_ ? `<span class="plc-tag you">Yours</span>` : p.retired ? `<span class="plc-tag">Retired</span>` : p.for_sale ? `<span class="plc-tag sale">For sale</span>` : ""}<b>${esc(p.name)}</b><span class="plc-club">${fa ? "🆓" : crest(p.club)}<span>${esc(p.club || "Free Agent")}</span></span><span class="plc-meta">${money(p.value)}${p.age ? ` · ${p.age} yrs` : ""}${ownerOf(p) ? ` · ${esc(ownerOf(p).name)}` : ""}</span></span></a>`;
}
// title odds: play out the rest of the season 5,000 times from points per game and goal difference per game
const _odds = {};
const LEAGUE_GAMES = new Proxy({}, {get: () => 38});
// European places per league, the same as the coloured bars in the sheet: [Champions League, Europa League, Conference League]
const EURO_Q = {"Premier League": [4, 2, 2], "La Liga": [4, 2, 2], "Bundesliga": [4, 1, 1], "Ligue 1": [4, 1, 1], "Serie A": [4, 1, 1], "Süperlig": [2, 1, 1]};
const euroZone = (l, i) => { const [u, e, c] = EURO_Q[l] || [4, 0, 0]; return i < u ? "ucl" : i < u + e ? "uel" : i < u + e + c ? "uecl" : ""; };   // every SSA league runs 38 gameweeks
const LEAGUE_INFO = {"Premier League": ["England", "🏴"], "La Liga": ["Spain", "🇪🇸"], "Serie A": ["Italy", "🇮🇹"], "Bundesliga": ["Germany", "🇩🇪"], "Ligue 1": ["France", "🇫🇷"], "Süperlig": ["Türkiye", "🇹🇷"]};
// play out the rest of a league season 5,000 times: title, top four, expected points and the likely range for every club
const _sims = {};
function seasonSim(l) {
  const T0 = D.tables[l] || [], mp = Math.max(0, ...T0.map(r => r.P || 0)), T = T0.filter(r => r.P || !mp);   // clubs added on the site without games yet sit out
  const key = l + "|" + (D.built || "") + "|" + T.map(r => r.PTS + "/" + r.P).join(","); if (_sims[key]) return _sims[key];
  const n = T.length, tot = LEAGUE_GAMES[l] || mp, out = {teams: {}, gw: mp, tot, n, done: false};
  if (!n || !mp) return (_sims[key] = out);
  const rem = T.map(r => Math.max(0, tot - (r.P || 0))), top = Math.max(...T.map(r => r.PTS));
  const pr = T.map(r => { const P = Math.max(1, r.P || 0), ppg = (r.PTS + 1.4 * 3) / (P + 3), q = .6 * ppg + .4 * (1.4 + (r.GD || 0) / P * .5);
    const d = .25, w = Math.min(.85, Math.max(.04, (q - d) / 3)); return [w, w + d]; });
  let seed = 0; for (const c of key) seed = (seed * 31 + c.charCodeAt(0)) | 0;
  const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const N = rem.every(x => !x) ? 1 : 5000, title = new Array(n).fill(0), t4 = new Array(n).fill(0), last = new Array(n).fill(0), sum = new Array(n).fill(0), pos = T.map(() => new Array(n).fill(0)), all = T.map(() => []);
  for (let k = 0; k < N; k++) { const fin = T.map((r, i) => { let p = r.PTS, g = r.GD || 0;
      for (let j = 0; j < rem[i]; j++) { const x = rnd(); if (x < pr[i][0]) { p += 3; g += 1; } else if (x < pr[i][1]) p += 1; else g -= 1; }
      sum[i] += p; if (k % 10 === 0) all[i].push(p); return [i, p, g]; }).sort((a, b) => b[1] - a[1] || b[2] - a[2]);
    fin.forEach(([i], place) => { pos[i][place]++; if (place === 0) title[i]++; if (place < (EURO_Q[l] || [4])[0]) t4[i]++; if (place === n - 1) last[i]++; }); }
  T.forEach((r, i) => { const a = all[i].sort((x, y) => x - y), q = f => a.length ? a[Math.min(a.length - 1, Math.floor(a.length * f))] : r.PTS;
    out.teams[r.team] = {title: title[i] / N * 100, top4: t4[i] / N * 100, last: last[i] / N * 100, exp: sum[i] / N, lo: q(.1), hi: q(.9), max: r.PTS + 3 * rem[i], rem: rem[i],
      live: r.PTS + 3 * rem[i] >= top, pos: pos[i].map(x => x / N * 100)}; });
  const L = T[0]; if (T.slice(1).every((r, i) => r.PTS + 3 * rem[i + 1] < L.PTS)) { out.clinched = L.team; Object.values(out.teams).forEach(t => t.title = 0); out.teams[L.team].title = 100; }
  out.done = rem.every(x => !x);
  return (_sims[key] = out);
}
function titleOdds(l) {   // {club: % or "out"} for the home page
  const S = seasonSim(l), o = {}; if (!S.gw) return o;
  if (S.done) { o[(D.tables[l] || [])[0].team] = 100; return o; }
  for (const [t, x] of Object.entries(S.teams)) o[t] = !x.live ? "out" : x.title;
  return o;
}
function crest(name) {
  const cc = clubByName[norm(name)];
  if (cc && cc.logo) return `<img class="crest logo" src="${esc(cc.logo)}" alt="" loading="lazy">`;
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
  const H = {ovr: ["OVR", "n"], name: ["Player", ""], pos: ["Pos", ""], club: ["Club", ""], nation: ["Nation", ""], flag: ["Nat", ""], age: ["Age", "n"], value: ["Value", "n"]};
  const cell = (p, c) => c === "ovr" ? `<td>${ovr(p.ovr)}</td>` : c === "name" ? `<td>${pLink(p.name)} <small class="own-mini"${ownerColor(p) ? ` style="--ownc:${ownerColor(p)}"` : ""}>${esc(ownerTxt(p))}</small> ${hpTag(p, true)}${p.retired ? ' <span class="tag">retired</span>' : ""}${p.for_sale ? ' <span class="tag red">for sale</span>' : ""}${lstTag(p)}${ctState(p) === "up" || ctState(p) === "last" ? " " + ctTag(p) : ""}</td>`
    : c === "pos" ? `<td class="mono">${esc(p.pos || "")}</td>` : c === "club" ? `<td>${cLink(p.club)}</td>` : c === "nation" ? `<td>${natHtml(p.nation)}</td>` : c === "flag" ? `<td class="flagc" title="${esc(natSplit(p.nation).map(natName).join(", "))}">${natSplit(p.nation).slice(0, 3).map(n => flagImg(n)).join("")}</td>`
    : c === "age" ? `<td class="n">${p.age ?? "—"}</td>` : `<td class="n">${money(p.value)}</td>`;
  return `<div class="scroll"><table class="tbl"><thead><tr>${cols.map(c => `<th class="${H[c][1]} ${opts.sortable ? "sort" : ""} ${opts.sortKey === c ? "sorted" : ""}" data-k="${c}">${H[c][0]}</th>`).join("")}</tr></thead>
  <tbody>${list.map(p => `<tr class="${me() && p.o === me().id ? "mine" : ""}${p.o ? " owned" : ""}"${p.o ? ` style="--ownc:${ownerColor(p)}"` : ""}>${cols.map(c => cell(p, c)).join("")}</tr>`).join("") || `<tr><td colspan="9" class="empty">Nobody here.</td></tr>`}</tbody></table></div>`;
}
function leagueTable(rows, compact) {
  const n = rows.length;
  return `<div class="scroll"><table class="tbl"><thead><tr><th class="pos">#</th><th>Club</th><th class="n">P</th>${compact ? "" : "<th class='n'>W</th><th class='n'>D</th><th class='n'>L</th><th class='n'>GF</th><th class='n'>GA</th>"}<th class="n">GD</th><th class="n">Pts</th></tr></thead><tbody>
  ${rows.map((r, i) => `<tr class="${i === 0 ? "lead ucl" : i < 4 ? "ucl" : i >= n - 1 && n > 6 ? "rel" : ""}${SET.club && norm(r.team) === norm(SET.club) ? " fav" : ""}"><td class="pos">${i + 1}</td><td class="clubcell"><span class="cc-in">${crest(r.team)}<span class="cc-name">${cLink(r.team)}</span></span></td><td class="n">${r.P}</td>${compact ? "" : `<td class="n">${r.W}</td><td class="n">${r.D}</td><td class="n">${r.L}</td><td class="n">${r.GF}</td><td class="n">${r.GA}</td>`}<td class="n">${r.GD > 0 ? "+" : ""}${r.GD}</td><td class="n pts">${r.PTS}</td></tr>`).join("")}</tbody></table></div>`;
}
function matchCard(m) {
  const ev = side => m.events.filter(e => e.side === side && /goal/.test(e.t)).map(e => `⚽ ${pLink(e.who)} ${e.min}'${e.assist ? ` <span class="mute">(${esc(e.assist)})</span>` : ""}`)
    .concat(m.events.filter(e => e.side === side && e.t === "red").map(e => `🟥 ${pLink(e.who)} ${e.min}'`)).join("<br>");
  return `<div class="card"><h3><span>${esc(m.comp)}</span><span class="mute">${date(m.t)}</span></h3>
  <div class="match"><div class="t h">${cLink(m.home)}</div><div class="score">${m.score.home} – ${m.score.away}</div><div class="t a">${cLink(m.away)}</div></div>
  <div class="evts"><div class="h">${ev("home")}</div><div>${ev("away")}</div></div>
  ${m.motm ? `<div class="motm">Player of the match: ${pLink(typeof m.motm === "string" ? m.motm : m.motm.name || "")}</div>` : ""}</div>`;
}
/* Home: a full-time graphic per result, the match's star in the background */
const ftAbbr = n => CLUB_ABBR[norm(n)] || CLUB_ABBR[norm(String(n || "").replace(/\s*\(.*\)$/, ""))] || String(n || "").replace(/[^A-Za-zÀ-ÿ]/g, "").slice(0, 3).toUpperCase();
const ftShort = n => { if (/^NPC\b/.test(String(n || ""))) return String(n).replace(/\s*\(.*\)\s*$/, ""); const w = String(n || "").replace(/["'“”‘’][^"'“”‘’]*["'“”‘’]/g, " ").trim().split(/\s+/).filter(Boolean); return w.length > 1 ? `${w[0][0]}. ${w.slice(1).join(" ")}` : (w[0] || n); };
// the latest games in story order: games played in the same sitting (cups get simmed in batches) are ranked by how far into the competition they are, so a final beats a league-phase game simmed after it
const stageW = c => { c = String(c || ""); return /\bfinal\b/i.test(c) && !/semi|quarter/i.test(c) ? 100 : /semi/i.test(c) ? 90 : /quarter/i.test(c) ? 80 : /round of 16|last 16/i.test(c) ? 70 : /play-?off/i.test(c) ? 60 : /league phase|group/i.test(c) ? 10 + (+(c.match(/MD\s*(\d+)/i) || [0, 0])[1]) : 50; };
const gameDay = m => Math.floor((m.t || 0) / 43200);
// league games played by the table sim: the score (and scorers when one gameweek was simmed), no replay
let _LGR = null;
function lgResults() {
  if (_LGR && _LGR.b === D.built) return _LGR.list;
  const list = (D.lgres || []).map(x => ({home: x.home, away: x.away, comp: `${x.league} Matchday ${x.gw}`, score: {home: x.s[0], away: x.s[1]}, t: x.t, motm: "", id: null, tsim: true, rt: [],
    events: ["home", "away"].flatMap(sd => ((x.scorers || {})[sd] || []).map(([who, min]) => ({t: "goal", side: sd, who, min})))}));
  _LGR = {b: D.built, list}; return list;
}
function latestGames(n) {
  const all = D.matches.concat(lgResults()).sort((a, b) => gameDay(b) - gameDay(a) || stageW(b.comp) - stageW(a.comp) || (b.t || 0) - (a.t || 0));
  if (!n) return all;
  // staff can pick which games of the latest sitting go on Home; picks from an older sitting are ignored once newer games are played
  const newest = Math.max(0, ...all.map(m => m.t || 0)), pins = (D.home_pins || []).map(id => all.find(m => m.id === id)).filter(m => m && newest - (m.t || 0) < 43200);
  return [...pins, ...all.filter(m => !pins.includes(m))].slice(0, n);
}
// the stats look: date on top, crests either side of the score, then shots, on target and possession
function stCard(m) {
  const motm = typeof m.motm === "string" ? m.motm : (m.motm || {}).name || "", goals = m.events.filter(e => /goal/.test(e.t)), win = m.score.home > m.score.away ? "home" : m.score.away > m.score.home ? "away" : m.pens ? (m.pens[0] > m.pens[1] ? "home" : "away") : "";
  const cand = [motm, ...goals.filter(e => !win || e.side === win).map(e => e.who), ...goals.map(e => e.who)].filter(Boolean);
  const hn = cand.find(n => (findP(n) || {}).act) || cand.find(n => (findP(n) || {}).img), hp = hn && findP(hn), img = hp && (hp.act || hp.img), ipos = hp && hp.act && hp.actpos;
  const T = m.ts || {}, h = T.home || {}, a = T.away || {}, ph = m.poss != null ? Math.round(m.poss) : null;
  const rows = [["Shots", h.shots, a.shots], ["On target", h.sot, a.sot], ["Possession", ph != null ? ph + "%" : null, ph != null ? 100 - ph + "%" : null]].filter(r => r[1] != null && r[2] != null);
  const hi = (x, y) => { const nx = parseFloat(x), ny = parseFloat(y); return nx > ny ? " hi" : ""; };
  return `<div class="st" style="--hc:${clubColor(m.home)};--ac:${clubColor(m.away)}"><a class="ft-link" href="${m.id ? `#/match/${encodeURIComponent(m.id)}` : "#/results"}" aria-label="Full stats: ${esc(m.home)} v ${esc(m.away)}"></a>
    <span class="ft-bg${img ? "" : " none"}" style="${img ? `background-image:url('${esc(img)}');${actStyle(ipos)}` : `--tc:${clubColor(win === "away" ? m.away : m.home)}`}">${img ? "" : `<span class="ft-wm">${crest(win === "away" ? m.away : m.home)}</span>`}</span>
    <span class="st-logo">${ftCompLogo(m.comp)}</span>${motm ? `<span class="ft-potm st-potm">★ ${ftPL(motm, esc(ftShort(motm)))}</span>` : ""}
    <span class="st-box"><span class="st-date">${date(m.t)} · ${esc(m.comp)}</span>
      <span class="st-row"><span class="st-crest">${ftCL(m.home, crest(m.home))}</span>${m.id ? `<a class="ft-pl ft-go st-score" href="#/match/${encodeURIComponent(m.id)}" title="Full stats">` : `<span class="st-score">`}${m.score.home}<i>-</i>${m.score.away}${m.id ? "</a>" : "</span>"}<span class="st-crest">${ftCL(m.away, crest(m.away))}</span></span>
      ${rows.length ? `<span class="st-stats">${rows.map(([l, x, y]) => `<span class="st-v${hi(x, y)}">${x}</span><span class="st-l">${l}</span><span class="st-v${hi(y, x)}">${y}</span>`).join("")}</span>` : ""}</span></div>`;
}
const actStyle = ap => ap ? `background-position:${+ap.x}% ${+ap.y}%;transform-origin:${+ap.x}% ${+ap.y}%;--z:${+ap.z || 1}` : "";
const resCard0 = m => (SET.resview === "stats" ? stCard : ftCard)(m);
const resActs = (m, extra = "") => m.id ? `<span class="res-acts"><a class="res-act" href="#/sim/${encodeURIComponent(m.id)}" title="Watch the replay" aria-label="Watch the replay">▶</a>${extra}</span>` : "";
const resCard = m => `<div class="res-item">${resCard0(m)}${resActs(m)}</div>`;
const ftCompLogo = comp => { const c = String(comp || ""), lg = LEAGUES.find(l => c.toLowerCase().startsWith(l.toLowerCase()));
  const key = /champions league/i.test(c) ? "ucl" : /europa league/i.test(c) ? "uel" : /conference league/i.test(c) ? "uecl" : /fa cup/i.test(c) ? "facup" : /efl cup|carabao|league cup/i.test(c) ? "eflcup"
    : /copa del rey/i.test(c) ? "copadelrey" : /coppa italia/i.test(c) ? "coppaitalia" : /dfb/i.test(c) ? "dfbpokal" : /coupe de france/i.test(c) ? "coupedefrance" : /kupas|turkish cup/i.test(c) ? "turkiyekupasi" : "";
  return key ? cupIcon(key) : lg ? lgFlag(lg) : "⚽"; };
const ftPL = (n, txt) => { const p = !/^NPC\b/.test(n || "") && findP(n); return p ? `<a class="ft-pl" href="#/player/${encodeURIComponent(p.id)}">${txt}</a>` : txt; };
const ftCL = (n, txt) => { const c = clubByName[norm(n)]; return c ? `<a class="ft-pl" href="#/club/${encodeURIComponent(c.id)}">${txt}</a>` : txt; };
function ftCard(m) {
  const motm = typeof m.motm === "string" ? m.motm : (m.motm || {}).name || "";
  const goals = m.events.filter(e => /goal/.test(e.t)), win = m.score.home > m.score.away ? "home" : m.score.away > m.score.home ? "away" : m.pens ? (m.pens[0] > m.pens[1] ? "home" : "away") : "";
  const cand = [motm, ...goals.filter(e => !win || e.side === win).map(e => e.who), ...goals.map(e => e.who)].filter(Boolean);
  const heroName = cand.find(n => (findP(n) || {}).act) || cand.find(n => (findP(n) || {}).img);
  const hp = heroName && findP(heroName), hero = hp && {img: hp.act || hp.img, pos: hp.act && hp.actpos}, side = win || "home";
  const tc = clubColor(win === "away" ? m.away : m.home);
  const line = sd => m.events.filter(e => e.side === sd && (/goal/.test(e.t) || e.t === "red")).map(e => { const ic = e.t === "red" ? "🟥" : /own/.test(e.t) ? "⚽<sup>OG</sup>" : "⚽";
    return sd === "home" ? `<li><span class="ft-min">${e.min}'</span><span class="ft-who">${ftPL(e.who, esc(ftShort(e.who)))}</span><span class="ft-ic">${ic}</span></li>` : `<li><span class="ft-ic">${ic}</span><span class="ft-who">${ftPL(e.who, esc(ftShort(e.who)))}</span><span class="ft-min">${e.min}'</span></li>`; }).join("");
  return `<div class="ft" style="--tc:${tc}"><a class="ft-link" href="${m.id ? `#/match/${encodeURIComponent(m.id)}` : "#/results"}" aria-label="Full stats: ${esc(m.home)} v ${esc(m.away)}"></a>
    <span class="ft-bg${hero ? "" : " none"}"${hero ? ` style="background-image:url('${esc(hero.img)}');${actStyle(hero.pos)}"` : ""}>${hero ? "" : `<span class="ft-wm">${crest(side === "away" ? m.away : m.home)}</span>`}</span>
    <span class="ft-top"><span class="ft-comp">${esc(m.comp)}</span><span class="ft-date">${date(m.t)}${m.tsim ? " · simmed" : ""}</span></span>
    ${motm ? `<span class="ft-potm">★ ${ftPL(motm, esc(ftShort(motm)))}</span>` : ""}
    <span class="ft-box" style="--hc:${clubColor(m.home)};--ac:${clubColor(m.away)}"><span class="ft-logo">${ftCompLogo(m.comp)}</span><span class="ft-row"><span class="ft-team">${crest(m.home)}<b title="${esc(m.home)}">${ftCL(m.home, esc(m.home))}</b></span>
      <span class="ft-mid">${m.id ? `<a class="ft-pl ft-go" href="#/match/${encodeURIComponent(m.id)}" title="Full stats">` : ""}<span class="ft-score">${m.score.home}<i>-</i>${m.score.away}</span><small>${m.pens ? `${m.pens[0]}–${m.pens[1]} ON PENS` : m.aet ? "AFTER EXTRA TIME" : "FULL-TIME"}</small>${m.id ? "</a>" : ""}</span>
      <span class="ft-team">${crest(m.away)}<b title="${esc(m.away)}">${ftCL(m.away, esc(m.away))}</b></span></span>
      <span class="ft-ev"><ul class="h">${line("home")}</ul><ul class="a">${line("away")}</ul></span></span></div>`;
}
const latestStats = () => { const ks = Object.keys(D.stats || {}); return ks.length ? [ks[ks.length - 1], (D.stats[ks[ks.length - 1]] || []).filter(r => !(findP(r.name) || {}).npc)] : [null, []]; };
function leaders(rows, key, n = 5, fmt = v => v) {
  return rows.filter(r => r[key]).sort((a, b) => b[key] - a[key] || a.apps - b.apps).slice(0, n)
    .map((r, i) => `<tr><td class="pos">${i + 1}</td><td>${pLink(r.name)}<br><small class="mute">${esc(r.club || "")}</small></td><td class="n pts">${fmt(r[key])}</td></tr>`).join("");
}

/* ---------------- fit engine (same rules as the bot's /transfer fit) ---------------- */
const NPC_OVR = 72;
const LINE_OF = {GK: "GK", RB: "DEF", LB: "DEF", CB: "DEF", RWB: "DEF", LWB: "DEF", CDM: "MID", CM: "MID", CAM: "MID", RM: "MID", LM: "MID", RW: "ATT", LW: "ATT", CF: "ATT", ST: "ATT"};
const NEAR = {RB: ["RWB", "CB"], LB: ["LWB", "CB"], RWB: ["RB", "RM"], LWB: ["LB", "LM"], CB: ["CDM"], CDM: ["CM", "CB"], CM: ["CDM", "CAM"], CAM: ["CM", "CF"], RM: ["RW", "RWB"], LM: ["LW", "LWB"], RW: ["RM", "LW"], LW: ["LM", "RW"], CF: ["ST", "CAM"], ST: ["CF"], GK: []};
const altsOf = p => [...new Set((p.alt || []).flatMap(a => String(a).split(/[\/,]/)).map(x => x.trim().toUpperCase()).filter(x => x && x !== p.pos))];
function fitJ(p, pos) {
  const alt = altsOf(p);
  if (p.pos === pos) return [p.ovr, "✅"];
  if (alt.includes(pos)) return [p.ovr - 2, "🔁"];
  if ((NEAR[pos] || []).includes(p.pos) || alt.some(a => (NEAR[pos] || []).includes(a))) return [p.ovr - 5, "↪️"];
  if (pos === "GK" || p.pos === "GK" || p.pos === "?") return [null, ""];
  if (LINE_OF[p.pos] === LINE_OF[pos]) return [p.ovr - 8, "⚠️"];
  return [null, ""];
}
function pickXi(ps, shape) {
  const pairs = [];
  shape.forEach((pos, i) => ps.forEach(p => { const [r, m] = fitJ(p, pos); if (r != null) pairs.push([r, i, p, m]); }));
  pairs.sort((a, b) => b[0] - a[0]);
  const slots = shape.map(() => null), used = new Set();
  for (const [r, i, p, m] of pairs) if (!slots[i] && !used.has(p.name)) { slots[i] = [p, r, m]; used.add(p.name); }
  return shape.map((pos, i) => [pos, slots[i]]);
}
const xiScore = xi => xi.reduce((t, [, s_]) => t + (s_ ? s_[1] : NPC_OVR), 0) / xi.length;
function currentXi(c, ps) {
  const F = D.meta?.formations || {}, lu = c.lineup;
  if (lu && lu.players && lu.players.length) {
    const shape = lu.shape || F[lu.formation] || F["4-3-3"], by = {}; ps.forEach(p => by[norm(p.name)] = p);
    const slots = shape.map(() => null), used = new Set();
    shape.forEach((pos, i) => { const p = by[norm(lu.players[i] || "")]; if (p && !used.has(p.name)) { const [r, m] = fitJ(p, pos); slots[i] = [p, r != null ? r : p.ovr - 12, m || "❌"]; used.add(p.name); } });
    shape.forEach((pos, i) => { if (!slots[i] && lu.players[i] && !/^NPC/i.test(lu.players[i])) { let best = null; ps.forEach(p => { if (used.has(p.name)) return; const r = fitJ(p, pos)[0]; if (r != null && (!best || r > best[0])) best = [r, p]; }); if (best) { slots[i] = [best[1], best[0], fitJ(best[1], pos)[1]]; used.add(best[1].name); } } });
    return [shape.map((pos, i) => [pos, slots[i]]), lu.formation, "saved"];
  }
  let best = null;
  for (const [f, shape] of Object.entries(F)) { const xi = pickXi(ps, shape), sc = xiScore(xi); if (!best || sc > best[0]) best = [sc, xi, f]; }
  return best ? [best[1], best[2], "best"] : [[], "", "best"];
}
function clubFitJ(p0, c) {
  const p = {...p0, alt: altsOf(p0)};
  const squad = D.players.filter(q => norm(q.club) === norm(c.name) && !q.retired && q.id !== p.id);
  const [before, form, src] = currentXi(c, squad), shape = before.map(x => x[0]);
  const after = pickXi([...squad, p], shape), sb = xiScore(before), sa = xiScore(after);
  const si = after.findIndex(([, s_]) => s_ && s_[0] === p), slot = si >= 0 ? after[si] : null, replaced = si >= 0 ? before[si][1] : null;
  const rows = []; let close = 0;
  for (const pos of [...new Set([p.pos, ...p.alt])]) {
    const [r, mark] = fitJ(p, pos); if (r == null) continue;
    const here = before.filter(([ps]) => ps === pos).map(x => x[1]);
    if (!here.length) { rows.push([pos, r, mark, "none", `no ${pos} slot in their ${form || "shape"}`]); continue; }
    if (here.some(x => !x)) { rows.push([pos, r, mark, "first", "first choice (that slot is an NPC right now)"]); continue; }
    const inc = here.reduce((a, b) => a[1] <= b[1] ? a : b), gap = r - inc[1];
    if (gap > 0) rows.push([pos, r, mark, "first", `first choice over ${inc[0].name} (${inc[1]})`]);
    else if (gap >= -2) { close++; rows.push([pos, r, mark, "rotation", `rotation with ${inc[0].name} (${inc[1]})`]); }
    else { if (gap >= -5) close++; const b = here.reduce((a, c2) => a[1] >= c2[1] ? a : c2); rows.push([pos, r, mark, "backup", `backup behind ${b[0].name} (${b[1]})`]); }
  }
  const mainSlot = shape.includes(p.pos);
  let v;
  if (slot && sa - sb >= .5) v = ["✅", "Starts", `walks into the XI at <b>${slot[0]}</b>${replaced ? ` over <b>${esc(replaced[0].name)}</b>` : ", replacing an NPC"}. Team rating <b>${sb.toFixed(1)} → ${sa.toFixed(1)}</b>.`];
  else if (slot) v = ["🔁", "Squad rotation", `would just about start at <b>${slot[0]}</b>${replaced ? ` over ${esc(replaced[0].name)}` : ""}, but it barely moves the team (${sb.toFixed(1)} → ${sa.toFixed(1)}). Expect to share minutes.`];
  else if (close >= 2) v = ["⚠️", "The Foden trap", "good enough to cover several positions, but <b>first choice in none</b>. He'd be the utility man, not a starter."];
  else if (!mainSlot && !rows.some(r => r[3] === "first")) v = ["❌", "Doesn't fit the system", `their <b>${esc(form || "shape")}</b> has no ${p.pos} spot, and he isn't better than anyone in the positions it does have.`];
  else v = ["🪑", "Backup", "wouldn't start right now. Fine as depth, not a signing to build around."];
  const line = LINE_OF[slot ? slot[0] : p.pos], mine = new Set(p.playstyles || []), dupes = [];
  before.forEach(([pos, s_]) => { if (s_ && LINE_OF[pos] === line) (s_[0].playstyles || []).forEach(st => { if (mine.has(st) && !["Hard Worker", "Team Player"].includes(st) && dupes.length < 4 && !dupes.some(d2 => d2[0] === st)) dupes.push([st, s_[0].name]); }); });
  const notes = [];
  if (slot && slot[0] !== p.pos && !mainSlot) notes.push(`↪️ His best position (${p.pos}) isn't in their ${esc(form || "shape")}, so he'd play out of his main role.`);
  if (p.age && p.age <= 21) notes.push(`🌱 ${p.age} years old: likely to keep improving, so a backup now could start in a season or two.`);
  else if (p.age && p.age >= 32) notes.push(`⏳ ${p.age}: at or past his peak. Buy for now, not for later.`);
  if (p.pot && p.pot - p.ovr >= 5) notes.push(`📈 Potential <b>${p.pot}</b>, ${p.pot - p.ovr} above his current rating.`);
  return {v, rows, dupes, notes, form, src, before, after, si, slot, replaced, sb, sa, squad, shape};
}
function fitHtml(p, c) {
  const f = clubFitJ(p, c), ic = {first: "🟢", rotation: "🟡", backup: "🔴", none: "⚫"};
  return `<div class="verdict v-${f.v[1].split(" ")[0].toLowerCase()}"><span>${f.v[0]}</span><div><b>${f.v[1]}</b><p>${f.v[2]}</p></div></div>
  ${f.rows.length ? `<ul class="fitrows">${f.rows.map(([pos, r, m, k, t]) => `<li>${ic[k]} <b>${pos}</b> ${r}${m === "✅" ? "" : " " + m} · ${esc(t)}</li>`).join("")}</ul>` : ""}
  ${f.dupes.length ? `<p class="hint">Overlap: ${f.dupes.map(([st, w]) => `${esc(st)} (${esc(w)} already brings that)`).join(", ")}.</p>` : ""}
  ${f.notes.map(n => `<p class="hint">${n}</p>`).join("")}
  <p class="hint">Compared with ${esc(c.name)}'s ${f.src === "saved" ? "saved lineup" : `best XI (${esc(f.form)})`}. Same check as <code>/transfer fit</code>.</p>`;
}
// award text as stored: optional emoji, the name, optional season, then " · note"
const awName = t => { const full = String(t || ""); return full.split(" · ")[0].replace(/^[^\p{L}]+/u, "").replace(/\s+\d{2}\/\d{2}$/, "").trim() || full; };
const awNote = t => String(t || "").split(" · ").slice(1).join(" · ").trim();
// individual awards won while at a club: the cabinet's individual entries plus the award lines of the timeline, each kept once
function clubAwards(c, troAll) {
  const seen = new Set(), L = [];
  const add = (season, name, who, note) => { const k = `${season}|${norm(name)}|${norm(who)}`; if (seen.has(k)) return; seen.add(k); L.push({season, name, who, note}); };
  troAll.filter(e => e.kind === "individual").forEach(e => ((e.players || []).length ? e.players : [""]).forEach(w => add(e.season || "", awName(e.trophy), w, String(e.note || "").trim())));
  (D.timeline || []).filter(h => h.type === "award" && norm(h.club) === norm(c.name) && norm(h.who) !== norm(c.name)).forEach(h => add(h.season || "", awName(h.text), h.who || "", awNote(h.text)));
  const rank = n => { const i = AW_MAJOR.indexOf(n.toLowerCase()); return i >= 0 ? i : 40; };
  return L.sort((a, b) => String(a.season).localeCompare(String(b.season)) || rank(a.name) - rank(b.name) || a.name.localeCompare(b.name));
}
// honour tiles: one tile per trophy or award, with every season it was won
const AW_MAJOR = ["ballon d'or", "golden boy", "kopa trophy", "gerd müller trophy", "yashin trophy", "golden boot", "playmaker of the year", "sócrates award", "johan cruyff trophy"];
function awardsCard(wins, title, team) {
  if (!wins.length) return "";
  const G = {};
  wins.forEach(w => { const g = G[w.name] ||= {name: w.name, wins: [], n: 0}; g.wins.push(w); g.n += w.n || 1; });
  const big = n => /champions league|world cup|european championship|^euro\b|copa am/i.test(n) || D.clubs.some(c => c.league && norm(c.league) === norm(n));
  const rank = g => { const n = g.name.toLowerCase(), i = AW_MAJOR.indexOf(n); return team ? (big(g.name) ? 0 : 40) : /world cup|euro |copa /.test(n) ? 20 : i >= 0 ? i : 40; };
  const icon = n => team ? "🏆" : /ballon/i.test(n) ? "🥇" : /golden boy|kopa|young/i.test(n) ? "🌟" : /boot|müller|scorer/i.test(n) ? "👟" : /playmaker|assist/i.test(n) ? "🎯" : /glove|yashin/i.test(n) ? "🧤" : /player of the|golden ball/i.test(n) ? "⭐" : "🏅";
  const L = Object.values(G).sort((a, b) => rank(a) - rank(b) || b.n - a.n || a.name.localeCompare(b.name));
  return `<div class="card aw-card"><h3><span>${title}</span><span class="mono">${L.reduce((t, g) => t + g.n, 0)}</span></h3><div class="aw-grid">${L.map(g => { const major = rank(g) < 40, one = g.wins.length === 1 ? g.wins[0] : null;
    return `<div class="aw ${major ? "aw-major" : ""}"><span class="aw-ic" aria-hidden="true">${icon(g.name)}</span><div class="aw-t"><b>${esc(g.name)}</b>${one && one.note ? `<small>${esc(one.note)}</small>` : ""}<span class="aw-s">${g.wins.sort((x, y) => String(x.s).localeCompare(String(y.s))).map(w => `<i title="${esc([w.club, w.note].filter(Boolean).join(" · "))}">${esc(w.s)}${(w.n || 1) > 1 ? ` ×${w.n}` : ""}${w.club ? ` <em>${esc(w.club)}</em>` : ""}</i>`).join("")}</span></div>${g.n > 1 ? `<span class="aw-n">×${g.n}</span>` : ""}</div>`; }).join("")}</div></div>`;
}
// an OC's honours: the team trophies he is named in, and his individual awards from the cabinet and the timeline, each kept once
function playerHonours(p) {
  const mine = D.cabinet.filter(e => (e.players || []).some(n => norm(n) === norm(p.name)));
  const win = e => ({name: awName(e.trophy), s: e.season || "", club: e.club || e.nation || "", note: String(e.note || "").trim(), n: Math.max(1, +e.count || 1)});
  const M = new Map(), key = w => `${w.s}|${norm(String(w.name).replace(/\b(19|20)\d{2}\b/g, ""))}`;
  const add = w => { const o = M.get(key(w)); if (o) { o.club ||= w.club; o.note ||= w.note; } else M.set(key(w), w); };
  mine.filter(e => e.kind === "individual").forEach(e => add(win(e)));
  (D.timeline || []).filter(h => h.type === "award" && h.who && norm(h.who) === norm(p.name)).forEach(h => { const note = awNote(h.text); add({name: awName(h.text), s: h.season || "", club: h.club || "", note: /^also /i.test(note) ? "" : note, n: 1}); });
  return {team: mine.filter(e => e.kind === "team" || !e.kind).map(win), ind: [...M.values()]};
}
function transferBox(p) {
  const u = me(), mine = myClubs().filter(c => norm(c.name) !== norm(p.club));
  const managed = u ? D.clubs.filter(c => c.m === u.id && norm(c.name) !== norm(p.club)) : [];
  const def = managed[0] || D.clubs.find(c => norm(c.name) === norm(SET.club) && norm(c.name) !== norm(p.club)) || null;
  const opts = D.clubs.filter(c => ACTIVE(c) && norm(c.name) !== norm(p.club)).sort((a, b) => a.name.localeCompare(b.name));
  return `<div class="grid g2" style="margin-top:16px">
   <div class="card"><h3>Would he fit?</h3><select id="fitclub" class="selbig"><option value="">Pick a club…</option>${opts.map(c => `<option value="${esc(c.id)}" ${def && def.id === c.id ? "selected" : ""}>${esc(c.name)}</option>`).join("")}</select><div id="fitout" style="margin-top:12px"></div><p><a class="btn" href="#/fit/${encodeURIComponent(p.id)}/best">Best fit</a> <a class="btn" id="fitfull" href="#/fit/${encodeURIComponent(p.id)}${def ? "/" + encodeURIComponent(def.id) : ""}">Full fit report</a></p></div>
   ${D.api && u && mine.length ? `<div class="card"><h3>Make an offer</h3>${p.loan ? `<p class="hint">He's on loan, so offers for him go through Discord.</p>` :
     `<form id="offer" class="edit" style="gap:12px" novalidate>${!D.window_open && !isStaff(u) ? `<p class="hint">The transfer window is closed right now.</p>` : ""}
      <div class="seg of-kind" role="radiogroup" aria-label="Offer type"><label><input type="radio" name="kind" value="buy" checked> Transfer</label><label><input type="radio" name="kind" value="loan"> Loan</label></div>
      <label class="fld">Your club<select name="club">${mine.map(c => `<option value="${esc(c.name)}">${esc(c.name)} · ${money(c.budget)} to spend</option>`).join("")}</select></label>
      <div class="of-loan" hidden>${(() => { const ss = D.season || (Object.keys(D.stats || {}).slice(-1)[0]) || "30/31", y = +ss.slice(0, 2); const seasons = [0, 1, 2].map(i => `${String((y + i) % 100).padStart(2, "0")}/${String((y + i + 1) % 100).padStart(2, "0")}`);
        return `<label class="fld">Loan until the end of<select name="until">${seasons.map((x, i) => `<option value="${x}">${x}${i === 0 ? " (this season)" : ""}</option>`).join("")}</select></label>
        <label class="fld">Loan fee in €<input name="lfee" type="number" min="0" step="any" value="0"></label>
        <label class="fld">Option to buy in € (optional)<input name="buy" type="number" min="0" step="any" value=""><small>What you can pay to make it permanent when the loan ends.</small></label>
        <label class="pl-ret"><input type="checkbox" name="mandatory"> Make it an obligation (paid automatically when the loan ends)</label>
        <label class="fld">Note (optional)<input name="note" maxlength="120" placeholder="e.g. needs minutes, wage split 50/50"></label>`; })()}</div>
      ${ctState(p) ? `<p class="hint of-ct" style="margin:0">${ctState(p) === "up" ? `📄 <b>Out of contract.</b> You can sign him on a free: €0 isn't a lowball, and his value stays ${money(p.value)}.` : `📄 Under contract at ${esc(p.club)} until the end of <b>${esc(p.ct)}</b>.`}</p>` : ""}
      <div class="of-buy"><label class="fld">Fee in €<input name="fee" type="number" min="0" step="any" value="${p.price || p.value || 0}"><small>${p.price ? `Asking price ${money(p.price)}. ` : ""}Value ${money(p.value)}. Way below value gets marked as a lowball.</small></label>
      <label class="fld">Weekly wage in € (optional)<input name="wage" type="number" min="0" step="any" value=""></label>
      <label class="fld">Contract length<select name="years">${[1, 2, 3, 4, 5].map(n => `<option value="${n}" ${n === 3 ? "selected" : ""}>${n} season${n === 1 ? "" : "s"} (until ${(() => { const y = (seasonN(D.season) ?? 30) + n - 1; return `${String(y % 100).padStart(2, "0")}/${String((y + 1) % 100).padStart(2, "0")}`; })()})</option>`).join("")}</select><small>Counting this season.</small></label></div>
      <p class="hint" style="margin:0">Everyone involved has to agree in #transfer-window, and SSA staff can veto any deal.</p>
      <div class="actions" style="position:static"><button class="btn" type="submit">Send offer</button><span class="status" role="status"></span></div>
      <p class="hint">It's posted in #transfer-window with the usual buttons. His club and his owner accept or turn it down there.</p></form>`}</div>` : ""}
  </div>`;
}
const myClubs = () => { const u = me(); if (!u) return []; return D.clubs.filter(c => ACTIVE(c) && (c.m === u.id || isStaff(u))); };

/* ---------------- full fit report (its own tab) ---------------- */
const ROLE_SUBS = {
  ST: ["finishing", "att_position", "shot_power", "composure", "sprint_speed", "acceleration", "heading", "ball_control", "off_the_ball"],
  WIDE: ["sprint_speed", "acceleration", "close_dribbling", "crossing", "agility", "ball_control", "finishing", "vision", "decisions"],
  CAM: ["vision", "short_passing", "ball_control", "close_dribbling", "long_shots", "composure", "agility", "att_position", "decisions"],
  CM: ["short_passing", "long_passing", "vision", "stamina", "ball_control", "interceptions", "composure", "reactions", "decisions"],
  CDM: ["interceptions", "def_awareness", "standing_tackle", "short_passing", "stamina", "strength", "aggression", "long_passing", "anticipation"],
  CB: ["def_awareness", "standing_tackle", "interceptions", "heading", "strength", "jumping", "sliding_tackle", "short_passing", "anticipation", "concentration"],
  FB: ["sprint_speed", "stamina", "crossing", "standing_tackle", "interceptions", "def_awareness", "acceleration", "short_passing", "work_rate"],
};
const roleKey = pos => ({ST: "ST", CF: "ST", RW: "WIDE", LW: "WIDE", RM: "WIDE", LM: "WIDE", CAM: "CAM", CM: "CM", CDM: "CDM", CB: "CB", RB: "FB", LB: "FB", RWB: "FB", LWB: "FB"})[pos];
const ROLE_WORD = {ST: "a striker", WIDE: "a wide player", CAM: "a number 10", CM: "a central midfielder", CDM: "a holding midfielder", CB: "a centre back", FB: "a full-back"};
const cap = t => t.charAt(0).toUpperCase() + t.slice(1).replace(/_/g, " ");
let FITQ = "";
function h2h(a, b, keys, label) {
  const row = (k, l) => { const x = (a.attrs || {})[k] ?? (a.sub || {})[k], y = b ? ((b.attrs || {})[k] ?? (b.sub || {})[k]) : null; if (x == null && y == null) return "";
    const w = y == null ? "" : x > y ? "a" : y > x ? "b" : "";
    return `<div class="hh-row"><span class="hh-v ${w === "a" ? "win" : ""}">${x ?? "–"}</span><span class="hh-bar l"><i style="width:${x || 0}%" class="${w === "a" ? "win" : ""}"></i></span><span class="hh-l">${esc(l)}</span><span class="hh-bar r"><i style="width:${y || 0}%" class="${w === "b" ? "win" : ""}"></i></span><span class="hh-v ${w === "b" ? "win" : ""}">${y ?? "–"}</span></div>`; };
  return `<div class="hh">${label ? `<h4>${label}</h4>` : ""}${keys.map(([k, l]) => row(k, l)).join("")}</div>`;
}
function statLine(name) { const [, rows] = latestStats(); return rows.find(r => norm(r.name) === norm(name)); }
/* ---------------- best fit: every club ranked for one player ---------------- */
let FITSORT = "overall";
const NOWXI = {built: null, m: {}};
function bestFits(p) {
  const clubs = D.clubs.filter(c => ACTIVE(c) && norm(c.name) !== norm(p.club));
  const sq = c => D.players.filter(q => norm(q.club) === norm(c.name) && !q.retired && q.id !== p.id);
  if (NOWXI.built !== D.built) { NOWXI.built = D.built; NOWXI.m = {}; D.clubs.filter(c => ACTIVE(c)).forEach(c => NOWXI.m[c.id] = xiScore(currentXi(c, D.players.filter(q => norm(q.club) === norm(c.name) && !q.retired))[0])); }
  const now = NOWXI.m;
  const fee = p.price || p.value || 0;
  return clubs.map(c => {
    const f = clubFitJ(p, c), starts = !!f.slot;
    const best = f.rows.filter(r => r[3] !== "none").sort((a, b) => b[1] - a[1])[0];
    const pos = starts ? f.slot[0] : best ? best[0] : p.pos, r = starts ? f.slot[1][1] : best ? best[1] : null;
    const mark = starts ? f.slot[1][2] : best ? best[2] : "";
    const others = f.before.filter(([ps, s_]) => ps === pos && s_).map(x => x[1][1]);
    const lead = starts ? r - (f.replaced ? f.replaced[1] : NPC_OVR) : r != null && others.length ? r - Math.min(...others) : -10;
    const depth = [...f.squad, p].map(q => fitJ(q, pos)[0]).filter(x => x != null).sort((a, b) => b - a), rank = depth.indexOf(r) + 1;
    const xiPs = f.before.filter(x => x[1]).map(x => x[1][0]), has = new Set(xiPs.flatMap(q => [...(q.playstyles || []), ...(q.traits || [])]));
    const fresh = [...(p.playstyles || []), ...(p.traits || [])].filter(t => !has.has(t)).length;
    const rivals = D.clubs.filter(x => ACTIVE(x) && (x.league || "") === (c.league || "") && x.id !== c.id).map(x => now[x.id]);
    const lgRank = 1 + rivals.filter(v => v > f.sa).length, lgSize = rivals.length + 1;
    const afford = !fee || p.club === "Free Agent" || (c.budget || 0) >= fee;
    // individual: does he start, in his natural role, as the clear main man, bringing something new
    const indiv = (starts ? 40 : f.v[1] === "Squad rotation" ? 25 : 0) + ({"✅": 15, "🔁": 9, "↪️": 4}[mark] || 0) + Math.max(-10, Math.min(6, lead)) * 1.5 + (rank === 1 ? 10 : rank === 2 ? 4 : 0) + Math.min(fresh, 6) * 2;
    // team success: how strong the side is with him, and where that puts them in their league
    const role = starts ? (f.v[1] === "Starts" ? 1 : .85) : .55;
    const team = ((f.sa - 70) * 4 + (lgSize > 1 ? (1 - (lgRank - 1) / (lgSize - 1)) * 30 : 15)) * role;
    const impact = f.sa - f.sb;
    const need = starts && !f.replaced ? 12 : starts && f.replaced && r - f.replaced[1] >= 5 ? 6 : 0;     // fills a hole (an NPC slot) or is a clear upgrade
    const overall = indiv * .45 + team * .3 + Math.max(-2, Math.min(impact, 2.5)) * 8 + need + (afford ? 0 : -15);   // one signing rarely lifts a side by more than a couple of points, so a club full of holes can't win every list
    return {c, f, starts, pos, r, mark, rank, depthN: depth.length, fresh, lgRank, lgSize, afford, indiv, team, impact, overall};
  });
}
function bestList(p, rows) {
  const key = {overall: "overall", team: "team", indiv: "indiv", impact: "impact", afford: "overall"}[FITSORT];
  const list = rows.filter(x => FITSORT !== "afford" || x.afford).sort((a, b) => b[key] - a[key]);
  const tag = x => x.starts ? (x.f.v[1] === "Starts" ? `<span class="vt first">Starts</span>` : `<span class="vt rotation">Rotation</span>`) : x.f.v[1] === "The Foden trap" ? `<span class="vt trap">Foden trap</span>` : x.f.v[1].startsWith("Doesn") ? `<span class="vt">No fit</span>` : `<span class="vt backup">Backup</span>`;
  const why = x => { const b = [];
    if (x.starts) b.push(`starts at <b>${x.pos}</b> (${x.r})${x.f.replaced ? ` over ${esc(x.f.replaced[0].name)}` : ""}`); else b.push(`best shot at ${x.pos} (${x.r ?? "–"}), #${x.rank} there`);
    b.push(`team ${x.f.sb.toFixed(1)} → <b>${x.f.sa.toFixed(1)}</b>`);
    b.push(!x.c.league ? "no league set" : x.lgRank === 1 ? `<b>strongest XI</b> in ${esc(x.c.league)}` : `${ordinal(x.lgRank)}-best XI in ${esc(x.c.league)}`);
    if (x.fresh) b.push(`${x.fresh} new trait${x.fresh > 1 ? "s" : ""} for them`);
    if (!x.afford) b.push(`<span class="neg">can't afford ${money(p.price || p.value)}</span>`);
    return b.join(" · "); };
  const mx = Math.max(...list.map(x => x[key]), 1), mn = Math.min(...list.map(x => x[key]), 0);
  return list.slice(0, 20).map((x, i) => `<a class="bf-row" href="#/fit/${encodeURIComponent(p.id)}/${encodeURIComponent(x.c.id)}">
    <span class="bf-n">${i + 1}</span>${crest(x.c.name)}<span class="bf-c"><b>${esc(x.c.name)}</b>${tag(x)}<small>${why(x)}</small></span>
    <span class="bf-score"><i style="width:${Math.round(Math.max(4, (x[key] - mn) / (mx - mn || 1) * 100) * 1.2)}px"></i><b>${FITSORT === "impact" ? (x.impact >= 0 ? "+" : "") + x.impact.toFixed(1) : Math.round(x[key])}</b></span></a>`).join("") || `<p class="hint">No club can afford him right now.</p>`;
}
const ordinal = n => n + (n % 100 >= 11 && n % 100 <= 13 ? "th" : ({1: "st", 2: "nd", 3: "rd"}[n % 10] || "th"));
function bestPage(p) {
  const rows = bestFits(p); BESTROWS = rows;
  const sorts = [["overall", "Best overall", "A mix of everything below, minus clubs that can't pay"], ["indiv", "Individual success", "Where he starts, in his best role, as the main man"], ["team", "Team success", "The strongest side he'd play for, and where they'd rank in their league"], ["impact", "Biggest impact", "Where he raises the team rating the most"], ["afford", "Can afford him", "Best overall, only clubs with the budget"]];
  const cur = sorts.find(x => x[0] === FITSORT);
  const top = [...rows].sort((a, b) => b.overall - a.overall)[0];
  return `<section class="card bf">
    <div class="bf-head">${sticker(p)}<div><h2>Best fits for ${esc(p.name)}</h2><p class="lead" style="margin:0">Every club ranked by where he'd do best. ${top ? `Top pick: <b>${esc(top.c.name)}</b>, ${top.starts ? `starting at ${top.pos}` : "as squad depth"}.` : ""}</p></div></div>
    <div class="chips bf-sort">${sorts.map(([k, l]) => `<a href="#" data-bs="${k}" class="${FITSORT === k ? "on" : ""}">${l}</a>`).join("")}</div>
    <p class="hint" id="bfdesc">${cur[2]}.</p>
    <div class="bf-list" id="bflist">${bestList(p, rows)}</div>
    <p class="hint">Click a club for the full report. Same rules as <code>/transfer fit</code>, run against every club.${me() && D.players.some(x => x.o === me().id) ? ` Want this for all your OCs at once? <a href="#/profile/fits">Check them all on your profile</a>.` : ""}</p></section>`;
}
let BESTROWS = [];
function fitPick(p, c) {
  const clubs = D.clubs.filter(x => ACTIVE(x)).sort((a, b) => a.name.localeCompare(b.name));
  return `<div class="fit-pick card"><label class="fld">Player<input id="fitp" list="fitplist" placeholder="Type a name" value="${esc(p ? p.name : "")}" autocomplete="off"><datalist id="fitplist">${D.players.filter(x => !x.retired).map(x => `<option value="${esc(x.name)}">${esc(x.pos)} · ${x.ovr} · ${esc(x.club)}</option>`).join("")}</datalist></label>
    <span class="fit-at">at</span><label class="fld">Club<select id="fitc"><option value="">Pick a club</option>${clubs.map(x => `<option value="${esc(x.id)}" ${c && c.id === x.id ? "selected" : ""}>${esc(x.name)}</option>`).join("")}</select></label>
    <button type="button" class="btn bf-btn" id="fitbest" ${p ? "" : "disabled"}>Best fit</button></div>`;
}
function fitPage(pid, cid) {
  const p = pid ? D.players.find(x => x.id === decodeURIComponent(pid)) : null;
  if (p && cid === "best") return `<h1 class="page">Fit check</h1><p class="lead">Would a player start for a club, who would he push out, and what does the team gain? Same rules as <code>/transfer fit</code>, worked through in full.</p>` + fitPick(p, null) + bestPage(p);
  const c = cid ? D.clubs.find(x => x.id === decodeURIComponent(cid)) : (p && D.clubs.find(x => norm(x.name) === norm(SET.club) && norm(x.name) !== norm(p.club))) || null;
  const pick = fitPick(p, c);
  const head = `<h1 class="page">Fit check</h1><p class="lead">Would a player start for a club, who would he push out, and what does the team gain? Same rules as <code>/transfer fit</code>, worked through in full.</p>${pick}`;
  if (p && !c) return head + bestPage(p);
  if (!p) return head + `<div class="empty card"><p>Pick a player, then a club for the full report, or press <b>Best fit</b> to rank every club for him.</p></div>`;
  if (norm(p.club) === norm(c.name)) return head + `<div class="empty card"><p>${esc(p.name)} already plays for ${esc(c.name)}. Pick another club.</p></div>`;
  const f = clubFitJ(p, c), shape = f.shape, isGk = p.pos === "GK";
  const vk = f.v[1].split(" ")[0].toLowerCase();
  // who he is measured against: the man he replaces, else the weakest starter in his best position, else the best in his line
  const posT = f.slot ? f.slot[0] : (f.rows.find(r => r[3] !== "none") || [p.pos])[0];
  let rival = f.replaced ? f.replaced[0] : null;
  if (!rival) { const here = f.before.filter(([ps, s_]) => ps === posT && s_).map(x => x[1]); if (here.length) rival = here.reduce((a, b) => a[1] <= b[1] ? a : b)[0]; }
  const rivalR = rival ? (fitJ(rival, posT)[0] ?? rival.ovr - 12) : null, myR = fitJ(p, posT)[0] ?? p.ovr - 12;
  // pitch after the move, his card marked
  const afterXi = f.after.map(x => x[1] ? x[1][0] : null);
  const pitchHtml = pitchView(shape, afterXi, false).replace(new RegExp(`(<a class="pc )([^"]*" href="#/player/${encodeURIComponent(p.id).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}")`), "$1new $2");
  // line averages before/after
  const lineAvg = xi => { const o = {}; xi.forEach(([pos, s_]) => { const l = LINE_OF[pos]; (o[l] ||= []).push(s_ ? s_[1] : NPC_OVR); }); return Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v.reduce((a, b) => a + b, 0) / v.length])); };
  const lb = lineAvg(f.before), la = lineAvg(f.after);
  const lineName = {GK: "Goalkeeper", DEF: "Defence", MID: "Midfield", ATT: "Attack"};
  const delta = (a, b) => { const d = b - a; return `<span class="dl ${d > 0.05 ? "up" : d < -0.05 ? "down" : ""}">${d > 0.05 ? "+" : ""}${d.toFixed(1)}</span>`; };
  // traits & playstyles: new vs already in the XI
  const xiPs = f.before.filter(x => x[1]).map(x => x[1][0]);
  const have = k => { const m = {}; xiPs.forEach(q => (q[k] || []).forEach(t => (m[t] ||= []).push(q.name))); return m; };
  const hps = have("playstyles"), htr = have("traits");
  const brings = (list, h) => list.map(t => h[t] ? `<li class="dup"><b>${esc(t)}</b><small>already in the XI: ${h[t].slice(0, 2).map(esc).join(", ")}${h[t].length > 2 ? ` +${h[t].length - 2}` : ""}</small></li>` : `<li class="fresh"><b>${esc(t)}</b><small>nobody in the XI has this</small></li>`).join("");
  const freshN = (p.playstyles || []).filter(t => !hps[t]).length + (p.traits || []).filter(t => !htr[t]).length;
  // depth chart at his spot
  const depth = [...f.squad, p].map(q => [q, fitJ(q, posT)[0]]).filter(x => x[1] != null).sort((a, b) => b[1] - a[1]);
  const rank = depth.findIndex(x => x[0] === p) + 1;
  // stats
  const sm = statLine(p.name), sr = rival ? statLine(rival.name) : null;
  const sRow = (l, a, b, fmt = v => v) => `<tr><td class="n ${a != null && b != null && a > b ? "win" : ""}">${a == null ? "–" : fmt(a)}</td><td class="c">${l}</td><td class="n ${a != null && b != null && b > a ? "win" : ""}">${b == null ? "–" : fmt(b)}</td></tr>`;
  const per = (r, k) => r && r.apps ? r[k] / r.apps : null;
  // money
  const fee = p.price || p.value || 0, bud = c.budget || 0, left = bud - fee;
  const rk = roleKey(posT);
  const mainKeys = Object.keys(p.attrs || {}).map(k => [k, cap(k)]);
  const subKeys = !isGk && rk ? ROLE_SUBS[rk].map(k => [k, (SUB_INFO[k] || [cap(k)])[0]]) : [];
  const summary = [];
  if (f.slot) summary.push(`He goes straight in at <b>${f.slot[0]}</b>${f.replaced ? `, pushing <b>${esc(f.replaced[0].name)}</b> (${f.replaced[1]}) to the bench` : ", taking an NPC's place"}.`);
  else if (rival) summary.push(`At <b>${posT}</b> he'd rate <b>${myR}</b>, against <b>${esc(rival.name)}</b>'s ${rivalR}. That's ${rivalR - myR} short.`);
  summary.push(`Team rating goes <b>${f.sb.toFixed(1)} → ${f.sa.toFixed(1)}</b> (${(f.sa - f.sb >= 0 ? "+" : "") + (f.sa - f.sb).toFixed(1)}).`);
  summary.push(freshN ? `He'd add <b>${freshN}</b> trait${freshN > 1 ? "s" : ""} or playstyle${freshN > 1 ? "s" : ""} the XI doesn't have yet.` : `Everything he does, someone in the XI already does.`);
  if (fee) summary.push(left >= 0 ? `At ${money(fee)} he'd use ${Math.round(fee / Math.max(bud, 1) * 100)}% of their ${money(bud)} budget.` : `At ${money(fee)} he costs ${money(-left)} more than they have.`);
  return head + `<div class="fitrep">
  <section class="card fr-cover v-${vk}">
    <div class="fr-who">${sticker(p)}<span class="fr-arrow">→</span><div class="fr-club">${crest(c.name)}<b>${esc(c.name)}</b><small>${esc(c.league || "")}${f.form ? " · " + esc(f.form) : ""}</small></div></div>
    <div class="fr-v"><span class="fr-emo">${f.v[0]}</span><h2>${f.v[1]}</h2><p>${esc(p.name)} ${f.v[2]}</p>
      <div class="fr-nums"><div><b>${f.slot ? f.slot[0] : posT}</b><small>${f.slot ? "his spot" : "best shot at"}</small></div><div><b>${myR}</b><small>rating there</small></div><div><b>${f.sb.toFixed(1)}<i>→</i>${f.sa.toFixed(1)}</b><small>team rating</small></div><div><b>#${rank}</b><small>of ${depth.length} at ${posT}</small></div></div></div>
  </section>
  <div class="grid g2">
    <section class="card"><h3><span>Where he'd play</span><span class="mono">${esc(f.form || "")}</span></h3>${pitchHtml}<p class="hint">${f.slot ? `${esc(c.name)}'s XI with him in it. His card is outlined in yellow.` : `He doesn't make ${esc(c.name)}'s XI, so this is their team as it is.`} Compared with their ${f.src === "saved" ? "saved lineup" : "best XI"}.</p></section>
    <section class="card"><h3>Every position he plays</h3>
      <table class="tbl fr-pos"><thead><tr><th>Pos</th><th class="n">Him</th><th>Their man there</th><th>Verdict</th></tr></thead><tbody>
      ${f.rows.map(([pos, r, m, k, t]) => { const here = f.before.filter(([ps]) => ps === pos); const inc = here.length ? here.map(x => x[1] ? `${esc(x[1][0].name)} <small>${x[1][1]}</small>` : "NPC").join("<br>") : `<span class="mute">no ${pos} in their shape</span>`;
        return `<tr><td><b>${pos}</b>${m === "✅" ? "" : ` <small title="${m === "🔁" ? "alt position" : "close position"}">${m}</small>`}</td><td class="n pts">${r}</td><td>${inc}</td><td><span class="vt ${k}">${{first: "Starts", rotation: "Rotation", backup: "Backup", none: "No slot"}[k]}</span></td></tr>`; }).join("")}
      </tbody></table>
      <h4 style="margin-top:20px">Team rating by line</h4>
      <table class="tbl fr-lines"><thead><tr><th></th><th class="n">Now</th><th class="n">With him</th><th class="n"></th></tr></thead><tbody>
      ${["GK", "DEF", "MID", "ATT"].filter(l => lb[l] != null).map(l => `<tr class="${LINE_OF[posT] === l ? "hl" : ""}"><td>${lineName[l]}</td><td class="n">${lb[l].toFixed(1)}</td><td class="n">${la[l].toFixed(1)}</td><td class="n">${delta(lb[l], la[l])}</td></tr>`).join("")}
      <tr class="tot"><td>Whole XI</td><td class="n">${f.sb.toFixed(1)}</td><td class="n">${f.sa.toFixed(1)}</td><td class="n">${delta(f.sb, f.sa)}</td></tr></tbody></table>
    </section>
  </div>
  <section class="card"><h3><span>Head to head</span><span class="mono">at ${posT}</span></h3>
    ${rival ? `<div class="hh-top"><div class="hh-p">${sticker(p)}<div><b>${esc(p.name)}</b><small>${myR} at ${posT}${p.age ? ` · ${p.age}` : ""}</small></div></div><span class="hh-vs">vs</span><div class="hh-p r">${sticker(rival)}<div><b>${esc(rival.name)}</b><small>${rivalR} at ${posT}${rival.age ? ` · ${rival.age}` : ""} · ${f.replaced ? "loses his place" : "keeps his place"}</small></div></div></div>
    ${!Object.keys(rival.attrs || {}).length ? `<p class="hint">${esc(rival.name)} has no attributes saved yet, so only ${esc(p.name)}'s side is filled in.</p>` : ""}
    <div class="grid g2">${h2h(p, rival, mainKeys, "Main attributes")}${subKeys.length ? h2h(p, rival, subKeys, `What matters for ${ROLE_WORD[rk]}`) : ""}</div>
    ${sm || sr ? `<h4>Last season (${esc(latestStats()[0])})</h4><table class="tbl fr-stats"><thead><tr><th class="n">${esc(p.name.split(" ").slice(-1)[0])}</th><th class="c"></th><th class="n">${esc(rival.name.split(" ").slice(-1)[0])}</th></tr></thead><tbody>
      ${sRow("Apps", sm?.apps, sr?.apps)}${sRow("Goals", sm?.goals, sr?.goals)}${sRow("Assists", sm?.assists, sr?.assists)}${sRow("G+A per game", per(sm, "goals") != null ? per(sm, "goals") + per(sm, "assists") : null, per(sr, "goals") != null ? per(sr, "goals") + per(sr, "assists") : null, v => v.toFixed(2))}${sRow("Avg rating", sm?.rating, sr?.rating, v => v.toFixed(2))}${isGk || posT === "CB" ? sRow("Clean sheets", sm?.cs, sr?.cs) : ""}</tbody></table>` : ""}`
    : `<p class="hint">${esc(c.name)} use an NPC at ${posT}, so there's no one to compare him with. He'd walk in.</p>`}
  </section>
  <div class="grid g2">
    <section class="card"><h3><span>What he brings</span><span class="mono">${freshN} new</span></h3>
      <h4>Playstyles</h4><ul class="fr-tr">${brings(p.playstyles || [], hps) || `<li class="mute">None listed</li>`}</ul>
      <h4>Traits</h4><ul class="fr-tr">${brings(p.traits || [], htr) || `<li class="mute">None listed</li>`}</ul></section>
    <section class="card"><h3><span>Depth at ${posT}</span><span class="mono">#${rank} of ${depth.length}</span></h3>
      <ol class="fr-depth">${depth.slice(0, 8).map(([q, r], i) => `<li class="${q === p ? "me" : ""}"><span class="n">${i + 1}</span><a href="#/player/${encodeURIComponent(q.id)}">${esc(q.name)}</a><small>${esc(q.pos)}${q.age ? ` · ${q.age}` : ""}</small><b>${r}</b></li>`).join("")}</ol>
      <p class="hint">Everyone at ${esc(c.name)} who can play ${posT}, rated for that spot, with him added.</p>
      <h3 style="margin-top:22px">The money</h3>
      <div class="fr-money"><div><b>${money(fee)}</b><small>${p.price ? "asking price" : "value"}</small></div><div><b>${money(bud)}</b><small>their budget</small></div><div class="${left < 0 ? "neg" : ""}"><b>${left < 0 ? "−" + money(-left) : money(left)}</b><small>left after</small></div></div>
      ${f.notes.map(n => `<p class="hint">${n}</p>`).join("")}
    </section>
  </div>
  <section class="card fr-end v-${vk}"><span class="fr-emo">${f.v[0]}</span><div><h2>The verdict: ${f.v[1]}</h2><ul>${summary.map(x => `<li>${x}</li>`).join("")}</ul>
    ${f.dupes.length ? `<p class="hint">Watch the overlap: ${f.dupes.map(([st, w]) => `${esc(st)} (${esc(w)})`).join(", ")}.</p>` : ""}
    <p class="fr-links"><a class="btn" href="#/player/${encodeURIComponent(p.id)}">${D.api && me() && myClubs().some(x => x.id === c.id) ? "Make an offer" : "Open his page"}</a> <a class="ghostlink" href="#/club/${encodeURIComponent(c.id)}">${esc(c.name)}</a></p></div></section>
  </div>`;
}

/* ---------------- pages ---------------- */
const V = {};
V.fit = fitPage;
V.home = () => {
  const [ss, rows] = latestStats(), u = me();
  const gd = D.game_date ? new Date(D.game_date + "T12:00:00") : null;
  const md = Math.max(0, ...Object.values(D.tables || {}).flat().map(r => r.P || 0));
  const act = D.players.filter(p => !p.retired);
  // what's next: unplayed fixtures of the current round in every competition
  const C = (D.cups && D.cups.comps) || {}, next = [];
  for (const [k, c] of Object.entries(C)) { const pend = (c.fixtures || []).filter(f => !f.score); if (!pend.length) continue;
    const st = pend[0].stage; pend.filter(f => f.stage === st).slice(0, 2).forEach(f => next.push({k, comp: c.name, f})); }
  const fx = x => `<a class="hb-fx" href="#/cups/${esc(x.k)}"><small>${esc(x.comp)} · ${esc(x.f.stage)}${x.f.leg ? ` · leg ${x.f.leg}` : ""}</small>
    <span class="hb-t">${crest(x.f.home)}<b>${esc(x.f.home)}</b></span><em>vs</em><span class="hb-t a"><b>${esc(x.f.away)}</b>${crest(x.f.away)}</span></a>`;
  const last = D.matches.slice(-8).reverse();
  const chip = m => `<a class="hb-res" href="#/results" title="${esc(m.comp)}">${crest(m.home)}<b>${m.score.home}–${m.score.away}</b>${crest(m.away)}</a>`;
  // title races: leader, gaps, a points bar and title odds
  const race = l => { const R = (D.tables[l] || []).slice(0, 5); if (!R.length) return ""; const top = R[0].PTS || 1, odds = titleOdds(l);
    const pc = t => { const o = odds[t]; return o == null ? "" : o === "out" ? `<span class="rc-o out" title="Can't win the league any more">Out</span>` : `<span class="rc-o" title="Chance to win the league">${o >= 99.5 && o < 100 ? ">99" : o < 1 ? "<1" : Math.round(o)}%</span>`; };
    return `<article class="rc rc-th" data-lg="${slug(l)}" style="--clubc:${clubColor(R[0].team)}"><header><h3>${lgFlag(l)} ${esc(l)}</h3><a href="#/leagues/${slug(l)}">Table</a></header>
      <div class="rc-lead">${crest(R[0].team)}<div><small>Leaders</small><b>${cLink(R[0].team)}</b><span>${R[0].PTS} pts · ${R[0].P} played · GD ${R[0].GD > 0 ? "+" : ""}${R[0].GD}</span></div>${odds[R[0].team] === 100 ? `<em class="rc-odds won">Champions</em>` : odds[R[0].team] != null ? `<em class="rc-odds"><b>${odds[R[0].team] >= 99.5 ? ">99" : Math.round(odds[R[0].team])}%</b>title odds</em>` : ""}</div>
      <ol class="rc-list" start="2">${R.slice(1).map((r, i) => `<li><span class="rc-n">${i + 2}</span>${crest(r.team)}<span class="rc-t">${cLink(r.team)}</span><span class="rc-bar"><i style="width:${Math.max(8, r.PTS / top * 100)}%;background:${clubColor(r.team)}"></i></span><span class="rc-g">${r.PTS - top}</span>${pc(r.team)}</li>`).join("")}</ol></article>`; };
  // cups: where each competition stands
  const cupTile = ([k, c]) => { const pend = (c.fixtures || []).filter(f => !f.score), done = (c.fixtures || []).filter(f => f.score), won = c.champion && c.champion !== "None";
    const body = won ? `<span class="cp-art">${crest(c.champion)}</span><span class="cp-tx"><b>${esc(c.champion)}</b><small class="cp-tag gold">🏆 Champions</small></span>`
      : `<span class="cp-art cup">${cupIcon(k)}</span><span class="cp-tx"><b>${esc(pend.length ? pend[0].stage : done.length ? done[done.length - 1].stage : "Not drawn yet")}</b><small class="cp-tag live">${pend.length ? `${pend.filter(f => f.stage === pend[0].stage).length} to play` : done.length ? "played" : "coming up"}</small></span>`;
    return `<a class="cp cp2${won ? " won" : ""}" href="#/cups/${esc(k)}" style="--tc:${won ? clubColor(c.champion) : "#2a3f9e"}"><span class="cp-n">${cupIcon(k)}<span>${esc(c.name)}</span></span><span class="cp-body">${body}</span>${won ? `<span class="cp-wm" aria-hidden="true">${crest(c.champion)}</span>` : ""}</a>`; };
  // season leaders
  const lead = (key, title, fmt = v => v, filt = r => true) => { const L = (rows || []).filter(r => r[key] && filt(r)).sort((a, b) => b[key] - a[key] || a.apps - b.apps).slice(0, 5);
    return `<article class="ld"><h3>${title}</h3><ol>${L.map((r, i) => `<li class="${i ? "" : "top"}"><span class="ld-n">${i + 1}</span><span class="ld-p">${pLink(r.name)}<small>${esc(r.club || "")}</small></span><b>${fmt(r[key])}</b></li>`).join("") || `<li class="mute">No games yet</li>`}</ol></article>`; };
  const news = (D.news || []).slice().sort((a, b) => b.t - a.t).slice(0, 3), tr = [...D.transfers].sort((a, b) => b.t - a.t).slice(0, 6);
  return `<section class="hb">
    <div class="hb-main"><div class="hb-kick"><span>Season ${esc(D.season)}</span>${md ? `<span>Matchday ${md}</span>` : ""}<span class="chip ${D.window_open ? "go" : "stop"}">Transfer window ${D.window_open ? "open" : "closed"}</span></div>
      <h1 class="hb-date">${gd ? `<small>${gd.toLocaleDateString("en-GB", {weekday: "long"})}</small>${gd.toLocaleDateString("en-GB", {day: "numeric", month: "long"})} <span>${gd.getFullYear()}</span>` : "SSA FC"}</h1>
      <p class="hb-sub">The archive of the SSA FC roleplay: every footballer, club, manager, table, trophy and transfer.</p>
      <div class="hb-counts"><a href="#/players"><b>${act.length}</b>footballers</a><a href="#/clubs"><b>${D.clubs.filter(c => c.league).length}</b>clubs</a><a href="#/managers"><b>${managersAll().length}</b>managers</a><a href="#/results"><b>${D.matches.length}</b>matches simmed</a></div></div>
    <aside class="hb-next"><h2>Next up</h2>${next.length ? next.slice(0, 4).map(fx).join("") : `<p class="hb-none">No fixtures waiting. The next round hasn't been drawn yet.</p>`}<a class="hb-all" href="#/cups">All competitions</a></aside>
    ${last.length ? `<div class="hb-ticker"><span>Latest</span><div>${last.map(chip).join("")}</div></div>` : ""}
  </section>
  ${homeYou(u)}
  <section class="hs"><header class="hs-h"><h2>Title races</h2><a href="#/leagues">All tables</a></header><div class="rc-grid">${LEAGUES.map(race).join("")}</div></section>
  <section class="hs"><header class="hs-h"><h2>Europe and cups</h2><a href="#/cups">All competitions</a></header><div class="cp-grid">${Object.entries(C).map(cupTile).join("")}</div></section>
  ${overview()}
  <section class="hs"><header class="hs-h"><h2>Season leaders ${ss ? `<small>${esc(ss)}</small>` : ""}</h2><a href="#/stats">All stats</a></header>
    <div class="ld-grid">${lead("goals", "Goals")}${lead("assists", "Assists")}${lead("rating", "Average rating", v => (+v).toFixed(2), r => r.apps >= 10)}${lead("cs", "Clean sheets")}</div></section>
  <section class="hs hs-split"><div><header class="hs-h"><h2>News</h2><a href="#/news">All news</a></header>
      <div class="nw nw3">${news.map((n, i) => `<a class="nw-i${i ? "" : " big"}" href="#/news">${n.imgs && n.imgs[0] ? `<span class="nw-img" style="background-image:url('${esc(n.imgs[0])}')"></span>` : `<span class="nw-img none">📰</span>`}<span class="nw-t"><small>${date(n.t)}${n.author ? " · " + esc(n.author) : ""}</small><b>${esc(n.title || (String(n.body || "").split("\n").find(x => x.trim()) || "").replace(/[*_#`]/g, "").trim() || "News")}</b></span></a>`).join("") || `<p class="mute">No news yet.</p>`}</div></div>
    <div><header class="hs-h"><h2>Transfers</h2><a href="#/transfers">All transfers</a></header>
      <ul class="tf">${tr.map(t => `<li>${crest(t.to)}<span>${pLink(t.player)}<small>${esc(t.from)} → ${esc(t.to)}${t.loan ? " · loan" : ""}</small></span><b>${t.fee ? money(t.fee) : "Free"}</b></li>`).join("")}</ul></div></section>
  ${D.matches.length ? `<section class="hs"><header class="hs-h"><h2>Latest results</h2><a href="#/results">All results</a></header><div class="ft-grid">${latestGames(3).map(resCard).join("")}</div></section>` : ""}`;
};
// "your corner": your club, your best OCs and your managers, or a nudge to log in
function homeYou(u) {
  if (!u) { const fav = favClub(); return fav || (D.api ? `<section class="yc yc-out"><div><b>Make this page yours</b><p>Log in with Discord to see your club, your OCs and your managers right here.</p></div><a class="btn" href="${esc(D.api)}/login">Log in with Discord</a></section>` : ""); }
  const ocs = D.players.filter(p => p.o === u.id && !p.retired).sort((a, b) => b.ovr - a.ovr), clubs = D.clubs.filter(c => c.league && c.m === u.id), mm = managersAll().filter(m => m.owner === u.id);
  if (!ocs.length && !clubs.length && !mm.length) return "";
  const clubCard = c => { const R = D.tables[c.league] || [], i = R.findIndex(r => norm(r.team) === norm(c.name)), r = R[i], gap = r && R[0] ? R[0].PTS - r.PTS : null;
    return `<a class="yc-club" href="#/club/${encodeURIComponent(c.id)}" style="--clubc:${clubColor(c.name)}"><span class="ycc-crest">${crest(c.name)}</span><span class="ycc-t"><b>${esc(c.name)}</b><small>${lgFlag(c.league)} ${esc(c.league || "No league")}</small></span>
      ${r ? `<span class="ycc-pos${i === 0 ? " top" : i < 4 ? " ucl" : ""}">${i + 1}<small>${["st", "nd", "rd"][i] || "th"}</small></span><span class="ycc-pts"><b>${r.PTS}</b><small>${gap ? `−${gap}` : "top"}</small></span>` : ""}</a>`; };
  return `<section class="yc"><header class="hs-h"><h2>Your corner</h2><a href="#/profile">Your profile</a></header>
    <div class="yc-grid">${clubs.length ? `<div class="yc-box"><h3>Your clubs <small>${clubs.length}</small></h3><div class="ycc-list">${clubs.map(clubCard).join("")}</div><a class="yc-more" href="#/profile">See all ${clubs.length}</a></div>` : ""}
      ${ocs.length ? `<div class="yc-box"><h3>Your OCs <small>${ocs.length}</small></h3><div class="yc-ocs">${ocs.map(p => `<a class="yc-oc" href="#/player/${encodeURIComponent(p.id)}" style="--clubc:${clubColor(p.club)}"><span class="yco-crest">${p.club && p.club !== "Free Agent" ? crest(p.club) : "🆓"}</span><span class="yco-t"><b>${esc(p.name)}</b><small>${esc(p.pos || "")} · ${esc(p.club || "Free Agent")}</small></span><span class="yco-ov${p.ovr >= 90 ? " elite" : p.ovr >= 85 ? " top" : ""}">${p.ovr}</span></a>`).join("")}</div>${ocs.length > 10 ? `<a class="yc-more" href="#/profile">See all ${ocs.length}</a>` : ""}</div>` : ""}
      ${mm.length ? `<div class="yc-box"><h3>Your managers <small>${mm.length}</small></h3><div class="ycm-list">${mm.map(m => { const c = m.club && clubByName[norm(m.club)], R = c ? (D.tables[c.league] || []) : [], i = c ? R.findIndex(r => norm(r.team) === norm(c.name)) : -1;
          return `<a class="yc-mg" href="#/manager/${encodeURIComponent(m.id)}" style="--clubc:${clubColor(m.club)}">${mgrFace(m)}<span class="ycm-t"><b>${esc(m.shown || m.name)}</b><small>${c ? `${crest(c.name)} ${esc(c.name)}${i >= 0 ? ` · ${i + 1}${["st", "nd", "rd"][i] || "th"}` : ""}` : esc(m.club || "No club")}</small></span>${m.ovr ? `<span class="ycm-r${m.ovr >= 90 ? " elite" : m.ovr >= 85 ? " top" : ""}"><b>${m.ovr}</b><small>${m.tier ? "Tier " + esc(m.tier) : "rating"}</small></span>` : `<span class="ycm-r"><b>–</b><small>rating</small></span>`}</a>`; }).join("")}</div>
        ${(() => { const r = mm.filter(m => m.ovr); return r.length ? `<div class="ycm-sum"><span><b>${Math.round(r.reduce((a, m) => a + m.ovr, 0) / r.length)}</b><small>average rating</small></span><span><b>${mm.filter(m => m.club).length}</b><small>in a job</small></span><span><b>${Math.max(...r.map(m => m.ovr))}</b><small>best</small></span></div>` : ""; })()}
        ${mm.length > 6 ? `<a class="yc-more" href="#/profile">See all ${mm.length}</a>` : ""}</div>` : ""}
      <div class="yc-box yc-go"><h3>Jump to</h3><div class="ycg-grid">${[["#/ut", "⚡", "Ultimate Team"], clubs.length ? [`#/edit/club/${encodeURIComponent(clubs[0].id)}`, "✏️", "Edit your club"] : null, ["#/transfers", "💸", "Transfer market"], clubs.length ? ["#/manage", "🧠", "Manager view"] : null,
          ["#/leagues", "📊", "League tables"], ["#/cups", "🏆", "Cups & Europe"], ["#/tots", "⭐", "Team of the Week"], ["#/sim", "▶️", "Simulation"], ["#/managers", "🧑‍💼", "Managers"],
          ["#/results", "📅", "Results"], ["#/stats", "📈", "Stats"], ["#/updates", "📣", "Update Log"], ["#/profile", "👤", "Profile"]].filter(Boolean).map(([h, i, l]) => `<a href="${h}"><span>${i}</span><b>${esc(l)}</b></a>`).join("")}</div></div></div></section>`;
}

/* Home: who's on top right now: players, clubs, managers and national teams */
let OVW = null;
function overview() {
  if (!OVW || OVW.built !== D.built) {
    const act = D.players.filter(p => !p.retired);
    const clubs = D.clubs.filter(c => c.league).map(c => { const sq = act.filter(p => norm(p.club) === norm(c.name)); const [xi] = currentXi(c, sq); return {c, r: xi.length ? xiScore(xi) : 0, n: sq.length}; }).filter(x => x.n).sort((a, b) => b.r - a.r);
    OVW = {built: D.built, players: act.slice().sort((a, b) => b.ovr - a.ovr || (b.value || 0) - (a.value || 0)).slice(0, 5), clubs: clubs.slice(0, 5),
      managers: managersAll().filter(m => m.ovr).slice(0, 5),
      nations: Object.keys(D.nations || {}).filter(k => (D.nations[k].squad || []).length).map(k => { const named = ntSquad(k), [xi] = named.length ? currentXi({name: k, lineup: D.nations[k].lineup}, named) : [[]];
        return {k, r: xi.length ? xiScore(xi) : 0, n: D.nations[k].squad.length, mgr: D.nations[k].manager}; }).filter(x => x.r).sort((a, b) => b.r - a.r).slice(0, 5)};
  }
  const ini = n => esc((n || "?").replace(/["“”].*?["“”]/g, " ").split(/\s+/).filter(w => /^[A-Za-zÀ-ÿ0-9]/.test(w)).map(w => w[0]).slice(0, 2).join("").toUpperCase());
  const pic = p => `<span class="tp-pic${p.img ? " img" : ""}"${p.img ? ` style="background-image:url('${esc(p.img)}')"` : ""}>${p.img ? "" : ini(p.name)}</span>`;
  const medal = i => `<span class="tp-rk r${i + 1}">${i + 1}</span>`;
  // one ranking: #1 gets a spotlight in its club or country colour, #2–#5 follow as a list
  const board = (kind, title, sub, link, items) => {
    if (!items.length) return `<article class="tp tp-${kind}"><header><h3>${title}</h3></header><p class="mute">Nothing yet.</p></article>`;
    const [a, ...rest] = items;
    return `<article class="tp tp-${kind}" style="--tc:${a.color}"><header><div><h3>${title}</h3><small>${sub}</small></div>${link}</header>
      <a class="tp-hero" href="${esc(a.href)}" data-k="${esc(kind + ":" + a.name)}" data-v="${esc(String(a.val))}"><span class="tp-crown" aria-hidden="true">♛</span><span class="tp-art">${a.art}</span>
        <span class="tp-hn"><small>No. 1</small><b>${esc(a.name)}</b><em>${a.sub}</em></span><span class="tp-big"><b>${a.val}</b><small>${esc(a.lbl)}</small></span></a>
      <ol class="tp-list" start="2">${rest.map((x, i) => `<li><a href="${esc(x.href)}" style="--rc:${x.color}" data-k="${esc(kind + ":" + x.name)}" data-v="${esc(String(x.val))}">${medal(i + 1)}<span class="tp-ico">${x.ico}</span><span class="tp-nm"><b>${esc(x.name)}</b><small>${x.sub}</small></span><span class="tp-v">${x.val}</span></a></li>`).join("")}</ol></article>`;
  };
  const P = OVW.players.map(p => ({name: p.name, href: `#/player/${encodeURIComponent(p.id)}`, color: clubColor(p.club), art: pic(p), ico: pic(p),
    sub: `${esc(p.pos || "")} · ${esc(p.club || "Free Agent")}`, val: p.ovr, lbl: "overall"}));
  const C = OVW.clubs.map(x => ({name: x.c.name, href: `#/club/${encodeURIComponent(x.c.id)}`, color: clubColor(x.c.name), art: crest(x.c.name), ico: crest(x.c.name),
    sub: `${esc(x.c.league || "")}${x.c.manager ? " · " + esc(x.c.manager) : ""}`, val: x.r.toFixed(1), lbl: "team rating"}));
  const M = OVW.managers.map(m => ({name: m.shown || m.name, href: `#/manager/${encodeURIComponent(m.id)}`, color: clubColor(m.club),
    art: m.prof && m.prof.img ? `<span class="tp-pic img" style="background-image:url('${esc(m.prof.img)}')"></span>` : `<span class="tp-pic mgr">${ini(m.shown || m.name)}</span>`,
    ico: m.prof && m.prof.img ? `<span class="tp-pic img" style="background-image:url('${esc(m.prof.img)}')"></span>` : `<span class="tp-pic mgr">${ini(m.shown || m.name)}</span>`, sub: `${esc(m.club || "No club")}${m.tier ? ` · Tier ${esc(m.tier)}` : ""}`, val: m.ovr ?? "–", lbl: "manager rating"}));
  const N = OVW.nations.map(x => ({name: x.k, href: `#/nations/${encodeURIComponent(x.k)}`, color: "var(--blue)", art: `<span class="tp-flag">${flagImg(x.k)}</span>`, ico: `<span class="tp-flag sm">${flagImg(x.k)}</span>`,
    sub: `${x.mgr ? esc(x.mgr) : "No manager"} · ${x.n} called up`, val: x.r.toFixed(1), lbl: "team rating"}));
  return `<section class="tops"><div class="tops-hd"><h2>Top of SSA</h2><span class="tops-live" title="Checks for new data every 30 seconds"><i></i>LIVE</span><p id="tops-when">Updated ${new Date(D.built * 1000).toLocaleTimeString("en-GB", {hour: "2-digit", minute: "2-digit"})}</p></div>
    <div class="tops-grid">${board("pl", "Players", "by overall rating", `<a class="tp-more" href="#/players">All players</a>`, P)}
      ${board("cl", "Clubs", "by best-XI rating", `<a class="tp-more" href="#/clubs">All clubs</a>`, C)}
      ${board("mg", "Managers", "by manager rating", `<a class="tp-more" href="#/managers">All managers</a>`, M)}
      ${board("nt", "National teams", "by best-XI rating", `<a class="tp-more" href="#/nations">All nations</a>`, N)}</div></section>`;
}

// live: while Home is open, pick up new data and redraw the boards, marking who moved
async function topsLive() {
  if (document.visibilityState !== "visible" || !document.querySelector(".tops")) return;
  let d; try { d = await fetch("data.json?x=" + Date.now(), {cache: "no-store"}).then(r => r.json()); } catch (e) { return; }
  if (!d || d.hash === D.hash) return;
  const snap = () => { const o = {}; document.querySelectorAll(".tops [data-k]").forEach(el => { const [k] = el.dataset.k.split(":"); (o[k] ||= []).push([el.dataset.k, el.dataset.v]); }); return o; };
  const before = snap(); D = d; idx(); OVW = null; MGRS = null;
  const old = document.querySelector(".tops"); if (!old) return;
  const tmp = document.createElement("div"); tmp.innerHTML = overview(); old.replaceWith(tmp.firstElementChild);
  const after = snap();
  for (const [b, rows] of Object.entries(after)) rows.forEach(([k, v], i) => {
    const el = document.querySelector(`.tops [data-k="${CSS.escape(k)}"]`); if (!el) return;
    const j = (before[b] || []).findIndex(([k2]) => k2 === k), was = j >= 0 ? before[b][j][1] : null;
    const at = el.querySelector(".tp-v") || el.querySelector(".tp-big"), put = h => at ? at.insertAdjacentHTML("afterbegin", h) : el.insertAdjacentHTML("beforeend", h);
    if (j < 0) put(`<span class="tp-mv new" title="New in the top 5">NEW</span>`);
    else if (j !== i) put(`<span class="tp-mv ${j > i ? "up" : "down"}" title="${j > i ? "Up" : "Down"} ${Math.abs(j - i)}">${j > i ? "▲" : "▼"}${Math.abs(j - i)}</span>`);
    if (j >= 0 && was !== v) el.classList.add("tp-bump");
  });
}
setInterval(topsLive, 30e3);
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") topsLive(); });

function favClub() {
  const c = SET.club && D.clubs.find(x => norm(x.name) === norm(SET.club));
  if (!c) return "";
  const rows = D.tables[c.league] || [], i = rows.findIndex(r => norm(r.team) === norm(c.name)), r = rows[i];
  const squad = D.players.filter(p => norm(p.club) === norm(c.name) && !p.retired).sort((a, b) => b.ovr - a.ovr);
  const last = D.matches.filter(m => norm(m.home) === norm(c.name) || norm(m.away) === norm(c.name)).slice(-1)[0];
  return `<h2 class="sec">Your club <a class="more" href="#/club/${encodeURIComponent(c.id)}">Open ${esc(c.name)}</a></h2>
  <div class="card favcard" style="--clubc:${clubColor(c.name)}"><div class="fav-head">${crest(c.name)}<div><b>${esc(c.name)}</b><p>${r ? `${i + 1}${["st", "nd", "rd"][i] || "th"} in the ${esc(c.league)} with ${r.PTS} points from ${r.P} games.` : esc(c.league || "")}${last ? ` Last result: ${esc(last.home)} ${last.score.home}–${last.score.away} ${esc(last.away)}.` : ""}</p></div></div>
  <div class="strip">${squad.slice(0, 8).map(sticker).join("")}</div></div>`;
}

/* ---------------- League tables: Europe overview and a page per league ---------------- */
const lgStatus = (l, S) => { const T = D.tables[l] || []; if (!S.gw) return ["Not started", "mute"]; if (S.done) return ["Season over", "mute"]; if (S.clinched) return ["Champions crowned", "gold"];
  const o = Object.entries(S.teams).filter(([, x]) => x.title >= 1).sort((a, b) => b[1].title - a[1].title);
  if (o.length && o[0][1].title >= 90) return ["Runaway leader", "hot"]; if (o.length >= 3 && o[2][1].title >= 10) return ["Three-way race", "warm"]; if (o.length >= 2 && o[1][1].title >= 20) return ["Two-horse race", "warm"]; return ["Leader in control", "cool"]; };
const cupIcon = k => (D.comp_logos || {})[k] ? `<img class="lg-logo cup-logo" src="${esc(D.comp_logos[k])}" alt="" loading="lazy">` : (CUP_ICON[k] || "🏆");
const lgFlag = l => (D.league_logos || {})[l] ? `<img class="lg-logo" src="${esc(D.league_logos[l])}" alt="" loading="lazy">` : LEAGUE_INFO[l] ? flagImg(LEAGUE_INFO[l][0]) : "🏆";
const lpct = x => x >= 99.5 && x < 100 ? ">99%" : x > 0 && x < 1 ? "<1%" : Math.round(x) + "%";
function lgRows(l) { const T0 = D.tables[l] || [], mp = Math.max(0, ...T0.map(r => r.P || 0)); return T0.filter(r => r.P || !mp); }
function lgStats(l) { const [ss, rows] = latestStats(); return (rows || []).filter(r => r.league === l); }
function lgChips(cur) { return `<nav class="lg-nav"><a class="${cur ? "" : "on"}" href="#/leagues">🌍 Overview</a>${LEAGUES.map(l => `<a class="${l === cur ? "on" : ""}" href="#/leagues/${slug(l)}"><span>${lgFlag(l)}</span>${esc(l)}</a>`).join("")}</nav>`; }

V.leagues = (lg) => {
  if (lg) return lgPage(LEAGUES.find(l => slug(l) === lg) || LEAGUES[0]);
  const L = LEAGUES.filter(l => (D.tables[l] || []).length), sims = Object.fromEntries(L.map(l => [l, seasonSim(l)]));
  const all = L.flatMap(l => lgRows(l).filter(r => r.P).map(r => ({...r, l})));
  const board = (title, sub, list, fmt) => `<div class="lgb"><h4>${title}<small>${sub}</small></h4>${list.slice(0, 5).map((r, i) => `<a class="lgb-r" href="#/leagues/${slug(r.l)}"><span class="lgb-n">${i + 1}</span>${crest(r.team)}<span class="lgb-t"><b>${esc(r.team)}</b><small>${esc(r.l)}</small></span><em>${fmt(r)}</em></a>`).join("")}</div>`;
  const [ss, srows] = latestStats(), pl = (srows || []).filter(r => LEAGUES.includes(r.league));
  const pboard = (title, key, fmt = v => v, min = 0) => `<div class="lgb"><h4>${title}<small>${esc(ss || "")} · all leagues</small></h4>${pl.filter(r => r[key] && r.apps >= min).sort((a, b) => b[key] - a[key] || a.apps - b.apps).slice(0, 5).map((r, i) => `<a class="lgb-r" href="#/player/${encodeURIComponent((findP(r.name) || {}).id || r.name)}"><span class="lgb-n">${i + 1}</span>${crest(r.club)}<span class="lgb-t"><b>${esc(r.name)}</b><small>${esc(r.club)} · ${esc(r.league)}</small></span><em>${fmt(r[key])}</em></a>`).join("")}</div>`;
  const fav = L.map(l => { const S = sims[l], t = (D.tables[l] || [])[0]; return t ? {l, team: t.team, o: S.clinched ? 100 : (S.teams[t.team] || {}).title || 0} : null; }).filter(Boolean).sort((a, b) => b.o - a.o);
  return `<section class="lg-hero"><div class="lg-hero-t"><small>Season ${esc(D.season)}</small><h1>Europe's leagues</h1><p>Every table in SSA, the title races, the odds and the numbers behind them. The odds come from playing out the rest of each season 5,000 times.</p></div>
    <div class="lg-strip">${L.map(l => { const S = sims[l], t = (D.tables[l] || [])[0], o = S.clinched ? 100 : (S.teams[t.team] || {}).title || 0, p = S.tot ? S.gw / S.tot : 0;
      return `<a class="lg-tile" href="#/leagues/${slug(l)}" style="--tc:${clubColor(t.team)}"><span class="lg-flag">${lgFlag(l)}</span><b>${esc(l)}</b>
        <span class="lg-ring" style="--p:${p * 100}"><i>${S.gw}</i><small>/${S.tot}</small></span><span class="lg-lead">${crest(t.team)}<span><small>Leader</small><b>${esc(t.team)}</b></span><em>${S.clinched ? "🏆" : lpct(o)}</em></span></a>`; }).join("")}</div></section>
  ${lgChips("")}
  <h2 class="sec">Title races</h2>
  <div class="lg-races">${L.map(l => { const S = sims[l], T = lgRows(l), [st, sc] = lgStatus(l, S), top = T[0], sp = lgStats(l).filter(r => r.goals).sort((a, b) => b.goals - a.goals)[0];
    return `<article class="lgr" style="--tc:${clubColor(top.team)}"><header><a href="#/leagues/${slug(l)}"><span>${lgFlag(l)}</span><b>${esc(l)}</b></a><span class="lg-st ${sc}">${st}</span></header>
      <table class="lgr-t"><thead><tr><th></th><th>Club</th><th class="n">Pts</th><th class="n">Title</th><th class="n" title="Chance of a Champions League place">UCL</th></tr></thead><tbody>${T.slice(0, 5).map((r, i) => { const x = S.teams[r.team] || {};
        return `<tr><td class="n">${i + 1}</td><td><span class="cc-in">${crest(r.team)}${cLink(r.team)}</span></td><td class="n"><b>${r.PTS}</b></td><td class="n"><span class="odd t${(x.title || 0) >= 50 ? " hi" : ""}" style="--v:${Math.round(x.title || 0)}">${x.live === false ? "–" : lpct(x.title || 0)}</span></td><td class="n"><span class="odd f${(x.top4 || 0) >= 50 ? " hi" : ""}" style="--v:${Math.round(x.top4 || 0)}">${lpct(x.top4 || 0)}</span></td></tr>`; }).join("")}</tbody></table>
      <footer>${sp ? `<span>👟 ${pLink(sp.name)} <b>${sp.goals}</b></span>` : "<span></span>"}<a href="#/leagues/${slug(l)}">Full table →</a></footer></article>`; }).join("")}</div>
  <h2 class="sec">Who's winning what</h2>
  <div class="lg-fav">${fav.map(f => `<a class="lg-favr" href="#/leagues/${slug(f.l)}" style="--tc:${clubColor(f.team)}"><span class="lg-favc">${crest(f.team)}</span><span class="lg-favt"><b>${esc(f.team)}</b><small>${lgFlag(f.l)} ${esc(f.l)}</small></span><em>${f.o >= 100 ? "🏆" : lpct(f.o)}</em><span class="lg-favbar"><i style="width:${f.o}%"></i></span></a>`).join("")}</div>
  <h2 class="sec">Across Europe</h2>
  <div class="lg-boards">
    ${board("Most points per game", "every league", all.slice().sort((a, b) => b.PTS / b.P - a.PTS / a.P), r => (r.PTS / r.P).toFixed(2))}
    ${board("Best attack", "goals per game", all.slice().sort((a, b) => b.GF / b.P - a.GF / a.P), r => (r.GF / r.P).toFixed(2))}
    ${board("Meanest defence", "goals against per game", all.slice().sort((a, b) => a.GA / a.P - b.GA / b.P), r => (r.GA / r.P).toFixed(2))}
    ${board("Biggest goal difference", "", all.slice().sort((a, b) => b.GD - a.GD), r => (r.GD > 0 ? "+" : "") + r.GD)}
    ${pboard("Golden Boot", "goals")}${pboard("Most assists", "assists")}</div>
  <h2 class="sec">League by league</h2>
  <div class="lg-cmp scroll"><table class="tbl"><thead><tr><th>League</th><th class="n">Played</th><th class="n">Goals per game</th><th>Leader</th><th class="n">Gap at the top</th><th class="n">Title odds</th></tr></thead><tbody>${L.map(l => { const T = lgRows(l), S = sims[l], g = T.reduce((a, r) => a + (r.GF || 0), 0), p = T.reduce((a, r) => a + (r.P || 0), 0);
    return `<tr><td><a href="#/leagues/${slug(l)}">${lgFlag(l)} ${esc(l)}</a></td><td class="n">${S.gw}/${S.tot}</td><td class="n">${p ? (g / p * 2).toFixed(2) : "–"}</td><td><span class="cc-in">${crest(T[0].team)} ${cLink(T[0].team)}</span></td><td class="n">${T[1] ? T[0].PTS - T[1].PTS : "–"} pts</td><td class="n">${S.clinched ? "🏆" : lpct((S.teams[T[0].team] || {}).title || 0)}</td></tr>`; }).join("")}</tbody></table></div>`;
};

// "the story so far": a few lines per club on why they're where they are, worked out from the table, the squad, the manager and the scorers
function lgStories(l, T, S) {
  const st = lgStats(l), n = T.length, H = s => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h); }, pick = (k, a) => a[H(k) % a.length];
  const ord = i => i + 1 + (["st", "nd", "rd"][i] || "th");
  const per = r => ({gf: r.GF / r.P, ga: r.GA / r.P, ppg: r.PTS / r.P});
  const atk = T.slice().sort((a, b) => b.GF / b.P - a.GF / a.P).map(r => r.team), def = T.slice().sort((a, b) => a.GA / a.P - b.GA / b.P).map(r => r.team);
  const squad = {}; T.forEach(r => { const c = clubByName[norm(r.team)]; if (!c || c.shell) return; const sq = D.players.filter(p => norm(p.club) === norm(c.name) && !p.retired); if (sq.length < 5) return; const [xi] = currentXi(c, sq); squad[r.team] = xiScore(xi); });
  const sRank = Object.entries(squad).sort((a, b) => b[1] - a[1]).map(x => x[0]);
  const ssaPos = T.filter(r => squad[r.team] != null).map(r => r.team);
  const mgrs = managersAll();
  return T.map((r, i) => {
    const c = clubByName[norm(r.team)] || {}, x = per(r), sim = (S.teams || {})[r.team] || {}, a = atk.indexOf(r.team), d = def.indexOf(r.team), out = [];
    const tags = [];
    const scorers = st.filter(q => norm(q.club) === norm(r.team)).sort((p, q) => q.goals - p.goals), top = scorers[0], ast = st.filter(q => norm(q.club) === norm(r.team)).sort((p, q) => q.assists - p.assists)[0];
    const mg = mgrs.find(m => m.club && norm(m.club) === norm(r.team));
    // where they stand
    if (i === 0) out.push(S.clinched === r.team ? pick(r.team + "c", ["Champions with games to spare, and nobody came close.", "The title's already wrapped up. A season of total control."]) : sim.title >= 85 ? pick(r.team + "t", [`Top and pulling away: a ${lpct(sim.title)} chance of the title with ${sim.rem} to play.`, `Out in front and the run-in looks kind: ${lpct(sim.title)} to finish the job.`]) : `Top, but it's tight: ${lpct(sim.title)} to hold on with ${sim.rem} games left.`);
    else if (sim.title >= 10) out.push(pick(r.team + "ch", [`Right in the race: ${T[0].PTS - r.PTS} points off top with a ${lpct(sim.title)} title chance.`, `Still hunting the leaders, ${T[0].PTS - r.PTS} back, ${lpct(sim.title)} to win it.`]));
    else if (i < (EURO_Q[l] || [4])[0]) out.push(sim.top4 >= 90 ? `Champions League football all but secured (${lpct(sim.top4)}).` : `In the Champions League places for now, but ${lpct(100 - (sim.top4 || 0))} of the simulations see them drop out.`);
    else if (sim.top4 >= 15) out.push(`Outside the Champions League places but close enough to dream: ${lpct(sim.top4)} to sneak in.`);
    else if (i >= n - 3) out.push(pick(r.team + "b", ["Down at the bottom and running out of road.", "A season to forget so far, stuck near the foot of the table.", "Rock bottom territory: points are urgently needed."]));
    else out.push(pick(r.team + "m", [`Sitting ${ord(i)}, in no man's land.`, `${ord(i)} and drifting: too good to worry, not good enough to push on.`, `A quiet season in ${ord(i)}.`]));
    // squad strength against the table
    if (squad[r.team] != null && sRank.length >= 3) {
      const sr = sRank.indexOf(r.team), tp = ssaPos.indexOf(r.team);
      if (tp <= sr - 2) { tags.push(["up", "Overachievers"]); out.push(pick(r.team + "o", [`Punching well above their weight: only the ${ord(sr)}-best XI among SSA's sides here, yet ${ord(tp)} of them in the table.`, `On paper they're the ${ord(sr)}-best team among the SSA clubs. On the pitch they're ${ord(tp)}.`])); }
      else if (tp >= sr + 2) { tags.push(["dn", "Underachieving"]); out.push(pick(r.team + "u", [`That's a poor return for a squad rated the ${ord(sr)}-best of SSA's clubs in this league (${squad[r.team].toFixed(1)}).`, `The squad (${squad[r.team].toFixed(1)}) should be doing far better than this.`])); }
      else if (sr === 0) out.push(`The strongest XI in the league on paper (${squad[r.team].toFixed(1)}), and it shows.`);
    }
    // how they play
    if (a === 0) { tags.push(["hot", "Best attack"]); out.push(`Nobody scores more: ${x.gf.toFixed(2)} a game.`); }
    else if (a >= n - 2) out.push(`Goals are the problem, only ${r.GF} in ${r.P}.`);
    if (d === 0) { tags.push(["cool", "Meanest defence"]); out.push(`The tightest defence in the league, conceding ${x.ga.toFixed(2)} a game.`); }
    else if (d >= n - 2) { tags.push(["dn", "Leaky"]); out.push(`The back line leaks: ${r.GA} conceded is among the worst in the division.`); }
    if (r.D / r.P >= .33) { tags.push(["warm", "Draw specialists"]); out.push(`${r.D} draws already. Too many games they couldn't kill off.`); }
    const expPts = r.P * (1.36 + r.GD / r.P * .9);
    if (r.PTS - expPts >= 6) out.push(`Winning the tight ones: their goal difference (${r.GD > 0 ? "+" : ""}${r.GD}) says they've got more points than they've earned.`);
    else if (expPts - r.PTS >= 6) out.push(`A bit unlucky: a goal difference of ${r.GD > 0 ? "+" : ""}${r.GD} usually brings more than ${r.PTS} points.`);
    // the people
    if (top && top.goals >= 6) { const share = r.GF ? top.goals / r.GF : 0; out.push(share >= .35 ? `It all runs through ${pLink(top.name)}: ${top.goals} of their ${r.GF} goals.` : `${pLink(top.name)} leads the scoring with ${top.goals}.`); if (share >= .35) tags.push(["hot", "One-man show"]); }
    if (ast && ast.assists >= 6 && (!top || ast.name !== top.name)) out.push(`${pLink(ast.name)} is the creator-in-chief with ${ast.assists} assists.`);
    if (mg && mg.ovr) out.push(mg.ovr >= 90 ? `${esc(mg.name)} (${mg.ovr}) is one of the best managers in SSA and it's a big part of the story.` : mg.ovr <= 76 ? `${esc(mg.name)} (${mg.ovr}) is still finding his feet on the touchline.` : "");
    if (c.shell) out.push("Nobody in SSA runs them yet, so they're getting by on a squad of unknowns.");
    else if (r.fill) out.push("No sheet results yet, so their record is an estimate that keeps pace with the season.");
    return {r, i, tags: tags.slice(0, 2), lines: out.filter(Boolean).slice(0, 4)};
  });
}

// the in-depth story for one club, in a pop-up: verdict, expectations, form, injuries, key men, manager, last season, where they'll finish
function lgTeamDeep(l, team) {
  const T = lgRows(l), S = seasonSim(l), i = T.findIndex(r => r.team === team); if (i < 0) return;
  const r = T[i], x = (S.teams || {})[team] || {}, c = clubByName[norm(team)] || {}, story = lgStories(l, T, S)[i], ord = k => k + 1 + (["st", "nd", "rd"][k] || "th");
  const now = Date.now() / 1000, sq = D.players.filter(p => norm(p.club) === norm(team) && !p.retired && !p.npc), avgO = sq.length ? sq.reduce((a, p) => a + p.ovr, 0) / sq.length : 0;
  // form: last five results in any competition, and how the squad has been rated lately
  const games = (D.matches || []).filter(m => norm(m.home) === norm(team) || norm(m.away) === norm(team)).slice(-5).reverse().map(m => { const h = norm(m.home) === norm(team), us = h ? m.score.home : m.score.away, them = h ? m.score.away : m.score.home;
    return {m, res: us > them ? "W" : us < them ? "L" : "D", us, them, opp: h ? m.away : m.home, h}; });
  const fr = sq.map(p => ({p, f: (p.form || []).slice(-5).map(q => q.r).filter(Boolean)})).filter(q => q.f.length >= 2).map(q => ({...q, avg: q.f.reduce((a, b) => a + b, 0) / q.f.length}));
  const hot = fr.filter(q => q.avg >= 7.3).sort((a, b) => b.avg - a.avg).slice(0, 4), cold = fr.filter(q => q.avg < 6.3).sort((a, b) => a.avg - b.avg).slice(0, 3);
  const teamForm = fr.length ? fr.reduce((a, q) => a + q.avg, 0) / fr.length : null;
  // injuries: who's out now, and what the treatment room has cost them this season
  const out = sq.filter(p => p.hp && (p.hp.inj || (p.hp.s && p.hp.s !== "fit"))), year = now - 300 * 86400;
  const hist = sq.flatMap(p => ((p.hp || {}).hist || []).filter(h => h.since >= year).map(h => ({p, h, days: Math.max(0, (Math.min(h.until, now) - h.since) / 86400)}))).filter(z => z.days >= 1);
  const lost = Math.round(hist.reduce((a, z) => a + z.days, 0)), keyHit = hist.filter(z => z.p.ovr >= avgO + 3 && z.days >= 14).sort((a, b) => b.days - a.days);
  // expectations
  const expPts = Math.round(r.P * (1.36 + r.GD / r.P * .9)), diff = r.PTS - expPts;
  const st = lgStats(l).filter(q => norm(q.club) === norm(team)), tg = st.slice().sort((a, b) => b.goals - a.goals)[0], ta = st.slice().sort((a, b) => b.assists - a.assists)[0], tr = st.filter(q => q.apps >= 8).sort((a, b) => b.rating - a.rating)[0];
  const mg = managersAll().find(m => m.club && norm(m.club) === norm(team));
  const prevS = Object.keys(D.tables_archive || {}).slice(-1)[0], prevT = prevS && (D.tables_archive[prevS] || {})[l], pi = prevT ? prevT.findIndex(q => norm(q.team) === norm(team)) : -1;
  const sec = (h, body) => body ? `<section class="lgm-s"><h4>${h}</h4>${body}</section>` : "";
  const verdict = (() => { const bits = [];
    if (diff >= 5) bits.push(`They're <b>overperforming</b>: a goal difference of ${r.GD > 0 ? "+" : ""}${r.GD} would normally be worth about ${expPts} points, and they have ${r.PTS}. Late winners and narrow wins are carrying them, and that's hard to keep up.`);
    else if (diff <= -5) bits.push(`They're <b>underperforming</b> their numbers: a ${r.GD > 0 ? "+" : ""}${r.GD} goal difference usually brings around ${expPts} points, not ${r.PTS}. Dropped leads and late goals conceded have cost them.`);
    else bits.push(`Their points (${r.PTS}) match their goal difference almost exactly. What you see is what they are.`);
    if (teamForm != null) bits.push(teamForm >= 7.1 ? `The squad is <b>in form</b>, averaging ${teamForm.toFixed(2)} over their last games.` : teamForm < 6.5 ? `Form is a worry: the squad has averaged just ${teamForm.toFixed(2)} lately.` : `Form is steady, around ${teamForm.toFixed(2)} a game.`);
    if (keyHit.length) bits.push(`Injuries have bitten: ${keyHit.slice(0, 2).map(z => `${pLink(z.p.name)} missed about ${Math.round(z.days)} days with a ${esc(z.h.name.toLowerCase())}`).join(", ")}.`);
    if (out.length) bits.push(`Right now they're without ${out.slice(0, 3).map(p => pLink(p.name)).join(", ")}${out.length > 3 ? ` and ${out.length - 3} more` : ""}.`);
    if (pi >= 0) bits.push(pi > i ? `That's a big step up from ${ord(pi)} last season.` : pi < i ? `Last season they finished ${ord(pi)}, so this is a step back.` : `Exactly where they finished last season.`);
    return bits.join(" "); })();
  const box = document.createElement("div"); box.className = "lgm-wrap"; box.innerHTML = `<div class="lgm" role="dialog" aria-modal="true" aria-label="${esc(team)}" style="--tc:${clubColor(team)}">
    <button class="lgm-x" type="button" aria-label="Close">✕</button>
    <header class="lgm-h">${crest(team)}<div><small>${esc(l)} · ${ord(i)}</small><h3>${esc(team)}</h3><div class="lgm-chips"><span><b>${r.PTS}</b> pts</span><span><b>${r.W}-${r.D}-${r.L}</b> W-D-L</span><span><b>${r.GD > 0 ? "+" : ""}${r.GD}</b> GD</span>${x.exp ? `<span><b>${Math.round(x.exp)}</b> projected</span>` : ""}${x.title != null ? `<span class="t"><b>${lpct(x.title)}</b> title</span><span class="f"><b>${lpct(x.top4)}</b> top 4</span>` : ""}</div></div></header>
    <div class="lgm-b">
      ${story.tags.length ? `<div class="lgs-tags">${story.tags.map(([k, t]) => `<span class="lg-st ${k === "up" ? "cool" : k === "dn" ? "hot" : k}">${t}</span>`).join("")}</div>` : ""}
      ${sec("The verdict", `<p>${story.lines.join(" ")}</p><p>${verdict}</p>`)}
      <div class="lgm-2">
        ${sec("Over or under?", `<div class="lgm-exp"><div><small>Actual</small><b>${r.PTS}</b></div><div><small>Goal difference says</small><b>${expPts}</b></div><div class="${diff > 0 ? "up" : diff < 0 ? "dn" : ""}"><small>Difference</small><b>${diff > 0 ? "+" : ""}${diff}</b></div></div>
          <p class="hint">${esc(team)} score ${(r.GF / r.P).toFixed(2)} and concede ${(r.GA / r.P).toFixed(2)} a game.${c.shell ? " Nobody runs them in SSA yet, so this record is an estimate." : ""}</p>`)}
        ${sec("Form", `${games.length ? `<div class="lgm-form">${games.map(g => `<a href="#/sim/${encodeURIComponent(g.m.id)}" class="${g.res}" title="${esc(g.m.comp || "")}"><b>${g.res}</b><small>${g.us}-${g.them} ${g.h ? "vs" : "at"} ${esc(g.opp)}</small></a>`).join("")}</div>` : `<p class="hint">No played matches on record.</p>`}
          ${hot.length ? `<p class="lgm-l"><span class="up">On fire</span> ${hot.map(q => `${pLink(q.p.name)} <small>${q.avg.toFixed(1)}</small>`).join(", ")}</p>` : ""}${cold.length ? `<p class="lgm-l"><span class="dn">Struggling</span> ${cold.map(q => `${pLink(q.p.name)} <small>${q.avg.toFixed(1)}</small>`).join(", ")}</p>` : ""}`)}
        ${sec("Injuries", `${out.length ? `<p class="lgm-l"><span class="dn">Out now</span> ${out.map(p => `${pLink(p.name)} <small>${esc((p.hp.inj || {}).name || p.hp.l || "injured")}</small>`).join(", ")}</p>` : `<p class="lgm-l"><span class="up">Fully fit</span> Nobody's in the treatment room.</p>`}
          <p class="hint">${hist.length ? `${hist.length} injur${hist.length === 1 ? "y" : "ies"} this season, about ${lost} days lost in total.${keyHit.length ? ` The big ones: ${keyHit.slice(0, 3).map(z => `${esc(z.p.name)} (${esc(z.h.name)}, ${Math.round(z.days)} days)`).join(", ")}.` : ""}` : "A clean bill of health all season."}</p>`)}
        ${sec("Key men", st.length ? `<div class="lgm-key">${[tg && tg.goals ? ["Top scorer", tg, `${tg.goals} goals`] : null, ta && ta.assists ? ["Creator", ta, `${ta.assists} assists`] : null, tr ? ["Best rated", tr, tr.rating.toFixed(2)] : null].filter(Boolean).map(([h, q, v]) => `<div><small>${h}</small><b>${pLink(q.name)}</b><em>${v}</em></div>`).join("")}</div>` : "")}
        ${sec("The dugout", mg ? `<p><a href="#/manager/${encodeURIComponent(mg.id)}"><b>${esc(mg.name)}</b></a>${mg.ovr ? ` · rated ${mg.ovr}${mg.tier ? `, tier ${esc(mg.tier)}` : ""}` : ""}. ${mg.ovr >= 90 ? "One of the best in SSA: his side gets more out of every game." : mg.ovr >= 84 ? "A proven manager who keeps them organised." : mg.ovr ? "Still building his reputation." : ""}</p>` : `<p class="hint">No manager on record.</p>`)}
      </div>
      ${x.pos ? sec("Where they'll finish", `<div class="lgm-pos">${x.pos.map((v, k) => `<span title="${ord(k)}: ${lpct(v)}"><i style="height:${Math.max(2, v)}%"></i><small>${k + 1}</small></span>`).join("")}</div><p class="hint">Most likely ${ord(x.pos.indexOf(Math.max(...x.pos)))} (${lpct(Math.max(...x.pos))}). Likely final points: ${Math.round(x.lo)} to ${Math.round(x.hi)}.</p>`) : ""}
      <p class="lgm-f"><a class="btn" href="#/club/${encodeURIComponent(c.id || "")}">Club page</a></p>
    </div></div>`;
  document.body.appendChild(box); document.body.style.overflow = "hidden";
  const close = () => { box.remove(); document.body.style.overflow = ""; removeEventListener("keydown", esc_); }, esc_ = e => { if (e.key === "Escape") close(); };
  box.onclick = e => { if (e.target === box || e.target.closest(".lgm-x") || e.target.closest("a")) close(); }; addEventListener("keydown", esc_); box.querySelector(".lgm-x").focus();
}
document.addEventListener("click", e => { const t = e.target.closest("[data-lgteam]"); if (!t) return; e.preventDefault(); lgTeamDeep(t.dataset.lg, t.dataset.lgteam); });

// the table before the latest round of games, kept by the site build (changes.json)
function lgPrev(l) {
  if (!CHG) { if (!lgPrev.loading) { lgPrev.loading = true; fetch("changes.json?x=" + (D.built || ""), {cache: "no-cache"}).then(r => r.json()).then(j => { CHG = j; if (/^#\/leagues/.test(location.hash)) route(); }).catch(() => { CHG = {events: [], since: 0}; }); } return null; }
  const v = (CHG.tables || {})[l]; if (!v || !v.prev || !v.cur) return null;
  const rows = Object.entries(v.prev.rows).sort((a, b) => a[1][0] - b[1][0]).map(([team, x]) => ({team, P: x[2], PTS: x[1], GD: x[3], W: x[4], D: x[5], L: x[6], GF: x[7], GA: x[8]}));
  return {gw: v.prev.gw, t: v.prev.t, rows, pos: Object.fromEntries(Object.entries(v.prev.rows).map(([t, x]) => [t, x[0]])), pts: Object.fromEntries(Object.entries(v.prev.rows).map(([t, x]) => [t, x[1]])), P: Object.fromEntries(Object.entries(v.prev.rows).map(([t, x]) => [t, x[2]]))};
}
function lgMoves(l, T, S) {
  const pv = lgPrev(l); if (!pv) return {pv: null, html: ""};
  const keep = D.tables[l]; D.tables[l] = pv.rows; let S0; try { S0 = seasonSim(l); } finally { D.tables[l] = keep; }
  const R = T.map((r, i) => { const was = pv.pos[r.team]; return {team: r.team, now: i + 1, was, d: was ? was - (i + 1) : 0, gain: r.PTS - (pv.pts[r.team] ?? r.PTS), games: r.P - (pv.P[r.team] ?? r.P), o0: (S0.teams[r.team] || {}).title || 0, o1: S.clinched ? (i ? 0 : 100) : (S.teams[r.team] || {}).title || 0, f0: (S0.teams[r.team] || {}).top4 || 0, f1: (S.teams[r.team] || {}).top4 || 0}; }).filter(x => x.was);
  const up = R.filter(x => x.d > 0).sort((a, b) => b.d - a.d || b.gain - a.gain).slice(0, 3), dn = R.filter(x => x.d < 0).sort((a, b) => a.d - b.d || a.gain - b.gain).slice(0, 3);
  const form = R.slice().sort((a, b) => b.gain - a.gain).slice(0, 3), odds = R.map(x => ({...x, od: x.o1 - x.o0})).filter(x => Math.abs(x.od) >= 1).sort((a, b) => Math.abs(b.od) - Math.abs(a.od)).slice(0, 4);
  const lead0 = pv.rows[0] && pv.rows[0].team, lead1 = T[0] && T[0].team;
  const row = (x, extra) => `<li>${crest(x.team)}<span class="mv-t"><b>${cLink(x.team)}</b><small>${extra}</small></span></li>`;
  const ord = n => n + (["st", "nd", "rd"][((n + 90) % 100 - 10) % 10 - 1] || "th");
  const html = `<section class="card mv"><header><h3>Since gameweek ${pv.gw}</h3><small>${T[0] ? Math.max(...T.map(r => r.P)) - pv.gw : 0} gameweek${Math.max(...T.map(r => r.P)) - pv.gw === 1 ? "" : "s"} played since then</small></header>
    ${lead0 && lead0 !== lead1 ? `<p class="mv-lead">👑 ${crest(lead1)} <b>${esc(lead1)}</b> took top spot from ${crest(lead0)} ${esc(lead0)}.</p>` : lead1 ? `<p class="mv-lead">👑 ${crest(lead1)} <b>${esc(lead1)}</b> stayed top${T[1] ? `, now ${T[0].PTS - T[1].PTS} clear (was ${pv.rows[0].PTS - (pv.rows[1] || {PTS: 0}).PTS})` : ""}.</p>` : ""}
    <div class="mv-grid"><div><h4>📈 Climbed</h4><ul>${up.map(x => row(x, `${ord(x.was)} → <b>${ord(x.now)}</b> <span class="up">▲${x.d}</span> · +${x.gain} pts in ${x.games}`)).join("") || `<li class="mute">Nobody moved up.</li>`}</ul></div>
      <div><h4>📉 Dropped</h4><ul>${dn.map(x => row(x, `${ord(x.was)} → <b>${ord(x.now)}</b> <span class="down">▼${-x.d}</span> · +${x.gain} pts in ${x.games}`)).join("") || `<li class="mute">Nobody dropped.</li>`}</ul></div>
      <div><h4>🔥 Best run</h4><ul>${form.map(x => row(x, `<b>+${x.gain} pts</b> from ${x.games} game${x.games === 1 ? "" : "s"}${x.games ? ` · ${(x.gain / x.games).toFixed(1)} a game` : ""}`)).join("")}</ul></div>
      <div><h4>🎲 Title odds moved</h4><ul>${odds.map(x => row(x, `${lpct(x.o0)} → <b>${lpct(x.o1)}</b> <span class="${x.od > 0 ? "up" : "down"}">${x.od > 0 ? "▲" : "▼"}${Math.abs(Math.round(x.od))}</span>`)).join("") || `<li class="mute">The title odds barely moved.</li>`}</ul></div></div></section>`;
  return {pv, html};
}
function lgPage(l) {
  const T = lgRows(l), S = seasonSim(l), arch = Object.keys(D.tables_archive || {}), st = lgStats(l), [stt, sc] = lgStatus(l, S);
  if (!T.length) return `${lgChips(l)}<div class="empty">No table for ${esc(l)} yet.</div>`;
  const top = T[0], n = T.length, g = T.reduce((a, r) => a + (r.GF || 0), 0), p = T.reduce((a, r) => a + (r.P || 0), 0);
  const maxP = Math.max(...T.map(r => (S.teams[r.team] || {}).hi || r.PTS), 1) + 2, minP = Math.max(0, Math.min(...T.map(r => r.PTS)) - 3);
  const ld = (title, key, fmt = v => v, min = 0) => `<div class="lgb"><h4>${title}</h4>${st.filter(r => r[key] && r.apps >= min).sort((a, b) => b[key] - a[key] || a.apps - b.apps).slice(0, 5).map((r, i) => `<a class="lgb-r" href="#/player/${encodeURIComponent((findP(r.name) || {}).id || r.name)}"><span class="lgb-n">${i + 1}</span>${crest(r.club)}<span class="lgb-t"><b>${esc(r.name)}</b><small>${esc(r.club)}</small></span><em>${fmt(r[key])}</em></a>`).join("") || `<p class="hint">Nothing yet.</p>`}</div>`;
  const zone = i => (i === 0 ? "z-1 " : "") + (euroZone(l, i) ? "z-" + euroZone(l, i) : "");
  const MV = lgMoves(l, T, S), mvCell = (team, i) => { if (!MV.pv) return ""; const w = MV.pv.pos[team]; if (!w) return `<td class="n mvc mute">new</td>`; const d = w - (i + 1); return `<td class="n mvc" title="Was ${w} after gameweek ${MV.pv.gw}">${d > 0 ? `<span class="up">▲${d}</span>` : d < 0 ? `<span class="down">▼${-d}</span>` : `<span class="mute">–</span>`}</td>`; };
  return `${lgChips(l)}
  <section class="lgp-head" style="--tc:${clubColor(top.team)}"><div class="lgp-t"><span class="lgp-flag">${lgFlag(l)}</span><div><small>${esc((LEAGUE_INFO[l] || [""])[0])} · Season ${esc(D.season)}</small><h1>${esc(l)}</h1></div><span class="lg-st ${sc}">${stt}</span></div>
    <div class="lgp-prog"><span>Gameweek <b>${S.gw}</b> of ${S.tot}</span><div><i style="width:${S.tot ? S.gw / S.tot * 100 : 0}%"></i></div><span>${Math.max(0, S.tot - S.gw)} to go</span></div>
    <div class="lgp-sum">
      <div class="lgp-k lead">${crest(top.team)}<span><small>Leader</small><b>${esc(top.team)}</b><em>${top.PTS} pts · ${S.clinched ? "Champions" : lpct((S.teams[top.team] || {}).title || 0) + " to win it"}</em></span></div>
      <div class="lgp-k"><small>Gap to 2nd</small><b>${T[1] ? top.PTS - T[1].PTS : 0}</b><em>points</em></div>
      <div class="lgp-k"><small>Goals per game</small><b>${p ? (g / p * 2).toFixed(2) : "–"}</b><em>in ${p / 2 | 0} games</em></div>
      <div class="lgp-k"><small>Top scorer</small>${(() => { const x = st.filter(r => r.goals).sort((a, b) => b.goals - a.goals)[0]; return x ? `<b>${x.goals}</b><em>${pLink(x.name)}</em>` : "<b>–</b>"; })()}</div></div></section>
  ${MV.html}
  <div class="card lgp-table"><div class="scroll"><table class="tbl lgt"><thead><tr><th class="pos">#</th>${MV.pv ? `<th class="n mvc" title="Places moved since gameweek ${MV.pv.gw}">±</th>` : ""}<th>Club</th><th class="n">P</th><th class="n">W</th><th class="n">D</th><th class="n">L</th><th class="n">GF</th><th class="n">GA</th><th class="n">GD</th><th class="n">Pts</th><th class="n" title="Average final points in the simulations">Proj.</th><th class="n">Title</th><th class="n" title="Chance of a Champions League place">UCL</th></tr></thead><tbody>
    ${(D.tables[l] || []).map((r, i) => { const x = S.teams[r.team] || {}; if (!r.P && S.gw) return `<tr class="lgt-new"><td class="pos"><span>–</span></td>${MV.pv ? "<td></td>" : ""}<td class="clubcell"><span class="cc-in">${crest(r.team)}<span class="cc-name">${cLink(r.team)}</span></span></td><td class="n mute" colspan="11">No league games on record yet</td></tr>`; return `<tr class="${zone(i)}${SET.club && norm(r.team) === norm(SET.club) ? " fav" : ""}"><td class="pos"><span>${i + 1}</span></td>${mvCell(r.team, i)}<td class="clubcell"><span class="cc-in">${crest(r.team)}<span class="cc-name">${cLink(r.team)}</span><button type="button" class="lgt-i" data-lg="${esc(l)}" data-lgteam="${esc(r.team)}" title="The story of their season" aria-label="The story of ${esc(r.team)}'s season">ⓘ</button>${(clubByName[norm(r.team)] || {}).shell ? `<small class="lgt-shell" title="A real ${esc(l)} club nobody runs in SSA yet">${isStaff(me()) ? `<a href="#/addclub/${encodeURIComponent(clubByName[norm(r.team)].id)}">+ add to SSA</a>` : "not in SSA yet"}</small>` : ""}</span></td>
      <td class="n">${r.P}</td><td class="n">${r.W}</td><td class="n">${r.D}</td><td class="n">${r.L}</td><td class="n">${r.GF}</td><td class="n">${r.GA}</td><td class="n gd ${r.GD > 0 ? "up" : r.GD < 0 ? "dn" : ""}">${r.GD > 0 ? "+" : ""}${r.GD}</td><td class="n pts">${r.PTS}</td>
      <td class="n mute">${x.exp ? Math.round(x.exp) : "–"}</td><td class="n"><span class="odd t${(x.title || 0) >= 50 ? " hi" : ""}" style="--v:${Math.round(x.title || 0)}">${x.live === false ? "Out" : lpct(x.title || 0)}</span></td><td class="n"><span class="odd f${(x.top4 || 0) >= 50 ? " hi" : ""}" style="--v:${Math.round(x.top4 || 0)}">${lpct(x.top4 || 0)}</span></td></tr>`; }).join("")}</tbody></table></div>
    <p class="lgt-key"><span><i class="k1"></i>Leader</span><span><i class="k2"></i>Champions League</span><span><i class="k3"></i>Europa League</span><span><i class="k4"></i>Conference League</span><span class="mute">Proj. = average final points over 5,000 simulated finishes</span></p></div>
  ${S.done ? "" : `<div class="grid g2 lgp-two">
    <div class="card"><h3>Where they'll finish</h3><p class="hint" style="margin:0 0 10px">Chance of finishing in each place. Darker means more likely.</p><div class="scroll"><table class="lgh" style="--n:${T.length}"><thead><tr><th></th>${T.map((_, i) => `<th>${i + 1}</th>`).join("")}</tr></thead><tbody>
      ${T.map(r => { const x = S.teams[r.team] || {pos: []}; return `<tr><th><button type="button" class="lgh-n" data-lg="${esc(l)}" data-lgteam="${esc(r.team)}">${crest(r.team)}<span>${esc(r.team)}</span></button></th>${T.map((_, i) => { const v = x.pos[i] || 0; return `<td style="--a:${Math.min(1, v / 70)}" title="${esc(r.team)}: ${lpct(v)} to finish ${i + 1}">${v >= 1 ? Math.round(v) : ""}</td>`; }).join("")}</tr>`; }).join("")}</tbody></table></div></div>
    <div class="card"><h3>Points by the end</h3><p class="hint" style="margin:0 0 10px">The bar runs from a bad run-in to a great one (the middle 80% of simulations). The dot is the average, the line is where they are now. Click a club for the story of their season.</p>
      <div class="lgpp"><div class="lgpp-r lgpp-ax"><span></span><span class="lgpp-b">${(() => { const lo = Math.floor(minP / 5) * 5, out = []; for (let v = lo; v <= maxP; v += 5) out.push(`<i style="left:${(v - minP) / Math.max(1, maxP - minP) * 100}%">${v}</i>`); return out.join(""); })()}</span><em>pts</em></div>${T.map(r => { const x = S.teams[r.team] || {}, X = v => (v - minP) / Math.max(1, maxP - minP) * 100;
        return `<div class="lgpp-r"><button type="button" class="lgpp-n" data-lg="${esc(l)}" data-lgteam="${esc(r.team)}" title="Why ${esc(r.team)} are where they are">${crest(r.team)}<b>${esc(r.team)}</b><i>ⓘ</i></button><span class="lgpp-b"><i class="now" style="left:${X(r.PTS)}%"></i><i class="rng" style="left:${X(x.lo || r.PTS)}%;width:${X(x.hi || r.PTS) - X(x.lo || r.PTS)}%;background:${clubColor(r.team)}"></i><i class="dot" style="left:${X(x.exp || r.PTS)}%"></i></span><em>${Math.round(x.lo || r.PTS)}–${Math.round(x.hi || r.PTS)}</em></div>`; }).join("")}</div></div></div>`}
  <h2 class="sec">${esc(l)} leaders</h2>
  <div class="lg-boards">${ld("Goals", "goals")}${ld("Assists", "assists")}${ld("Average rating", "rating", v => v.toFixed(2), 10)}${ld("Clean sheets", "cs")}</div>
  ${arch.filter(s => D.tables_archive[s][l]).length ? `<h2 class="sec">Past seasons</h2>${arch.filter(s => D.tables_archive[s][l]).reverse().map(s => `<details class="card lg-past"><summary><b>${esc(s)}</b> · Champions: ${crest(D.tables_archive[s][l][0].team)} ${esc(D.tables_archive[s][l][0].team)}</summary>${leagueTable(D.tables_archive[s][l])}</details>`).join("")}` : ""}`;
}

const CLUBS_V = {q: "", sort: "table"};
V.clubs = () => {
  const by = {}, shells = {};
  for (const c of D.clubs) { if (c.shell) (shells[c.league || ""] ||= []).push(c); else if (ACTIVE(c) || c.league) (by[c.league || "Not in a league yet"] ||= []).push(c); }
  const order = [...LEAGUES, ...Object.keys(by).filter(k => !LEAGUES.includes(k))], n = Object.values(by).reduce((a, x) => a + x.length, 0), ns = Object.values(shells).reduce((a, x) => a + x.length, 0);
  const u = me(), q = norm(CLUBS_V.q);
  const card = (c, l) => { const sq = D.players.filter(p => norm(p.club) === norm(c.name) && !p.retired && !p.npc), R = D.tables[l] || [], i = R.findIndex(r => norm(r.team) === norm(c.name)), r = R[i];
    const mgr = (c.manager || "").replace(/\s*\(.*\)\s*$/, ""), tier = ((c.manager || "").match(/\((?:tier\s*)?([IV]+)\)/i) || [])[1], mine = u && c.m === u.id, owner = c.m && (D.users || {})[c.m];
    return `<a class="clc${mine ? " mine" : ""}" href="#/club/${encodeURIComponent(c.id)}" style="--tc:${clubColor(c.name)}"><span class="clc-crest">${crest(c.name)}</span>
      <span class="clc-t"><b>${esc(c.name)}</b><small>${mgr ? `🧑‍💼 ${esc(mgr)}${tier ? ` <em>${esc(tier)}</em>` : ""}` : "No manager"}</small><small class="clc-m">${sq.length} player${sq.length === 1 ? "" : "s"}${owner ? ` · run by ${esc(owner.name || "")}` : c.m ? "" : " · claimable"}</small></span>
      ${r ? `<span class="clc-pos${i === 0 ? " top" : i < 4 ? " ucl" : ""}">${i + 1}<small>${["st", "nd", "rd"][i] || "th"}</small></span>` : ""}${mine ? `<span class="clc-you">Yours</span>` : ""}</a>`; };
  const order2 = (l, L) => CLUBS_V.sort === "az" ? L.sort((a, b) => a.name.localeCompare(b.name)) : L.sort((a, b) => { const R = D.tables[l] || [], ia = R.findIndex(r => norm(r.team) === norm(a.name)), ib = R.findIndex(r => norm(r.team) === norm(b.name)); return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib) || a.name.localeCompare(b.name); });
  return `<section class="lg-hero clubs-hero"><div class="lg-hero-t"><small>Season ${esc(D.season)}</small><h1>Clubs</h1><p>${n} clubs run in SSA across ${order.filter(l => by[l]).length} leagues${ns ? `, plus ${ns} real-league clubs waiting for someone to take them on` : ""}.</p></div>
    <div class="clubs-ctl"><input id="cl-q" type="search" placeholder="Find a club…" value="${esc(CLUBS_V.q)}" aria-label="Find a club"><div class="chips">${[["table", "By table"], ["az", "A to Z"]].map(([k, l]) => `<a href="#" data-cls="${k}" class="${CLUBS_V.sort === k ? "on" : ""}">${l}</a>`).join("")}</div>${can(u, "add_clubs") ? `<a class="btn" href="#/addclub">+ Add a club</a>` : ""}</div></section>
  ${true ? `<nav class="lg-nav">${order.filter(l => by[l]).map(l => `<a href="#cl-${slug(l)}" data-jump="cl-${slug(l)}">${LEAGUES.includes(l) ? lgFlag(l) : ""}${esc(l)}</a>`).join("")}</nav>` : ""}
  ${order.filter(l => by[l]).map(l => { const L = order2(l, by[l].filter(c => !q || norm(c.name).includes(q) || norm(c.manager || "").includes(q))), S = (shells[l] || []).filter(c => !q || norm(c.name).includes(q)); if (!L.length && !S.length) return "";
    return `<section class="clg" id="cl-${slug(l)}"><header class="clg-h">${LEAGUES.includes(l) ? `<span class="clg-logo">${lgFlag(l)}</span>` : ""}<h2>${esc(l)}</h2><small>${by[l].length} in SSA${(shells[l] || []).length ? ` · ${(shells[l] || []).length} not yet` : ""}</small>${LEAGUES.includes(l) ? `<a href="#/leagues/${slug(l)}">Table →</a>` : ""}</header>
      <div class="clg-grid">${L.map(c => card(c, l)).join("")}</div>
      ${S.length ? `<details class="clg-sh"${q ? " open" : ""}><summary>${S.length} real ${esc(l)} club${S.length === 1 ? "" : "s"} nobody runs yet</summary><div>${S.sort((a, b) => a.name.localeCompare(b.name)).map(c => can(u, "add_clubs") ? `<a href="#/addclub/${encodeURIComponent(c.id)}">${crest(c.name)}<span>${esc(c.name)}</span></a>` : `<span>${crest(c.name)}<span>${esc(c.name)}</span></span>`).join("")}</div></details>` : ""}</section>`; }).join("")}`;
};
function bindClubs() {
  const q = $("#cl-q"); if (q) q.oninput = () => { CLUBS_V.q = q.value; const pos = q.selectionStart, y = scrollY; route(); scrollTo(0, y); const q2 = $("#cl-q"); if (q2) { q2.focus(); q2.setSelectionRange(pos, pos); } };
  document.querySelectorAll("[data-cls]").forEach(a => a.onclick = e => { e.preventDefault(); CLUBS_V.sort = a.dataset.cls; const y = scrollY; route(); scrollTo(0, y); });
  document.querySelectorAll("[data-jump]").forEach(a => a.onclick = e => { e.preventDefault(); const t = document.getElementById(a.dataset.jump); if (t) t.scrollIntoView({behavior: "smooth", block: "start"}); });
}


// ---- detailed club page: form from every finished match on record (RP'd /match games and site sims), splits, leaders, fixtures
function clubMatches(name) {
  const out = [];
  for (const m of D.matches || []) {
    const home = norm(m.home) === norm(name), away = norm(m.away) === norm(name); if (!home && !away) continue;
    const gf = (m.score || {})[home ? "home" : "away"] ?? 0, ga = (m.score || {})[home ? "away" : "home"] ?? 0;
    out.push({m, home, them: home ? m.away : m.home, gf, ga, res: gf > ga ? "W" : gf < ga ? "L" : "D", comp: pfComp(m.comp), stage: (m.comp || "").slice(pfComp(m.comp).length).trim(), t: m.t, site: !!m.site});
  }
  return out.sort((a, b) => (b.t || 0) - (a.t || 0));
}
function clubExtra(c, squad) {
  const ms = clubMatches(c.name), last = ms.slice(0, 10), tbl = D.tables[c.league] || [], row = tbl.find(r => norm(r.team) === norm(c.name));
  const sorted = tbl.slice().sort((a, b) => b.PTS - a.PTS || b.GD - a.GD || b.GF - a.GF), pos = row ? sorted.indexOf(row) + 1 : 0;
  const pts = last.slice(0, 5).reduce((t, x) => t + (x.res === "W" ? 3 : x.res === "D" ? 1 : 0), 0);
  const val = squad.reduce((t, p) => t + (p.value || 0), 0), avgAge = squad.filter(p => p.age).length ? squad.reduce((t, p) => t + (p.age || 0), 0) / squad.filter(p => p.age).length : 0;
  const tile = (l, v, sub) => `<div class="pf-tile"><small>${l}</small><b>${v}</b>${sub ? `<span>${sub}</span>` : ""}</div>`;
  const split = f => { const L = ms.filter(f); return {P: L.length, W: L.filter(x => x.res === "W").length, D: L.filter(x => x.res === "D").length, L: L.filter(x => x.res === "L").length, GF: L.reduce((t, x) => t + x.gf, 0), GA: L.reduce((t, x) => t + x.ga, 0), CS: L.filter(x => x.ga === 0).length}; };
  const H = split(x => x.home), A = split(x => !x.home), T = split(() => true);
  const byComp = {}; ms.forEach(x => { const k = byComp[x.comp] ||= {P: 0, W: 0, D: 0, L: 0, GF: 0, GA: 0}; k.P++; k[x.res]++; k.GF += x.gf; k.GA += x.ga; });
  // leaders: league season stats + everything in simmed matches
  const season = Object.keys(D.stats || {}).slice(-1)[0], srows = (D.stats[season] || []).filter(r => norm(r.club) === norm(c.name));
  const sim = {}; ms.forEach(x => (x.m.rt || []).forEach(([n, side, r, g, a]) => { if ((side === "home") !== x.home || /^NPC/.test(n)) return; const p = sim[n] ||= {name: n, apps: 0, g: 0, a: 0, rs: 0, motm: 0}; p.apps++; p.g += g || 0; p.a += a || 0; p.rs += r || 0; if (x.m.motm === n) p.motm++; }));
  const SL = Object.values(sim), lead = (title, list, v) => `<div class="cup-stat"><h4>${title}</h4><ol>${list.map(x => `<li><span>${pLink(x.name)}</span><b>${v(x)}</b></li>`).join("") || "<li class=hint>None yet</li>"}</ol></div>`;
  const inj = squad.filter(p => p.hp && p.hp.s !== "fit"), fx = [];
  for (const [k, cp] of Object.entries((D.cups || {}).comps || {})) for (const f of cp.fixtures || []) if (!f.score && (norm(f.home) === norm(c.name) || norm(f.away) === norm(c.name))) fx.push({cup: cp.name, k, ...f});
  const chip = x => `<a class="form-chip res-${x.res}" href="${x.m.id && (x.m.plays || []).length ? `#/sim/${esc(x.m.id)}` : "#/results"}" title="${esc(`${x.home ? "" : "@ "}${x.them} ${x.gf}–${x.ga} · ${x.comp}${x.stage ? " " + x.stage : ""}`)}">${x.res}</a>`;
  const upcoming = fx.length ? `<div class="card"><h3>Coming up</h3>${fx.slice(0, 8).map(f => `<p><a href="#/cups/${esc(f.k)}">${esc(f.cup)}</a> · ${esc(f.stage.replace("League Phase MD", "Matchday "))}<br>${norm(f.home) === norm(c.name) ? "vs" : "@"} ${cLink(norm(f.home) === norm(c.name) ? f.away : f.home)}</p>`).join("")}</div>` : "";
  const injCard = inj.length ? `<div class="card"><h3>Unavailable or doubtful</h3>${inj.map(p => `<p>${pLink(p.name)} ${hpTag(p)}</p>`).join("")}</div>` : "";
  return {tiles: `<div class="pf-tiles">${pos ? tile("League", `${pos}${["st", "nd", "rd"][pos - 1] || "th"}`, `${row.PTS} pts · ${row.W}-${row.D}-${row.L} · GD ${row.GD > 0 ? "+" : ""}${row.GD}`) : tile("League", esc(c.league || "–"))}
    ${tile("Form (last 5)", last.length ? `${pts} pts` : "–", last.length ? last.slice(0, 5).map(x => x.res).join(" ") : "no games yet")}
    ${tile("All games on record", T.P, T.P ? `${T.W}-${T.D}-${T.L} · ${T.GF} scored, ${T.GA} conceded` : "")}${tile("Clean sheets", T.CS, T.P ? `${Math.round(T.CS / T.P * 100)}% of games` : "")}
    ${tile("Fitness", inj.length ? `${inj.length} unavailable` : "All fit", inj.slice(0, 3).map(p => p.name.split(" ").slice(-1)[0]).join(", "))}</div>`,
    form: `  <div class="card"><h3>Form <small class="mute">newest first · RP'd and simmed games</small></h3>
    ${last.length ? `<div class="form-row">${last.map(chip).join("")}</div>
    <div class="scroll"><table class="tbl pf-log"><tbody>${ms.slice(0, CLUBLOG).map(x => `<tr><td class="mute">${x.t ? new Date(x.t * 1000).toLocaleDateString("en-GB", {day: "numeric", month: "short"}) : ""}</td><td>${esc(x.comp)}${x.stage ? ` <small class="mute">${esc(x.stage)}</small>` : ""}</td><td>${x.home ? "vs" : "@"} ${cLink(x.them)}</td>
      <td class="n"><span class="res res-${x.res}">${x.res}</span> ${x.gf}–${x.ga}</td><td class="mute">${x.m.motm && !/^NPC/.test(x.m.motm) ? `⭐ ${esc(x.m.motm)}` : ""}</td><td class="mute">${x.site ? "sim" : "RP"}</td><td>${x.m.id && (x.m.plays || []).length ? `<a href="#/sim/${esc(x.m.id)}">▶</a>` : ""}</td></tr>`).join("")}</tbody></table></div>
    ${ms.length > CLUBLOG ? `<p><button class="opt" id="cl-more">Show all ${ms.length}</button></p>` : ""}` : `<p class="hint">No finished matches on record yet.</p>`}</div>`,
    splits: `  <div class="card"><h3>Home and away</h3><table class="tbl"><thead><tr><th></th><th class="n">P</th><th class="n">W</th><th class="n">D</th><th class="n">L</th><th class="n">GF</th><th class="n">GA</th><th class="n">CS</th></tr></thead><tbody>
      ${[["Home", H], ["Away", A], ["Total", T]].map(([l, x]) => `<tr><td><b>${l}</b></td><td class="n">${x.P}</td><td class="n">${x.W}</td><td class="n">${x.D}</td><td class="n">${x.L}</td><td class="n">${x.GF}</td><td class="n">${x.GA}</td><td class="n">${x.CS}</td></tr>`).join("")}</tbody></table>
      <h3 style="margin-top:16px">By competition</h3><table class="tbl"><thead><tr><th>Competition</th><th class="n">P</th><th class="n">W-D-L</th><th class="n">GF</th><th class="n">GA</th></tr></thead><tbody>
      ${row ? `<tr><td>${esc(c.league)} <small class="mute">table</small></td><td class="n">${row.P}</td><td class="n">${row.W}-${row.D}-${row.L}</td><td class="n">${row.GF}</td><td class="n">${row.GA}</td></tr>` : ""}
      ${Object.entries(byComp).sort((a, b) => b[1].P - a[1].P).map(([k, x]) => `<tr><td>${esc(k)}</td><td class="n">${x.P}</td><td class="n">${x.W}-${x.D}-${x.L}</td><td class="n">${x.GF}</td><td class="n">${x.GA}</td></tr>`).join("")}</tbody></table></div>`,
    leaders: `    <div class="card"><h3>Leaders</h3><div class="cl-leaders">
      ${lead(`League goals <small class="mute">${esc(season || "")}</small>`, srows.filter(r => r.goals).sort((a, b) => b.goals - a.goals).slice(0, 5), x => x.goals)}
      ${lead("League assists", srows.filter(r => r.assists).sort((a, b) => b.assists - a.assists).slice(0, 5), x => x.assists)}
      ${lead("Goals in simmed games", SL.filter(x => x.g).sort((a, b) => b.g - a.g).slice(0, 5), x => x.g)}
      ${lead("Best average rating <small class=mute>simmed, 2+ games</small>", SL.filter(x => x.apps >= 2).sort((a, b) => b.rs / b.apps - a.rs / a.apps).slice(0, 5), x => (x.rs / x.apps).toFixed(2))}
      ${lead("Player of the match", SL.filter(x => x.motm).sort((a, b) => b.motm - a.motm).slice(0, 5), x => x.motm)}</div></div>`,
    upcoming, injCard, chip, last, ms, pos, row, pts, val, avgAge, T, fx, inj};
}
let CLUBLOG = 10;
document.addEventListener("click", e => { if (e.target && e.target.id === "cl-more") { CLUBLOG = 999; route(); } });
let CTAB = "overview", CTAB_ID = "";
document.addEventListener("click", e => { const b = e.target.closest && e.target.closest("[data-ctab]"); if (b) { e.preventDefault(); CTAB = b.dataset.ctab; vt(() => { const y = window.scrollY; route(); window.scrollTo(0, y); }); } });
V.club = (id) => {
  const c = D.clubs.find(x => x.id === decodeURIComponent(id));
  if (!c) return `<div class="empty">Club not found.</div>`;
  if (CTAB_ID !== c.id) { CTAB_ID = c.id; CTAB = "overview"; }
  const squad = D.players.filter(p => norm(p.club) === norm(c.name) && !p.retired)
    .sort((a, b) => POS_ORDER.indexOf(a.pos) - POS_ORDER.indexOf(b.pos) || b.ovr - a.ovr);
  const avg = squad.length ? Math.round(squad.reduce((s, p) => s + (p.ovr || 0), 0) / squad.length) : 0;
  const troAll = D.cabinet.filter(e => norm(e.club) === norm(c.name));
  const tro = troAll.filter(e => e.kind === "team" || !e.kind).concat((D.timeline || []).filter(h => h.type === "award" && norm(h.who) === norm(c.name)).map(h => ({trophy: awName(h.text), season: h.season || "", club: c.name, kind: "team", note: awNote(h.text), players: [], count: 1}))).sort((a, b) => String(a.season).localeCompare(String(b.season)));
  const indAw = clubAwards(c, troAll);
  const tin = D.transfers.filter(t => norm(t.to) === norm(c.name)), tout = D.transfers.filter(t => norm(t.from) === norm(c.name));
  const X = clubExtra(c, squad), run = c.m && (D.users || {})[c.m];
  const xiCard = (() => { if (!(c.lineup && c.lineup.players)) return ""; const [xi, f] = currentXi(c, squad), shape = xi.map(x => x[0]), ps = xi.map(x => x[1] ? x[1][0] : null); return `<div class="card"><h3><span>Lineup</span><span class="mono">${esc(f || "")} · ${luRating(shape, ps).toFixed(1)}</span></h3>${pitchView(shape, ps, false)}</div>`; })();
  const tacs = Object.keys(c.tactics || {}).length ? `<div class="tacsum">${["mentality", "press", "tempo", "width", "style"].filter(k => c.tactics[k]).map(k => `<span class="tag blue">${TAC[k][0]}: ${esc(TAC[k][2].find(o => o[0] === c.tactics[k])?.[1] || c.tactics[k])}</span>`).join("")}${["captain", "penalties", "free_kicks", "corners"].filter(k => c.tactics[k]).map(k => `<span class="tag">${{captain: "Captain", penalties: "Penalties", free_kicks: "Free kicks", corners: "Corners"}[k]}: ${esc(c.tactics[k])}</span>`).join("")}</div>` : "";
  const ord = (n) => `${n}${["st", "nd", "rd"][n - 1] || "th"}`;
  const stars = squad.slice().sort((a, b) => b.ovr - a.ovr).slice(0, 3);
  const hero = `<section class="cv-hero" style="--clubc:${clubColor(c.name)}">
    <div class="cv-crest">${crest(c.name)}</div>
    <div class="cv-id">
      <p class="cv-kick">${c.league ? `<a href="#/tables">${esc(c.league)}</a>` : "No league"}${X.pos ? ` <span class="cv-pos">${ord(X.pos)}</span>` : ""}</p>
      <h1>${esc(c.name)}</h1>
      <p class="cv-run">${c.manager ? `Manager <b>${esc(c.manager.replace(/\s*\(.*\)\s*$/, ""))}</b>` : `<span class="mute">No manager</span>`}${run ? ` <span class="cv-by">${run.avatar ? `<img src="${esc(run.avatar)}" alt="">` : ""}run by ${esc(run.name)}</span>` : ""}</p>
      <div class="cv-acts">${canClub(c) ? `<a class="btn" href="#/manage/${encodeURIComponent(c.id)}">🧠 Manager view</a>` : ""}${canClubEdit(c) ? `<a class="btn ghostbtn" href="#/edit/club/${encodeURIComponent(c.id)}">✏️ Edit club</a>` : ""}<a class="btn ghostbtn" href="#/changes/club/${encodeURIComponent(c.id)}">📈 What changed</a>${claimBtn("club", c.id, c.name, c.m)}</div>
    </div>
    <div class="cv-nums">
      <div><small>Squad rating</small><b>${avg || "–"}</b><span>${squad.length} in the squad</span></div>
      <div><small>Squad value</small><b>${money(X.val)}</b><span>${c.budget ? `${money(c.budget)} to spend` : "no budget set"}</span></div>
      <div><small>Trophies</small><b>${cwSum(tro)}</b><span>${tro.length ? "on record" : "none yet"}</span></div>
    </div></section>`;
  const tabs = [["overview", "Overview"], ["squad", `Squad <small>${squad.length}</small>`], ["matches", "Matches"], ["transfers", "Transfers & contracts"], ["honours", `Honours${tro.length ? ` <small>${cwSum(tro)}</small>` : ""}`], ["club", "Club & kits"]];
  const bar = `<nav class="pp-tabs cv-tabs" role="tablist">${tabs.map(([k, l]) => `<button type="button" role="tab" data-ctab="${k}" class="${CTAB === k ? "cur" : ""}" aria-selected="${CTAB === k}">${l}</button>`).join("")}</nav>`;
  let body = "";
  if (CTAB === "overview") body = `${X.tiles}
    <div class="grid g2" style="margin-top:16px"><div class="cv-col">
      <div class="card"><h3><span>Form</span><a class="mono" href="#" data-ctab="matches">All matches</a></h3>${X.last.length ? `<div class="form-row">${X.last.map(X.chip).join("")}</div>` : `<p class="hint">No games on record yet.</p>`}
        ${X.ms.slice(0, 4).map(x => `<p class="cv-res"><span class="res res-${x.res}">${x.res}</span> <b>${x.gf}–${x.ga}</b> ${x.home ? "vs" : "@"} ${cLink(x.them)} <small class="mute">${esc(x.comp)}</small></p>`).join("")}</div>
      <div class="card"><h3>Best players</h3><div class="cv-stars">${stars.map(pcard).join("") || '<p class="hint">Nobody here yet.</p>'}</div></div>
      ${X.upcoming}${X.injCard}</div>
      <div class="cv-col">${xiCard || `<div class="card"><h3>Lineup</h3><p class="hint">No lineup set yet.${canClub(c) ? ` Set one in the <a href="#/manage/${encodeURIComponent(c.id)}">Manager view</a>.` : ""}</p></div>`}${tacs ? `<div class="card"><h3>Tactics</h3>${tacs}</div>` : ""}</div></div>`;
  else if (CTAB === "squad") {
    const bands = [["Goalkeepers", p => p.pos === "GK"], ["Defenders", p => /^(CB|RB|LB|RWB|LWB)$/.test(p.pos)], ["Midfielders", p => /^(CDM|CM|CAM|RM|LM)$/.test(p.pos)], ["Attackers", p => !/^(GK|CB|RB|LB|RWB|LWB|CDM|CM|CAM|RM|LM)$/.test(p.pos)]];
    const ins = D.players.filter(p => p.loan && typeof p.loan === "object" && norm(p.loan.from) === norm(c.name) && !p.retired);
    body = `<div class="grid g2 cv-squad"><div class="cv-col">${bands.map(([l, f]) => { const L = squad.filter(f); return L.length ? `<div class="card"><h3><span>${l}</span><span class="mono">${L.length}</span></h3>${playerTable(L, {cols: ["ovr", "name", "pos", "flag", "age", "value"]})}</div>` : ""; }).join("") || `<div class="card"><p class="hint">Nobody in the squad yet.</p></div>`}</div>
      <div class="cv-col">${xiCard}${ins.length ? `<div class="card"><h3><span>Out on loan</span><span class="mono">${ins.length}</span></h3>${ins.map(p => `<p>${pLink(p.name)} <small class="mute">${esc(p.pos || "")} · ${p.ovr}</small> at ${cLink(p.club)} <small class="mute">until ${esc(loanUntil(p.loan))}</small> ${loanRecallBtn(p)}</p>`).join("")}</div>` : ""}</div></div>`;
  } else if (CTAB === "matches") body = `${X.form}<div class="grid g2" style="margin-top:16px">${X.splits}${X.leaders}</div>${X.upcoming || X.injCard ? `<div class="grid g2" style="margin-top:16px">${X.upcoming || "<div></div>"}${X.injCard}</div>` : ""}`;
  else if (CTAB === "transfers") {
    const ct = squad.filter(p => ["up", "last"].includes(ctState(p))), spent = tin.reduce((t, x) => t + (x.fee || 0), 0), got = tout.reduce((t, x) => t + (x.fee || 0), 0);
    body = `<div class="pf-tiles"><div class="pf-tile"><small>Bought</small><b>${tin.length}</b><span>${money(spent)} spent</span></div><div class="pf-tile"><small>Sold</small><b>${tout.length}</b><span>${money(got)} received</span></div><div class="pf-tile"><small>Net spend</small><b>${money(Math.abs(spent - got))}</b><span>${spent >= got ? "spent overall" : "profit overall"}</span></div><div class="pf-tile"><small>Budget</small><b>${money(c.budget || 0)}</b><span>to spend now</span></div></div>
      <div class="grid g2" style="margin-top:16px"><div class="card"><h3>Moves</h3>${transferRows([...tin.map(t => ({...t, dir: "in"})), ...tout.map(t => ({...t, dir: "out"}))].sort((a, b) => b.t - a.t))}</div>
      <div class="card"><h3><span>Contracts running out</span><span class="mono">${ct.length}</span></h3>${ct.length ? ct.map(p => `<p>${pLink(p.name)} <small class="mute">${esc(p.pos || "")} · ${p.ovr}</small> ${ctTag(p)} <small class="mute">${esc(p.ct)}</small> ${ctRenewBtn(p)}</p>`).join("") : '<p class="hint">Everyone is signed beyond this season.</p>'}</div></div>
      ${(() => { const L = squad.filter(p => !p.loan || typeof p.loan !== "object").slice().sort((a, b) => (seasonN(a.ct) ?? 99) - (seasonN(b.ct) ?? 99) || b.ovr - a.ovr), mine = canClub(c);
        const by = {}; L.forEach(p => { const k = p.ct || "none"; (by[k] ||= []).push(p); });
        return `<div class="card cv-ct" style="margin-top:16px"><h3><span>Contracts</span><span class="mono">${L.length} signed</span></h3>
        <div class="cv-ctbar">${Object.entries(by).map(([k, a]) => `<span style="flex:${a.length}" class="${k === "none" ? "" : ctState(a[0])}" title="${k === "none" ? "No contract" : `Until ${esc(k)}`}: ${a.length}"><b>${k === "none" ? "–" : esc(k)}</b><small>${a.length}</small></span>`).join("")}</div>
        <div class="scroll"><table class="tbl"><thead><tr><th>Player</th><th>Pos</th><th class="n">OVR</th><th>Contract until</th><th class="n">Left</th><th class="n">Value</th><th>Status</th>${mine ? "<th></th>" : ""}</tr></thead><tbody>
        ${L.map(p => `<tr><td>${pLink(p.name)}</td><td>${esc(p.pos || "")}</td><td class="n">${p.ovr}</td><td>${p.ct ? esc(p.ct) : '<span class="mute">–</span>'} ${ctTag(p)}</td><td class="n">${p.ct ? (ctLeft(p) > 0 ? `${ctLeft(p)} season${ctLeft(p) === 1 ? "" : "s"}` : "ran out") : ""}</td><td class="n">${money(p.value)}</td><td>${p.for_sale ? `<span class="tag red">for sale${p.price ? ` · ${money(p.price)}` : ""}</span>` : ""}${lstTag(p)}</td>${mine ? `<td class="cv-act">${ctRenewBtn(p)}${listBtn(p)}</td>` : ""}</tr>`).join("")}</tbody></table></div></div>`; })()}`;
  } else if (CTAB === "honours") body = `<div class="card"><h3><span>Trophy cabinet</span>${tro.length ? `<span class="mono">${cwSum(tro)}</span>` : ""}</h3>${tro.length ? tro.map(trophyRow).join("") : '<div class="empty">No team trophies on record yet.</div>'}</div>${indAw.length ? `<details class="card hn-ind"><summary><span>Individual awards</span><span class="mono">${indAw.length}</span></summary><p class="hint">Won while at ${esc(c.name)}.</p>${indAw.map(a => `<div class="trophy"><span class="yr">${esc(a.season)}</span><span><b>${esc(a.name)}</b><small>${a.who ? pLink(a.who) : ""}${a.note ? (a.who ? " · " : "") + esc(a.note) : ""}</small></span></div>`).join("")}</details>` : ""}`;
  else body = `${c.about ? `<div class="card"><h3>About</h3><p class="about">${md(c.about)}</p></div>` : ""}${kitShowcase(c.name)}${tacs ? `<div class="card" style="margin-top:16px"><h3>Tactics</h3>${tacs}</div>` : ""}`;
  return `${hero}${bar}<div class="cv-body">${body}</div>`;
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
const cw = e => Math.max(1, +e.count || 1), cwSum = a => a.reduce((s, e) => s + cw(e), 0);
const trophyRow = e => `<div class="trophy"><span class="yr">${esc(e.season)}</span><span><b>${esc(e.trophy)}${cw(e) > 1 ? ` <span class="tro-x">×${cw(e)}</span>` : ""}</b><small>${e.kind === "team" || !e.kind ? cLink(e.club || e.nation) : (e.players || []).map(pLink).join(", ")}${e.manager ? " · manager " + esc(String(e.manager).replace(/\s*\(tier[^)]*\)\s*$/i, "")) : ""}${e.note ? " · " + esc(e.note) : ""}</small></span></div>`;
function transferRows(list) {
  if (!list.length) return '<div class="empty">No transfers on record.</div>';
  return `<div class="scroll"><table class="tbl"><tbody>${list.map(t => `<tr><td>${t.dir ? `<span class="tag ${t.dir === "in" ? "in" : "red"}">${t.dir === "in" ? "In" : "Out"}</span>` : ""}${pLink(t.player)}${t.loan ? ' <span class="tag">loan</span>' : ""}</td><td>${cLink(t.from)} to ${cLink(t.to)}${t.note ? `<br><small class="mute">${esc(t.note)}</small>` : ""}</td><td class="n fee">${t.fee ? money(t.fee) : "Free"}${t.years ? `<br><small class="mute">${t.years}-season deal</small>` : ""}</td><td class="n mute">${date(t.t)}</td></tr>`).join("")}</tbody></table></div>`;
}

const SET_DEF = {sound: "auto", vol: "medium", cBar: "", cAccent: "", cPage: "", cCard: "", design: "night", ldesign: "classic", bgdim: "medium", bgblur: "off", corners: "round", contrast: "normal", pitch: "classic", bars: "tiers", head: "full", stksize: "normal", zebra: "off", mine: "on", money: "short", start: "home", nat: "name", theme: "dark", accent: "blue", font: "sporty", size: "normal", bg: "plain", stk: "tiers", motion: "on", density: "comfortable", view: "album", resview: "ft", league: "", club: ""};
const LOOK_KEYS = ["bgdim", "bgblur", "theme", "accent", "font", "size", "bg", "stk", "motion", "density", "corners", "contrast", "pitch", "bars", "head", "stksize", "zebra", "mine"];
const SET = (() => { try { return Object.assign({}, SET_DEF, JSON.parse(localStorage.getItem("ssa-settings") || "{}")); } catch (e) { return {...SET_DEF}; } })();
/* v16 shell */
/* v17 designs */
const DZN = [["night", "Stadium night", "Dark navy and floodlight glow. One Menu button opens everything."], ["matchday", "Matchday", "Bright and airy, with the whole menu down the side like a sports app."], ["tv", "Broadcast", "TV graphics: sharp panels, big condensed capitals and a section strip."], ["legacy", "Legacy", "The site as it looked before the redesign."]];
if (SET.look !== 17) { const od = SET.design; if (!(SET.look >= 16) && SET.theme !== "light") SET.theme = "dark"; SET.ldesign = ["clean", "broadcast", "teletext"].includes(od) ? od : "classic"; SET.design = "night"; SET.look = 17; }
if (!DZN.some(x => x[0] === SET.design)) SET.design = "night";
const themeNow = () => SET.theme === "system" ? (matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark") : (SET.theme || "dark");
function applyDesign() { const r = document.documentElement; r.dataset.theme = themeNow(); r.dataset.design = SET.design; if (SET.design === "legacy" && SET.ldesign && SET.ldesign !== "classic") r.dataset.ldesign = SET.ldesign; else delete r.dataset.ldesign; }
applyDesign();
setTimeout(() => { saveSet.last = SET.design; }, 0);
applyBg(); applyColors();
function saveSet() {
  try { localStorage.setItem("ssa-settings", JSON.stringify(SET)); } catch (e) {}
  const r = document.documentElement;
  for (const k of LOOK_KEYS) { if (k === "theme") continue; if (SET[k] === SET_DEF[k]) delete r.dataset[k]; else r.dataset[k] = SET[k]; }
  if (SET.design !== saveSet.last) { SET.theme = {night: "dark", matchday: "light", tv: "dark"}[SET.design] || SET.theme; saveSet.last = SET.design; try { localStorage.setItem("ssa-settings", JSON.stringify(SET)); } catch (e) {} }
  applyDesign();
  if ((SET.design === "legacy") !== !!document.querySelector("header.mast")) { location.reload(); return; }   // Legacy has its own top bar
  applyBg(); applyColors();
}
const SCHEMES = [["Chelsea night", "#001489", "#dba111", "#0b1230", "#141d45"], ["Red devils", "#a50f18", "#ffd200", "#170a0c", "#241215"], ["Pitch", "#0e5e3a", "#f4d03f", "#0b1d15", "#12281e"],
  ["Ice", "#2b4c7e", "#2b6cb0", "#eef3f9", "#ffffff"], ["Sunset", "#6b2d5c", "#e8613c", "#fff4ee", "#ffffff"], ["Monochrome", "#151515", "#151515", "#f2f2f2", "#ffffff"],
  ["Neon night", "#12062e", "#ff2a6d", "#07021a", "#150b36"], ["Sand", "#3d3027", "#c0632b", "#f3ede4", "#fffaf3"], ["Juve", "#0b0b0b", "#c9a227", "#f5f5f2", "#ffffff"], ["Azzurri", "#0047ab", "#0a7cff", "#eaf2ff", "#ffffff"]];
function hexRgb(h) { const m = /^#?([0-9a-f]{6})$/i.exec(h || ""); if (!m) return null; const n = parseInt(m[1], 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
function lum(h) { const c = hexRgb(h); if (!c) return 1; const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return .2126 * f(c[0]) + .7152 * f(c[1]) + .0722 * f(c[2]); }
function applyColors() {
  const r = document.documentElement.style, set = (k, v) => v ? r.setProperty(k, v) : r.removeProperty(k);
  ["--bar", "--cover", "--blue", "--blue2", "--page", "--page2", "--sheet", "--ink", "--ink2", "--mute", "--line"].forEach(k => r.removeProperty(k));
  if (SET.cBar) { set("--bar", SET.cBar); set("--cover", SET.cBar); }
  if (SET.cAccent) { set("--blue", SET.cAccent); set("--blue2", `color-mix(in srgb,${SET.cAccent} 82%,#000)`); }
  if (SET.cPage) {
    const dark = lum(SET.cPage) < .2, card = SET.cCard || (dark ? `color-mix(in srgb,${SET.cPage} 86%,#fff)` : "#ffffff");
    set("--page", SET.cPage); set("--page2", `color-mix(in srgb,${SET.cPage} 88%,${dark ? "#fff" : "#000"})`); set("--sheet", card);
    set("--ink", dark ? "#eef1fb" : "#15192b"); set("--ink2", dark ? "#c2c8de" : "#454b63"); set("--mute", dark ? "#8f97b5" : "#757b92");
    set("--line", `color-mix(in srgb,${dark ? "#fff" : "#000"} ${dark ? 14 : 12}%,${card})`);
  } else if (SET.cCard) set("--sheet", SET.cCard);
}
function applyBg() {
  const r = document.documentElement; let url = null;
  if (SET.bg === "custom") { try { url = localStorage.getItem("ssa-bg"); } catch (e) {} }
  if (url) { r.style.setProperty("--bgimg", `url("${url.replace(/"/g, "%22")}")`); r.dataset.bgimg = "1"; }
  else { r.style.removeProperty("--bgimg"); delete r.dataset.bgimg; }
}
function shrinkBg(file) {
  return new Promise((res, rej) => {
    if (!/^image\//.test(file.type)) return rej(new Error("Pick a picture file."));
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => { const k = Math.min(1, 1920 / Math.max(img.width, img.height)), c = document.createElement("canvas");
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url); res(c.toDataURL("image/jpeg", .82)); };
    img.onerror = () => rej(new Error("That picture couldn't be read."));
    img.src = url;
  });
}
/* ---- Discord login (session token from the edit backend) ---- */
function me() {
  try {
    const t = localStorage.getItem("ssa-session"); if (!t) return null;
    const p = JSON.parse(decodeURIComponent(escape(atob(t.split(".")[0].replace(/-/g, "+").replace(/_/g, "/")))));
    return p.exp > Date.now() ? {...p, token: t} : null;
  } catch (e) { return null; }
}
const isStaff = u => !!u && (D.staff || []).includes(u.id);
const PERM_KEYS = [["bdor_vote", "Vote on the Ballon d'Or", "Cast the top-10 staff ballot for the Ballon d'Or itself"], ["bdor_run", "Run the Ballon d'Or ceremony", "Edit the shortlist, choose the Sócrates Award, open and close voting, reveal the awards"],
  ["claims", "Approve claims", "Approve or turn down claims for OCs, clubs, managers and national teams"], ["updates", "Post updates", "Post updates on the site"], ["home", "Pick the games on Home", "Pin the games shown on Home"],
  ["add_players", "Add OCs", "Register a new OC from the Players page, with his club, rating and owner"], ["edit_players", "Edit any OC", "Change any OC's details, ratings, attributes and traits, the way his owner can"],
  ["health", "Injuries and condition", "Set, change or clear an OC's injury and match condition"],
  ["add_clubs", "Add clubs", "Add a club, and a new league for it if it needs one"], ["edit_clubs", "Edit any club", "Change any club's logo, colour, kits, manager and tactics. The Manager view stays with whoever runs the club"],
  ["add_nations", "Add national teams", "Add a national team to the International page"], ["edit_nations", "Manage any national team", "Pick the squad, lineup and captain of any national team"]];
const can = (u, k) => !!u && (isStaff(u) || (((D.perms || {})[u.id] || {}).perms || []).includes(k));
const canPlayer = p => { const u = me(); return !!(D.api && u && (isStaff(u) || p.o === u.id || can(u, "edit_players"))); };
const canNation = n => { const u = me(), nt = D.nations[n]; return !!(D.api && u && nt && (isStaff(u) || (nt.m && nt.m === u.id))); };
// a player as his national team sees him: his own international rating, stats and position when he has them
function ntView(p) { if (!p) return p; const v = p.nt || {}, fo = +v.form || 0; if (!v.custom && !v.pos && !fo) return p;
  return {...p, ovr: Math.max(40, Math.min(99, (v.custom && v.ovr ? v.ovr : p.ovr) + fo)), ntForm: fo, attrs: v.custom && v.attrs ? {...(p.attrs || {}), ...v.attrs} : p.attrs, pos: v.pos || p.pos, alt: v.pos && v.pos !== p.pos ? [p.pos, ...(p.alt || []).filter(a => a !== v.pos)] : p.alt, clubOvr: p.ovr, isNt: true}; }
function ntSquad(n) { const seen = new Set(); return (D.nations[n]?.squad || []).map(r => ntView(findP(r.name))).filter(p => p && !p.retired && !seen.has(p.id) && seen.add(p.id)).sort((a, b) => b.ovr - a.ovr); }
function ntEligible(n) {
  const called = new Set(Object.values(D.nations).flatMap(x => x.squad.map(r => { const p = findP(r.name); return p ? p.id : norm(r.name); })));
  return D.players.filter(p => !p.retired && !p.npc && !called.has(p.id) && !(p.nt || {}).retired && (!(p.nt || {}).nation || natKey(p.nt.nation) === natKey(n)) && natSplit(p.nation).some(x => natKey(x) === natKey(n))).map(ntView).sort((a, b) => b.ovr - a.ovr);
}
const canClub = c => { const u = me(); return !!(D.api && u && (isStaff(u) || c.m === u.id)); };
// the edit forms also open for someone given "Edit any club" / "Manage any national team"; running the side stays with its manager
const canClubEdit = c => canClub(c) || !!(D.api && can(me(), "edit_clubs"));
const canNationEdit = n => canNation(n) || !!(D.api && D.nations[n] && can(me(), "edit_nations"));
async function api(path, opts = {}) {
  const u = me();
  const r = await fetch(D.api + path, {...opts, headers: {...(opts.headers || {}), ...(u ? {Authorization: "Bearer " + u.token} : {}), ...(opts.body ? {"Content-Type": "application/json"} : {})}});
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || "Something went wrong (" + r.status + ").");
  return j;
}
function shrink(file, max = 640, jpeg = false) {
  return new Promise((res, rej) => {
    if (!/^image\/(png|jpeg|webp|gif)$/.test(file.type)) return rej(new Error("Pick a png, jpg, webp or gif picture."));
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement("canvas");
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      res(file.type === "image/png" && !jpeg ? c.toDataURL("image/png") : c.toDataURL("image/jpeg", .86));
    };
    img.onerror = () => rej(new Error("That picture couldn't be read."));
    img.src = url;
  });
}

let PS = {q: "", pos: "", league: SET.league === "FA" ? "" : SET.league, nation: "", own: "", sort: "ovr", dir: -1, ret: false, view: SET.view};
V.players = () => {
  const nations = [...new Set(D.players.filter(p => !p.npc).flatMap(p => natSplit(p.nation).map(natName)))].sort();
  const act = D.players.filter(p => !p.retired && !p.npc), u_ = me(), mineN = u_ ? act.filter(p => p.o === u_.id).length : 0;
  return `<header class="pl-hero"><div><h1 class="page">Players</h1><p class="sub">Every footballer in SSA. Gold cards are rated 90 and up, silver 80 to 89.</p></div>
    <div class="pl-stats"><span><b>${act.length}</b><small>active</small></span><span><b>${act.filter(p => p.ovr >= 90).length}</b><small>rated 90+</small></span><span><b>${act.filter(p => !p.o).length}</b><small>unclaimed</small></span>${u_ ? `<span><b>${mineN}</b><small>yours</small></span>` : ""}</div></header>
  <div class="filters pl-filters">
    <input id="f-q" placeholder="Search a player, club or nation…" value="${esc(PS.q)}">
    <select id="f-pos"><option value="">All positions</option>${POS_ORDER.map(p => `<option ${PS.pos === p ? "selected" : ""}>${p}</option>`).join("")}</select>
    <select id="f-league"><option value="">All leagues</option>${LEAGUES.map(l => `<option ${PS.league === l ? "selected" : ""}>${l}</option>`).join("")}<option value="FA" ${PS.league === "FA" ? "selected" : ""}>Free agents</option></select>
    <select id="f-nation"><option value="">All nations</option>${nations.map(n => `<option ${PS.nation === n ? "selected" : ""}>${esc(n)}</option>`).join("")}</select>
    <select id="f-own" aria-label="Claimed or unclaimed"><option value="">Claimed and unclaimed</option><option value="un" ${PS.own === "un" ? "selected" : ""}>Unclaimed only</option><option value="cl" ${PS.own === "cl" ? "selected" : ""}>Claimed only</option>${Object.keys(ownerColors()).map(id => `<option value="u:${esc(id)}" ${PS.own === "u:" + id ? "selected" : ""}>Only ${esc(((D.users || {})[id] || {}).name || "Unknown owner")}'s</option>`).join("")}</select>
    <select id="f-sort" aria-label="Sort by">${[["ovr", -1, "Highest rated"], ["value", -1, "Most valuable"], ["age", 1, "Youngest"], ["name", 1, "A to Z"]].map(([k, d, l]) => `<option value="${k}|${d}" ${PS.sort === k && PS.dir === d ? "selected" : ""}>${l}</option>`).join("")}</select>
    <label class="pl-ret"><input type="checkbox" id="f-ret" ${PS.ret ? "checked" : ""}> Show retired</label>${can(me(), "add_players") ? `<a class="btn ap-btn" href="#/addplayer">+ Add player</a>` : ""}
    <span class="seg"><button data-v="album" class="${PS.view === "album" ? "on" : ""}">Album</button><button data-v="cards" class="${PS.view === "cards" ? "on" : ""}">Cards</button><button data-v="table" class="${PS.view === "table" ? "on" : ""}">Table</button></span>
  </div>${(() => { const oc = ownerColors(), n = {}; act.forEach(p => { if (p.o) n[p.o] = (n[p.o] || 0) + 1; });
    const ids = Object.keys(oc).filter(id => n[id]).sort((a, b) => n[b] - n[a]);
    return ids.length ? `<div class="own-legend" role="group" aria-label="Filter by owner"><span class="mute">Owners</span>${ids.map(id => { const u = (D.users || {})[id] || {}; return `<button type="button" data-own="u:${esc(id)}" class="${PS.own === "u:" + id ? "on" : ""}" style="--ownc:${oc[id]}">${u.avatar ? `<img src="${esc(u.avatar)}" alt="" loading="lazy">` : ""}<span>${esc(u.name || "Unknown owner")}</span><small>${n[id]}</small></button>`; }).join("")}<button type="button" data-own="un" class="${PS.own === "un" ? "on" : ""} un"><span>Unclaimed</span><small>${act.filter(p => !p.o).length}</small></button></div>` : ""; })()}<div id="plist"></div>`;
};
const PL = {step: 60, shown: 0, list: []};
function morePlayers() {   // keeps adding players as you scroll, or with the button
  const body = $("#pl-body"); if (!body) return;
  const next = PL.list.slice(PL.shown, PL.shown + PL.step); if (!next.length) return;
  if (PL.shown === 0 && PS.view === "table") body.innerHTML = "";
  if (PS.view === "cards") {   // their base Ultimate Team card
    if (!UT.pool) { body.innerHTML = `<p class="mute">Loading cards…</p>`; utLoad().then(() => drawPlayers()).catch(() => { body.innerHTML = `<p class="mute">Cards couldn't be loaded. Try again in a moment.</p>`; }); return; }
    if (UT.basePidOf !== UT.pool) { UT.basePidOf = UT.pool; UT.basePid = {}; UT.pool.cards.forEach(c => { if (c[8] === "base") UT.basePid[c[1]] = c; }); }
    body.insertAdjacentHTML("beforeend", next.map(p => { const c = UT.basePid[p.id]; return c ? `<a class="plc-fut" href="#/player/${encodeURIComponent(p.id)}" aria-label="${esc(p.name)}">${utCard(c, {w: 176})}</a>` : pcard(p); }).join(""));
  } else if (PS.view === "album") body.insertAdjacentHTML("beforeend", next.map(pcard).join(""));
  else { const t = document.createElement("tbody"); t.innerHTML = playerTable(next, {}).match(/<tbody>([\s\S]*)<\/tbody>/)[1]; body.append(...t.children); }
  PL.shown += next.length;
  $("#pl-n").textContent = `Showing ${PL.shown}`;
  $("#pl-more").hidden = PL.shown >= PL.list.length;
}
function drawPlayers() {
  const leagueOf = {}; D.clubs.forEach(c => leagueOf[norm(c.name)] = c.league);
  const q = norm(PS.q);
  let list = D.players.filter(p => !p.npc && (PS.ret || !p.retired)
    && (!q || norm(p.name + " " + p.club + " " + p.nation).includes(q))
    && (!PS.pos || p.pos === PS.pos || (p.alt || []).includes(PS.pos))
    && (!PS.league || (PS.league === "FA" ? p.club === "Free Agent" : leagueOf[norm(p.club)] === PS.league))
    && (!PS.nation || natSplit(p.nation).some(n => natKey(n) === natKey(PS.nation)))
    && (!PS.own || (PS.own === "un" ? !p.o : PS.own.startsWith("u:") ? p.o === PS.own.slice(2) : !!p.o)));
  const k = PS.sort;
  list.sort((a, b) => { const x = a[k], y = b[k]; if (typeof x === "number" || typeof y === "number") return ((x ?? -1) - (y ?? -1)) * PS.dir; return String(x || "").localeCompare(String(y || "")) * PS.dir; });
  PL.list = list; PL.shown = Math.min(list.length, PL.step);
  const lgNote = PS.league ? ` · only ${PS.league === "FA" ? "free agents" : esc(PS.league)} <a href="#" id="pl-all">show every league</a>` : "";
  const head = `<p class="mute pl-count" style="margin:0 0 10px"><span id="pl-n"></span> of ${list.length} player${list.length === 1 ? "" : "s"}${lgNote}${PS.ret ? "" : " · retired players hidden"}</p>`;
  $("#plist").innerHTML = (PS.view !== "table" ? head + `<div class="plc-grid${PS.view === "cards" ? " cards" : ""}" id="pl-body">${list.length ? "" : '<div class="empty">No players match these filters.</div>'}</div>`
    : `<div class="card">${head}${playerTable([], {sortable: true, sortKey: k})}</div>`) + `<div class="pl-more" id="pl-more"><button class="btn" type="button">Show more</button></div>`;
  if (PS.view === "table") $("#plist tbody").id = "pl-body";
  PL.shown = 0; morePlayers();
  $("#pl-more button").onclick = morePlayers;
  const all = $("#pl-all"); if (all) all.onclick = e => { e.preventDefault(); PS.league = ""; $("#f-league").value = ""; drawPlayers(); };
  if (PL.obs) PL.obs.disconnect();
  PL.obs = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { morePlayers(); const m = $("#pl-more"); if (m && !m.hidden) { PL.obs.unobserve(m); requestAnimationFrame(() => PL.obs.observe(m)); } } }, {rootMargin: "800px"});
  PL.obs.observe($("#pl-more"));
  $("#plist").querySelectorAll("th.sort").forEach(th => th.onclick = () => { const kk = th.dataset.k; PS.dir = PS.sort === kk ? -PS.dir : (["name", "club", "nation", "pos"].includes(kk) ? 1 : -1); PS.sort = kk; drawPlayers(); });
}

// fitness: status, match condition and injuries (from the bot's injury system, as of the last site update)
const HP_ICON = {fit: "🟢", doubtful: "🟡", out: "🔴", returning: "🟠"};
const hpDate = t => new Date(t * 1000).toLocaleDateString("en-GB", {weekday: "short", day: "numeric", month: "short"});
function hpTag(p, small) {
  const h = p.hp; if (!h) return "";
  const left = h.inj && h.inj.until ? Math.max(0, h.inj.until * 1000 - Date.now()) : 0, out = h.s === "out" && left > 0;
  if (h.s === "fit" && h.c >= 75) return small ? "" : `<span class="tag hp-fit">🟢 Fit · ${h.c}% condition</span>`;
  const icon = out ? (h.inj && /serious|severe/.test(h.inj.tier) ? "⚫" : "🔴") : HP_ICON[h.s] || "🟢";
  const txt = out ? `${h.inj.name || "Injured"} · back ${hpDate(h.inj.until)}` : h.s === "fit" || (h.s === "out" && !left) ? `Tired · ${h.c}% condition` : `${h.l} · ${h.c}% condition`;
  return small ? `<span class="hp-mini" title="${esc(txt)}">${icon}</span>` : `<span class="tag hp-${out ? "out" : h.s}">${icon} ${esc(txt)}</span>`;
}
function hpCard(p) {
  const h = p.hp; if (!h) return "";
  const inj = h.inj, left = inj && inj.until ? Math.max(0, inj.until * 1000 - Date.now()) : 0;
  const cc = h.c >= 85 ? "#16a34a" : h.c >= 70 ? "#65a30d" : h.c >= 55 ? "#ca8a04" : "#dc2626";
  return `<div class="card hp-card"><h3>Condition</h3>
    <div class="hp-row"><span>Match fitness</span><span class="bar"><i style="width:${h.c}%;background:${cc}"></i></span><b class="mono">${h.c}%</b></div>
    <p>${hpTag(p)}</p>
    ${inj && left ? `<p><b>${esc(inj.name || "Injury")}</b>${inj.area ? ` (${esc(inj.area)})` : ""}${inj.tier ? ` · ${esc(inj.tier)}` : ""}<br><small class="mute">${inj.src ? `Picked up in ${esc(inj.src)}` : ""}${inj.cause ? ` · ${esc(inj.cause)}` : ""}</small><br>
      Expected back <b>${hpDate(inj.until)}</b> · ${Math.ceil(left / 864e5)} day${Math.ceil(left / 864e5) === 1 ? "" : "s"} to go</p>` : ""}
    ${h.risk ? `<p class="hint">Injury risk: ${h.risk >= 1.5 ? "high" : h.risk >= 1.15 ? "above average" : h.risk <= .85 ? "low" : "average"} (×${(+h.risk).toFixed(2)})</p>` : ""}
    ${(h.hist || []).length ? `<details><summary>Injury history (${h.hist.length})</summary><ul class="hp-hist">${h.hist.slice().reverse().map(i => `<li><b>${esc(i.name || "Injury")}</b> · ${i.since ? hpDate(i.since) : ""}${i.until ? ` to ${hpDate(i.until)}` : ""}${i.src ? `<br><small class="mute">${esc(i.src)}</small>` : ""}</li>`).join("")}</ul></details>` : ""}
    <p class="hint">As of the last site update.</p>
    ${can(me(), "health") && D.api ? `<details class="hp-edit"><summary>✏️ Edit health</summary>
      <label>Change<select id="hp-act"><option value="">Nothing (just condition / history)</option><option value="fit">Make him fit (clear the injury)</option><option value="injure">Injure him</option>${inj && left ? `<option value="return">Move his return date</option>` : ""}</select></label>
      <div class="hp-inj"><label>Injury<input id="hp-name" placeholder="e.g. Hamstring strain" value=""></label><label>Area<input id="hp-area" placeholder="e.g. thigh"></label>
        <label>Severity<select id="hp-tier">${["knock", "minor", "moderate", "serious", "severe"].map(t => `<option${t === "moderate" ? " selected" : ""}>${t}</option>`).join("")}</select></label>
        <label>Where it happened<input id="hp-src" placeholder="e.g. Training, or a match"></label></div>
      <div class="hp-ret"><label>Back on<input type="date" id="hp-until" value="${inj && inj.until ? new Date(inj.until * 1000).toISOString().slice(0, 10) : ""}"></label><label>or in<input type="number" id="hp-days" min="0" max="400" placeholder="days"></label></div>
      <label>Match condition <output id="hp-cv">${h.c}%</output><input type="range" id="hp-cond" min="0" max="100" value="${h.c}"></label>
      <label class="chk"><input type="checkbox" id="hp-clear"> Clear his injury history</label>
      <p><button class="btn" id="hp-save" data-pid="${esc(p.id)}">Save</button> <span class="hint" id="hp-st"></span></p></details>` : ""}</div>`;
}
document.addEventListener("input", e => { if (e.target.id === "hp-cond") { const o = $("#hp-cv"); if (o) o.textContent = e.target.value + "%"; } });
document.addEventListener("click", async e => {
  if (!e.target || e.target.id !== "hp-save") return;
  const b = e.target, st = $("#hp-st"), p = D.players.find(x => x.id === b.dataset.pid), act = $("#hp-act").value, hp = {};
  if (act) hp.action = act;
  if (act === "injure" || act === "return") {
    const d = $("#hp-until").value, days = $("#hp-days").value;
    if (days !== "") hp.days = +days; else if (d) hp.until = new Date(d + "T12:00:00").getTime() / 1000; else { st.textContent = "Pick a return date or a number of days."; return; }
    if (act === "injure") Object.assign(hp, {name: $("#hp-name").value || "Injury", area: $("#hp-area").value, tier: $("#hp-tier").value, src: $("#hp-src").value});
  }
  const c = +$("#hp-cond").value; if (!p.hp || c !== p.hp.c) hp.cond = c;
  if ($("#hp-clear").checked) hp.clear_history = true;
  if (!Object.keys(hp).length) { st.textContent = "Nothing changed."; return; }
  b.disabled = true; st.textContent = "Sending…";
  try { await api("/edit", {method: "POST", body: JSON.stringify({kind: "player", id: p.id, label: `Health: ${p.name}`, changes: {_health: hp}})}); st.textContent = "Saved. Kairo applies it within a minute, then it shows after the site updates."; }
  catch (er) { st.textContent = er.message; b.disabled = false; }
});

// ---- full player profile: every simmed match he played, split by competition, with a match log and a rating trend
const pfComp = c => (c || "").replace(/\s*(1st|2nd) leg\s*$/i, "").replace(/\s*(League Phase MD\d+|Round of \d+|Quarter-?Final|Semi-?Final|Final|Group [A-Z]|Matchday \d+|GW ?\d+|Derby|Opening day|Title decider|Charity|Big game)\s*$/i, "").trim() || "Friendly";
function pMatches(p) {
  const out = [];
  for (const m of D.matches || []) {
    const r = (m.rt || []).find(x => norm(x[0]) === norm(p.name)); if (!r) continue;
    const side = r[1], us = side === "home" ? m.home : m.away, them = side === "home" ? m.away : m.home;
    const gf = (m.score || {})[side] ?? 0, ga = (m.score || {})[side === "home" ? "away" : "home"] ?? 0;
    out.push({m, comp: pfComp(m.comp), stage: (m.comp || "").slice(pfComp(m.comp).length).trim(), us, them, home: side === "home", gf, ga, res: gf > ga ? "W" : gf < ga ? "L" : "D", r: r[2], g: r[3] || 0, a: r[4] || 0, motm: m.motm && norm(m.motm) === norm(p.name), t: m.t});
  }
  return out.sort((a, b) => (b.t || 0) - (a.t || 0));
}
function radarSvg(A, keys) {
  const n = keys.length, R = 84, cx = 120, cy = 124, pt = (i, v) => { const a = -Math.PI / 2 + i * 2 * Math.PI / n; return [cx + Math.cos(a) * R * v / 99, cy + Math.sin(a) * R * v / 99]; };
  const ring = f => keys.map((_, i) => pt(i, 99 * f).join(",")).join(" ");
  const poly = keys.map(([k], i) => pt(i, Math.max(5, A[k] || 0)).join(",")).join(" ");
  return `<svg viewBox="0 0 240 250" class="radar" role="img" aria-label="Attribute radar">${[.25, .5, .75, 1].map(f => `<polygon points="${ring(f)}" class="rg"/>`).join("")}
    ${keys.map((_, i) => `<line x1="${cx}" y1="${cy}" x2="${pt(i, 99)[0]}" y2="${pt(i, 99)[1]}" class="rg"/>`).join("")}<polygon points="${poly}" class="rp"/>
    ${keys.map(([k, l], i) => { const [x, y] = pt(i, 122); return `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="middle"><tspan class="rl">${l}</tspan><tspan x="${x}" dy="13" class="rv">${A[k] ?? "–"}</tspan></text>`; }).join("")}</svg>`;
}
function sparkSvg(vals) {
  if (vals.length < 2) return "";
  const W = 300, H = 60, lo = 5, hi = 10, x = i => 6 + i * (W - 12) / (vals.length - 1), y = v => H - 6 - (Math.max(lo, Math.min(hi, v)) - lo) / (hi - lo) * (H - 12);
  return `<svg viewBox="0 0 ${W} ${H}" class="spark" role="img" aria-label="Rating trend"><line x1="0" x2="${W}" y1="${y(7)}" y2="${y(7)}" class="sk7"/><polyline points="${vals.map((v, i) => `${x(i)},${y(v)}`).join(" ")}" class="skl"/>${vals.map((v, i) => `<circle cx="${x(i)}" cy="${y(v)}" r="3" class="${v >= 8 ? "skh" : v < 6.5 ? "skw" : "skn"}"><title>${v}</title></circle>`).join("")}</svg>`;
}
function profileExtra(p) {
  const ms = pMatches(p), season = Object.keys(D.stats || {}).slice(-1)[0], lg = season && (D.stats[season] || []).find(r => norm(r.name) === norm(p.name));
  const all = Object.entries(D.stats || {}).map(([s, rows]) => rows.find(r => norm(r.name) === norm(p.name))).filter(Boolean);
  const car = all.reduce((t, r) => ({apps: t.apps + (r.apps || 0), g: t.g + (r.goals || 0), a: t.a + (r.assists || 0)}), {apps: 0, g: 0, a: 0});
  const cupApps = ms.filter(x => !/League$|Liga|Serie A|Bundesliga|Ligue 1|Süperlig/.test(x.comp) || /Champions|Europa|Conference/.test(x.comp));
  const motm = ms.filter(x => x.motm).length, avgR = ms.length ? ms.reduce((t, x) => t + x.r, 0) / ms.length : 0;
  const tile = (l, v, sub) => `<div class="pf-tile"><small>${l}</small><b>${v}</b>${sub ? `<span>${sub}</span>` : ""}</div>`;
  const byComp = {}; ms.forEach(x => { const c = byComp[x.comp] ||= {apps: 0, g: 0, a: 0, rs: 0, motm: 0, W: 0, D: 0, L: 0}; c.apps++; c.g += x.g; c.a += x.a; c.rs += x.r; c.motm += x.motm ? 1 : 0; c[x.res]++; });
  const gk = p.pos === "GK", keys = gk ? [["diving", "DIV"], ["handling", "HAN"], ["kicking", "KIC"], ["reflexes", "REF"], ["speed", "SPD"], ["positioning", "POS"]] : [["pace", "PAC"], ["shooting", "SHO"], ["passing", "PAS"], ["dribbling", "DRI"], ["defending", "DEF"], ["physical", "PHY"]];
  const best = Object.entries(p.sub || {}).sort((a, b) => b[1] - a[1]), lbl = k => (SUB_INFO[k] || [k])[0];
  return `<div class="pf-tiles">${tile("Rating", p.ovr ?? "–", p.pot ? `potential ${p.pot}` : "")}${tile("Value", money(p.value))}${tile("This season", lg ? `${lg.apps} apps` : "–", lg ? `${lg.goals} G · ${lg.assists} A · ${lg.rating ? (+lg.rating).toFixed(2) : "–"} avg` : "league")}
    ${tile("Career (league)", `${car.apps} apps`, `${car.g} G · ${car.a} A${car.apps ? ` · ${((car.g + car.a) / car.apps).toFixed(2)} per game` : ""}`)}${tile("Simmed matches", ms.length, ms.length ? `${avgR.toFixed(2)} avg rating` : "")}${tile("Player of the match", motm, ms.length ? `${Math.round(motm / ms.length * 100)}% of games` : "")}
    ${p.hp ? tile("Condition", `${p.hp.c}%`, p.hp.inj && p.hp.inj.until * 1000 > Date.now() ? `out · back ${hpDate(p.hp.inj.until)}` : p.hp.l) : ""}</div>
  <div class="grid g2" style="margin-top:16px"><div class="card pf-radar"><h3>At a glance</h3>${radarSvg(p.attrs || {}, keys)}
      ${best.length ? `<div class="pf-best"><div><h4>Best at</h4>${best.slice(0, 5).map(([k, v]) => `<span class="tag hp-fit">${esc(lbl(k))} ${v}</span>`).join("")}</div><div><h4>Weakest at</h4>${best.slice(-4).reverse().map(([k, v]) => `<span class="tag hp-out">${esc(lbl(k))} ${v}</span>`).join("")}</div></div>` : ""}
      ${p.foot || p.height ? `<p class="hint">${[p.foot ? esc(p.foot) + " foot" : "", esc(p.height || ""), (p.alt || []).length ? `plays ${esc([p.pos, ...p.alt].join(", "))}` : esc(p.pos || "")].filter(Boolean).join(" · ")}</p>` : ""}</div>
    <div class="card"><h3>By competition</h3>${Object.keys(byComp).length || lg ? `<div class="scroll"><table class="tbl"><thead><tr><th>Competition</th><th class="n">Apps</th><th class="n">G</th><th class="n">A</th><th class="n">W-D-L</th><th class="n">Rtg</th><th class="n">MOTM</th></tr></thead><tbody>
      ${lg ? `<tr><td>${esc(lg.league || "League")} <small class="mute">(${esc(season)}, all games)</small></td><td class="n">${lg.apps}</td><td class="n">${lg.goals}</td><td class="n">${lg.assists}</td><td class="n">–</td><td class="n">${lg.rating ? (+lg.rating).toFixed(2) : "–"}</td><td class="n">–</td></tr>` : ""}
      ${Object.entries(byComp).sort((a, b) => b[1].apps - a[1].apps).map(([c, x]) => `<tr><td>${esc(c)} <small class="mute">simmed</small></td><td class="n">${x.apps}</td><td class="n">${x.g}</td><td class="n">${x.a}</td><td class="n">${x.W}-${x.D}-${x.L}</td><td class="n">${(x.rs / x.apps).toFixed(2)}</td><td class="n">${x.motm}</td></tr>`).join("")}</tbody></table></div>` : `<p class="hint">No matches on record yet.</p>`}
      ${ms.length > 1 ? `<h4 style="margin:14px 0 4px">Rating trend <small class="mute">last ${Math.min(20, ms.length)} games</small></h4>${sparkSvg(ms.slice(0, 20).reverse().map(x => x.r))}` : ""}</div></div>
  ${ms.length ? `<div class="card" style="margin-top:16px"><h3>Match log <small class="mute">${ms.length} game${ms.length === 1 ? "" : "s"} with a full report</small></h3><div class="scroll"><table class="tbl pf-log"><thead><tr><th>Date</th><th>Competition</th><th>Opponent</th><th class="n">Result</th><th class="n">G</th><th class="n">A</th><th class="n">Rtg</th><th></th></tr></thead><tbody>
    ${ms.slice(0, PFLOG).map(x => `<tr><td class="mute">${x.t ? new Date(x.t * 1000).toLocaleDateString("en-GB", {day: "numeric", month: "short"}) : ""}</td><td>${esc(x.comp)}${x.stage ? ` <small class="mute">${esc(x.stage)}</small>` : ""}</td><td>${x.home ? "" : "@ "}${cLink(x.them)}</td>
      <td class="n"><span class="res res-${x.res}">${x.res}</span> ${x.gf}–${x.ga}</td><td class="n">${x.g || ""}</td><td class="n">${x.a || ""}</td><td class="n"><b class="${x.r >= 8 ? "rt-hi" : x.r < 6.5 ? "rt-lo" : ""}">${x.r.toFixed(1)}</b>${x.motm ? " ⭐" : ""}</td><td>${x.m.id && (x.m.plays || []).length ? `<a href="#/sim/${esc(x.m.id)}">▶</a>` : ""}</td></tr>`).join("")}</tbody></table></div>
    ${ms.length > PFLOG ? `<p><button class="opt" id="pf-more">Show all ${ms.length}</button></p>` : ""}</div>` : ""}`;
}
let PFLOG = 12, PVIEW = "club";
document.addEventListener("click", e => { const b = e.target.closest && e.target.closest("[data-pview]"); if (b) { PVIEW = b.dataset.pview; route(); } });
function pNat(p) { const v = p.nt || {}; return v.nation || String(p.nation || "").split(/\s*\/\s*/)[0]; }
function ntExtra(q, p) {
  const v = p.nt || {}, nat = pNat(p), caps = +v.caps || 0, g = +v.goals || 0, a = +v.assists || 0, fo = +v.form || 0;
  const tile = (l, val, sub) => `<div class="pf-tile"><small>${l}</small><b>${val}</b>${sub ? `<span>${sub}</span>` : ""}</div>`;
  const trn = []; Object.entries(D.tourney || {}).forEach(([k, T]) => { if (!T || !T.results) return; let tg = 0, ta = 0, pl = 0;
    T.results.forEach(r => { if (r.a !== nat && r.b !== nat && r.h !== nat && r.away !== nat && !(r.sc || []).some(x => x[0] === nat)) return; pl++; (r.sc || []).forEach(([t, s_, as]) => { if (s_ && norm(s_) === norm(p.name)) tg++; if (as && norm(as) === norm(p.name)) ta++; }); });
    if (tg || ta) trn.push([(TM[k] || {}).name || k.toUpperCase(), T.edition || "", tg, ta]); });
  const gk = q.pos === "GK", keys = gk ? [["diving", "DIV"], ["handling", "HAN"], ["kicking", "KIC"], ["reflexes", "REF"], ["speed", "SPD"], ["positioning", "POS"]] : [["pace", "PAC"], ["shooting", "SHO"], ["passing", "PAS"], ["dribbling", "DRI"], ["defending", "DEF"], ["physical", "PHY"]];
  const diff = q.ovr - p.ovr, nd = D.nations && D.nations[nat], mgr = nd && nd.manager;
  return `<div class="pf-tiles">${tile("National rating", q.ovr ?? "–", diff ? `${diff > 0 ? "+" : ""}${diff} vs club (${p.ovr})` : `same as club`)}${tile("Caps", caps, v.debut ? `debut ${esc(v.debut)}` : "")}${tile("Goals", g, caps ? `${(g / caps).toFixed(2)} per cap` : "")}${tile("Assists", a, caps ? `${(a / caps).toFixed(2)} per cap` : "")}
    ${tile("National form", fo ? `${fo > 0 ? "+" : ""}${fo}` : "0", fo > 0 ? "buffed for country" : fo < 0 ? "nerfed for country" : "no change")}${v.role ? tile("Role", esc(v.role[0].toUpperCase() + v.role.slice(1)), v.pressure ? `pressure ${v.pressure}` : "") : v.pressure ? tile("Pressure", v.pressure) : ""}${v.number ? tile("Shirt", "#" + v.number) : ""}</div>
  <div class="grid g2" style="margin-top:16px"><div class="card pf-radar"><h3>At a glance <small class="mute">for ${esc(nat)}</small></h3>${radarSvg(q.attrs || {}, keys)}
    ${q.pos !== p.pos ? `<p class="hint">Plays ${esc(q.pos)} for ${esc(nat)} (${esc(p.pos)} for ${esc(p.club)}).</p>` : ""}</div>
    <div class="card"><h3><span>${flagImg(nat)} ${esc(nat)}</span></h3>
      ${v.form_why ? `<p class="hint" style="margin-top:0">${esc(v.form_why)}</p>` : ""}
      ${mgr ? `<p>Manager: <b>${esc(typeof mgr === "string" ? mgr : mgr.name || "")}</b></p>` : ""}
      <p><a href="#/nations">National teams →</a></p>
      <h4 style="margin:14px 0 6px">Tournaments</h4>${trn.length ? `<table class="tbl"><thead><tr><th>Tournament</th><th class="n">G</th><th class="n">A</th></tr></thead><tbody>${trn.map(t => `<tr><td>${esc(t[0])} <small class="mute">${esc(t[1])}</small></td><td class="n">${t[2]}</td><td class="n">${t[3]}</td></tr>`).join("")}</tbody></table>` : `<p class="hint">No tournament goals or assists yet.</p>`}</div></div>`;
}
document.addEventListener("click", e => { if (e.target && e.target.id === "pf-more") { PFLOG = 999; route(); } });
let PTAB = "overview", PTAB_ID = "";
document.addEventListener("click", e => { const b = e.target.closest && e.target.closest("[data-ptab]"); if (b) { PTAB = b.dataset.ptab; PVIEW = PTAB === "intl" ? "nat" : "club"; vt(() => { const y = window.scrollY; route(); window.scrollTo(0, y); }); } });
V.player = (id) => {
  const p = D.players.find(x => x.id === decodeURIComponent(id));
  if (!p) return `<div class="empty">Player not found.</div>`;
  if (PTAB_ID !== p.id) { PTAB_ID = p.id; PTAB = PVIEW === "nat" ? "intl" : "overview"; }
  const natN = !p.npc && !(p.nt || {}).retired && pNat(p);
  if (PTAB === "intl" && !natN) PTAB = "overview";
  const nv = PTAB === "intl", q = nv ? ntView(p) : p;
  const A = p.attrs || {}, labels = {pace: "Pace", shooting: "Shooting", passing: "Passing", dribbling: "Dribbling", defending: "Defending", physical: "Physical", mental: "Mental", diving: "Diving", handling: "Handling", kicking: "Kicking", reflexes: "Reflexes", speed: "Speed", positioning: "Positioning"};
  const bar = (k, v) => `<div><span>${labels[k] || esc(k)}</span><span class="bar"><i class="${v >= 90 ? "top" : v >= 80 ? "hi" : v < 50 ? "lo" : ""}" style="width:${Math.max(0, Math.min(99, v))}%"></i></span><b class="mono">${v}</b></div>`;
  const stats = Object.entries(D.stats || {}).map(([s_, rows]) => [s_, rows.find(r => norm(r.name) === norm(p.name))]).filter(x => x[1]);
  const hon = playerHonours(p), honSum = L => L.reduce((t, w) => t + w.n, 0), honN = honSum(hon.team) + honSum(hon.ind);
  const tr = D.transfers.filter(t => norm(t.player) === norm(p.name)).sort((a, b) => b.t - a.t);
  const sub = Object.entries(p.sub || {});
  const ms = pMatches(p), season = Object.keys(D.stats || {}).slice(-1)[0], lg = season && (D.stats[season] || []).find(r => norm(r.name) === norm(p.name));
  const car = stats.reduce((t, [, r]) => ({apps: t.apps + (r.apps || 0), g: t.g + (r.goals || 0), a: t.a + (r.assists || 0)}), {apps: 0, g: 0, a: 0});
  const motm = ms.filter(x => x.motm).length, avgR = ms.length ? ms.reduce((t, x) => t + x.r, 0) / ms.length : 0;
  const dev = (D.meta?.dev || {})[p.dev || p.dev_auto], devTag = dev && (p.dev || p.dev_auto !== "standard") ? `<span class="tag" title="${esc(dev[2])}">${dev[1]} ${esc(dev[0])}</span>` : "";
  const gk = p.pos === "GK", keys = gk ? [["diving", "DIV"], ["handling", "HAN"], ["kicking", "KIC"], ["reflexes", "REF"], ["speed", "SPD"], ["positioning", "POS"]] : [["pace", "PAC"], ["shooting", "SHO"], ["passing", "PAS"], ["dribbling", "DRI"], ["defending", "DEF"], ["physical", "PHY"]];
  const best = sub.slice().sort((a, b) => b[1] - a[1]), lbl = k => (SUB_INFO[k] || [k])[0];
  const fact = (l, v) => v ? `<span><small>${l}</small><b>${v}</b></span>` : "";
  const v_ = p.nt || {};
  // ---- hero
  const hero = `<section class="pp-hero" style="--clubc:${clubColor(p.club)}">
    <div class="pp-stk">${sticker(q)}</div>
    <div class="pp-id">
      <p class="pp-kick">${p.club && p.club !== "Free Agent" ? `${crest(p.club)} ${cLink(p.club)}` : "Free agent"}${p.num ? ` <span class="pp-num">#${p.num}</span>` : ""}<span class="pp-own">${ownerOf(p) ? "<i>OC of</i>" : ""}${ownerChip(p)}</span></p>${p.loan && typeof p.loan === "object" ? `<p class="pp-loan">🔁 On loan from ${crest(p.loan.from)} ${cLink(p.loan.from)}${p.loan.since ? ` since ${esc(p.loan.since)}` : ""} until <b>${esc(loanUntil(p.loan))}</b>${p.loan.buy ? ` · ${p.loan.mandatory ? "must be bought" : "option to buy"} for ${money(p.loan.buy)}` : ""} ${loanRecallBtn(p)}</p>` : p.loan ? `<p class="pp-loan">🔁 On loan</p>` : ""}
      <h1>${esc(p.name)}</h1>
      <p class="pp-line"><b>${esc(nv && v_.pos ? v_.pos : p.pos || "")}</b>${(p.alt || []).length ? `<span class="pp-alt" title="Can also play here">${(p.alt || []).map(esc).join(" · ")}</span>` : ""}${p.nation ? `<span class="pp-nat">${natHtml(p.nation, "name", 3)}</span>` : ""}</p>
      <div class="pp-facts">${fact("Age", p.age ? p.age : "")}${fact("Height", esc(p.height || ""))}${fact("Foot", esc(p.foot || ""))}${fact("Regen of", p.regen ? esc(p.regen) : "")}${fact("Contract", ctText(p))}</div>
    </div>
    <div class="pp-big">
      <div class="pp-ovr"><small>${nv ? "For " + esc(natN) : "Rating"}</small><b>${q.ovr ?? "–"}</b>${nv && q.ovr !== p.ovr ? `<span>club ${p.ovr}</span>` : p.pot && p.pot !== p.ovr ? `<span>potential ${p.pot}</span>` : ""}</div>
      <div class="pp-val"><small>Value</small><b>${money(p.value)}</b></div>
      ${lg ? `<div class="pp-val"><small>${esc(season)}</small><b>${lg.goals}G ${lg.assists}A</b><span>${lg.apps} apps${lg.rating ? " · " + (+lg.rating).toFixed(2) : ""}</span></div>` : ""}
    </div>
    <div class="pp-foot"><div class="pp-tags">${ctTag(p)}${hpTag(p)}${devTag}${p.tier ? `<span class="tag">${esc(p.tier)}</span>` : ""}${p.retired ? '<span class="tag red">Retired</span>' : ""}${p.for_sale ? '<span class="tag red">For sale</span>' : ""}</div>
      <div class="pp-acts">${canPlayer(p) ? `<a class="btn" href="#/edit/player/${encodeURIComponent(p.id)}">✏️ Edit</a>` : ""}<a class="btn ghostbtn" href="#/changes/player/${encodeURIComponent(p.id)}">📈 What changed</a>${ctRenewBtn(p)}${claimBtn("player", p.id, p.name, p.o)}</div></div>
  </section>${p.farewell ? `<p class="farewell">“${esc(p.farewell)}”</p>` : ""}`;
  const tabs = [["overview", "Overview"], ["stats", "Stats"], ["attrs", "Attributes"], ["career", "Career"], ["honours", `Honours${honN ? ` <small>${honN}</small>` : ""}`], ...(natN ? [["intl", `${flagImg(natN)} ${esc(natN)}`]] : [])];
  const nav = `<nav class="pp-tabs" aria-label="Player sections">${tabs.map(([k, l]) => `<button type="button" data-ptab="${k}" class="${PTAB === k ? "cur" : ""}" aria-pressed="${PTAB === k}">${l}</button>`).join("")}</nav>`;
  // ---- sections
  const traits = `<div class="card pp-traits"><h3>Traits and playstyles</h3>${p.traits.length || p.playstyles.length ? `${p.traits.map(t => `<span class="tag">${esc(t)}</span>`).join("")}${p.playstyles.length ? `<div class="pp-ps">${p.playstyles.map(t => `<span class="tag blue">${esc(t)}</span>`).join("")}</div>` : ""}` : `<p class="hint">None yet.</p>`}</div>`;
  const formCard = ms.length || p.form.length ? `<div class="card pp-form"><h3><span>Recent form</span>${ms.length ? `<span class="mono">${avgR.toFixed(2)} avg</span>` : ""}</h3><div class="pp-formrow">${(ms.length ? ms.slice(0, 6).reverse().map(x => ({r: x.r, t: `${x.home ? "" : "@ "}${x.them} ${x.gf}–${x.ga}`, g: x.g, a: x.a})) : p.form.slice(-6).map(f => ({r: +f.r, t: f.m, g: f.g, a: f.a}))).map(x => `<span class="pp-fr ${x.r >= 8 ? "hi" : x.r >= 7 ? "good" : x.r >= 6.4 ? "ok" : "lo"}" title="${esc(x.t)}"><b>${(+x.r).toFixed(1)}</b><small>${x.g ? "⚽".repeat(Math.min(3, x.g)) : ""}${x.a ? "🅰" : ""}</small></span>`).join("")}</div>${ms.length > 1 ? sparkSvg(ms.slice(0, 20).reverse().map(x => x.r)) : ""}</div>` : "";
  const radar = `<div class="card pf-radar pp-radar"><h3>${nv ? "For " + esc(natN) : "At a glance"}</h3>${radarSvg(q.attrs || {}, keys)}
    ${best.length && !nv ? `<div class="pf-best"><div><h4>Best at</h4>${best.slice(0, 5).map(([k, v]) => `<span class="tag hp-fit">${esc(lbl(k))} ${v}</span>`).join("")}</div><div><h4>Weakest at</h4>${best.slice(-4).reverse().map(([k, v]) => `<span class="tag hp-out">${esc(lbl(k))} ${v}</span>`).join("")}</div></div>` : ""}</div>`;
  const overview = `<div class="pp-grid"><div class="pp-col">${radar}${p.personality ? `<div class="card"><h3>Personality</h3><p class="quote">${esc(p.personality)}</p></div>` : ""}</div>
    <div class="pp-col">${formCard}${hpCard(p) || ""}${traits}</div></div>`;
  const tile = (l, v, sub_) => `<div class="pf-tile"><small>${l}</small><b>${v}</b>${sub_ ? `<span>${sub_}</span>` : ""}</div>`;
  const byComp = {}; ms.forEach(x => { const c = byComp[x.comp] ||= {apps: 0, g: 0, a: 0, rs: 0, motm: 0, W: 0, D: 0, L: 0}; c.apps++; c.g += x.g; c.a += x.a; c.rs += x.r; c.motm += x.motm ? 1 : 0; c[x.res]++; });
  const statsTab = `<div class="pf-tiles">${tile("This season", lg ? `${lg.apps} apps` : "–", lg ? `${lg.goals} G · ${lg.assists} A` : "league")}${tile("Career (league)", `${car.apps} apps`, `${car.g} G · ${car.a} A${car.apps ? ` · ${((car.g + car.a) / car.apps).toFixed(2)} per game` : ""}`)}${tile("Simmed matches", ms.length, ms.length ? `${avgR.toFixed(2)} avg rating` : "")}${tile("Player of the match", motm, ms.length ? `${Math.round(motm / ms.length * 100)}% of games` : "")}</div>
    <div class="pp-grid"><div class="card"><h3>By competition</h3>${Object.keys(byComp).length || lg ? `<div class="scroll"><table class="tbl"><thead><tr><th>Competition</th><th class="n">Apps</th><th class="n">G</th><th class="n">A</th><th class="n">W-D-L</th><th class="n">Rtg</th><th class="n">MOTM</th></tr></thead><tbody>
      ${lg ? `<tr><td>${esc(lg.league || "League")} <small class="mute">${esc(season)}</small></td><td class="n">${lg.apps}</td><td class="n">${lg.goals}</td><td class="n">${lg.assists}</td><td class="n">–</td><td class="n">${lg.rating ? (+lg.rating).toFixed(2) : "–"}</td><td class="n">–</td></tr>` : ""}
      ${Object.entries(byComp).sort((a, b) => b[1].apps - a[1].apps).map(([c, x]) => `<tr><td>${esc(c)}</td><td class="n">${x.apps}</td><td class="n">${x.g}</td><td class="n">${x.a}</td><td class="n">${x.W}-${x.D}-${x.L}</td><td class="n">${(x.rs / x.apps).toFixed(2)}</td><td class="n">${x.motm}</td></tr>`).join("")}</tbody></table></div>` : `<p class="hint">No matches on record yet.</p>`}</div>
      <div class="card"><h3>Season by season</h3>${stats.length ? `<table class="tbl"><thead><tr><th>Season</th><th class="n">Apps</th><th class="n">G</th><th class="n">A</th>${gk ? '<th class="n">CS</th>' : ""}<th class="n">Rtg</th></tr></thead><tbody>${stats.slice().reverse().map(([s_, r]) => `<tr><td>${esc(s_)} <small class="mute">${esc(r.club || "")}</small></td><td class="n">${r.apps}</td><td class="n">${r.goals}</td><td class="n">${r.assists}</td>${gk ? `<td class="n">${r.cs}</td>` : ""}<td class="n">${r.rating != null ? (+r.rating).toFixed(2) : "–"}</td></tr>`).join("")}</tbody></table>` : `<p class="hint">No league seasons on record yet.</p>`}</div></div>
    ${ms.length ? `<div class="card" style="margin-top:16px"><h3>Match log <small class="mute">${ms.length} game${ms.length === 1 ? "" : "s"} with a full report</small></h3><div class="scroll"><table class="tbl pf-log"><thead><tr><th>Date</th><th>Competition</th><th>Opponent</th><th class="n">Result</th><th class="n">G</th><th class="n">A</th><th class="n">Rtg</th><th></th></tr></thead><tbody>
      ${ms.slice(0, PFLOG).map(x => `<tr><td class="mute">${x.t ? new Date(x.t * 1000).toLocaleDateString("en-GB", {day: "numeric", month: "short"}) : ""}</td><td>${esc(x.comp)}${x.stage ? ` <small class="mute">${esc(x.stage)}</small>` : ""}</td><td>${x.home ? "" : "@ "}${cLink(x.them)}</td>
        <td class="n"><span class="res res-${x.res}">${x.res}</span> ${x.gf}–${x.ga}</td><td class="n">${x.g || ""}</td><td class="n">${x.a || ""}</td><td class="n"><b class="${x.r >= 8 ? "rt-hi" : x.r < 6.5 ? "rt-lo" : ""}">${x.r.toFixed(1)}</b>${x.motm ? " ⭐" : ""}</td><td>${x.m.id && (x.m.plays || []).length ? `<a href="#/sim/${esc(x.m.id)}">▶</a>` : ""}</td></tr>`).join("")}</tbody></table></div>
      ${ms.length > PFLOG ? `<p><button class="opt" id="pf-more">Show all ${ms.length}</button></p>` : ""}</div>` : ""}`;
  const attrsTab = `<div class="pp-grid"><div class="card"><h3>Attributes</h3><div class="bars">${Object.entries(A).map(([k, v]) => bar(k, v)).join("") || '<div class="empty">No attributes yet.</div>'}</div></div>
    <div class="card"><h3>Detailed attributes</h3>${sub.length ? `<div class="subgroups">${["pace", "shooting", "passing", "dribbling", "defending", "physical", "mental"].map(cat => { const ks = Object.entries(SUB_INFO).filter(([, x]) => x[2] === cat); const have = ks.filter(([k]) => (p.sub || {})[k] != null);
      return have.length ? `<div class="subgroup"><h4>${cat === "mental" ? "Mental" : ATTR_INFO[cat][0]}</h4>${ks.map(([k, [l]]) => { const v = (p.sub || {})[k]; return `<div class="${v == null ? "unset" : ""}"><span>${esc(l)}</span><b class="mono">${v ?? "–"}</b></div>`; }).join("")}</div>` : ""; }).join("")}</div>` : `<p class="hint">None set yet${canPlayer(p) ? ". Add them on the edit page" : ""}.</p>`}</div></div>`;
  const dl = (D.devlog || []).flatMap(e => (e.rows || []).filter(r => norm(r.n) === norm(p.name)).map(r => ({...r, label: e.label, t: e.t, src: e.src}))).reverse();
  const shirts = p.num || (v_.number && !v_.retired) ? `<div class="card pl-shirts"><h3>Shirts</h3><div class="kitshow-row">${p.num ? `<figure>${shirtSvg(kitsOf(p.club).home, {back: true, name: p.shirt || p.name.split(/\s+/).slice(-1)[0], number: p.num, size: 110})}<figcaption>${esc(p.club)} #${p.num}</figcaption></figure>` : ""}${v_.number && !v_.retired ? (() => { const nat = v_.nation || String(p.nation || "").split(/\s*\/\s*/)[0]; return `<figure>${shirtSvg(kitsOf(nat).home, {back: true, name: p.shirt || p.name.split(/\s+/).slice(-1)[0], number: v_.number, size: 110})}<figcaption>${esc(nat)} #${v_.number}</figcaption></figure>`; })() : ""}</div></div>` : "";
  const careerTab = `${p.retired ? "" : transferBox(p)}<div class="pp-grid"><div class="pp-col">
      <div class="card"><h3>Transfer history</h3>${tr.length ? transferRows(tr) : `<p class="hint">No transfers on record yet.</p>`}</div></div>
    <div class="pp-col">${dl.length ? `<div class="card"><h3>Development</h3><ul class="pp-dev">${dl.slice(0, 10).map(r => `<li><span>${esc(r.label || "")}</span><em class="${r.o1 > r.o0 ? "up" : r.o1 < r.o0 ? "down" : ""}">${r.o0} ➜ ${r.o1}</em></li>`).join("")}</ul></div>` : ""}${shirts}</div></div>`;
  const intlTab = nv ? `${ntExtra(q, p)}${(() => { if (!v_.debut && !v_.role && !v_.style && !v_.curve) return ""; return `<div class="card" style="margin-top:16px"><h3>For his country</h3>${v_.debut ? `<p class="hint" style="margin:0 0 6px">Debut: ${esc(v_.debut)}</p>` : ""}${v_.role ? `<p class="hint" style="margin:0 0 6px">${esc({star: "Star man", key: "Key player", regular: "Regular starter", rotation: "Rotation", depth: "Squad depth", prospect: "Prospect"}[v_.role] || v_.role)}</p>` : ""}${v_.style ? `<p class="quote">${esc(v_.style)}</p>` : ""}${v_.curve ? `<div class="ntc-mini">${v_.curve.map((dd, i) => `<span class="${dd > 0 ? "up" : dd < 0 ? "dn" : ""}"><b>${dd > 0 ? "+" : ""}${dd}</b><small>${NTC_LV[i]}</small></span>`).join("")}</div>` : ""}</div>`; })()}
    <div class="card" style="margin-top:16px"><h3>Attributes for ${esc(natN)}</h3><div class="bars">${Object.entries(q.attrs || {}).map(([k, v]) => bar(k, v)).join("")}</div></div>` : "";
  const honBest = (() => { const by = {}; [...hon.team, ...hon.ind].forEach(w => { if (w.s) by[w.s] = (by[w.s] || 0) + w.n; }); return Object.entries(by).sort((a, b) => b[1] - a[1] || String(b[0]).localeCompare(String(a[0])))[0]; })();
  const honTop = hon.ind.map(w => w.name).filter(n => AW_MAJOR.includes(n.toLowerCase())).sort((a, b) => AW_MAJOR.indexOf(a.toLowerCase()) - AW_MAJOR.indexOf(b.toLowerCase()))[0];
  const honSides = new Set(hon.team.map(w => norm(w.club)).filter(Boolean)).size;
  const honoursTab = honN ? `<div class="pf-tiles">${tile("Team trophies", honSum(hon.team), hon.team.length ? `with ${honSides || 1} team${honSides > 1 ? "s" : ""}` : "none yet")}${tile("Individual awards", honSum(hon.ind), hon.ind.length ? (honTop ? `including the ${esc(honTop)}` : "") : "none yet")}${honBest ? tile("Best season", esc(honBest[0]), `${honBest[1]} honour${honBest[1] === 1 ? "" : "s"}`) : ""}</div>
    <div class="hn-stack">${awardsCard(hon.team, "Team trophies", true) || `<div class="card"><h3>Team trophies</h3><p class="hint">No team trophies yet.</p></div>`}${awardsCard(hon.ind, "Individual awards") || `<div class="card"><h3>Individual awards</h3><p class="hint">No individual awards yet.</p></div>`}</div>` : `<div class="card"><div class="empty">No honours on record yet.</div></div>`;
  const body = PTAB === "stats" ? statsTab : PTAB === "attrs" ? attrsTab : PTAB === "career" ? careerTab : PTAB === "honours" ? honoursTab : PTAB === "intl" ? intlTab : overview;
  return `${hero}${nav}<div class="pp-body">${body}</div>`;
};

let SS = {season: null, league: ""};
V.stats = () => {
  const seasons = Object.keys(D.stats || {});
  if (!seasons.length) return `<h1 class="page">Stats</h1><div class="empty">No season stats yet.</div>`;
  SS.season ||= seasons[seasons.length - 1];
  const LINE = {GK: "gk", RB: "def", LB: "def", CB: "def", RWB: "def", LWB: "def", CDM: "mid", CM: "mid", CAM: "mid", RM: "mid", LM: "mid", RW: "att", LW: "att", CF: "att", ST: "att"};
  const cupSeason = (D.cups || {}).season === SS.season, comps = cupSeason ? Object.entries((D.cups || {}).comps || {}) : [];
  const scope = cupSeason ? (SS.comp || "league") : "league";
  const fromCups = kind => { const keys = comps.filter(([k, c]) => (kind === "all" ? c.kind === "euro" || c.kind === "cup" : c.kind === kind) && (!SS.sub || SS.sub === k)).map(([k]) => k);
    const mids = new Set(keys.flatMap(k => ((D.cups.comps[k] || {}).fixtures || []).map(f => f.mid).filter(Boolean)));
    const A = {}; (D.matches || []).filter(m => mids.has(m.id)).forEach(m => {
      const conc = {home: m.score.away, away: m.score.home};
      (m.rt || []).forEach(([n, sd, r, g, a]) => { const p = findP(n) || {}, x = A[n] ||= {name: n, club: sd === "home" ? m.home : m.away, league: "", pos: p.pos || "", apps: 0, goals: 0, assists: 0, cs: 0, yel: 0, red: 0, rsum: 0};
        x.apps++; x.goals += g || 0; x.assists += a || 0; x.rsum += +r || 0; if (x.pos === "GK" && conc[sd] === 0) x.cs++; });
      (m.events || []).forEach(e => { const x = A[e.who]; if (x && e.t === "yellow") x.yel++; if (x && e.t === "red") x.red++; }); });
    return Object.values(A).map(x => ({...x, rating: x.apps ? x.rsum / x.apps : 0})); };
  const merge = (a, b) => { const M = {}; [...a, ...b].forEach(r => { const x = M[r.name] ||= {...r, apps: 0, goals: 0, assists: 0, cs: 0, yel: 0, red: 0, rsum: 0}; ["apps", "goals", "assists", "cs", "yel", "red"].forEach(k => x[k] += r[k] || 0); x.rsum += (r.rating || 0) * (r.apps || 0); });
    return Object.values(M).map(x => ({...x, rating: x.apps ? x.rsum / x.apps : 0})); };
  const base = (D.stats[SS.season] || []).filter(r => !(findP(r.name) || {}).npc);
  const all = (scope === "league" ? base : scope === "europe" ? fromCups("euro") : scope === "cups" ? fromCups("cup") : merge(base.filter(r => !SS.league || r.league === SS.league), fromCups("all"))).filter(r => !(findP(r.name) || {}).npc && !/^NPC\b/.test(r.name));
  const rows = all.filter(r => (scope !== "league" || !SS.league || r.league === SS.league) && (!SS.line || LINE[r.pos] === SS.line)).map(r => ({...r, ga: (r.goals || 0) + (r.assists || 0), gpg: r.apps ? (r.goals || 0) / r.apps : 0}));
  const pic = r => { const p = findP(r.name); return p && (p.img) ? `<span class="sx-pic" style="background-image:url('${esc(p.img)}')"></span>` : `<span class="sx-pic none">${esc((r.name || "?").replace(/["“”].*?["“”]/g, " ").split(/\s+/).filter(Boolean).map(w => w[0]).slice(0, 2).join("").toUpperCase())}</span>`; };
  const link = r => { const p = findP(r.name); return p ? `#/player/${encodeURIComponent(p.id)}` : "#/stats"; };
  const board = (title, k, opt = {}) => {
    const L = rows.filter(r => r[k] && (!opt.min || r.apps >= opt.min)).sort((a, b) => b[k] - a[k] || a.apps - b.apps).slice(0, 10), fmt = opt.fmt || (v => v);
    if (!L.length) return `<article class="sx"><header><h3>${title}</h3></header><p class="mute">Nobody yet.</p></article>`;
    const [a, ...rest] = L, top = a[k];
    return `<article class="sx" style="--tc:${clubColor(a.club)}"><header><h3>${title}</h3>${opt.note ? `<small>${opt.note}</small>` : ""}</header>
      <a class="sx-hero" href="${link(a)}">${pic(a)}<span class="sx-hn"><small>No. 1</small><b>${esc(a.name)}</b><em>${crest(a.club)}${esc(a.club || "")} · ${esc(a.pos || "")}</em></span><span class="sx-big">${fmt(top)}</span></a>
      <ol class="sx-list" start="2">${rest.map((r, i) => `<li><a href="${link(r)}"><span class="sx-n">${i + 2}</span>${crest(r.club)}<span class="sx-nm"><b>${esc(r.name)}</b><small>${esc(r.club || "")} · ${r.apps} apps</small></span><span class="sx-bar"><i style="width:${Math.max(6, r[k] / top * 100)}%"></i></span><span class="sx-v">${fmt(r[k])}</span></a></li>`).join("")}</ol></article>`;
  };
  const tot = k => rows.reduce((t, r) => t + (r[k] || 0), 0), lgs = [...new Set(base.map(r => r.league))].filter(Boolean);
  return `<header class="pl-hero"><div><h1 class="page">Stats</h1><p class="sub">Season ${esc(SS.season)}, ${scope === "league" ? "league games, from every logged and simulated game" : scope === "europe" ? "Champions League, Europa League and Conference League games" : scope === "cups" ? "domestic cup games" : "every competition: league, Europe and domestic cups"}.</p></div>
    <div class="pl-stats"><span><b>${tot("goals")}</b><small>goals</small></span><span><b>${tot("assists")}</b><small>assists</small></span><span><b>${rows.length}</b><small>footballers</small></span><span><b>${tot("red")}</b><small>red cards</small></span></div></header>
  <div class="card sx-filters">
    <div class="sx-row"><span class="sx-lab">Season</span><nav class="res-comps">${seasons.map(x => `<button type="button" data-s="${esc(x)}" class="${x === SS.season ? "on" : ""}">${esc(x)}</button>`).join("")}</nav></div>
    ${cupSeason ? `<div class="sx-row"><span class="sx-lab">Competition</span><nav class="res-comps">${[["league", "🏟️", "League"], ["europe", "🌍", "Europe"], ["cups", "🏆", "Domestic cups"], ["all", "Σ", "All competitions"]].map(([k, ic, l]) => `<button type="button" data-scope="${k}" class="${scope === k ? "on" : ""}"><span>${ic}</span>${l}</button>`).join("")}</nav></div>` : ""}
    <div class="sx-row"><span class="sx-lab">${scope === "europe" ? "Europe" : scope === "cups" ? "Cup" : "League"}</span>${scope === "europe" || scope === "cups" ? `<nav class="res-comps"><button type="button" data-sub="" class="${SS.sub ? "" : "on"}"><span>${scope === "europe" ? "🌍" : "🏆"}</span>${scope === "europe" ? "All of Europe" : "All cups"}</button>${comps.filter(([, c]) => c.kind === (scope === "europe" ? "euro" : "cup")).map(([k, c]) => `<button type="button" data-sub="${esc(k)}" class="${SS.sub === k ? "on" : ""}"><span>${cupIcon(k)}</span>${esc(c.name)}</button>`).join("")}</nav>`
      : `<nav class="res-comps"><button type="button" data-l="" class="${SS.league ? "" : "on"}"><span>🌍</span>All leagues</button>${LEAGUES.filter(l => lgs.includes(l)).map(l => `<button type="button" data-l="${esc(l)}" class="${SS.league === l ? "on" : ""}"><span>${lgFlag(l)}</span>${esc(l)}</button>`).join("")}</nav>`}</div>
    <div class="sx-row"><span class="sx-lab">Position</span><nav class="res-comps">${[["", "Everyone"], ["att", "Attackers"], ["mid", "Midfielders"], ["def", "Defenders"], ["gk", "Keepers"]].map(([k, l]) => `<button type="button" data-line="${k}" class="${(SS.line || "") === k ? "on" : ""}">${l}</button>`).join("")}</nav></div></div>
  <div class="sx-grid">${board("Goals", "goals")}${board("Assists", "assists")}${board("Goals + assists", "ga")}${board("Average rating", "rating", {min: 10, fmt: v => (+v).toFixed(2), note: "10+ games"})}
    ${board("Clean sheets", "cs")}${board("Goals per game", "gpg", {min: 10, fmt: v => v.toFixed(2), note: "10+ games"})}${board("Most games", "apps")}${board("Yellow cards", "yel")}${board("Red cards", "red")}</div>
  <h2 class="sec">Everyone</h2><div class="card sx-full">${(() => { const k = SS.sort || "ga", L = rows.slice().sort((a, b) => (b[k] ?? 0) - (a[k] ?? 0)).slice(0, SS.n || 50), H = [["apps", "Apps"], ["goals", "G"], ["assists", "A"], ["ga", "G+A"], ["cs", "CS"], ["yel", "🟨"], ["red", "🟥"], ["rating", "Rtg"]];
      return `<div class="scroll"><table class="tbl"><thead><tr><th class="pos">#</th><th>Name</th><th>Club</th><th>Pos</th>${H.map(([c, l]) => `<th class="n sort${k === c ? " sorted" : ""}" data-sk="${c}">${l}</th>`).join("")}</tr></thead><tbody>
        ${L.map((r, i) => `<tr><td class="pos">${i + 1}</td><td><a href="${link(r)}">${esc(r.name)}</a></td><td class="clubcell"><span class="cc-in">${crest(r.club)}<span class="cc-name">${esc(r.club || "")}</span></span></td><td class="mono">${esc(r.pos || "")}</td>${H.map(([c]) => `<td class="n${k === c ? " pts" : ""}">${c === "rating" ? (+r.rating || 0).toFixed(2) : r[c] || 0}</td>`).join("")}</tr>`).join("")}</tbody></table></div>
        ${rows.length > L.length ? `<p class="pl-more"><button class="btn" type="button" id="sx-more">Show more</button></p>` : ""}`; })()}</div>`;
};

/* ---------------- One match: FIFA-style full-time page with tabs ---------------- */
let MT = "sum";
V.match = id => {
  const m = (D.matches || []).find(x => x.id === decodeURIComponent(id || ""));
  if (!m) return `<div class="empty">That match isn't in the archive. <a href="#/results">Back to results</a></div>`;
  const hc = clubColor(m.home), ac = clubColor(m.away), T = m.ts || {home: {}, away: {}}, H = T.home || {}, A = T.away || {}, ph = m.poss != null ? Math.round(m.poss) : null;
  const motm = typeof m.motm === "string" ? m.motm : (m.motm || {}).name || "", nm = n => String(n || "").replace(/\s*\(.*\)$/, "");
  const ev = (m.events || []).slice().sort((a, b) => (a.min || 0) - (b.min || 0));
  const ic = e => ({goal: "⚽", pen_goal: "⚽ (P)", own_goal: "⚽ (OG)", yellow: "🟨", red: "🟥", sub: "🔁"})[e.t] || "•";
  const scorers = sd => ev.filter(e => e.side === sd && /goal/.test(e.t)).map(e => `<li>${ftPL(e.who, esc(nm(e.who)))} <span>${e.min}'${e.t === "pen_goal" ? " (P)" : e.t === "own_goal" ? " (OG)" : ""}</span></li>`).join("");
  const rt = sd => (m.rt || []).filter(r => r[1] === sd).sort((a, b) => b[2] - a[2]);
  const rc = r => r >= 8 ? "h" : r >= 7 ? "m" : r >= 6 ? "n" : "l";
  const pct = x => x.passes ? Math.round((x.passes_ok || 0) / x.passes * 100) : 0;
  const bar = (l, a, b, suf = "") => { const x = +a || 0, y = +b || 0, t = x + y || 1; return `<div class="mt-st"><b class="${x > y ? "lead" : ""}">${a}${suf}</b><div><small>${l}</small><span class="mt-bars"><span><i style="width:${x / t * 100}%;background:${hc}"></i></span><span><i style="width:${y / t * 100}%;background:${ac}"></i></span></span></div><b class="${y > x ? "lead" : ""}">${b}${suf}</b></div>`; };
  const stats = [ph != null ? bar("Possession", ph, 100 - ph, "%") : "", bar("Shots", H.shots || 0, A.shots || 0), bar("Shots on target", H.sot || 0, A.sot || 0), bar("Passes", H.passes || 0, A.passes || 0), bar("Pass accuracy", pct(H), pct(A), "%"),
    bar("Tackles won", H.tackles_won || 0, A.tackles_won || 0), bar("Corners", H.corners || 0, A.corners || 0), bar("Fouls", H.fouls || 0, A.fouls || 0), bar("Offsides", H.offsides || 0, A.offsides || 0), bar("Yellow cards", H.yellows || 0, A.yellows || 0), bar("Red cards", H.reds || 0, A.reds || 0)].join("");
  const sh = sd => (m.shapes || {})[sd] || [], xi = sd => (m.xi || {})[sd] || [];
  const lineup = sd => { const s_ = sh(sd), R = Object.fromEntries(rt(sd).map(r => [r[0], r[2]]));
    return `<div class="mt-lu"><h4>${crest(sd === "home" ? m.home : m.away)} ${esc(sd === "home" ? m.home : m.away)}${s_[0] ? ` <small>${esc(s_[0])}</small>` : ""}</h4><ul>${xi(sd).map((n, i) => `<li><span class="mono">${esc((s_[1] || [])[i] || (findP(n) || {}).pos || "")}</span><b>${ftPL(n, esc(nm(n)))}</b>${R[n] != null ? `<em class="rt r${rc(R[n])}">${(+R[n]).toFixed(1)}</em>` : ""}${n === motm ? " ★" : ""}</li>`).join("") || `<li class="mute">No line-up saved.</li>`}</ul></div>`; };
  const ratings = sd => `<div class="mt-lu"><h4>${crest(sd === "home" ? m.home : m.away)} ${esc(sd === "home" ? m.home : m.away)}</h4><ul>${rt(sd).map(([n, , r, g, a]) => `<li class="${n === motm ? "mt-potm" : ""}"><em class="rt r${rc(r)}">${(+r).toFixed(1)}</em><b>${ftPL(n, esc(nm(n)))}</b><span class="mt-ga">${"⚽".repeat(g || 0)}${"🅰️".repeat(a || 0)}</span>${n === motm ? `<span class="mt-star">★ POTM</span>` : ""}</li>`).join("") || `<li class="mute">No ratings.</li>`}</ul></div>`;
  const pst = sd => { const L = rt(sd); if (!m.pst || !L.length) return ""; return `<div class="scroll"><table class="tbl mt-pst"><thead><tr><th>${esc(sd === "home" ? m.home : m.away)}</th><th class="n">Rtg</th><th class="n">G</th><th class="n">A</th><th class="n" title="Shots (on target)">Sh</th><th class="n" title="Key passes">KP</th><th class="n" title="Passes completed / attempted">Pass</th><th class="n" title="Tackles won">Tkl</th><th class="n" title="Interceptions">Int</th><th class="n" title="Dribbles won">Drb</th><th class="n" title="Aerials won">Air</th><th class="n" title="Saves">Sv</th></tr></thead><tbody>
    ${L.map(([n, , r, g, a]) => { const x = m.pst[n] || []; return `<tr class="${n === motm ? "is-motm" : ""}"><td>${ftPL(n, esc(nm(n)))}</td><td class="n"><b>${(+r).toFixed(1)}</b></td><td class="n">${g || ""}</td><td class="n">${a || ""}</td><td class="n">${x[0] ? `${x[0]} (${x[1]})` : ""}</td><td class="n">${x[2] || ""}</td><td class="n">${x[3] ? `${x[4]}/${x[3]}` : ""}</td><td class="n">${x[5] || ""}</td><td class="n">${x[6] || ""}</td><td class="n">${x[7] || ""}</td><td class="n">${x[10] || ""}</td><td class="n">${x[8] || ""}</td></tr>`; }).join("")}</tbody></table></div>`; };
  const mp = motm && findP(motm), mrt = (m.rt || []).find(r => r[0] === motm);
  const tabs = [["sum", "Summary"], ["stats", "Stats"], ["rt", "Ratings"], ["lu", "Line-ups"], ["ps", "Player stats"], ["com", "Commentary"]].filter(([k]) => k !== "com" || (m.plays || []).length).filter(([k]) => k !== "ps" || (m.pst && (m.rt || []).length));
  if (!tabs.some(([k]) => k === MT)) MT = "sum";
  const tl = ev.filter(e => ["goal", "pen_goal", "own_goal", "yellow", "red", "sub"].includes(e.t)).map(e => `<li class="${e.side === "away" ? "a" : "h"} t-${e.t}"><span class="mt-min">${e.min || 0}'</span><span class="mt-ev">${ic(e)} ${e.t === "sub" ? `${ftPL(e.on, esc(nm(e.on)))} <small>for ${esc(nm(e.off))}</small>` : ftPL(e.who, esc(nm(e.who)))}${e.assist ? ` <small>assist ${esc(nm(e.assist))}</small>` : ""}</span></li>`).join("");
  return `<p class="mt-back"><a href="#/results">← Results</a></p>
  <section class="mt-head" style="--hc:${hc};--ac:${ac}"><div class="mt-top"><span class="mt-comp">${ftCompLogo(m.comp)}<b>${esc(m.comp || "Friendly")}</b></span><span>${date(m.t)}${m.weather ? ` · ${esc(m.weather)}` : ""}</span></div>
    <div class="mt-row"><div class="mt-side">${ftCL(m.home, crest(m.home))}<b>${ftCL(m.home, esc(m.home))}</b><ul>${scorers("home")}</ul></div>
      <div class="mt-score"><b>${m.score.home}</b><i>-</i><b>${m.score.away}</b><span class="mt-ft">${m.pens ? `${m.pens[0]}–${m.pens[1]} ON PENS` : m.aet ? "AFTER EXTRA TIME" : "FULL-TIME"}</span></div>
      <div class="mt-side">${ftCL(m.away, crest(m.away))}<b>${ftCL(m.away, esc(m.away))}</b><ul>${scorers("away")}</ul></div></div>
    <div class="mt-acts"><a class="btn" href="#/sim/${encodeURIComponent(m.id)}">▶ Watch replay</a></div></section>
  <nav class="seg mt-tabs" role="tablist">${tabs.map(([k, l]) => `<button type="button" role="tab" data-mt="${k}" class="${MT === k ? "on" : ""}">${l}</button>`).join("")}</nav>
  <div class="mt-pane" data-p="sum"${MT === "sum" ? "" : " hidden"}><div class="mt-sum">
    <div class="card"><h3>Timeline</h3><ul class="mt-tl">${tl || `<li class="mute">Nothing logged.</li>`}</ul></div>
    <div class="mt-sumr">${motm ? `<a class="card mt-motm" ${mp ? `href="#/player/${encodeURIComponent(mp.id)}"` : ""} style="--tc:${clubColor(mp ? mp.club : m.home)}">${mp && (mp.act || mp.img) ? `<span class="mt-motm-pic" style="background-image:url('${esc(mp.act || mp.img)}')"></span>` : ""}<span class="mt-motm-t"><small>PLAYER OF THE MATCH</small><b>${esc(nm(motm))}</b>${mrt ? `<em>${(+mrt[2]).toFixed(1)} rating${mrt[3] ? ` · ${mrt[3]} goal${mrt[3] > 1 ? "s" : ""}` : ""}${mrt[4] ? ` · ${mrt[4]} assist${mrt[4] > 1 ? "s" : ""}` : ""}</em>` : ""}</span></a>` : ""}
      <div class="card"><h3>Key stats</h3>${[ph != null ? bar("Possession", ph, 100 - ph, "%") : "", bar("Shots", H.shots || 0, A.shots || 0), bar("Shots on target", H.sot || 0, A.sot || 0)].join("")}</div></div></div></div>
  <div class="mt-pane" data-p="stats"${MT === "stats" ? "" : " hidden"}><div class="card mt-stats"><div class="mt-stats-h"><span>${crest(m.home)} ${esc(m.home)}</span><span>${esc(m.away)} ${crest(m.away)}</span></div>${stats}</div></div>
  <div class="mt-pane" data-p="rt"${MT === "rt" ? "" : " hidden"}><div class="mt-two">${ratings("home")}${ratings("away")}</div></div>
  <div class="mt-pane" data-p="lu"${MT === "lu" ? "" : " hidden"}><div class="mt-two">${lineup("home")}${lineup("away")}</div></div>
  <div class="mt-pane" data-p="ps"${MT === "ps" ? "" : " hidden"}><div class="card">${pst("home")}${pst("away")}</div></div>
  <div class="mt-pane" data-p="com"${MT === "com" ? "" : " hidden"}><div class="card mt-com">${(m.plays || []).filter(p => p[1] !== "info" || true).map(([mi, k, t]) => `<p class="k-${k}"><span>${mi}'</span>${esc(String(t).replace(/^\S+\s+\d+'\s*/, "")).replace(/\n/g, "<br>")}</p>`).join("")}</div></div>`;
};
/* ---------------- What changed: a club's or an OC's numbers over time, rebuilt from the change feed ---------------- */
let CHG = null, CHP = {span: 7};
const CH_ATTR = {pace: "Pace", shooting: "Shooting", passing: "Passing", dribbling: "Dribbling", defending: "Defending", physical: "Physical", diving: "Diving", handling: "Handling", kicking: "Kicking", reflexes: "Reflexes", speed: "Speed", positioning: "Positioning"};
const chLabel = f => f === "ovr" ? "Rating" : f === "pot" ? "Potential" : f === "club" ? "Club" : f === "pos" ? "Position" : f === "alt" ? "Other positions" : f === "ret" ? "Retired" : f === "lineup" ? "Line-up" : f === "formation" ? "Formation" : f === "manager" ? "Manager" : f === "league" ? "League" : f === "new" ? "Added" : f === "attrs" ? "Attributes" : f.startsWith("a.") ? (CH_ATTR[f.slice(2)] || f.slice(2)) : f;
const chVal = v => v == null ? "–" : Array.isArray(v) ? (v.length ? v.join(", ") : "none") : v === true ? "yes" : v === false ? "no" : String(v);
// players as they were at time T: undo every change made after T
function chPast(T) {
  const P = {}; D.players.forEach(p => P[p.id] = {...p, attrs: {...(p.attrs || {})}, alt: [...(p.alt || [])]});
  const C = {}; D.clubs.forEach(c => C[c.id] = {...c, lineup: c.lineup ? {...c.lineup, players: [...(c.lineup.players || [])]} : c.lineup});
  const ev = CHG.events.filter(e => e.t > T && e.a !== undefined).sort((a, b) => b.t - a.t);
  for (const e of ev) {
    if (e.k === "p" && P[e.id]) { const p = P[e.id]; if (e.f === "new") { p._new = true; continue; } if (e.a == null && !["pot"].includes(e.f)) { if (e.f === "ovr" || e.f.startsWith("a.") || e.f === "attrs") p._unknown = true; continue; }
      if (e.f.startsWith("a.")) p.attrs[e.f.slice(2)] = e.a; else if (e.f === "ret") p.retired = e.a; else p[e.f] = e.a; }
    if (e.k === "c" && C[e.id]) { const c = C[e.id]; if (e.f === "lineup") { if (Array.isArray(e.a)) { c.lineup = {...(c.lineup || {}), players: e.a}; } else c._luUnknown = true; }
      else if (e.f === "formation") { const F = D.meta?.formations || {}; c.lineup = {...(c.lineup || {}), formation: e.a, shape: F[e.a] || (c.lineup || {}).shape}; } else c[e.f] = e.a; }
  }
  return {P, C};
}
V.changes = (kind, id) => {
  if (!CHG) { setTimeout(async () => { try { CHG = await fetch("changes.json?x=" + (D.built || ""), {cache: "no-cache"}).then(r => r.json()); } catch (e) { CHG = {events: [], since: 0}; } route(); }, 0); return `<p class="hint">Loading the change history…</p>`; }
  id = decodeURIComponent(id || "");
  const now = Date.now() / 1000, T = CHP.span ? now - CHP.span * 86400 : 0, since = CHG.since || 0;
  const spans = [[1, "24 hours"], [7, "7 days"], [30, "30 days"], [0, "Everything"]];
  const ctl = `<span class="seg ch-span">${spans.map(([d, l]) => `<button type="button" data-span="${d}" class="${CHP.span === d ? "on" : ""}">${l}</button>`).join("")}</span>`;
  const note = `<p class="hint">Tracked since ${new Date(since * 1000).toLocaleDateString("en-GB", {day: "numeric", month: "short"})}. Changes from before that, and edits older than the bot's edit log, can't be shown. ${CHG.events.some(e => e.by) ? "" : ""}</p>`;
  const evRow = e => `<li><time>${new Date(e.t * 1000).toLocaleString("en-GB", {day: "numeric", month: "short", hour: "2-digit", minute: "2-digit"})}</time><span class="ch-what">${e.k === "p" && kind !== "player" ? `${pLink(e.n)} · ` : ""}<b>${esc(chLabel(e.f))}</b>${e.f === "new" ? " to the archive" : e.a == null && e.b == null ? " edited" : ` <s>${esc(chVal(e.a))}</s> → <b class="ch-to">${esc(chVal(e.b))}</b>`}${typeof e.a === "number" && typeof e.b === "number" && e.a !== e.b ? ` <span class="${e.b > e.a ? "up" : "down"}">${e.b > e.a ? "▲ +" : "▼ "}${e.b - e.a}</span>` : ""}</span>${e.by ? `<span class="ch-by">by ${esc(e.by)}</span>` : ""}</li>`;
  if (kind === "player") {
    const p = D.players.find(x => x.id === id); if (!p) return `<div class="empty">That OC isn't in the archive.</div>`;
    const ev = CHG.events.filter(e => e.k === "p" && e.id === id && e.t > T).sort((a, b) => b.t - a.t), old = chPast(T).P[id] || p;
    const rows = Object.keys(CH_ATTR).filter(k => (p.attrs || {})[k] != null || (old.attrs || {})[k] != null).map(k => { const a = (old.attrs || {})[k], b = (p.attrs || {})[k]; return [CH_ATTR[k], a, b]; });
    return `<p><a href="#/player/${encodeURIComponent(p.id)}">← ${esc(p.name)}</a></p><header class="pl-hero"><div><h1 class="page">What changed: ${esc(p.name)}</h1><p class="sub">Their numbers now, compared with ${CHP.span ? `${CHP.span === 1 ? "24 hours" : CHP.span + " days"} ago` : "when tracking started"}.</p></div>${ctl}</header>
      <div class="ch-cmp"><div class="ch-big"><small>Then</small><b>${old.ovr ?? "–"}</b><em>${esc(old.pos || "")} · ${esc(old.club || "")}</em></div><div class="ch-arrow">→</div><div class="ch-big now"><small>Now</small><b>${p.ovr}</b><em>${esc(p.pos || "")} · ${esc(p.club || "")}</em></div>
        ${old.ovr != null && p.ovr !== old.ovr ? `<div class="ch-delta ${p.ovr > old.ovr ? "up" : "down"}">${p.ovr > old.ovr ? "▲ +" : "▼ "}${p.ovr - old.ovr}</div>` : `<div class="ch-delta">No change</div>`}</div>
      ${old._unknown ? `<p class="hint">Some of these edits happened before full tracking started, so only the rating change is known for them, not every attribute.</p>` : ""}
      <div class="grid g2"><div class="card"><h3>Attributes</h3><table class="adm-cmp"><thead><tr><th>What</th><th>Then</th><th>Now</th><th></th></tr></thead><tbody>${rows.map(([l, a, b]) => `<tr><td class="adm-f">${l}</td><td${a !== b ? ` class="adm-old"` : ""}>${a ?? "–"}</td><td${a !== b ? ` class="adm-to"` : ""}>${b ?? "–"}</td><td class="adm-d">${a != null && b != null && a !== b ? `<span class="${b > a ? "up" : "down"}">${b > a ? "▲ +" : "▼ "}${b - a}</span>` : ""}</td></tr>`).join("")}</tbody></table></div>
        <div class="card"><h3>Every change</h3><ul class="ch-feed">${ev.map(evRow).join("") || `<li class="mute">Nothing changed in this time.</li>`}</ul></div></div>${note}`;
  }
  const c = D.clubs.find(x => x.id === id); if (!c) return `<div class="empty">That club isn't in the archive.</div>`;
  const past = chPast(T), oc = past.C[id] || c;
  const nowSq = D.players.filter(p => norm(p.club) === norm(c.name) && !p.retired), oldSq = Object.values(past.P).filter(p => norm(p.club) === norm(c.name) && !p.retired && !p._new);
  const [xiN] = currentXi(c, nowSq), [xiO] = currentXi(oc, oldSq), rN = xiN.length ? xiScore(xiN) : 0, rO = xiO.length ? xiScore(xiO) : 0;
  const ids = new Set([...nowSq, ...oldSq].map(p => p.id)), inn = nowSq.filter(p => !oldSq.some(o => o.id === p.id)), out = oldSq.filter(o => !nowSq.some(p => p.id === o.id));
  const moved = [...ids].map(i => [past.P[i], D.players.find(p => p.id === i)]).filter(([o, n]) => o && n && norm(n.club) === norm(c.name) && norm(o.club) === norm(c.name) && o.ovr !== n.ovr).sort((a, b) => Math.abs(b[1].ovr - b[0].ovr) - Math.abs(a[1].ovr - a[0].ovr));
  const xiNames = xi => xi.map(([pos, s_]) => s_ ? s_[0].name : null).filter(Boolean), xn = xiNames(xiN), xo = xiNames(xiO);
  const contrib = xiN.map(([pos, s_], i) => { const o = xiO[i]; return [pos, s_, o && o[1]]; });
  const names = new Set(nowSq.concat(oldSq).map(p => p.name)), ev = CHG.events.filter(e => e.t > T && ((e.k === "c" && e.id === id) || (e.k === "p" && (names.has(e.n) || norm(e.a) === norm(c.name) || norm(e.b) === norm(c.name))))).sort((a, b) => b.t - a.t);
  return `<p><a href="#/club/${encodeURIComponent(c.id)}">← ${esc(c.name)}</a></p><header class="pl-hero"><div><h1 class="page">${crest(c.name)} What changed</h1><p class="sub">${esc(c.name)} now, compared with ${CHP.span ? `${CHP.span === 1 ? "24 hours" : CHP.span + " days"} ago` : "when tracking started"}.</p></div>${ctl}</header>
    <div class="ch-cmp" style="--tc:${clubColor(c.name)}"><div class="ch-big"><small>Team rating then</small><b>${rO ? rO.toFixed(1) : "–"}</b><em>${esc((oc.lineup || {}).formation || "")}</em></div><div class="ch-arrow">→</div><div class="ch-big now"><small>Team rating now</small><b>${rN ? rN.toFixed(1) : "–"}</b><em>${esc((c.lineup || {}).formation || "")}</em></div>
      <div class="ch-delta ${rN > rO + .05 ? "up" : rN < rO - .05 ? "down" : ""}">${Math.abs(rN - rO) < .05 ? "No change" : `${rN > rO ? "▲ +" : "▼ "}${(rN - rO).toFixed(1)}`}</div></div>
    ${oc._luUnknown ? `<p class="hint">The line-up was edited before full tracking started, so the old line-up is shown as it is now.</p>` : ""}
    <div class="grid g2">
      <div class="card"><h3>Why it moved</h3><ul class="ch-why">
        ${inn.map(p => `<li class="in">➕ ${pLink(p.name)} joined <span>${p.ovr} ${esc(p.pos)}</span></li>`).join("")}
        ${out.map(p => `<li class="out">➖ ${pLink(p.name)} left <span>${p.ovr} ${esc(p.pos)}</span></li>`).join("")}
        ${moved.map(([o, n]) => `<li class="${n.ovr > o.ovr ? "in" : "out"}">${n.ovr > o.ovr ? "📈" : "📉"} ${pLink(n.name)} <span>${o.ovr} → <b>${n.ovr}</b> (${n.ovr > o.ovr ? "+" : ""}${n.ovr - o.ovr})</span>${xn.includes(n.name) ? ` <em class="tag">in the XI</em>` : ""}</li>`).join("")}
        ${xn.filter(n => !xo.includes(n)).map(n => `<li class="in">⬆️ ${pLink(n)} came into the XI</li>`).join("")}${xo.filter(n => !xn.includes(n)).map(n => `<li class="out">⬇️ ${pLink(n)} dropped out of the XI</li>`).join("")}
        ${(oc.lineup || {}).formation !== (c.lineup || {}).formation ? `<li>📐 Formation ${esc((oc.lineup || {}).formation || "–")} → <b>${esc((c.lineup || {}).formation || "–")}</b></li>` : ""}
        ${oc.manager !== c.manager ? `<li>🧑‍💼 Manager ${esc(oc.manager || "none")} → <b>${esc(c.manager || "none")}</b></li>` : ""}
        </ul>${!inn.length && !out.length && !moved.length && xn.join() === xo.join() ? `<p class="mute">Nothing changed in this time.</p>` : ""}</div>
      <div class="card"><h3>Best XI, slot by slot</h3><table class="adm-cmp"><thead><tr><th>Slot</th><th>Then</th><th>Now</th><th></th></tr></thead><tbody>${contrib.map(([pos, n, o]) => { const a = o ? o[1] : null, b = n ? n[1] : null;
        return `<tr><td class="adm-f">${esc(pos)}</td><td${a !== b ? ` class="adm-old"` : ""}>${o ? `${esc(o[0].name)} <small>${a}</small>` : "NPC"}</td><td${a !== b ? ` class="adm-to"` : ""}>${n ? `${esc(n[0].name)} <small>${b}</small>` : "NPC"}</td><td class="adm-d">${a != null && b != null && a !== b ? `<span class="${b > a ? "up" : "down"}">${b > a ? "▲ +" : "▼ "}${b - a}</span>` : ""}</td></tr>`; }).join("")}</tbody></table></div></div>
    <div class="card" style="margin-top:14px"><h3>Every change</h3><ul class="ch-feed">${ev.map(evRow).join("") || `<li class="mute">Nothing changed in this time.</li>`}</ul></div>${note}`;
};
/* ---------------- Live: follows the match running in Discord (live.json, pushed by Kairo about once a minute) ---------------- */
let LIVE_D = null, LIVE_T = 0, LIVE_TICK = null, LIVE_SEL = "";
const BD_ORD = st => ["shortlist", "voting", "revealing", "done"].indexOf(st);   // a stale copy of the ceremony never replaces a newer one
async function liveLoad() {
  try {     // the live branch on GitHub is the fresh copy; the site's own live.json is the fallback
    const get = u => fetch(u, {cache: "no-store"}).then(r => r.ok ? r.json() : null).catch(() => null);
    const [a, b] = await Promise.all([get("https://raw.githubusercontent.com/LDusser/ssa-archive/live/live.json?x=" + Date.now()), get("live.json?x=" + Date.now())]);
    const d = [a, b].filter(Boolean).sort((x, y) => (y.t || 0) - (x.t || 0))[0] || {matches: []}; LIVE_D = d; LIVE_T = Date.now(); }
  catch (e) { LIVE_D ||= {matches: []}; }
  const n = $("#nav-live"); if (n) n.hidden = !(LIVE_D.matches || []).length;
  const lb = LIVE_D.bdor, lbOk = lb && (!lb.test || can(me(), "bdor_run") || can(me(), "bdor_vote")); if (lbOk && (!D.bdor || (D.bdor.season === lb.season && !!D.bdor.test === !!lb.test && ((lb.step || 0) > (D.bdor.step || 0) || ((lb.step || 0) === (D.bdor.step || 0) && BD_ORD(lb.status) >= BD_ORD(D.bdor.status) && (lb.status !== D.bdor.status || JSON.stringify(lb.ballots) !== JSON.stringify(D.bdor.ballots))))))) { if (D.bdor && (lb.step || 0) > (D.bdor.step || 0)) bdLog(`live: step ${lb.step} arrived`); D.bdor = lb; if (/^#\/ballon/.test(location.hash) && !document.getElementById("bdrv")) keepY(route); }
  if (/^#\/live/.test(location.hash) && !document.querySelector(".lv-roll details[open]")) keepY(route);
}
function liveStart() { liveLoad(); clearInterval(LIVE_TICK); LIVE_TICK = setInterval(() => { if (!document.hidden) liveLoad(); }, /^#\/ballon/.test(location.hash) && D.bdor && D.bdor.status === "revealing" ? 4000 : /^#\/(live|ballon)/.test(location.hash) ? 20000 : 90000); }
window.addEventListener("hashchange", () => { if (/^#\/(live|ballon)/.test(location.hash)) liveStart(); });
const LV_EV = {goal: "⚽", og: "⚽", yellow: "🟨", red: "🟥", card: "🟨", sub: "🔁", corner: "🚩", offside: "🚩", pen_miss: "❌", injury: "🩹", var: "📺"};
function lvStatRow(label, a, b) { const t = (a || 0) + (b || 0) || 1;
  return `<div class="lv-st"><b>${a ?? 0}</b><span><i class="h" style="width:${(a || 0) / t * 100}%"></i><i class="a" style="width:${(b || 0) / t * 100}%"></i></span><small>${label}</small><b>${b ?? 0}</b></div>`; }
function lvMd(t) {      // the bits of Discord markdown the sim uses
  return String(t || "").split("\n").map(l => { let h = esc(l).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/\*(.+?)\*/g, "<i>$1</i>").replace(/`(.+?)`/g, "<code>$1</code>");
    if (/^###\s/.test(l)) return `<p class="lv-md h">${h.replace(/^###\s/, "")}</p>`; if (/^##\s/.test(l)) return `<p class="lv-md h">${h.replace(/^##\s/, "")}</p>`;
    if (/^-#\s/.test(l)) return `<p class="lv-md s">${h.replace(/^-#\s/, "")}</p>`; if (/^>\s?/.test(l)) return `<p class="lv-md q">${h.replace(/^&gt;\s?/, "")}</p>`;
    return l.trim() ? `<p class="lv-md">${h}</p>` : ""; }).join(""); }
function lvMatch(m) {
  const hc = clubColor(m.home), ac = clubColor(m.away), ts = m.tstats || {}, H = ts.home || {}, A = ts.away || {};
  const evs = (m.events || []).slice().reverse();
  const evRow = e => { const side = e.side === "away" ? "a" : "h", ic = LV_EV[e.t] || "•", who = e.who ? pLink(e.who) : "";
    return `<li class="lv-ev ${side}"><span class="lv-min">${e.min ?? ""}'</span><span class="lv-ic">${ic}</span><span>${who}${e.t === "og" ? " (own goal)" : ""}${e.assist ? `<small>assist ${pLink(e.assist)}</small>` : ""}${e.off ? `<small>off ${esc(e.off)}</small>` : ""}</span></li>`; };
  const scorers = side => (m.events || []).filter(e => (e.t === "goal" || e.t === "og") && e.side === side).map(e => `${esc(String(e.who || "").split(" ").slice(-1)[0])} ${e.min}'`).join(", ");
  const lineup = side => { const L = (m.players || {})[side] || [], ps = m.pstats || {};
    return `<ul class="lv-xi">${(Array.isArray(L) ? L : Object.keys(L)).map(n => { const s = ps[n] || {}, off = (m.sent_off || []).includes(n);
      return `<li${off ? ` class="off"` : ""}>${pLink(n)}${s.g ? `<span>${"⚽".repeat(Math.min(s.g, 4))}</span>` : ""}${s.a ? `<span>🅰️${s.a > 1 ? "×" + s.a : ""}</span>` : ""}${s.yc ? "<span>🟨</span>" : ""}${s.rc || off ? "<span>🟥</span>" : ""}</li>`; }).join("")}</ul>`; };
  const rolls = (m.rolls || []).slice().reverse();
  const rollRow = r => { const ok = !/LOST|MISSED|SAVED|BLOCKED|OFF TARGET|BEATEN|DISPOSSESSED|CLEARED|INTERCEPT|MISTIMED|OFFSIDE!/i.test(r.head || ""), pct = Math.max(0, Math.min(100, r.target));
    return `<details class="lv-roll ${ok ? "ok" : "no"}"><summary><span class="lv-min">${r.min ?? ""}'</span><span class="lv-rt"><b>${esc(r.head || "")}</b><small>${esc(String(r.title || "").replace(/^\S*\d+'\s*/, ""))}</small></span>
      <span class="lv-dice"><span class="lv-bar"><i style="width:${pct}%"></i><em style="left:${Math.max(0, Math.min(100, r.roll))}%"></em></span><small>rolled <b>${r.roll}</b> · needed ≤ ${r.target}</small></span></summary>
      ${r.text ? `<p>${esc(r.text)}</p>` : ""}${(r.factors || []).length ? `<div class="lv-fx">${r.factors.map(f => `<span>${esc(f)}</span>`).join("")}</div>` : ""}</details>`; };
  return `<article class="lv-match" style="--hc:${hc};--ac:${ac}">
    <div class="lv-board"><div class="lv-comp">${ftCompLogo(m.comp)}<span>${esc(m.comp || "Match")}</span><span class="lv-pill"><i></i>LIVE · ${m.minute ? m.minute + "'" : "Kick-off"}</span></div>
      <div class="lv-teams"><div class="lv-tm">${crest(m.home)}<b>${cLink(m.home)}</b><small>${scorers("home")}</small></div>
        <div class="lv-sc"><b>${m.score.home}</b><span>–</span><b>${m.score.away}</b></div>
        <div class="lv-tm">${crest(m.away)}<b>${cLink(m.away)}</b><small>${scorers("away")}</small></div></div>
      <p class="lv-meta">${[m.referee ? `${esc(m.referee)} referee` : "", m.weather ? esc(m.weather) : ""].filter(Boolean).join(" · ")}</p></div>
    <div class="lv-grid">
      <section class="card"><h3>Match stats</h3>${lvStatRow("Shots", H.shots, A.shots)}${lvStatRow("On target", H.sot, A.sot)}${lvStatRow("Corners", H.corners, A.corners)}${lvStatRow("Fouls", H.fouls, A.fouls)}${lvStatRow("Yellow cards", H.yellows, A.yellows)}${lvStatRow("Tackles won", H.tackles_won, A.tackles_won)}${lvStatRow("Dribbles won", H.dribbles_won, A.dribbles_won)}${lvStatRow("Passes completed", H.passes_ok, A.passes_ok)}</section>
      <section class="card"><h3>Events</h3>${evs.length ? `<ul class="lv-evs">${evs.map(evRow).join("")}</ul>` : `<p class="hint">Nothing yet.</p>`}</section>
      ${(m.feed || []).length ? `<section class="card lv-feed"><h3>Play by play <small class="mute">the sim, newest first</small></h3>${m.feed.slice().reverse().map(f => `<div class="lv-fd"><span class="lv-fd-h">${f.from === "Pens" ? "Penalties" : `${f.from}' → ${f.to}'`} <b>${f.score[0]}–${f.score[1]}</b></span>${(f.blocks || []).map(lvMd).join("")}</div>`).join("")}</section>` : ""}
      <section class="card lv-rolls"><h3>Every roll <small class="mute">newest first · tap one for the factors</small></h3>${rolls.length ? rolls.map(rollRow).join("") : `<p class="hint">No rolls yet. Every /moment command shows up here.</p>`}</section>
      <section class="card"><h3>Line-ups</h3><div class="lv-xis"><div><h4>${esc(m.home)}</h4>${lineup("home")}</div><div><h4>${esc(m.away)}</h4>${lineup("away")}</div></div></section>
    </div></article>`;
}
V.live = () => {
  if (!LIVE_D) { liveStart(); return `<h1 class="page">Live</h1><div class="empty">Loading the live match…</div>`; }
  const L = LIVE_D.matches || [], ago = LIVE_D.t ? Math.max(0, Math.round(Date.now() / 1000 - LIVE_D.t)) : null;
  const head = `<h1 class="page">Live</h1><p class="lead">Follows the match running in Discord. Kairo sends an update about once a minute, and this page refreshes on its own.${ago != null ? ` <span class="mute">Last update ${ago < 90 ? ago + "s" : Math.round(ago / 60) + " min"} ago.</span>` : ""} <a href="#/rolls">How the rolls work</a></p>`;
  if (!L.length) return head + `<div class="empty">No match is being played right now. <a href="#/results">See the latest results</a>.</div>`;
  return head + L.map(lvMatch).join("");
};
/* ---------------- How rolls work: every /moment command and what changes the odds ---------------- */
V.rolls = () => {
  const sec = (id, icon, cmd, what, rows, tip) => `<section class="rg-card" id="rg-${id}"><header><span class="rg-ic">${icon}</span><div><code>${esc(cmd)}</code><p>${what}</p></div></header>
    <table class="rg-t"><tbody>${rows.map(([a, b]) => `<tr><th>${a}</th><td>${b}</td></tr>`).join("")}</tbody></table>${tip ? `<p class="rg-tip">💡 ${tip}</p>` : ""}</section>`;
  const cards = [
    sec("goal", "⚽", "/moment goal", "A shot. Goal if the roll is at or under the target; otherwise it's saved, blocked or off target.", [
      ["Distance (base chance)", "tap-in 92% · close range (penalty spot) 70% · inside the box (angled) 52% · edge of the box 32% · long range 16% · screamer 30m+ 8%"],
      ["Shooter", "finishing (shot power for power shots, long shots from long range, volleys for volleys, heading for headers): every point above 75 adds about 0.9"],
      ["Keeper", "every point of the keeper's rating above 75 takes off about 0.7. Leave it empty in a live match and the other team's keeper is used"],
      ["Pressure", "none: free shot +4 · light 0 · heavy: defender closing −10 · under a challenge −16. Empty counts as 0"],
      ["Angle", "central +3 · slight angle 0 · tight angle −14. Empty counts as 0"],
      ["One-on-one", "+12, only when it's ticked"],
      ["Other", "weak foot −7 (−14 with Avoids Using Weaker Foot) · matching trait bonus (Places Shots, Shoots With Power…) · Big Game Player +4 in big games · form and negative traits"]],
      "Pick distance, pressure and angle from what's actually in the RP. A defender on his shoulder is at least light pressure."),
    sec("pass", "🎯", "/moment pass", "Does the pass find its man? Add an interceptor if a defender is trying to cut it out.", [
      ["Kind (base chance)", "short pass 88% · one-two 66% · switch of play 62% · long ball 58% · backheel / flick 50% · through ball 48% · cross 45% · lofted through ball 40%"],
      ["Passer", "uses the stat for the pass (short passing, long passing, crossing, vision) and every point above 75 adds 0.8"],
      ["Interceptor", "every point of his defending above 75 takes off 0.5"],
      ["Receiver v marker", "crosses and long balls: the receiver's heading, jumping, strength and off-the-ball movement against the marker's heading, jumping, strength and awareness (up to ±12). Through balls: off-the-ball movement and pace against awareness and pace. A cross ignores the receiver's first touch"],
      ["Pressure", "none +5 · light 0 · heavy −12"],
      ["Through balls", "a very good roll (half the target or under) puts the receiver in on goal, so use one-on-one on the shot"]]),
    sec("dribble", "🏃", "/moment dribble", "Take him on. Win and he's past; lose and the defender takes it, or sometimes fouls him.", [
      ["Moves", "knock and run: dribbling + pace, plus a pace race · stepovers, elastico: dribbling + agility · roulette, feint, cut inside: dribbling + agility/balance · nutmeg: ball control + composure · skill + strength: strength + ball control"],
      ["Challenge", "open space +10 · jockeying −3 (pace moves +4) · pressing tight 0 (skills +5, pace −4) · physical: attacker uses strength/balance · sliding in (pace and strength moves −4) · double teamed −15 · recovering from behind +14 plus a pace race"],
      ["Foul when he loses it", "very rare in open space or against a jockey, fairly likely when pressing tight, physical or recovering, likely on a slide. Dives Into Tackles and Clumsy Tackler make it likelier, Does Not Dive Into Tackles less likely"],
      ["Coming off", "what he's just come out of: just beat a man at full speed +6 (+3 for pace moves and cutting in, +4 with Likes To Beat Opponent Repeatedly, −4 for tricks) · rode a tackle, off balance −8 (balance helps) · won a 2 on 1, still crowded −4 (agility helps) · received it under pressure −4 (composure helps) · heavy touch −12 (ball control helps) · just won the ball back +5"],
      ["Chained dribbles", "the bot counts how many dribbles in a row he's just won. The 2nd gets the full-speed bonus automatically; from the 3rd it's −5 for every dribble after the 2nd, a little better or worse with stamina, and −3 more each time with Tires Easily. The chain ends when he does anything else"],
      ["In the box", "a foul becomes a penalty shout, then /moment foul decides"]]),
    sec("tackle", "🛡️", "/moment tackle", "The defender goes for the ball.", [
      ["Style", "standing tackle: standing tackle vs dribbling · sliding tackle +6: sliding tackle vs dribbling · shoulder to shoulder: strength + defending vs strength + ball control/dribbling · interception / poke: interceptions vs ball control"],
      ["Recovering", "he's already been beaten and is chasing: −14 (−20 for a shoulder to shoulder) plus a pace race"],
      ["2 on 1", "add a second defender pressing at the same time: +10, plus up to +8 or −6 from his tackling for that style (−4 if he's a Lazy Presser, Doesn't Track Back or Stays Forward). If they lose, the attacker beats them both, or now and then goes down between them for a possible foul"],
      ["Fouls", "a lost slide can be a foul (mistimed), and so can a lost tackle by someone with Dives Into Tackles or Clumsy Tackler"]]),
    sec("header", "🦒", "/moment header", "An aerial duel. The winner can head it on or use /moment goal with a header.", [
      ["Stats", "heading for both, plus the situation (corner, cross, goal kick, free kick)"]],
      "For a corner: /match event corner, then /moment pass (cross), then /moment header, then /moment goal with a header."),
    sec("foul", "🟨", "/moment foul", "The referee's call: foul, advantage, card, penalty, second yellows.", [
      ["Kind", "shoulder barge is the mildest; late challenges, elbows and high feet are the most likely to be punished. For the newer situations there's sandwiched (2 on 1), barge from behind (recovering) and clipped while chasing back"],
      ["Ready-made line", "when a tackle or dribble ends in a possible foul, the bot now shows the exact /moment foul to run: the kind, who fouled who, from behind and in the box"],
      ["Referee", "lenient −10 · normal · strict +10. The match's referee is used when it's empty"],
      ["Other", "last man, from behind and the zone all count. Choose dive to check for simulation"]]),
    sec("fk", "🎯", "/moment freekick", "Shoot or cross from a free kick.", [
      ["Shot", "starts at 30% from 18m and drops about 1.1 per metre further out, plus free-kick accuracy and minus the keeper. Tries Long Range Free Kicks, Hits Free Kicks With Power and Curls Ball each add 6"],
      ["Deliveries and passes", "cross into the box 55% · whipped to the far post 48% · low driven cross 50% · chip to the back post 45% · short pass / lay-off 86% · quick free kick 68% · switch of play 64% · long ball forward 55%, each plus the taker's matching stat. Set Piece Specialist +6 on crosses and chips; crosses from over 40m −8"],
      ["Receiver and interceptor", "name who it's for, and a defender trying to get there first: every point of his defending above 75 takes off 0.5"]]),
    sec("pen", "🥅", "/moment penalty", "A minigame: the taker and the keeper both pick a spot in secret.", [["How it works", "both sides pick a spot in secret, and the result comes from those picks, the taker's penalties stat and his nerves (Penalty Choker −12)"]]),
    sec("off", "🚩", "/moment offside", "Was he offside?", [["Chance of offside", "clearly onside 8% · level 35% · very tight 50% · looked offside 85%. Likes To Beat Offside Trap −8"]]),
    sec("var", "📺", "/moment var", "Does the decision stand?", [["Overturn chance", "15% plus 7% for every point of how clear it was (1 to 10)"]]),
  ];
  return `<h1 class="page">How rolls work</h1><p class="lead">Every <code>/moment</code> command rolls a number from 1 to 100. If it's at or under the target, it works. The target starts from a base chance and moves with the stats, the situation and the traits. Everything below is what the bot actually uses.</p>
    <div class="rg-gen card"><b>Always in play:</b> current form (good form adds to the stats, poor form takes away), negative traits like Inconsistent, Bottles Big Games, Tires Easily (70'+) and Crumbles When Behind, and a 1–3 is a critical success while 98–100 is a critical fail.</div>
    <nav class="rg-nav">${cards.map(c => { const m = c.match(/id="rg-(\w+)".*?<code>([^<]+)/s); return m ? `<a href="#/rolls" data-rg="${m[1]}">${esc(m[2].replace("/moment ", ""))}</a>` : ""; }).join("")}</nav>
    <div class="rg-grid">${cards.join("")}</div>`;
};
document.addEventListener("click", e => { const a = e.target.closest && e.target.closest("[data-rg]"); if (a) { e.preventDefault(); const t = document.getElementById("rg-" + a.dataset.rg); if (t) t.scrollIntoView({behavior: "smooth", block: "start"}); } });
/* ---------------- Ballon d'Or: the awards night, the vote and every past winner ---------------- */
const BD_AW = {socrates: "Sócrates Award", club: "Club of the Year", coach: "Johan Cruyff Trophy", playmaker: "Playmaker of the Year", goldenboot: "Gerd Müller Trophy", yashin: "Yashin Trophy", kopa: "Kopa Trophy", bdor: "Ballon d'Or"};
const BD_DESC = {socrates: "For what they did off the pitch, chosen by staff", club: "The best club of the season", coach: "The best manager of the season", playmaker: "Most league assists", goldenboot: "Most league goals", yashin: "The best goalkeeper", kopa: "The best player aged 21 or under", bdor: "The best player in the world"};
const BD_ICON = {socrates: "🤝", club: "🏟️", coach: "🧑‍💼", playmaker: "🎯", goldenboot: "👟", yashin: "🧤", kopa: "🌟", bdor: "🏆"};
let BDV = {}, BDSL = null, BDSENT = {}, BDSOC = false;
function bdFace(n, big) { const p = findP(n), c = clubByName[norm(n)];
  if (c) return `<span class="bd-face crest-face">${crest(c.name)}</span>`;
  const m = !p && managersAll().find(x => norm(x.shown || x.name) === norm(n));
  if (m) return `<span class="bd-face">${mgrFace(m)}</span>`;
  const im = (p && p.img) || "noface.svg";     // the OC's own portrait, or the site's placeholder; never the action shot
  return `<span class="bd-face${im ? "" : " none"}"${im ? ` style="background-image:url('${esc(im)}')"` : ""}>${im ? "" : esc(String(n).replace(/["“”].*?["“”]/g, " ").split(/\s+/).filter(Boolean).map(w => w[0]).slice(0, 2).join("").toUpperCase())}</span>`; }
function bdSocForm(B) { const S = B.socrates_set || {};
  if (S.name || BDSOC) return `<div class="bd-soc"><h3>🤝 Sócrates Award</h3><p class="bd-locked">🔒 Chosen and locked${S.name ? `: <b>${esc(S.name)}</b>${S.note ? ` · ${esc(S.note)}` : ""}` : ". It shows here in a minute or two."} It's revealed first on the night.</p></div>`;
  return `<div class="bd-soc"><h3>🤝 Sócrates Award</h3><p class="hint">Not voted on: staff choose who gets it for what they did off the pitch (charity, community, standing up for something). Leave it empty to skip it. Once it's saved it's locked.</p>
    <p class="bd-sl-add"><input id="bd-soc-n" list="bd-soc-dl" placeholder="Who gets it" value="${esc(S.name || "")}"><datalist id="bd-soc-dl">${D.players.filter(p => !p.retired && !p.npc).map(p => `<option value="${esc(p.name)}">`).join("")}</datalist>
    <input id="bd-soc-why" placeholder="What for, in a line" value="${esc(S.note || "")}" style="max-width:none;flex:2"><button class="opt" type="button" id="bd-soc-save">Save</button></p></div>`; }
function bdName(n) { const p = findP(n), c = clubByName[norm(n)]; return p ? pLink(n) : c ? cLink(c.name) : esc(n); }
function bdSub(B, n, k) { const x = (B.info || {})[n] || {}; return k === "club" ? esc(x.league || "") : k === "coach" ? esc(x.club || "") : [x.club, x.pos].filter(Boolean).map(esc).join(" · "); }
function bdResult(B, k) {
  const rows = (B.revealed || {})[k]; if (!rows) return "";
  const unit = k === "goldenboot" ? "goals" : k === "playmaker" ? "assists" : "pts";
  if (k === "bdor") {
    const top = rows.slice(0, 3), rest = rows.slice(3), last = bdStepsShown(B).filter(x => x.startsWith("bdor:")).pop();
    const rk = ["1st", "2nd", "3rd"];
    return `<article class="bd-res bd-big bd-gala"><header><img class="bd-hd-ball" src="bdor-trophy.png" alt=""><div><h3>Ballon d'Or ${esc(B.season)}</h3><small>${BD_DESC.bdor}</small></div>${last ? `<button class="opt sm bd-replay" type="button" data-bdreplay="${last}">▶ Replay</button>` : ""}</header>
      <div class="bd-stage${top[0] ? " crowned" : ""}">
      <div class="bd-podium">${[1, 0, 2].map(i => { const r = top[i]; return `<div class="bd-pod p${i + 1}${r ? "" : " hidden"}"><div class="bd-pod-card">${i === 0 && r ? `<img class="bd-crown" src="bdor-trophy.png" alt="">` : ""}<span class="bd-rank">${rk[i]}</span>${r ? `${bdFace(r[0], true)}<b class="bd-pn">${bdName(r[0])}</b><small>${bdSub(B, r[0], k)}</small><span class="bd-pts"><b>${r[1].toLocaleString("en-GB")}</b> pts</span>` : `<span class="bd-face none">?</span><b class="bd-pn">Still to come</b><small>&nbsp;</small><span class="bd-pts ghost">— pts</span>`}</div><div class="bd-plinth"><i>${i + 1}</i></div></div>`; }).join("")}</div></div>
      <ol class="bd-list" start="4">${rest.map((r, i) => `<li${r ? "" : ` class="bd-q"`}><span class="bd-n">${i + 4}</span>${r ? `${bdFace(r[0])}<span class="bd-t"><b>${bdName(r[0])}</b><small>${bdSub(B, r[0], k)}</small></span><em>${r[1]} pts</em>` : `<span class="bd-face none">?</span><span class="bd-t"><b>Still to come</b></span>`}</li>`).join("")}</ol></article>`;
  }
  if (k === "socrates") { const w0 = rows[0]; return w0 ? `<article class="bd-res"><header><span class="bd-ic">🤝</span><div><h3>Sócrates Award ${esc(B.season)}</h3><small>${BD_DESC.socrates}</small></div><button class="opt sm bd-replay" type="button" data-bdreplay="socrates">▶ Replay</button></header>
    <div class="bd-win">${bdFace(w0[0], true)}<span class="bd-t"><small>Winner</small><b>${bdName(w0[0])}</b><em>${esc(w0[4] || "")}</em></span></div></article>` : ""; }
  const w = rows[0];
  return `<article class="bd-res"><header><span class="bd-ic">${BD_ICON[k]}</span><div><h3>${BD_AW[k]} ${esc(B.season)}</h3><small>${BD_DESC[k]}</small></div><button class="opt sm bd-replay" type="button" data-bdreplay="${k}">▶ Replay</button></header>
    ${w ? `<div class="bd-win">${bdFace(w[0], true)}<span class="bd-t"><small>Winner</small><b>${bdName(w[0])}</b><em>${bdSub(B, w[0], k)}</em></span><span class="bd-pts"><b>${w[1]}</b><small>${unit}</small></span></div>` : ""}
    <ol class="bd-list" start="2">${rows.slice(1, 5).map((r, i) => `<li><span class="bd-n">${i + 2}</span>${bdFace(r[0])}<span class="bd-t"><b>${bdName(r[0])}</b><small>${bdSub(B, r[0], k)}</small></span><em>${r[1]} ${unit}</em></li>`).join("")}</ol></article>`;
}
function bdSeenFor(B) {      // how many steps this browser has already watched; anything after that stays hidden until it plays
  if (!B || !B.steps) return 0; const now = B.step || 0;
  let seen = 0; try { seen = bdSeenRaw(B); } catch (e) { return now; }
  return now <= seen ? now : (seen > 0 || now <= 3 ? seen : now - 1);
}
const BD_RANGE = {"bdor:11": [10, 30], "bdor:6": [5, 10], "bdor:5": [4, 5], "bdor:4": [3, 4], "bdor:top3": [0, 3], "bdor:3": [2, 3], "bdor:2": [1, 2], "bdor:1": [0, 1]};
function bdMasked(B) {
  const upto = BD_HOLD ? BD_HOLD.from : (B.step || 0); if (!B || upto >= (B.step || 0)) return B;
  const M = {...B, revealed: {...(B.revealed || {})}, step: upto};
  for (const [s] of (B.steps || []).slice(upto, B.step || 0)) {
    if (s.startsWith("bdor:")) { const rg = BD_RANGE[s]; if (M.revealed.bdor && rg) { M.revealed.bdor = M.revealed.bdor.slice(); for (let i = rg[0]; i < rg[1]; i++) M.revealed.bdor[i] = null; } }
    else delete M.revealed[s];
  }
  if (M.revealed.bdor && !M.revealed.bdor.some(Boolean)) delete M.revealed.bdor;
  return M;
}
V.ballon = () => {
  const u = me(), staff = can(u, "bdor_run"), bvote = can(u, "bdor_vote"), B0 = D.bdor && D.bdor.test && !(staff || bvote) ? null : D.bdor;
  if (B0 && !BD_HOLD && (B0.step || 0) > bdSeenFor(B0) && !document.getElementById("bdrv")) BD_HOLD = {from: bdSeenFor(B0)};
  const B = B0 ? bdMasked(B0) : B0;   // a test run is only shown to staff
  const hist = {}; (D.timeline || []).filter(x => x.type === "award").forEach(x => { const aw = String(x.text || "").split(" · ")[0].replace(/^[^\p{L}]+/u, "").replace(/\s+\d{2}\/\d{2}$/, "").trim(), s = x.season || "?";
    const L = hist[s] ||= {}; const prev = L[aw]; if (!prev || String(x.who || "").length > String(prev.who || "").length) L[aw] = {who: x.who, club: x.club, note: String(x.text || "").split(" · ").slice(1).join(" · ")}; });
  const seasons = Object.keys(hist).sort().reverse(), order = ["Ballon d'Or", "Kopa Trophy", "Golden Boy", "Yashin Trophy", "Golden Glove", "Gerd Müller Trophy", "Golden Boot", "Playmaker of the Year", "Johan Cruyff Trophy", "Coach of the Year", "Club of the Year", "Sócrates Award"];
  const awIcon = k => /ballon/i.test(k) ? "🏆" : /kopa|golden boy/i.test(k) ? "🌟" : /yashin|glove/i.test(k) ? "🧤" : /müller|boot/i.test(k) ? "👟" : /playmaker/i.test(k) ? "🎯" : /coach|manager|cruyff/i.test(k) ? "📋" : /socrates|sócrates/i.test(k) ? "🤝" : /club/i.test(k) ? "🏟️" : /tournament|world cup|euro/i.test(k) ? "🌍" : "🏅";
  const past = seasons.map(s => { const L = hist[s], ks = Object.keys(L).sort((a, b) => (order.indexOf(a) + 1 || 50) - (order.indexOf(b) + 1 || 50)), bd = L["Ballon d'Or"];
    const sub = bd ? (bd.club || (findP(bd.who) || {}).club || "") : "";
    return `<article class="bd-season${bd ? "" : " no-bd"}"><header><h3>${esc(s)}</h3><span class="bd-s-tag">Season</span></header>
      ${bd ? `<div class="bd-s-hero"><img class="bd-s-trophy" src="bdor-trophy.png" alt="" aria-hidden="true">${bdFace(bd.who, true)}<span><small><img class="bd-mini-ball" src="bdor-trophy.png" alt="">Ballon d'Or</small><b>${bdName(bd.who)}</b>${sub ? `<em>${esc(sub)}</em>` : ""}${bd.note ? `<em class="bd-s-note">${esc(bd.note)}</em>` : ""}</span></div>` : `<div class="bd-s-hero empty"><span><small><img class="bd-mini-ball" src="bdor-trophy.png" alt="">Ballon d'Or</small><b>Not recorded</b></span></div>`}
      <ul class="bd-s-grid">${ks.filter(k => k !== "Ballon d'Or").map(k => `<li><span class="bd-s-ic">${awIcon(k)}</span><span class="bd-s-t"><small>${esc(k)}</small><b>${bdName(L[k].who)}</b>${L[k].note ? `<em>${esc(L[k].note)}</em>` : ""}</span></li>`).join("")}</ul></article>`; }).join("");
  const voteAw = B ? Object.keys(B.nominees || {}) : [];
  const mine = B && u ? (B.voters || []).includes(String(u.id)) : false;
  const ballot = B && B.status === "voting" ? `<section class="bd-vote"><h2 class="sec">Cast your votes</h2><p class="hint">${u ? `Pick your top three for each award. A 1st place is worth 5 points, 2nd 3 and 3rd 1. For these, the RP media's votes count for half and everyone's votes on the site for the other half. The Ballon d'Or itself is voted on by about 100 journalists and staff, and each staff ballot counts as three journalists'. ${mine ? "<b>You've voted.</b> You can change your picks until voting closes." : ""}` : `<a href="${esc(D.api || "#")}/login">Log in with Discord</a> to vote.`}</p>
      <div class="bd-ballots">${voteAw.map(k => { const N = B.nominees[k], nP = k === "bdor" ? 10 : 3, cur = BDV[k] || Array(nP).fill(""), ord = ["1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th", "9th", "10th"];
        if (k === "bdor" && !bvote) return `<article class="bd-ballot bd-big-ballot"><header><span class="bd-ic">${BD_ICON[k]}</span><div><h3>${BD_AW[k]}</h3><small>${N.length} nominees · voted on by staff and ${B.outlets.length} media outlets</small></div></header><p class="hint">Staff rank their top 10 for the Ballon d'Or itself, and each staff ballot counts as three journalists'. You can vote on every other award.</p><div class="bd-noms">${N.map(n => `<div class="bd-nom">${bdFace(n)}<span><b>${esc(n)}</b><small>${bdSub(B, n, k)}</small></span></div>`).join("")}</div></article>`;
        const done = u && (((B.voted || {})[k] || []).includes(String(u.id)) || BDSENT[k]);
        if (done) return `<article class="bd-ballot bd-done${k === "bdor" ? " bd-big-ballot" : ""}"><header><span class="bd-ic">${BD_ICON[k]}</span><div><h3>${BD_AW[k]}</h3><small>${N.length} nominees · ${(B.ballots || {})[k] || 0} ballot${((B.ballots || {})[k] || 0) === 1 ? "" : "s"} so far</small></div></header><p class="bd-locked">🔒 Your vote is in and locked.${BDV[k] && BDV[k].some(Boolean) ? ` Your picks: ${BDV[k].filter(Boolean).map((n, i) => `<b>${i + 1}.</b> ${esc(n)}`).join(" · ")}` : ""}</p></article>`;
        return `<article class="bd-ballot${k === "bdor" ? " bd-big-ballot" : ""}"><header><span class="bd-ic">${BD_ICON[k]}</span><div><h3>${BD_AW[k]}${k === "bdor" ? " <small class=\"bd-staffonly\">staff ballot</small>" : ""}</h3><small>${N.length} nominees · ${(B.ballots || {})[k] || 0} ballot${((B.ballots || {})[k] || 0) === 1 ? "" : "s"} so far${k === "bdor" ? " · rank your top 10" : ""}</small></div></header>
          <div class="bd-noms">${N.map(n => { const i = cur.indexOf(n); return `<button type="button" class="bd-nom${i >= 0 ? " on p" + Math.min(i + 1, 4) : ""}" data-bdk="${k}" data-bdn="${esc(n)}">${bdFace(n)}<span><b>${esc(n)}</b><small>${bdSub(B, n, k)}</small></span>${i >= 0 ? `<i>${ord[i]}</i>` : ""}</button>`; }).join("")}</div>
          ${u ? `<p class="bd-send"><span class="hint">${cur.filter(Boolean).length}/${nP} picked. Click in order: your first click is your 1st place. Click again to remove.</span><button class="btn sm" type="button" data-bdsend="${k}"${cur.filter(Boolean).length === nP ? "" : " disabled"}>Send my vote</button> <span class="status" data-bdst="${k}"></span></p>` : ""}</article>`; }).join("")}</div></section>` : "";
  const SL = BDSL && B && B.status === "shortlist" && BDSL.season === B.season ? BDSL.names : (B && B.nominees ? (B.nominees.bdor || []).slice() : []);
  if (B && B.status === "shortlist" && (!BDSL || BDSL.season !== B.season)) BDSL = {season: B.season, names: SL};
  const shortlist = B && B.status === "shortlist" && staff ? `<section class="bd-sl card"><h2 class="sec bd-sec">The shortlist</h2>
      <p class="hint">My recommended 30 for ${esc(B.season)}, ranked by how strong a case each has: goals and assists, the average rating, clean sheets for defenders and keepers, and what they won. Put them in any order you like: drag a row, use ▲ ▼, or type a new position. Remove anyone with ✕, add anyone from the box, then save and open the vote. ${SL.length}/30 picked.</p>
      <ol class="bd-sl-list">${SL.map((n, i) => `<li draggable="true" data-sli="${i}"><span class="bd-grip" title="Drag to move" aria-hidden="true">⠿</span><span class="bd-n">${i + 1}</span>${bdFace(n)}<span class="bd-t"><b>${bdName(n)}</b><small>${esc(((B.info || {})[n] || {}).club || (findP(n) || {}).club || "")}${(B.why || {})[n] ? " · " + esc(B.why[n]) : ""}</small></span><span class="bd-sl-mv"><button type="button" class="opt sm" data-slm="${i}:-1" aria-label="Move ${esc(n)} up"${i ? "" : " disabled"}>▲</button><button type="button" class="opt sm" data-slm="${i}:1" aria-label="Move ${esc(n)} down"${i < SL.length - 1 ? "" : " disabled"}>▼</button><input class="bd-sl-pos" type="number" min="1" max="${SL.length}" value="${i + 1}" data-slp="${i}" aria-label="Position of ${esc(n)}"></span><button type="button" class="opt sm" data-slx="${i}" aria-label="Remove ${esc(n)}">✕</button></li>`).join("")}</ol>
      <p class="bd-sl-add"><input id="bd-sl-q" list="bd-sl-dl" placeholder="Add an OC to the shortlist"><datalist id="bd-sl-dl">${D.players.filter(p => !p.retired && !p.npc && !SL.includes(p.name)).map(p => `<option value="${esc(p.name)}">${esc(p.club || "")}</option>`).join("")}</datalist><button class="opt" type="button" id="bd-sl-addb"${SL.length >= 30 ? " disabled" : ""}>+ Add</button></p>
      ${bdSocForm(B)}
      <p><button class="btn" type="button" id="bd-sl-save">Save the shortlist</button> <button class="btn" type="button" id="bd-start">Open the vote</button> <span class="status" id="bd-sl-st"></span></p></section>` : "";
  const nextStep = B && B.status === "revealing" ? (B.steps[B.step] || [])[1] : "";
  const ctl = staff ? `<div class="card bd-staff"><h3>Run the ceremony</h3>
      ${!B || B.status === "done" ? `<p class="hint">Starts the ceremony for a season: first you get my recommended Ballon d'Or shortlist of 30 to edit, then you open the vote. Nominees come from the season's stats, league positions and trophies. Placeholder NPCs are left out.</p><p><label class="fld">Season<select id="bd-season">${Object.keys(D.stats || {}).reverse().map(s => `<option>${esc(s)}</option>`).join("")}</select></label> <button class="btn" id="bd-open" type="button">Build the shortlist</button> <label class="opt sm bd-test-l"><input type="checkbox" id="bd-test"> 🧪 Test run</label></p><p class="hint">A test run works exactly like the real thing, but only staff can see it, nothing is posted in #media and no winners go into the history. Clear it when you're done.</p>` : ""}
      ${B && B.status === "voting" ? bdSocForm(B) : ""}
      ${B && B.status === "voting" ? `<p class="hint">${Object.values(B.ballots || {}).reduce((a, b) => Math.max(a, b), 0)} people have voted so far. When you close it, ${B.outlets.length} RP media outlets cast their votes and everything is counted.</p><p><button class="btn" id="bd-close" type="button">Close voting and count</button></p>` : ""}
      ${B && B.test ? `<p class="bd-test-banner">🧪 <b>Test run</b> · only staff can see this, nothing is posted and nothing goes into the history</p>` : ""}
      ${B && B.status === "revealing" ? `<p class="hint">Next up: <b>${esc(nextStep)}</b> (${B.step + 1} of ${B.steps.length})</p><p>${B.test ? "" : `<label class="opt sm"><input type="checkbox" id="bd-post" checked> Post it in #media</label> `}<button class="btn" id="bd-reveal" type="button">Reveal: ${esc(nextStep)}</button></p>` : ""}
      ${B ? `<p><button class="opt sm" id="bd-reset" type="button">Clear this ceremony</button> ${B.step ? `<button class="opt sm" type="button" data-bdreplay="${esc(B.steps[B.step - 1][0])}">▶ Play the latest reveal</button>` : ""} <span class="status" id="bd-st"></span></p>
      <details class="bd-logbox"><summary>Reveal log (this browser)</summary><pre id="bd-log">${esc(bdLogText())}</pre></details>` : `<span class="status" id="bd-st"></span>`}</div>` : "";
  const revealed = B && Object.keys(B.revealed || {}).length ? `<h2 class="sec">${B.status === "done" ? `The ${esc(B.season)} awards` : "Revealed so far"}</h2><div class="bd-results">${["bdor", "kopa", "yashin", "goldenboot", "playmaker", "coach", "club", "socrates"].filter(k => (B.revealed || {})[k]).map(k => bdResult(B, k)).join("")}</div>` : "";
  const status = !B ? "No ceremony running." : B.status === "shortlist" ? `The ${esc(B.season)} shortlist is being finalised.` : B.status === "voting" ? `Voting is open for ${esc(B.season)}.` : B.status === "revealing" ? `Votes are in. The ${esc(B.season)} awards are being revealed.` : `The ${esc(B.season)} awards are done.`;
  return `<div class="bd-page"><section class="bd-hero"><div class="bd-hero-txt"><small>SSA awards night</small><h1>Ballon d'Or</h1><p>${status}</p>${(() => { const n = seasons.filter(x => hist[x]["Ballon d'Or"]).length; return n ? `<span class="bd-hero-stat"><b>${n}</b><small>Ballon d'Or${n === 1 ? "" : "s"} awarded</small></span>` : ""; })()}</div><span class="bd-trophy-wrap" aria-hidden="true"><img class="bd-trophy" src="bdor-trophy.png" alt=""></span></section>
    ${ctl}${shortlist}${revealed}${ballot}
    <h2 class="sec bd-sec">Past winners</h2><div class="bd-past">${past || `<div class="empty card">No awards recorded yet.</div>`}</div></div>`;
};
async function bdSend(action, extra = {}) { return api("/edit", {method: "POST", body: JSON.stringify({kind: "club", id: "bdor", label: "Ballon d'Or", changes: {_bdor: {action, ...extra}}})}); }
/* ---------------- Ballon d'Or reveals, staged like the real night ---------------- */
const bdKey = B => "bd-seen-" + B.season + (B.test ? "-test" : "") + (B.id ? "-" + B.id : "");   // per ceremony, so a cleared test run can't block the next one
const bdSeenRaw = B => { const v = +(localStorage.getItem(bdKey(B)) || 0); return v > (B.step || 0) ? 0 : v; };
const BD_STEP_K = s => s.startsWith("bdor:") ? "bdor" : s;
function bdStepsShown(B) { return (B.steps || []).slice(0, B.step || 0).map(x => x[0]); }
function bdRevealPlay(B, steps) {
  if (!steps.length || document.getElementById("bdrv")) { bdLog(`play skipped: ${steps.length ? "an overlay is already open" : "nothing to play"}`); if (!steps.length) BD_HOLD = null; return; }
  bdLog("play: " + steps.join(", ") + (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches ? " (reduced motion)" : ""));
  const reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const ov = document.createElement("div"); ov.id = "bdrv"; ov.className = "bdrv" + (reduce ? " still" : ""); document.body.appendChild(ov);
  const wait = ms => new Promise(r => setTimeout(r, ms));   // the ceremony keeps its pacing even with reduced motion on; only the movement is toned down
  let skip = false; const t0p = Date.now(); const after = () => { BD_HOLD = null; if (/^#\/ballon/.test(location.hash)) keepY(route); };
  ov.addEventListener("click", e => { if (e.target.closest(".bdrv-x")) { skip = true; ov.remove(); bdLog(`closed with ✕ after ${Math.round((Date.now() - t0p) / 1000)}s`); after(); } });
  const face = n => bdFace(n, true), sub = n => esc(((B.info || {})[n] || {}).club || (findP(n) || {}).club || "");
  const scene = html => { ov.innerHTML = `<button class="bdrv-x" type="button" aria-label="Close">✕</button><div class="bdrv-stage">${html}</div>`; };
  const confetti = () => { if (reduce) return; const c = document.createElement("div"); c.className = "bdrv-conf"; c.innerHTML = Array.from({length: 60}, (_, i) => `<i style="left:${Math.random() * 100}%;animation-delay:${Math.random() * .8}s;animation-duration:${2.2 + Math.random() * 1.6}s;--r:${Math.random() * 720 - 360}deg;background:${["#fbe7a8", "#e2b552", "#fff", "#a8761c"][i % 4]}"></i>`).join(""); ov.appendChild(c); };
  (async () => {
    for (const s of steps) {
      if (skip) return;
      const k = BD_STEP_K(s), rows = (B.revealed || {})[k] || [], name = (B.steps.find(x => x[0] === s) || [])[1] || s;
      if (s === "bdor:11" || s === "bdor:6") {
        const [lo, hi] = s === "bdor:11" ? [10, 30] : [5, 10];
        scene(`<p class="bdrv-kick">Ballon d'Or ${esc(B.season)}</p><h2 class="bdrv-title">${s === "bdor:11" ? "30th to 11th" : "10th to 6th"}</h2><ol class="bdrv-list"></ol>`);
        const ol = ov.querySelector(".bdrv-list"); await wait(1200);
        for (let i = hi - 1; i >= lo; i--) { if (skip) return; const r = rows[i]; if (!r) continue;
          ol.insertAdjacentHTML("afterbegin", `<li class="bdrv-li"><span>${i + 1}</span>${face(r[0])}<b>${esc(r[0])}</b><small>${sub(r[0])}</small><em>${r[1]} pts</em></li>`); await wait(s === "bdor:11" ? 420 : 900); }
        await wait(2600); continue;
      }
      if (s === "bdor:top3") { await bdTop3(B, rows, ov, scene, wait, face, sub, confetti, () => skip); continue; }
      const place = s.startsWith("bdor:") ? +s.split(":")[1] : 0, r = place ? rows[place - 1] : rows[0];
      if (!r) continue;
      const big = place === 1, title = place ? (place === 1 ? "The Ballon d'Or" : ["", "", "Second place", "Third place", "Fourth place", "Fifth place"][place]) : (BD_AW[k] || name);
      scene(`${big ? `<img class="bdrv-trophy" src="bdor-trophy.png" alt="">` : `<span class="bdrv-ic">${place ? (place === 2 ? "🥈" : place === 3 ? "🥉" : "🏅") : BD_ICON[k] || "🏆"}</span>`}
        <p class="bdrv-kick">${esc(B.season)}${place ? " · Ballon d'Or" : ""}</p><h2 class="bdrv-title">${esc(title)}</h2>${!place && BD_DESC[k] ? `<p class="bdrv-desc">${esc(BD_DESC[k])}</p>` : ""}
        <div class="bdrv-noms"></div><p class="bdrv-drum">${big ? `The Ballon d'Or ${esc(B.season)} goes to…` : place ? `In ${["", "", "second", "third", "fourth", "fifth"][place]} place…` : "And the winner is…"}</p><div class="bdrv-win"></div>`);
      const noms = ov.querySelector(".bdrv-noms"), cand = k === "socrates" ? [] : (place ? [] : rows.slice(0, 4).map(x => x[0]).sort(() => Math.random() - .5));
      await wait(1400);
      for (const n of cand) { if (skip) return; noms.insertAdjacentHTML("beforeend", `<span class="bdrv-nom">${face(n)}<b>${esc(n)}</b></span>`); await wait(600); }
      if (cand.length) await wait(900);
      ov.querySelector(".bdrv-drum").classList.add("on"); await wait(big ? 3800 : 2200);
      if (skip) return;
      noms.classList.add("gone");
      const pts = k === "goldenboot" ? `${r[1]} goals` : k === "playmaker" ? `${r[1]} assists` : k === "socrates" ? esc(r[4] || "") : `${r[1]} pts`;
      ov.querySelector(".bdrv-win").innerHTML = `<div class="bdrv-card${big ? " gold" : ""}">${face(r[0])}<b>${esc(r[0])}</b><small>${sub(r[0])}</small><em>${pts}</em></div>`;
      ov.classList.add("flash"); setTimeout(() => ov.classList.remove("flash"), 900);
      if (big || !place) confetti();
      await wait(big ? 7000 : 4200);
    }
    if (!skip) { ov.classList.add("out"); await wait(600); ov.remove(); bdLog("play finished"); after(); }
  })();
}
async function bdTop3(B, rows, ov, scene, wait, face, sub, confetti, skipped) {
  // one sequence, like the end of the real night: 3rd, then 2nd, then the winner. Each one's season plays out first, then the name
  for (const place of [3, 2, 1]) {
    if (skipped()) return; const r = rows[place - 1]; if (!r) continue;
    const x = (B.info || {})[r[0]] || {}, big = place === 1, gk = x.pos === "GK", def = ["CB", "LB", "RB", "LWB", "RWB"].includes(x.pos);
    const stats = [[x.apps, "games"], gk ? null : [x.g, "goals"], gk ? null : [x.a, "assists"], gk || def ? [x.cs, "clean sheets"] : null, [x.rat ? Number(x.rat).toFixed(2) : "", "average rating"]].filter(v => v && v[0] !== undefined && v[0] !== "" && v[0] !== null);
    scene(`${big ? `<img class="bdrv-trophy sm" src="bdor-trophy.png" alt="">` : `<span class="bdrv-ic">${place === 2 ? "🥈" : "🥉"}</span>`}
      <p class="bdrv-kick">${esc(B.season)} · Ballon d'Or</p><h2 class="bdrv-title">${big ? "The winner" : place === 2 ? "Second place" : "Third place"}</h2>
      <p class="bdrv-desc">${esc(x.pos || "")}${x.pos ? " · " : ""}their season</p>
      <div class="bdrv-stats"></div><div class="bdrv-tro"></div>
      <p class="bdrv-drum">${big ? `The Ballon d'Or ${esc(B.season)} goes to…` : place === 2 ? "In second place…" : "In third place…"}</p><div class="bdrv-win"></div>`);
    await wait(1500);
    const box = ov.querySelector(".bdrv-stats");
    for (const [v, l] of stats) { if (skipped()) return; box.insertAdjacentHTML("beforeend", `<div class="bdrv-stat"><b>${esc(String(v))}</b><small>${esc(l)}</small></div>`); await wait(big ? 1000 : 750); }
    const tro = (x.tro || []).filter(Boolean);
    if (tro.length) { ov.querySelector(".bdrv-tro").innerHTML = `<span>🏆 Won</span>${tro.map(t => `<b>${esc(t)}</b>`).join("")}`; await wait(1500); }
    if (skipped()) return;
    ov.querySelector(".bdrv-drum").classList.add("on"); await wait(big ? 3800 : 2400);
    if (skipped()) return;
    ov.querySelector(".bdrv-stats").classList.add("dim"); ov.querySelector(".bdrv-tro").classList.add("dim");
    ov.querySelector(".bdrv-win").innerHTML = `<div class="bdrv-card${big ? " gold" : ""}">${face(r[0])}<b>${esc(r[0])}</b><small>${sub(r[0])}</small><em>${r[1]} pts</em></div>`;
    ov.classList.add("flash"); setTimeout(() => ov.classList.remove("flash"), 900);
    if (big) confetti();
    await wait(big ? 8000 : 4500);
  }
}
let BD_WATCH = 0, BD_FAST = false, BD_HOLD = null;
let BD_VIS = false;
function bdLog(t) { try { const L = JSON.parse(sessionStorage.getItem("bd-log") || "[]"); L.push(new Date().toLocaleTimeString("en-GB") + " " + t); sessionStorage.setItem("bd-log", JSON.stringify(L.slice(-14))); } catch (e) {}
  const el = document.getElementById("bd-log"); if (el) el.textContent = bdLogText(); }
function bdLogText() { try { return JSON.parse(sessionStorage.getItem("bd-log") || "[]").join("\n"); } catch (e) { return ""; } }
function bdRevealCheck(B) {
  if (!B || !B.steps) return;
  if (document.hidden) {     // don't play it to an empty room: wait until the tab is in front again, results stay hidden till then
    if (!BD_VIS) { BD_VIS = true; document.addEventListener("visibilitychange", function f() { if (document.hidden) return; document.removeEventListener("visibilitychange", f); BD_VIS = false;
      if (/^#\/ballon/.test(location.hash)) bdRevealCheck(D.bdor && D.bdor.test && !(can(me(), "bdor_run") || can(me(), "bdor_vote")) ? null : D.bdor); }); }
    return;
  }
  const key = bdKey(B), seen = bdSeenRaw(B), now = B.step || 0;
  bdLog(`check: step ${now}, seen ${seen}, hidden ${document.hidden}, overlay ${!!document.getElementById("bdrv")}`);
  if (now > seen) { const sh = bdStepsShown(B), from = bdSeenFor(B); try { localStorage.setItem(key, String(now)); } catch (e) {} BD_HOLD = {from}; bdRevealPlay(B, sh.slice(from)); }
}
document.addEventListener("click", e => { const b = e.target.closest && e.target.closest("[data-bdreplay]"); if (b && D.bdor) bdRevealPlay(D.bdor, [b.dataset.bdreplay]); });
function bindBallon() {
  const fastNow = !!(D.bdor && D.bdor.status === "revealing"); if (fastNow !== BD_FAST) { BD_FAST = fastNow; liveStart(); }
  bdRevealCheck(D.bdor && D.bdor.test && !(can(me(), "bdor_run") || can(me(), "bdor_vote")) ? null : D.bdor);
  const st = t => { const e = $("#bd-st"); if (e) e.textContent = t; };
  document.querySelectorAll("[data-bdn]").forEach(b => b.onclick = () => { const k = b.dataset.bdk, n = b.dataset.bdn, cur = (BDV[k] ||= Array(k === "bdor" ? 10 : 3).fill("")), i = cur.indexOf(n);
    if (i >= 0) cur[i] = ""; else { const j = cur.indexOf(""); if (j < 0) return; cur[j] = n; } keepY(route); });
  document.querySelectorAll("[data-bdsend]").forEach(b => b.onclick = async () => { const k = b.dataset.bdsend, s = document.querySelector(`[data-bdst="${k}"]`); b.disabled = true; s.textContent = "Sending…";
    if (!confirm("Send your vote? Once it's sent it's locked and can't be changed.")) { b.disabled = false; s.textContent = ""; return; }
    try { await bdSend("vote", {award: k, picks: BDV[k]}); BDSENT[k] = true; keepY(route); } catch (e) { s.textContent = e.message; b.disabled = false; } });
  const go = (id, fn) => { const b = $(id); if (b) b.onclick = async () => { b.disabled = true; st("Sending…"); try { await fn(); st("Sent. The page updates in a minute or two."); simWatch(); } catch (e) { st(e.message); b.disabled = false; } }; };
  document.querySelectorAll("[data-slx]").forEach(b => b.onclick = () => { BDSL.names.splice(+b.dataset.slx, 1); keepY(route); });
  const slMove = (from, to) => { const L = BDSL.names; to = Math.max(0, Math.min(L.length - 1, to)); if (from === to || from < 0 || from >= L.length) return; L.splice(to, 0, L.splice(from, 1)[0]); setTimeout(() => keepY(route), 0); };
  document.querySelectorAll("[data-slm]").forEach(b => b.onclick = () => { const [i, d] = b.dataset.slm.split(":").map(Number); slMove(i, i + d); });
  document.querySelectorAll("[data-slp]").forEach(inp => { inp.onchange = () => slMove(+inp.dataset.slp, (+inp.value || 1) - 1); inp.onkeydown = e => { if (e.key === "Enter") inp.blur(); }; });
  let slDrag = -1;
  document.querySelectorAll(".bd-sl-list li[data-sli]").forEach(li => {
    li.ondragstart = e => { slDrag = +li.dataset.sli; li.classList.add("dragging"); e.dataTransfer.effectAllowed = "move"; try { e.dataTransfer.setData("text/plain", li.dataset.sli); } catch (x) {} };
    li.ondragend = () => { li.classList.remove("dragging"); document.querySelectorAll(".bd-sl-list li.over").forEach(x => x.classList.remove("over")); };
    li.ondragover = e => { if (slDrag < 0) return; e.preventDefault(); li.classList.add("over"); };
    li.ondragleave = () => li.classList.remove("over");
    li.ondrop = e => { e.preventDefault(); const to = +li.dataset.sli, from = slDrag; slDrag = -1; slMove(from, to); };
  });
  const ab = $("#bd-sl-addb"); if (ab) ab.onclick = () => { const v = $("#bd-sl-q").value.trim(), p = D.players.find(x => norm(x.name) === norm(v)); if (!p) { alertBox("Pick an OC from the list."); return; } if (!BDSL.names.includes(p.name) && BDSL.names.length < 30) BDSL.names.push(p.name); keepY(route); };
  go("#bd-sl-save", () => bdSend("shortlist", {names: BDSL.names}));
  go("#bd-soc-save", async () => { if (!$("#bd-soc-n").value.trim()) throw new Error("Pick who gets it first.");
    if (!confirm(`Give the Sócrates Award to ${$("#bd-soc-n").value.trim()}? Once it's saved it's locked and can't be changed.`)) throw new Error("Not saved.");
    await bdSend("socrates", {name: $("#bd-soc-n").value, note: $("#bd-soc-why").value}); BDSOC = true; keepY(route); });
  go("#bd-start", async () => { if (!confirm(`Open the vote with these ${BDSL.names.length}? The shortlist is saved first and locked after.`)) throw new Error("Not opened."); await bdSend("shortlist", {names: BDSL.names}); return bdSend("start"); });
  go("#bd-open", () => bdSend("open", {season: $("#bd-season").value, test: !!($("#bd-test") && $("#bd-test").checked)}));
  go("#bd-close", () => { if (!confirm("Close voting? The media votes are cast and everything is counted. Nobody can vote after this.")) throw new Error("Not closed."); return bdSend("close"); });
  const rv = $("#bd-reveal"); if (rv) rv.onclick = async () => {     // no waiting around: send it, then watch for it to land and play it
    rv.disabled = true; const from = (D.bdor && D.bdor.step) || 0; st("Revealing…");
    try { await bdSend("reveal", {post: $("#bd-post") ? $("#bd-post").checked : true}); } catch (e) { st(e.message); rv.disabled = false; return; }
    const t0 = Date.now(); clearInterval(BD_WATCH);
    bdLog(`reveal sent (from step ${from})`);
    BD_WATCH = setInterval(async () => { await liveLoad(); const sec = Math.round((Date.now() - t0) / 1000);
      if ((D.bdor && D.bdor.step || 0) > from) { clearInterval(BD_WATCH); st(""); liveStart(); }
      else if (sec > 240) { clearInterval(BD_WATCH); st("GitHub is slow right now. It'll play on its own as soon as it's published."); }
      else st(`Revealed. Waiting for GitHub to publish it so it plays for everyone at once (usually 30 to 60 seconds)… ${sec}s`); }, 2000); };
  go("#bd-reset", () => { if (!confirm(D.bdor && D.bdor.test ? "Clear the test run?" : "Clear this ceremony? Votes and results are thrown away. Winners already revealed stay in the history.")) throw new Error("Not cleared."); return bdSend("reset"); });
}
let RES_N = 24;
const RF = {comp: "", stage: "", q: ""};
const RES_COMPS = ["Champions League", "Europa League", "Conference League", ...LEAGUES, "FA Cup", "EFL Cup", "Copa del Rey", "Coppa Italia", "DFB-Pokal", "Coupe de France", "Türkiye Kupası"];
const resComp = m => RES_COMPS.find(c => String(m.comp || "").toLowerCase().startsWith(c.toLowerCase())) || (/friendly/i.test(m.comp || "") ? "Friendlies" : "Other");
const resStage = m => { const c = String(m.comp || ""), w = stageW(c); return w === 100 ? "final" : w >= 60 ? "ko" : /league phase|group/i.test(c) ? "lp" : LEAGUES.includes(resComp(m)) ? "league" : "other"; };
const RES_STAGES = [["", "All stages"], ["lp", "League phase"], ["ko", "Knockouts"], ["final", "Finals"], ["league", "League games"], ["other", "Friendlies & others"]];
function resFiltered() { const q = norm(RF.q); return latestGames(0).filter(m => (!RF.comp || resComp(m) === RF.comp) && (!RF.stage || resStage(m) === RF.stage || (RF.stage === "ko" && resStage(m) === "final")) && (!q || norm(m.home + " " + m.away).includes(q))); }
V.results = () => { RES_N = 24; const comps = [...new Set(D.matches.concat(lgResults()).map(resComp))].sort((a, b) => (RES_COMPS.indexOf(a) + 1 || 99) - (RES_COMPS.indexOf(b) + 1 || 99));
  return `<header class="pl-hero"><div><h1 class="page">Results</h1><p class="sub">Every game simmed on the site or in the server, newest first.${isStaff(me()) ? " Staff: pin up to 3 games to choose which of the latest ones go on Home." : ""}</p></div>
  <span class="seg res-seg"><button type="button" data-rv="ft" class="${SET.resview !== "stats" ? "on" : ""}">Full-time</button><button type="button" data-rv="stats" class="${SET.resview === "stats" ? "on" : ""}">Stats</button></span></header>
  <nav class="res-comps"><button type="button" data-c="" class="${RF.comp ? "" : "on"}">🌍 All</button>${comps.map(c => `<button type="button" data-c="${esc(c)}" class="${RF.comp === c ? "on" : ""}"><span>${c === "Friendlies" || c === "Other" ? "⚽" : ftCompLogo(c)}</span>${esc(c)}</button>`).join("")}</nav>
  <div class="filters pl-filters res-filters"><input id="rf-q" placeholder="Search a club…" value="${esc(RF.q)}"><span class="seg res-stage">${RES_STAGES.map(([k, l]) => `<button type="button" data-s="${k}" class="${RF.stage === k ? "on" : ""}">${l}</button>`).join("")}</span></div>
  <div class="res-ov" id="res-ov"></div>
  <p class="mute" id="res-note" aria-live="polite"></p><div class="ft-grid res-grid" id="res-list"></div><div class="pl-more" id="res-more"><button class="btn" type="button">Show more</button></div>`; };
function drawResults() {
  const box = $("#res-list"); if (!box) return;
  const all = resFiltered(), staff = isStaff(me()), pins = D.home_pins || [];
  const goals = all.reduce((t, m) => t + m.score.home + m.score.away, 0), big = all.slice().sort((a, b) => Math.abs(b.score.home - b.score.away) - Math.abs(a.score.home - a.score.away) || (b.score.home + b.score.away) - (a.score.home + a.score.away))[0];
  const sc = {}; all.forEach(m => m.events.forEach(e => { if (/goal/.test(e.t) && e.t !== "own_goal" && !/^NPC\b/.test(e.who || "")) sc[e.who] = (sc[e.who] || 0) + 1; }));
  const topS = Object.entries(sc).sort((a, b) => b[1] - a[1])[0];
  const ow = {}; all.forEach(m => { const w = m.score.home > m.score.away ? m.home : m.score.away > m.score.home ? m.away : null; if (w) ow[w] = (ow[w] || 0) + 1; }); const topW = Object.entries(ow).sort((a, b) => b[1] - a[1])[0];
  $("#res-ov").innerHTML = all.length ? `<span><b>${all.length}</b><small>games</small></span><span><b>${goals}</b><small>goals</small></span><span><b>${(goals / all.length).toFixed(2)}</b><small>goals a game</small></span>
    ${big ? `<span class="wide"><b>${crest(big.home)} ${big.score.home}–${big.score.away} ${crest(big.away)}</b><small>biggest win · ${esc(big.comp)}</small></span>` : ""}
    ${topS ? `<span class="wide"><b>${esc(ftShort(topS[0]))} · ${topS[1]}</b><small>top scorer here</small></span>` : ""}${topW ? `<span class="wide"><b>${crest(topW[0])} ${topW[1]}</b><small>most wins · ${esc(topW[0])}</small></span>` : ""}` : "";
  box.innerHTML = all.slice(0, RES_N).map(m => `<div class="res-item">${resCard0(m)}${resActs(m, staff && m.id ? `<button type="button" class="res-pin${pins.includes(m.id) ? " on" : ""}" data-id="${esc(m.id)}" title="${pins.includes(m.id) ? "On Home. Click to unpin" : "Pin to Home"}" aria-label="${pins.includes(m.id) ? "Unpin from Home" : "Pin to Home"}">📌</button>` : "")}</div>`).join("") || '<div class="empty">No matches yet.</div>';
  $("#res-more").hidden = RES_N >= all.length;
  box.querySelectorAll(".res-pin").forEach(b => b.onclick = async () => {
    const id = b.dataset.id, cur = (D.home_pins || []).slice(), next = cur.includes(id) ? cur.filter(x => x !== id) : [...cur, id].slice(-3);
    b.disabled = true; b.classList.add("busy");
    try { await api("/edit", {method: "POST", body: JSON.stringify({kind: "club", id: "home_results", label: "Home results", changes: {pins: next}})}); D.home_pins = next; drawResults(); $("#res-note").textContent = "Saved. Home picks it up in a minute or two."; }
    catch (err) { b.disabled = false; b.classList.remove("busy"); $("#res-note").textContent = err.message || "Couldn't save that."; }
  });
}

// contracts: 'ct' is the last season he's signed for
const seasonN = x => { const m = /^(\d{2})\//.exec(String(x || "")); return m ? +m[1] : null; };
const ctState = p => { const c = seasonN(p && p.ct), n = seasonN(D.season); if (c == null || n == null || !p.club || p.club === "Free Agent" || p.retired) return ""; return c < n ? "up" : c === n ? "last" : "ok"; };
const ctLeft = p => { const c = seasonN(p.ct), n = seasonN(D.season); return c == null || n == null ? null : c - n + 1; };
const ctTag = p => { const s = ctState(p); return s === "up" ? '<span class="tag ct-up" title="His contract has run out: he can be signed for free">Out of contract</span>' : s === "last" ? `<span class="tag ct-last" title="His contract ends after ${esc(p.ct)}">Final year</span>` : ""; };
const ctText = p => { const s = ctState(p); return !s ? "" : s === "up" ? `Ran out after ${esc(p.ct)}` : `Until ${esc(p.ct)} <small class="mute">(${ctLeft(p)} season${ctLeft(p) === 1 ? "" : "s"} left)</small>`; };
const ctRenewBtn = p => { const c = p.club && D.clubs.find(x => norm(x.name) === norm(p.club)); return c && canClub(c) && !p.loan && ctState(p) ? `<button class="opt sm" type="button" data-renew="${esc(p.id)}" data-rc="${esc(c.id)}">✍️ ${ctState(p) === "up" ? "Re-sign" : "Extend"}</button>` : ""; };
document.addEventListener("click", async e => { const b = e.target.closest && e.target.closest("[data-renew]"); if (!b) return;
  const p = D.players.find(x => x.id === b.dataset.renew); if (!p) return;
  const y = prompt(`New contract for ${p.name} at ${p.club}: how many seasons, counting this one? (1 to 5)`, "3"); if (y == null) return;
  const n = Math.max(1, Math.min(5, parseInt(y, 10) || 0)); if (!n) return;
  b.disabled = true; b.textContent = "Sending…";
  try { await api("/edit", {method: "POST", body: JSON.stringify({kind: "club", id: b.dataset.rc, label: `New contract for ${p.name}`, changes: {_renew: {player: p.id, years: n}}})}); b.textContent = "Signed. Updates in a minute"; simWatch(b); }
  catch (err) { alertBox(err.message); b.disabled = false; b.textContent = "✍️ Extend"; } });
const lstTag = p => p.lst === "loan" ? ' <span class="tag ln-tag">for loan</span>' : p.lst === "both" ? ' <span class="tag ln-tag">for loan too</span>' : "";
const listBtn = p => { const c = p.club && D.clubs.find(x => norm(x.name) === norm(p.club)); return c && canClub(c) && !p.loan && !p.retired && p.club !== "Free Agent" ? `<button class="opt sm" type="button" data-list="${esc(p.id)}" data-rc="${esc(c.id)}">${p.lst ? "🏷️ Listed" : "🏷️ List"}</button>` : ""; };
document.addEventListener("click", e => { const b = e.target.closest && e.target.closest("[data-list]"); if (!b) return;
  const p = D.players.find(x => x.id === b.dataset.list); if (!p) return;
  let dl = $("#lst-dlg"); if (dl) dl.remove();
  document.body.insertAdjacentHTML("beforeend", `<dialog id="lst-dlg" class="lst-dlg"><form method="dialog" class="edit" style="gap:12px">
    <h3 style="margin:0">List ${esc(p.name)}</h3><p class="hint" style="margin:0">${esc(p.pos || "")} · ${p.ovr} OVR · value ${money(p.value)}${p.ct ? ` · contract until ${esc(p.ct)}` : ""}</p>
    <div class="seg lst-mode" role="radiogroup" aria-label="List him for">${[["sale", "Sale"], ["loan", "Loan"], ["both", "Sale or loan"]].map(([k, l]) => `<label><input type="radio" name="mode" value="${k}" ${(p.lst || "sale") === k ? "checked" : ""}> ${l}</label>`).join("")}</div>
    <label class="fld lst-price">Asking price in €<input name="price" type="number" min="0" step="any" value="${p.price || p.value || 0}"><small>Leave it at his value if you're not sure.</small></label>
    <label class="fld">Note (optional)<input name="note" maxlength="120" value="${esc(p.lnote || "")}" placeholder="e.g. swap deals welcome, needs minutes"></label>
    <div class="lst-acts"><button class="btn" value="go">${p.lst ? "Update listing" : "List him"}</button>${p.lst ? '<button class="btn ghostbtn" value="off">Take him off the list</button>' : ""}<button class="btn ghostbtn" value="cancel">Cancel</button></div>
    <p class="hint" style="margin:0">It's posted in #transfer-window so other managers can make offers.</p></form></dialog>`);
  dl = $("#lst-dlg"); const fm = dl.querySelector("form");
  const sync = () => { fm.querySelector(".lst-price").hidden = fm.mode.value === "loan"; }; fm.querySelectorAll('input[name="mode"]').forEach(r => r.onchange = sync); sync();
  dl.addEventListener("close", async () => { const v = dl.returnValue; if (v !== "go" && v !== "off") return;
    const ch = {player: p.id, mode: v === "off" ? "off" : fm.mode.value, price: +fm.price.value || 0, note: fm.note.value};
    b.disabled = true; b.textContent = "Sending…";
    try { await api("/edit", {method: "POST", body: JSON.stringify({kind: "club", id: b.dataset.rc, label: `${v === "off" ? "Unlist" : "List"} ${p.name}`, changes: {_list: ch}})}); b.textContent = v === "off" ? "Removed. Updates in a minute" : "Listed. Updates in a minute"; simWatch(b); }
    catch (err) { alertBox(err.message); b.disabled = false; b.textContent = "🏷️ List"; } });
  dl.showModal(); });
function loanUntil(l) { return l && l.until ? (/^\d{2}\/\d{2}$/.test(l.until) ? `end of ${l.until}` : l.until) : "end of the season"; }
function loanRecallBtn(p) { const l = p.loan, par = l && D.clubs.find(c => norm(c.name) === norm(l.from)); return par && canClub(par) ? `<button class="opt sm" type="button" data-recall="${esc(p.id)}" data-rc="${esc(par.id)}">↩ Recall</button>` : ""; }
document.addEventListener("click", async e => { const b = e.target.closest && e.target.closest("[data-recall]"); if (!b) return;
  const p = D.players.find(x => x.id === b.dataset.recall); if (!p || !confirm(`Call ${p.name} back from his loan at ${p.club}? He goes straight back to ${p.loan.from}.`)) return;
  b.disabled = true; b.textContent = "Sending…";
  try { await api("/edit", {method: "POST", body: JSON.stringify({kind: "club", id: b.dataset.rc, label: `Recall ${p.name} from loan`, changes: {_recall: p.id}})}); b.textContent = "Recalled. Updates in a minute"; simWatch(b); }
  catch (err) { alertBox(err.message); b.disabled = false; b.textContent = "↩ Recall"; } });
V.transfers = () => {
  const list = [...D.transfers].sort((a, b) => b.t - a.t);
  const loans = D.players.filter(p => p.loan && typeof p.loan === "object" && !p.retired).sort((a, b) => String(a.loan.from).localeCompare(b.loan.from));
  const top = [...D.transfers].filter(t => t.fee).sort((a, b) => b.fee - a.fee).slice(0, 10);
  return `<h1 class="page">Transfers</h1><p class="sub">The transfer window is ${D.window_open ? "open" : "closed"}. ${list.length} moves on record.</p>
  <div class="card ln-card"><h3><span>Out on loan</span><span class="mono">${loans.length}</span></h3>${loans.length ? `<div class="scroll"><table class="tbl ln-tbl"><thead><tr><th>Player</th><th>Owned by</th><th></th><th>Playing for</th><th>Until</th><th>Buy option</th><th></th></tr></thead><tbody>
    ${loans.map(p => `<tr><td>${pLink(p.name)} <small class="mute">${esc(p.pos || "")} · ${p.ovr}</small></td><td>${crest(p.loan.from)} ${cLink(p.loan.from)}</td><td class="mute">→</td><td>${crest(p.club)} ${cLink(p.club)}</td><td>${esc(loanUntil(p.loan))}</td><td>${p.loan.buy ? `${money(p.loan.buy)}${p.loan.mandatory ? ' <span class="tag red">obligation</span>' : ""}` : '<span class="mute">–</span>'}</td><td>${loanRecallBtn(p)}</td></tr>`).join("")}</tbody></table></div>` : `<p class="hint">Nobody is out on loan right now.</p>`}</div>
  ${(() => { const L = D.players.filter(p => !p.retired && !p.npc && ["up", "last"].includes(ctState(p))).sort((a, b) => (ctState(a) === "up" ? 0 : 1) - (ctState(b) === "up" ? 0 : 1) || b.ovr - a.ovr);
    return `<div class="card ct-card"><h3><span>Contracts running out</span><span class="mono">${L.length}</span></h3><p class="hint" style="margin-top:0">Out of contract means he can be signed on a free, and €0 doesn't count as a lowball. His value stays the same. His club can still re-sign him first.</p>${L.length ? `<div class="scroll"><table class="tbl"><thead><tr><th>Player</th><th>Club</th><th>Contract</th><th class="n">Value</th><th></th></tr></thead><tbody>${L.map(p => `<tr><td>${pLink(p.name)} <small class="mute">${esc(p.pos || "")} · ${p.ovr}</small></td><td>${crest(p.club)} ${cLink(p.club)}</td><td>${ctTag(p)} <small class="mute">${esc(p.ct)}</small></td><td class="n">${money(p.value)}</td><td>${ctRenewBtn(p)}</td></tr>`).join("")}</tbody></table></div>` : `<p class="hint">Nobody's contract ends this season.</p>`}</div>`; })()}
  <div class="grid g2"><div class="card"><h3>Biggest fees</h3><table class="tbl"><tbody>${top.map((t, i) => `<tr><td class="pos">${i + 1}</td><td>${pLink(t.player)}<br><small class="mute">${esc(t.from)} to ${esc(t.to)}</small></td><td class="n fee">${money(t.fee)}</td></tr>`).join("")}</tbody></table></div>
  <div class="card"><h3>All moves</h3>${transferRows(list)}</div></div>`;
};

// player and manager cabinets: every honour each person has, grouped by trophy
const MGR_BIO = {
  "james connor": {title: "Sir", career: [["Arsenal", "Assistant manager", "2 seasons"], ["Leicester City", "Manager", "4 seasons"], ["Newcastle United", "Manager", "3 seasons"], ["Manchester City", "Manager", "9 seasons"], ["Manchester United", "Manager", "2 seasons, current club"]],
    feats: ["Manchester City: continental treble in 2022 (Premier League, FA Cup, Champions League)", "Manchester City: one of the youngest managers to win the Champions League, 2019 (aged 34)", "Newcastle United: Champions League runner-up 2016 (lost 2–1 to Barcelona)", "Leicester City: one of the youngest managers to win the Premier League, 2014 (aged 28)"]}
};
function cabinetOf(kind) {
  const out = {};
  const clean = n => String(n || "").replace(/\s*\(tier[^)]*\)\s*$/i, "").trim();
  const all = new Set();
  for (const e of D.cabinet) for (const raw of (kind === "players" ? (e.players || []) : e.manager ? [e.manager] : [])) { const n = clean(raw); if (n.includes(" ")) all.add(n); }
  const full = n => { if (n.includes(" ")) return n; const m = [...all].filter(f => norm(f.split(" ").pop()) === norm(n)); return m.length === 1 ? m[0] : n; };
  for (const e of D.cabinet) {
    const names = kind === "players" ? (e.players || []) : e.manager ? [e.manager] : [];
    const w = Math.max(1, +e.count || 1);
    for (const raw of names) {
      const n = full(clean(raw)); if (!n) continue;
      const k = norm(n), o = out[k] ||= {names: {}, items: [], total: 0, team: 0, ind: 0, seasons: new Set()};
      o.names[n] = (o.names[n] || 0) + 1; o.items.push(e); o.total += w; if (e.season !== "pre-RP") o.seasons.add(e.season); e.kind === "individual" ? o.ind += w : o.team += w;
      if (e.season === "pre-RP") o.pre = (o.pre || 0) + w;
    }
  }
  return Object.values(out).map(o => ({...o, name: Object.entries(o.names).sort((a, b) => b[1] - a[1])[0][0]})).sort((a, b) => b.total - a.total || b.ind - a.ind || a.name.localeCompare(b.name));
}
function cabinetCards(list, kind) {
  const link = n => { if (kind === "players") { const p = findP(n); return p ? pLink(p.name) : esc(n); } return esc(n); };
  const cnt = es => es.reduce((s, e) => s + Math.max(1, +e.count || 1), 0);
  const when = es => es.map(e => esc(e.season) + (e.club && kind === "managers" ? ` (${esc(e.club)}${+e.count > 1 ? " ×" + e.count : ""})` : (+e.count > 1 ? " ×" + e.count : ""))).join(", ");
  return `<div class="cab-grid">${list.map((o, i) => { const g = {}; o.items.forEach(e => (g[e.trophy] ||= []).push(e)); const bio = kind === "managers" ? MGR_BIO[norm(o.name)] : null;
    const meta = [`${o.total} honour${o.total === 1 ? "" : "s"}`, o.ind ? `${o.ind} individual` : "", o.pre ? `${o.pre} before the RP` : "", o.seasons.size ? `${o.seasons.size} RP season${o.seasons.size === 1 ? "" : "s"}` : ""].filter(Boolean).join(" · ");
    return `<div class="card cab-card${i < 3 ? " top" + (i + 1) : ""}"><div class="cab-h"><span class="cab-rank">${i + 1}</span><div><b>${bio && bio.title ? `<i class="cab-title">${esc(bio.title)}</i> ` : ""}${link(o.name)}</b><small>${meta}</small></div>${kind === "players" && findP(o.name) ? sticker(findP(o.name)).replace('class="stk', 'class="stk cab-stk') : ""}</div>
      <div class="cab-items">${Object.entries(g).sort((a, b) => cnt(b[1]) - cnt(a[1])).map(([t, es]) => `<span class="cab-tro ${es[0].kind === "individual" ? "ind" : ""}" title="${esc(es.map(e => `${e.season}${e.club ? " · " + e.club : ""}${+e.count > 1 ? " ×" + e.count : ""}${e.note ? " · " + e.note : ""}`).join("\n"))}">${/ballon|golden|best|award|player of|boot|glove|boy/i.test(t) ? "🏅" : "🏆"} ${esc(t)}${cnt(es) > 1 ? ` <b>×${cnt(es)}</b>` : ""}<small>${when(es)}</small></span>`).join("")}</div>
      ${bio ? `<details class="cab-bio"><summary>Career and accomplishments</summary><div class="cab-career">${bio.career.map(([c, r, l]) => `<div><b>${esc(c)}</b><span>${esc(r)} · ${esc(l)}</span></div>`).join("")}</div><ul>${bio.feats.map(f => `<li>${esc(f)}</li>`).join("")}</ul></details>` : ""}</div>`; }).join("") || `<div class="empty">Nothing on record yet.</div>`}</div>`;
}
V.trophies = (tab) => {
  const T = tab || "clubs";
  const tabs = `<div class="chips">${[["clubs", "🏟️ Clubs"], ["players", "⭐ Players"], ["managers", "🧑‍💼 Managers"]].map(([k, l]) => `<a class="opt${T === k ? " on" : ""}" href="#/trophies/${k}">${l}</a>`).join("")}</div>`;
  if (T === "players" || T === "managers") {
    const L = cabinetOf(T);
    return `<h1 class="page">Trophy cabinet</h1><p class="sub">${T === "players" ? `${L.length} players have won something. Team trophies count for every player named in the win, plus every individual award.` : `${L.length} managers have lifted a trophy.`}</p>${tabs}${cabinetCards(L, T)}`;
  }
  const by = {};
  for (const e of D.cabinet) (by[e.season] ||= []).push(e);
  const seasons = Object.keys(by).sort().reverse();
  const count = {}; D.cabinet.filter(e => e.club && (e.kind === "team" || !e.kind)).forEach(e => count[e.club] = (count[e.club] || 0) + cw(e));
  const most = Object.entries(count).sort((a, b) => b[1] - a[1]).slice(0, 8);
  return `<h1 class="page">Trophy cabinet</h1><p class="sub">${cwSum(D.cabinet)} honours on record.</p>${tabs}
  <div class="grid g2"><div>${seasons.map(s => `<h2 class="sec">${esc(s)}</h2><div class="card">${by[s].map(trophyRow).join("")}</div>`).join("")}</div>
  <div><h2 class="sec">Most decorated clubs</h2><div class="card"><table class="tbl"><tbody>${most.map(([c, n], i) => `<tr><td class="pos">${i + 1}</td><td>${crest(c)}${cLink(c)}</td><td class="n pts">${n}</td></tr>`).join("")}</tbody></table></div></div></div>`;
};

let NTQ = "";
const flagUrl = n => { const v = NATS[natKey(n)]; return v && v[0] ? `https://flagcdn.com/${v[0]}.svg` : ""; };
const NT_LINES = [["Goalkeepers", ["GK"]], ["Defenders", ["CB", "LB", "RB", "LWB", "RWB"]], ["Midfielders", ["CDM", "CM", "CAM", "LM", "RM"]], ["Forwards", ["LW", "RW", "ST", "CF", "LF", "RF"]]];
function ntTourneyRank(T, n) {        // how every called-up OC did at the tournament, best first
  const R = (T.results || []).filter(r => r.a === n || r.b === n), G = {}, A = {};
  let cs = 0; R.forEach(r => { if ((r.a === n ? r.gb : r.ga) === 0) cs++; (r.sc || []).forEach(([t, s_, a]) => { if (t !== n) return; if (s_) G[s_] = (G[s_] || 0) + 1; if (a) A[a] = (A[a] || 0) + 1; }); });
  const form = Object.fromEntries((T.wcform || []).filter(x => x.nation === n).map(x => [x.n, x]));
  const starters = new Set(tmXi(T, n).filter(x => x.p).map(x => x.p.name));
  const reach = (() => { let k = 0; (T.ko || []).forEach((rnd, i) => rnd.forEach(t => { if (t.a === n || t.b === n) k = i + 1; })); if (T.champion === n) k = (T.ko || []).length + 1; return k; })();
  const W = R.filter(r => r.w ? r.w === n : (r.a === n ? r.ga > r.gb : r.gb > r.ga)).length, L_ = R.filter(r => r.w ? r.w !== n : (r.a === n ? r.ga < r.gb : r.gb < r.ga)).length;
  const rows = tmSquadOf(T, n).map(p => { const g = G[p.name] || 0, a = A[p.name] || 0, st = starters.has(p.name), gp = st ? R.length : (g || a ? 1 : 0);
    const line = p.pos === "GK" ? "GK" : /^(CB|LB|RB|LWB|RWB)$/.test(p.pos) ? "DEF" : "X", f = form[p.name];
    const contrib = g + a * 0.7 + (st ? cs * (line === "GK" ? 0.55 : line === "DEF" ? 0.3 : 0) : 0);
    const score = f ? f.score : contrib + reach * 0.5 + (W - L_) * 0.3 + contrib / Math.max(1, gp) * 1.5;
    // an average match rating: what he did per game (shrunk for players with only a game or two), how the team got on, how far they went
    const per = contrib / Math.max(1, gp) * (gp / (gp + 3)), wr = R.length ? W / R.length : 0;
    const rt = gp ? Math.max(5.6, Math.min(9.3, 6.25 + per * 1.7 + wr * 0.7 + reach * 0.05 + (p.ovr - 80) * 0.01)) : null;
    return {p, g, a, gp, st, score, rt, d: f ? f.d : null}; }).sort((x, y) => (y.gp ? 1 : 0) - (x.gp ? 1 : 0) || (y.rt || 0) - (x.rt || 0) || y.p.ovr - x.p.ovr);
  if (!rows.length) return "";
  const grade = x => !x.gp ? "–" : x.rt >= 8.2 ? "A+" : x.rt >= 7.6 ? "A" : x.rt >= 7.05 ? "B" : x.rt >= 6.6 ? "C" : "D";
  const gcls = g => ({"A+": "g-Ap", A: "g-A", B: "g-B", C: "g-C", D: "g-E"})[g] || "";
  return `<div class="card nt-trk"><h3><span>Player ratings · ${esc(T.name)}${T.edition ? " " + esc(T.edition) : ""}</span><span class="mono">${R.length} game${R.length === 1 ? "" : "s"}</span></h3>
    <div class="scroll"><table class="tg-t"><thead><tr><th></th><th>Player</th><th>Pos</th><th>Apps</th><th>G</th><th>A</th>${cs ? "<th title=\"Clean sheets while he started\">CS</th>" : ""}<th>Grade</th><th title="Average match rating at the tournament">Rating</th>${Object.keys(form).length ? "<th title=\"Rating change at the next summer development\">Summer</th>" : ""}</tr></thead><tbody>
    ${rows.map((x, i) => `<tr class="${x.gp ? "" : "nt-trk-off"}"><td>${x.gp ? i + 1 : ""}</td><td class="tg-n"><span class="dv-face" style="${x.p.img ? `background-image:url('${esc(x.p.img)}')` : ""}"></span> <a href="#/player/${encodeURIComponent(x.p.id)}">${esc(x.p.name)}</a>${x.st ? "" : ' <small class="mute">bench</small>'}</td><td>${esc(((x.p.nt || {}).pos || x.p.pos || "").split("/")[0])}</td><td>${x.gp || "–"}</td><td>${x.g || ""}</td><td>${x.a || ""}</td>${cs ? `<td>${x.st && /GK|CB|LB|RB|WB/.test(x.p.pos) ? cs : ""}</td>` : ""}
      <td><span class="tr-grade sm ${gcls(grade(x))}">${grade(x)}</span></td><td>${x.rt ? `<b class="tmm-rt ${x.rt >= 8 ? "r-hi" : x.rt >= 7 ? "r-good" : x.rt >= 6.4 ? "r-ok" : "r-lo"}">${x.rt.toFixed(1)}</b>` : "–"}</td>${Object.keys(form).length ? `<td>${x.d ? `<i class="nf-d ${x.d > 0 ? "up" : "down"}">${x.d > 0 ? "▲" + x.d : "▼" + -x.d}</i>` : x.gp ? "=" : ""}</td>` : ""}</tr>`).join("")}</tbody></table></div>
    <p class="hint">Ranked by average rating: goals, assists and clean sheets (keepers and defenders) per game, ${esc(n)}'s results and how far they went. Summer is the rating change he gets at the next summer development. Players who didn't start and didn't score or assist didn't feature.</p></div>`;
}
V.nations = (n) => {
  const names = Object.keys(D.nations || {}).filter(k => D.nations[k].squad.length);
  const rate = k => { const L = (INTL_NT && INTL_NT.built === D.built ? INTL_NT.list : null); const x = L && L.find(y => y.k === k); return x ? x.r : null; };
  if (!INTL_NT || INTL_NT.built !== D.built) V.intl && (() => { try { INTL_NT = {built: D.built, list: names.map(k => { const named = ntSquad(k), [xi] = named.length ? currentXi({name: k, lineup: D.nations[k].lineup}, named) : [[]];
    return {k, r: xi.length ? xiScore(xi) : 0, n: D.nations[k].squad.length, mgr: D.nations[k].manager}; }).filter(x => x.r).sort((a, b) => b.r - a.r)}; } catch (e) {} })();
  const RK = (D.tourney || {})._rankings, rkOf = {}; (RK && RK.rows || []).forEach(r => rkOf[r.n] = r);
  names.sort((a, b) => (rkOf[a] ? 0 : 1) - (rkOf[b] ? 0 : 1) || ((rkOf[b] || {}).pts || 0) - ((rkOf[a] || {}).pts || 0) || (rate(b) || 0) - (rate(a) || 0) || D.nations[b].squad.length - D.nations[a].squad.length);
  const cur = n ? decodeURIComponent(n) : names[0], nt = D.nations[cur];
  if (!nt) return `<h1 class="page">National teams</h1><div class="empty">No national team called ${esc(cur || "")}.</div>`;
  const sq = (nt.squad || []).map(s_ => ({...s_, p: ntView(findP(s_.name))})).sort((a, b) => (b.p?.ovr || 0) - (a.p?.ovr || 0));
  const named = ntSquad(cur), elig = ntEligible(cur);
  const [xi, f] = named.length ? currentXi({name: cur, lineup: nt.lineup}, named) : [[], ""];
  const shape = xi.map(x => x[0]), ps = xi.map(x => x[1] ? x[1][0] : null), tr = named.length ? luRating(shape, ps) : null;
  const t = nt.tactics || {}, rank = names.indexOf(cur) + 1, best = sq.find(x => x.p);
  const TN = Object.values(D.tourney || {}).find(T => T.teams && T.teams[cur]), grp = TN ? Object.entries(TN.groups || {}).find(([, ts]) => ts.includes(cur)) : null;
  const tnRes = TN ? (TN.results || []).filter(r => r.a === cur || r.b === cur) : [];
  const q = norm(NTQ), rail = names.filter(k => !q || norm(k).includes(q));
  const posOf = s_ => ((s_.p && s_.p.isNt && (s_.p.nt || {}).pos) || s_.pos || s_.p?.pos || "").split(/[\/,]/)[0].trim().toUpperCase();
  const pcard = s_ => { const p = s_.p; return `<a class="ntp${p ? "" : " ghost"}" href="${p ? `#/player/${encodeURIComponent(p.id)}` : "#"}"><span class="ntp-face" style="${p && p.img ? `background-image:url('${esc(p.img)}')` : ""}"></span>
      <span class="ntp-t"><b>${esc(s_.name)}${s_.c ? ' <i class="ntp-c" title="Captain">C</i>' : ""}</b><small>${esc(posOf(s_))}${p && p.club ? " · " + esc(p.club) : ""}</small></span>
      <span class="ntp-o">${p ? p.ovr : "–"}${p && p.isNt && p.clubOvr !== p.ovr ? `<small title="His club rating">club ${p.clubOvr}</small>` : ""}</span></a>`; };
  const groups = NT_LINES.map(([lbl, P]) => [lbl, sq.filter(s_ => P.includes(posOf(s_)))]);
  const other = sq.filter(s_ => !NT_LINES.some(([, P]) => P.includes(posOf(s_))));
  if (other.length) groups.push(["Other", other]);
  const fu = flagUrl(cur);
  return `<header class="pl-hero"><div><h1 class="page">National teams</h1><p class="sub">${names.length} nations with OCs called up, ranked by the strength of their best XI.</p></div>
      <div class="pl-stats"><span><b>${names.length}</b><small>nations</small></span><span><b>${names.reduce((a, k) => a + D.nations[k].squad.length, 0)}</b><small>called up</small></span>${can(me(), "add_nations") ? `<a class="btn" href="#/addnation">+ Add a national team</a>` : ""}</div></header>
    <section class="nt-rank">${isStaff(me()) ? `<button class="nt-rank-up" type="button" id="rk-up" title="Recalculate from every recorded tournament">↻ Update Rankings</button><span class="status nt-rank-st" id="rk-st"></span>` : ""}<div class="nt-rank-hd"><h2>SSA World Ranking</h2><span>${(RK && RK.date ? new Date(RK.date + "T12:00:00") : D.game_date ? new Date(D.game_date + "T12:00:00") : null)?.toLocaleDateString("en-GB", {month: "long", year: "numeric"}).toUpperCase() || ""}</span>${RK ? `<small class="nt-rank-sub">Points from squad strength plus every result at ${RK.tournaments} recorded tournament${RK.tournaments === 1 ? "" : "s"}</small>` : ""}</div>
      <div class="nt-rank-grid">${names.map((k, i) => { const r = rate(k), x = rkOf[k], mv = x && x.prev ? x.prev - x.rank : null; return `<a class="${k === cur ? "on" : ""}" href="#/nations/${encodeURIComponent(k)}" title="${esc(k)}${x ? ` · ${x.pts} points · squad ${x.str}` : r ? " · " + r.toFixed(1) : ""}"><span class="nt-rn">${i + 1}</span><span class="nt-ball">${flagImg(k)}</span><span class="nt-rt"><b>${esc(k)}${x && x.titles ? ` <i class="nt-tt" title="${x.titles} title${x.titles > 1 ? "s" : ""}">🏆${x.titles > 1 ? x.titles : ""}</i>` : ""}</b><small>${x ? `${Math.round(x.pts)} pts` : r ? r.toFixed(1) : "–"}${mv ? ` <em class="${mv > 0 ? "up" : "down"}">${mv > 0 ? "▲" : "▼"}${Math.abs(mv)}</em>` : x && x.prev ? ` <em>–</em>` : ""}</small></span></a>`; }).join("")}</div></section>
    <div class="nt-wrap">
    <section class="nt-main">
      <div class="nt-hero"${fu ? ` style="--flag:url('${fu}')"` : ""}><div class="nt-hero-bg"></div>
        <div class="nt-hero-in">${fu ? `<img class="nt-flag" src="${fu}" alt="">` : `<span class="nt-flag none"></span>`}
          <div class="nt-id"><small>#${rank} of ${names.length}${TN ? ` · ${esc(TN.name)}${TN.edition ? " " + esc(TN.edition) : ""}${grp ? ", Group " + grp[0] : ""}${TN.champion === cur ? " · 🏆 Champions" : ""}` : ""}</small><h2>${esc(cur)}</h2>
            <p>Manager: <b>${esc(nt.manager || "vacant")}</b></p></div>
          <div class="nt-acts">${canNationEdit(cur) ? `<a class="btn" href="#/edit/nation/${encodeURIComponent(cur)}">Manage team</a>` : ""}${claimBtn("club", "nation:" + cur, cur, nt.m)}</div></div>
        <div class="nt-tiles"><span><b>${tr != null ? tr.toFixed(1) : "–"}</b><small>team rating</small></span><span><b>${sq.length}</b><small>called up</small></span><span><b>${elig.length}</b><small>more eligible</small></span>${best ? `<span><b>${best.p.ovr}</b><small>${esc(best.name)}</small></span>` : ""}</div>
        ${Object.keys(t).length ? `<div class="nt-tac">${["mentality", "press", "tempo", "width", "style"].filter(k => t[k]).map(k => `<span>${TAC[k][0]}: <b>${esc(TAC[k][2].find(o => o[0] === t[k])?.[1] || t[k])}</b></span>`).join("")}</div>` : ""}</div>
      ${tnRes.length ? `<div class="card nt-tn"><h3>${esc(TN.name)}${TN.edition ? " " + esc(TN.edition) : ""}</h3><ul>${tnRes.map(r => { const me_ = r.a === cur, gf = me_ ? r.ga : r.gb, ga = me_ ? r.gb : r.ga, opp = me_ ? r.b : r.a, w = r.w ? r.w === cur : gf > ga, d_ = !r.w && gf === ga;
          return `<li class="${w ? "w" : d_ ? "d" : "l"}"><small>${esc(r.stage)}</small><span>${flagImg(opp)} ${esc(opp)}</span><b>${gf}–${ga}</b>${r.note ? `<em>${esc(r.note)}</em>` : ""}</li>`; }).join("")}</ul></div>` : ""}
      ${TN && tnRes.length ? ntTourneyRank(TN, cur) : ""}
      <div class="nt-grid">
        ${named.length ? `<div class="card nt-xi"><h3><span>${nt.lineup ? "Lineup" : "Best XI"}</span><span class="mono">${esc(f || "")}</span></h3>${pitchView(shape, ps, false)}${nt.lineup ? "" : `<p class="hint">No lineup saved yet, so this is the strongest XI from the squad.</p>`}</div>` : ""}
        <div class="card nt-sq"><h3>Squad</h3>${groups.filter(([, L]) => L.length).map(([lbl, L]) => `<h4>${lbl} <span>${L.length}</span></h4><div class="ntp-list">${L.map(pcard).join("")}</div>`).join("")}
          ${elig.length ? `<h4>Eligible, not called up <span>${elig.length}</span></h4><p class="nt-elig">${elig.slice(0, 16).map(p => `<a href="#/player/${encodeURIComponent(p.id)}">${esc(p.name)} <i>${p.ovr}</i></a>`).join("")}${elig.length > 16 ? `<span class="hint">and ${elig.length - 16} more</span>` : ""}</p>` : ""}</div>
        ${kitShowcase(cur)}
      </div></section></div>`;
};
// ---- International player rankings: everyone called up, by how good they are for their country
let IRK = {k: "ovr", pos: "", nat: ""};
const IRK_POS = [["", "All"], ["GK", "Goalkeepers"], ["DEF", "Defenders"], ["MID", "Midfielders"], ["ATT", "Forwards"]];
const irkLine = pos => { pos = String(pos || "").split(/[\/,]/)[0].trim().toUpperCase(); return pos === "GK" ? "GK" : ["CB", "LB", "RB", "LWB", "RWB"].includes(pos) ? "DEF" : ["CDM", "CM", "CAM", "LM", "RM"].includes(pos) ? "MID" : "ATT"; };
V.irank = () => {
  const L = [];
  Object.entries(D.nations || {}).forEach(([n, nt]) => (nt.squad || []).forEach(r => { const p0 = findP(r.name); if (!p0 || p0.retired) return; const p = ntView(p0), v = p0.nt || {};
    L.push({p, n, pos: (v.pos || r.pos || p.pos || "").split("/")[0], ovr: p.ovr, club: p0.ovr, caps: +v.caps || 0, goals: +v.goals || 0, ast: +v.assists || 0, form: +v.form || 0, cap: r.c}); }));
  const KS = [["ovr", "Best for their country", "national rating"], ["caps", "Most caps", "caps"], ["goals", "Top scorers", "goals"], ["ast", "Most assists", "assists"]];
  const K = KS.find(x => x[0] === IRK.k) || KS[0];
  const rows = L.filter(x => (!IRK.pos || irkLine(x.pos) === IRK.pos) && (!IRK.nat || x.n === IRK.nat)).sort((a, b) => b[K[0]] - a[K[0]] || b.ovr - a.ovr || a.p.name.localeCompare(b.p.name)).slice(0, 100);
  const top = rows.slice(0, 3), rest = rows.slice(3);
  const val = x => K[0] === "ovr" ? x.ovr : x[K[0]];
  const podium = top.length ? `<div class="irk-pod">${[1, 0, 2].map(i => { const x = top[i]; if (!x) return "<div></div>"; return `<a class="irk-p p${i + 1}" href="#/player/${encodeURIComponent(x.p.id)}"><span class="irk-face" style="${x.p.img ? `background-image:url('${esc(x.p.img)}')` : ""}"></span><span class="nt-ball irk-flag">${flagImg(x.n)}</span>
      <i>${i + 1}</i><b>${esc(x.p.name)}</b><small>${esc(x.n)} · ${esc(x.pos)}</small><em>${val(x)}<small>${K[2]}</small></em></a>`; }).join("")}</div>` : "";
  const nats = Object.keys(D.nations || {}).filter(k => (D.nations[k].squad || []).length).sort();
  return `<header class="pl-hero"><div><h1 class="page">International player rankings</h1><p class="sub">Every OC called up for their country, ranked by how good they are for the national team${K[0] === "ovr" ? " (club rating plus National Form)" : ""}, by caps, or by international goals and assists.</p></div></header>
    <div class="dv-filters"><div class="seg">${KS.map(([k, l]) => `<button type="button" data-irk="${k}" class="${K[0] === k ? "on" : ""}">${l}</button>`).join("")}</div>
      <div class="seg">${IRK_POS.map(([k, l]) => `<button type="button" data-irkp="${k}" class="${IRK.pos === k ? "on" : ""}">${l}</button>`).join("")}</div>
      <select id="irk-nat"><option value="">Every nation</option>${nats.map(n => `<option${IRK.nat === n ? " selected" : ""}>${esc(n)}</option>`).join("")}</select></div>
    ${podium}
    <ol class="irk-list" start="4">${rest.map((x, i) => `<li><a href="#/player/${encodeURIComponent(x.p.id)}"><span class="irk-rk">${i + 4}</span><span class="nt-ball irk-sm">${flagImg(x.n)}</span><span class="dv-face" style="${x.p.img ? `background-image:url('${esc(x.p.img)}')` : ""}"></span>
      <span class="irk-t"><b>${esc(x.p.name)}${x.cap ? ' <i class="ntp-c">C</i>' : ""}</b><small>${esc(x.n)} · ${esc(x.pos)} · ${esc(x.p.club || "")}</small></span>
      <span class="irk-sub">${K[0] === "ovr" ? (x.form ? `<span class="${x.form > 0 ? "up" : "down"}">${x.form > 0 ? "▲" : "▼"}${Math.abs(x.form)} form</span>` : "") : `<span>${x.ovr} OVR</span>`}</span><em>${val(x)}</em></a></li>`).join("") || (top.length ? "" : `<li class="empty card">Nobody yet.</li>`)}</ol>`;
};
function bindIrank() {
  document.querySelectorAll("[data-irk]").forEach(b => b.onclick = () => { IRK.k = b.dataset.irk; keepY(route); });
  document.querySelectorAll("[data-irkp]").forEach(b => b.onclick = () => { IRK.pos = b.dataset.irkp; keepY(route); });
  const n = $("#irk-nat"); if (n) n.onchange = () => { IRK.nat = n.value; keepY(route); };
}
// ---- Add a national team (staff)
let ANT = {name: "", mgr: "", mine: false, pick: [], q: ""};
V.addplayer = () => {
  if (!can(me(), "add_players")) return `<h1 class="page">Add a player</h1><div class="empty card">Only SSA staff can add players. Ask in #misc and staff will set them up.</div>`;
  const POS = ["GK", "RB", "RWB", "CB", "LB", "LWB", "CDM", "CM", "RM", "LM", "CAM", "RW", "LW", "CF", "ST"];
  const clubs = D.clubs.map(c => c.name).sort(), nats = [...new Set(D.players.flatMap(p => String(p.nation || "").split(/\s*\/\s*/)).filter(Boolean))].sort();
  return `<header class="pl-hero"><div><h1 class="page">Add a player</h1><p class="sub">Register a new OC. He shows up in the Players tab, his club's squad and the sticker album straight away; add his picture, attributes and traits on his Edit page afterwards.</p></div></header>
    <form class="card ap-form" id="ap-form" autocomplete="off">
      <div class="ap-grid">
        <label class="wide"><span>Name *</span><input name="name" required maxlength="60" placeholder="e.g. Xachi Sïmons"></label>
        <label><span>Position *</span><select name="pos" required><option value="">Pick one</option>${POS.map(p => `<option>${p}</option>`).join("")}</select></label>
        <label><span>Also plays</span><input name="alt" placeholder="e.g. CAM, RW"></label>
        <label><span>Club</span><input name="club" list="ap-clubs" placeholder="Free Agent"><datalist id="ap-clubs">${clubs.map(c => `<option value="${esc(c)}">`).join("")}</datalist></label>
        <label><span>Nation</span><input name="nation" list="ap-nats" placeholder="e.g. Netherlands or Japan / Korea"><datalist id="ap-nats">${nats.map(c => `<option value="${esc(c)}">`).join("")}</datalist></label>
        <label><span>OVR *</span><input name="ovr" type="number" min="40" max="99" value="70" required></label>
        <label><span>Potential</span><input name="pot" type="number" min="40" max="99" placeholder="same as OVR"></label>
        <label><span>Age</span><input name="age" type="number" min="15" max="45" placeholder="e.g. 19"></label>
        <label><span>Height</span><input name="height" placeholder="e.g. 5'10"></label>
        <label><span>Foot</span><select name="foot"><option>Right</option><option>Left</option><option>Both</option></select></label>
        <label><span>Shirt number</span><input name="number" type="number" min="1" max="99"></label>
        <label><span>Regen of</span><input name="regen" placeholder="real player he's based on (optional)"></label>
        <label class="wide"><span>Owner's Discord ID</span><input name="owner" inputmode="numeric" placeholder="optional: who he belongs to"></label>
      </div>
      <div class="ap-foot"><button class="btn" type="submit">Add player</button><span class="status" id="ap-st" aria-live="polite"></span></div>
    </form>`;
};
document.addEventListener("submit", async e => { if (!e.target || e.target.id !== "ap-form") return; e.preventDefault();
  const f = new FormData(e.target), v = Object.fromEntries(f.entries()), st = $("#ap-st"), b = e.target.querySelector("button");
  v.alt = String(v.alt || "").split(/[,\/\s]+/).filter(Boolean);
  b.disabled = true; st.textContent = "Sending…";
  try { await api("/edit", {method: "POST", body: JSON.stringify({kind: "player", id: "new-" + Date.now(), label: `New player: ${v.name}`, changes: {_newp: v}})});
    st.textContent = `Sent. ${v.name} appears in a minute or two.`; simWatch(st); e.target.reset(); }
  catch (err) { st.textContent = err.message; } b.disabled = false; });
V.addnation = () => {
  const u = me();
  if (!can(u, "add_nations")) return `<h1 class="page">Add a national team</h1><div class="empty card">Only SSA staff can add national teams.</div>`;
  const have = new Set(Object.keys(D.nations || {}).map(natKey)), nm = ANT.name.trim(), exists = nm && have.has(natKey(nm));
  const opts = Object.keys(NATS).filter(k => !have.has(k)).map(k => k.replace(/\b\w/g, c => c.toUpperCase())).sort();
  const elig = nm ? D.players.filter(p => !p.retired && !p.npc && natSplit(p.nation).some(x => natKey(x) === natKey(nm))) : [];
  const q = norm(ANT.q), more = q ? D.players.filter(p => !p.retired && !p.npc && !elig.includes(p) && norm(p.name).includes(q)).slice(0, 12) : [];
  const fu = nm ? flagUrl(nm) : "";
  const pc = p => { const on = ANT.pick.includes(p.name); return `<label class="trn-p${on ? " on" : ""}"><input type="checkbox" data-antp="${esc(p.name)}"${on ? " checked" : ""}><b>${esc(p.name)}</b><small>${esc(p.pos || "")} · ${p.ovr} · ${esc(p.club || "Free agent")}</small></label>`; };
  return `<header class="pl-hero"><div><h1 class="page">Add a national team</h1><p class="sub">Pick the country, who manages it, and call up its first players. It shows up under National teams once it has at least one player.</p></div></header>
    <div class="card ant"><div class="ant-top">${fu ? `<span class="nt-ball ant-ball"><img class="flag" src="${fu}" alt=""></span>` : `<span class="nt-ball ant-ball"><span class="flag none"></span></span>`}
      <div class="ant-f"><label>Country<input id="ant-name" list="ant-dl" placeholder="e.g. Portugal" value="${esc(ANT.name)}"><datalist id="ant-dl">${opts.map(o => `<option value="${esc(o)}">`).join("")}</datalist></label>
        <label>Manager<input id="ant-mgr" placeholder="Name of the manager (optional)" value="${esc(ANT.mgr)}"></label>
        <label class="opt sm"><input type="checkbox" id="ant-mine"${ANT.mine ? " checked" : ""}> I'll run this team</label></div></div>
      ${exists ? `<p class="bd-locked">${esc(nm)} already exists. <a href="#/nations/${encodeURIComponent(nm)}">Open it</a> to manage it.</p>` : ""}
      ${nm && !exists ? `<h4>Eligible OCs <span class="hint">${elig.length} with ${esc(nm)} as a nationality</span></h4><div class="trn-sq">${elig.map(pc).join("") || `<p class="hint">Nobody has ${esc(nm)} as a nationality yet. You can still call up anyone below.</p>`}</div>
        <h4>Anyone else</h4><input id="ant-q" placeholder="Search any OC" value="${esc(ANT.q)}" style="max-width:320px"><div class="trn-sq" style="margin-top:8px">${more.map(pc).join("")}${ANT.pick.filter(n => !elig.some(p => p.name === n) && !more.some(p => p.name === n)).map(n => pc(D.players.find(p => p.name === n) || {name: n})).join("")}</div>
        <p class="ant-go"><button class="btn" type="button" id="ant-go"${ANT.pick.length ? "" : " disabled"}>Add ${esc(nm)} with ${ANT.pick.length} player${ANT.pick.length === 1 ? "" : "s"}</button> <span class="status" id="ant-st"></span></p>` : ""}</div>`;
};
function bindAddNation() {
  const re_ = () => keepY(route), keep = id => { const n = $(id); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } };
  const nm = $("#ant-name"); if (!nm) return;
  nm.onchange = () => { ANT.name = nm.value; ANT.pick = []; re_(); };
  $("#ant-mgr").oninput = e => { ANT.mgr = e.target.value; };
  $("#ant-mine").onchange = e => { ANT.mine = e.target.checked; };
  const q = $("#ant-q"); if (q) q.oninput = () => { clearTimeout(q._t); q._t = setTimeout(() => { ANT.q = q.value; re_(); keep("#ant-q"); }, 220); };
  document.querySelectorAll("[data-antp]").forEach(x => x.onchange = () => { const n = x.dataset.antp; ANT.pick = x.checked ? [...ANT.pick, n] : ANT.pick.filter(y => y !== n); re_(); });
  const go = $("#ant-go"); if (go) go.onclick = async () => { const st = $("#ant-st"), name = ANT.name.trim(); go.disabled = true; st.textContent = "Sending…";
    const ch = {_create: true, callup: ANT.pick}; if (ANT.mgr.trim()) ch.manager = ANT.mgr.trim(); if (ANT.mine) ch._mine = true;
    try { await api("/edit", {method: "POST", body: JSON.stringify({kind: "club", id: "nation:" + name, label: `New national team: ${name}`, changes: ch})});
      st.textContent = `Sent. ${name} shows up under National teams in a minute or two.`; ANT = {name: "", mgr: "", mine: false, pick: [], q: ""}; simWatch(st); }
    catch (e) { st.textContent = e.message; go.disabled = false; } };
}
function bindNations() { const q = $("#nt-q"); if (q) q.oninput = () => { clearTimeout(q._t); q._t = setTimeout(() => { NTQ = q.value; keepY(route); const n = $("#nt-q"); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 200); }; }

V.history = (ch) => {
  const C = D.chapters || [];
  const cur = C.find(c => c.id === ch) || C[0];
  if (!cur) return `<h1 class="page">History</h1><div class="empty">No history written yet.</div>`;
  return `<h1 class="page">History</h1><p class="sub">The SSA history book, chapter by chapter.</p>
  <div class="chips">${C.map(c => `<a class="${c === cur ? "on" : ""}" href="#/history/${c.id}">${esc(c.label)}</a>`).join("")}</div>
  <div class="grid g2"><div class="card chapter"><h3>${esc(cur.label)}</h3>${cur.text ? `<p>${md(cur.text)}</p>` : ""}${cur.fields.map(f => `<div class="fld"><h4>${md(f[0])}</h4><div>${md(f[1])}</div></div>`).join("")}</div>
  <div class="card"><h3>Timeline</h3>${D.timeline.slice().reverse().slice(0, 40).map(h => `<div class="trophy">${h.season ? `<span class="yr">${esc(h.season)}</span>` : ""}<span><b>${h.who && !norm(h.text).includes(norm(h.who)) ? pLink(h.who) + " · " : ""}${esc(h.text)}</b><small>${[h.club, date(h.t)].filter(Boolean).map(esc).join(" · ")}</small></span></div>`).join("")}</div></div>`;
};

V.news = (id) => {
  if (id) {
    const n = (D.news || []).find(x => x.id === id);
    if (!n) return `<div class="empty">That article isn't here any more.</div>`;
    return `<a class="back" href="#/news">All news</a><article class="article"><h1 class="page">${esc(n.title || "From #media")}</h1>
      <p class="sub">${esc(n.author)}, ${date(n.t)}</p>${(n.imgs || []).map(u => `<img class="art-img" src="${esc(u)}" alt="">`).join("")}<div class="art-body">${md(n.body)}</div></article>`;
  }
  const f = NEWSF;
  const items = [];
  (D.news || []).forEach(n => items.push({t: n.t, type: "media", html: `<a class="news-item media" href="#/news/${n.id}">${(n.imgs || [])[0] ? `<img src="${esc(n.imgs[0])}" alt="" loading="lazy">` : ""}<div><b>${esc(n.title || n.body.split("\n")[0].slice(0, 90))}</b><p>${esc(n.body.replace(/[*_#>`-]/g, "").slice(0, 180))}…</p><small>${esc(n.author)}, ${date(n.t)}</small></div></a>`}));
  D.transfers.forEach(t => items.push({t: t.t, type: "transfers", html: `<div class="news-item"><span class="ni-ic">⇄</span><div><b>${pLink(t.player)} joins ${cLink(t.to)}</b><p>From ${esc(t.from)}${t.fee ? ` for ${money(t.fee)}` : " on a free"}${t.loan ? ", on loan" : ""}.</p><small>${date(t.t)}</small></div></div>`}));
  D.matches.forEach(m => items.push({t: m.t, type: "results", html: `<div class="news-item"><span class="ni-ic">⚽</span><div><b>${cLink(m.home)} ${m.score.home}–${m.score.away} ${cLink(m.away)}</b><p>${esc(m.comp)}.${m.motm ? ` Player of the match: ${esc(typeof m.motm === "string" ? m.motm : m.motm.name || "")}.` : ""}</p><small>${date(m.t)}</small></div></div>`}));
  D.timeline.forEach(h => items.push({t: h.t, type: "club news", html: `<div class="news-item"><span class="ni-ic">★</span><div><b>${esc(h.text)}</b><p>${[h.club, h.season].filter(Boolean).map(esc).join(", ")}</p><small>${date(h.t)}</small></div></div>`}));
  const shown = items.filter(i => !f || i.type === f).sort((a, b) => (b.t || 0) - (a.t || 0)).slice(0, 120);
  return `<h1 class="page">News</h1><p class="sub">Articles from #media, plus every transfer, result and club headline as it happens.</p>
  <div class="chips">${[["", "Everything"], ["media", "From #media"], ["transfers", "Transfers"], ["results", "Results"], ["club news", "Club news"]].map(([k, l]) => `<a href="#/news" data-f="${k}" class="${f === k ? "on" : ""}">${l}</a>`).join("")}</div>
  <div class="news">${shown.map(i => i.html).join("") || '<div class="empty">Nothing here yet.</div>'}</div>`;
};
let NEWSF = "";

V.edit = (kind, id) => {
  const u = me();
  if (!D.api) return `<div class="empty">Editing isn't switched on yet.</div>`;
  if (!u) return `<h1 class="page">Log in first</h1><p class="sub">Log in with Discord so the site knows which players and clubs are yours.</p><a class="btn big" href="${esc(D.api)}/login">Log in with Discord</a>`;
  if (kind === "manager") {
    const m = managersAll().find(x => x.id === decodeURIComponent(id || ""));
    if (!m) return `<div class="empty">No manager called that.</div>`;
    if (!canMgr(m)) return `<div class="empty">Only ${esc(m.name)}'s player or SSA staff can edit this manager.</div>`;
    const st = isStaff(u), A = mgrAttrs(m), pf = m.prof || {};
    const at = ([k, l, d]) => `<div class="attr"><div class="attr-top"><div><b>${l}</b><small>${d}</small></div><output>${A[k]}</output></div><input type="range" min="1" max="99" name="attrs.${k}" value="${A[k]}" aria-label="${l}"><span class="tier">${tierWord(A[k])}</span></div>`;
    const fld = (n, l, v, o = {}) => `<label class="fld">${l}${o.area ? `<textarea name="${n}" rows="${o.rows || 4}" maxlength="${o.max || 300}"${o.ph ? ` placeholder="${esc(o.ph)}"` : ""}>${esc(v || "")}</textarea>` : `<input name="${n}" value="${esc(v || "")}" maxlength="${o.max || 60}"${o.ph ? ` placeholder="${esc(o.ph)}"` : ""}${o.list ? ` list="${o.list}"` : ""}>`}${o.hint ? `<small>${o.hint}</small>` : ""}</label>`;
    const F = Object.keys(D.meta?.formations || {}), car = pf.career || [];
    const crow = (x, i) => `<div class="mg-crow" data-i="${i}"><input placeholder="Club" value="${esc(x.club || "")}" data-c="club" list="mgclubs" maxlength="50"><input placeholder="Role" value="${esc(x.role || "")}" data-c="role" maxlength="30"><input placeholder="From" value="${esc(x.from || "")}" data-c="from" maxlength="9"><input placeholder="To" value="${esc(x.to || "")}" data-c="to" maxlength="9"><input placeholder="What happened (titles, stories)" value="${esc(x.note || "")}" data-c="note" maxlength="200" class="mg-cnote"><button type="button" class="opt" data-crm="${i}" aria-label="Remove this job">✕</button></div>`;
    return `<a class="back" href="#/manager/${encodeURIComponent(m.id)}">Back to ${esc(m.shown || m.name)}</a><h1 class="page">Edit ${esc(m.shown || m.name)}</h1>
    <nav class="chips mg-etabs">${[["id", "Identity"], ["phil", "Philosophy"], ["attr", "Attributes"], ["car", "Career"], ["own", "Owner"]].map(([k, l]) => `<a href="#mge-${k}" data-jump="mge-${k}">${l}</a>`).join("")}</nav>
    <form class="edit mg-form" data-kind="club" data-id="manager:${esc(m.id)}" data-label="${esc(m.name)}">
      <datalist id="mgclubs">${D.clubs.map(c => `<option value="${esc(c.name)}">`).join("")}${Object.keys(D.nations || {}).map(n => `<option value="${esc(n)}">`).join("")}</datalist>
      <section class="card" id="mge-id"><h3>Identity</h3>
        <div class="mg-pic">${mgrFace(m, true)}<label class="fld">Picture<input type="file" accept="image/png,image/jpeg,image/webp"><small>A square picture works best.</small></label></div>
        <div class="mg-g3">${st ? fld("name", "Name", m.shown || m.name) : ""}${fld("nick", "Nickname", pf.nick, {ph: "The Chess Player"})}${fld("nation", "Nationality", pf.nation)}
          ${fld("age", "Age", pf.age, {max: 4})}${fld("birthday", "Birthday", pf.birthday, {max: 10, ph: "DD-MM"})}${fld("hometown", "From", pf.hometown, {ph: "City, country"})}
          ${fld("licence", "Coaching licence", pf.licence, {ph: "UEFA Pro"})}${fld("contract", "Contract until", pf.contract, {max: 20, ph: "2032"})}
          ${st ? `<label class="fld">Manager rating<input name="ovr" type="number" min="40" max="99" value="${m.ovr || ""}"><small>Counts in sims: (rating − 80) × 0.4%.</small></label>
            <label class="fld">Tier<select name="tier">${["", "I", "II", "III", "IV"].map(t => `<option value="${t}"${(m.tier || "") === t ? " selected" : ""}>${t ? "Tier " + t : "No tier"}</option>`).join("")}</select></label>` : ""}</div>
        ${st ? "" : `<p class="hint">Rating ${m.ovr || "–"}${m.tier ? ` · Tier ${esc(m.tier)}` : ""}. Staff set the rating and tier.</p>`}
        ${fld("bio", "Bio", pf.bio, {area: 1, rows: 6, max: 1500})}</section>
      <section class="card" id="mge-phil"><h3>Philosophy</h3>
        <div class="mg-g3">${fld("style", "Coaching style", pf.style, {ph: "Adaptive high-press collectivist"})}
          <label class="fld">Favourite formation<select name="formation"><option value="">None</option>${F.map(x => `<option${pf.formation === x ? " selected" : ""}>${esc(x)}</option>`).join("")}</select></label>
          ${fld("motto", "Motto or famous quote", pf.motto, {max: 160, ph: "You will never win against 11 by yourself."})}</div>
        ${fld("philosophy", "How their teams play", pf.philosophy, {area: 1, rows: 4, max: 900, ph: "Press high, attack wide, nobody plays alone…"})}
        <fieldset class="mg-traits"><legend>Traits <small>(up to 8)</small></legend>${MGR_TRAITS.map(t => `<label class="chk"><input type="checkbox" name="mtraits" value="${esc(t)}"${(pf.traits || []).includes(t) ? " checked" : ""}>${esc(t)}</label>`).join("")}</fieldset>
        <div class="mg-g2">${mpick("favs", "Trusted players", pf.favs, D.players.filter(p => !p.retired).sort((a, b) => (norm(b.club) === norm(m.club || "")) - (norm(a.club) === norm(m.club || "")) || b.ovr - a.ovr).map(p => [p.name, `${p.ovr} · ${p.pos} · ${p.club}`]), "Search players")}
          ${mpick("rivals", "Rivalries", pf.rivals, [...managersAll().filter(x => x.id !== m.id).map(x => [x.shown || x.name, "Manager" + (x.club ? " · " + x.club : "")]), ...D.clubs.filter(c => c.league).map(c => [c.name, "Club · " + (c.league || "")]), ...Object.keys(D.nations || {}).map(n => [n, "National team"])], "Search managers, clubs or countries")}</div></section>
      <section class="card" id="mge-attr"><h3>Attributes</h3><p class="hint" style="margin-top:0">Shown on their page. The rating is what counts in sims, and Motivation helps a team chasing a game late on.</p>
        <div class="mg-g2"><div><h4>Key attributes</h4>${MGR_ATTRS.map(at).join("")}</div>${MGR_DETAIL.map(([g, L]) => `<div><h4>${g}</h4>${L.map(at).join("")}</div>`).join("")}</div></section>
      <section class="card" id="mge-car"><h3>Career</h3>
        ${fld("playing", "Playing career", pf.playing, {area: 1, rows: 3, max: 400, ph: "Position, clubs, caps… or 'never played professionally'"})}
        <h4>Managerial jobs</h4><p class="hint" style="margin-top:0">Oldest first. Leave "To" empty for the current job.</p>
        <div id="mgcar">${car.map(crow).join("")}</div><button type="button" class="opt" id="mgcadd">+ Add a job</button>
        <input type="hidden" name="career" value="${esc(JSON.stringify(car))}"></section>
      <section class="card" id="mge-own"><h3>Who plays ${esc(m.shown || m.name)}</h3>
        <p>${(D.users || {})[m.owner] ? `Right now: <b>${esc(D.users[m.owner].name)}</b>${m.ownSet ? "" : ", because they run his club"}.` : "Nobody yet."} Whoever runs a club plays its manager automatically, unless the manager has been given to someone else or claimed.</p>
        <label class="fld" style="max-width:420px">Give this manager to<select name="_give"><option value="">Keep him</option>${Object.entries(D.users || {}).filter(([id]) => id !== m.owner).sort((a, b) => a[1].name.localeCompare(b[1].name)).map(([id, x]) => `<option value="${esc(id)}">${esc(x.name)}</option>`).join("")}</select><small>They can edit him from then on, and you can't any more (staff still can).</small></label></section>
      <div class="actions"><button class="btn" type="submit">Save changes</button><span class="status" role="status"></span></div></form>`;
  }
  if (kind === "nation") {
    const n = decodeURIComponent(id), nt = D.nations[n];
    if (!nt || !canNationEdit(n)) return `<div class="empty">Only ${esc(n)}'s manager or SSA staff can manage this team.</div>`;
    const sq = ntSquad(n), el = ntEligible(n), cap = (nt.squad.find(r => r.c) || {}).name || "";
    const row = (p, kind) => `<label class="ntrow"><input type="checkbox" name="${kind}" value="${esc(p.name)}"><span class="ntrow-o">${p.ovr}</span><span class="ntrow-n"><b>${esc(p.name)}</b><small>${esc(p.pos)}${altsOf(p).length ? " · " + altsOf(p).join(" ") : ""} · ${esc(p.club)}${p.age ? " · " + p.age : ""}</small></span>${kind === "drop" ? `<span class="ntrow-cap" title="Captain"><input type="radio" name="captain" value="${esc(p.name)}" ${norm(cap) === norm(p.name) ? "checked" : ""}>C</span><span class="ntrow-act">Drop</span>` : `<span class="ntrow-act">Call up</span>`}</label>`;
    return `<a class="back" href="#/nations/${encodeURIComponent(n)}">Back to ${esc(n)}</a><h1 class="page">${flagImg(n).replace('class="flag"', 'class="flag nt-flag"')}Manage ${esc(n)}</h1>
    <form class="edit" data-kind="club" data-id="nation:${esc(n)}" data-label="${esc(n)}">
      <div class="grid g2">
        <div class="card"><h3><span>Squad</span><span class="mono" id="ntcount">${sq.length} called up</span></h3><p class="hint" style="margin:0 0 8px">Tick <b>Drop</b> to send a player home. The <b>C</b> button picks the captain.</p>
          <div class="ntlist">${sq.map(p => row(p, "drop")).join("") || `<p class="hint">Nobody's been called up yet.</p>`}</div>
          <label class="ntrow none"><span class="ntrow-cap"><input type="radio" name="captain" value="" ${cap ? "" : "checked"}>C</span><span class="mute">No captain</span></label></div>
        <div class="card"><h3><span>Call up</span><span class="mono">${el.length} eligible</span></h3><p class="hint" style="margin:0 0 8px">Players whose nationality includes ${esc(n)} and who aren't in another national squad.</p>
          <input type="search" id="ntq" placeholder="Search eligible players" aria-label="Search eligible players">
          <div class="ntlist" id="ntel">${el.map(p => row(p, "callup")).join("") || `<p class="hint">No one else is eligible right now.</p>`}</div></div>
      </div>
      ${kitEditor(n, nt.kits, {name: "", number: 10})}
      ${isStaff(me()) ? mgrPick(nt.manager || "", n, true) : ""}
      ${tacticsForm({name: n, lineup: nt.lineup, tactics: nt.tactics}, sq, true)}
      <div class="actions"><button class="btn" type="submit">Save changes</button><span class="status" role="status"></span></div>
    </form>`;
  }
  if (kind === "club") {
    const c = D.clubs.find(x => x.id === decodeURIComponent(id));
    if (!c || !canClubEdit(c)) return `<div class="empty">Only this club's manager or SSA staff can edit it.</div>`;
    return `<a class="back" href="#/club/${encodeURIComponent(c.id)}">Back to ${esc(c.name)}</a><h1 class="page">Edit ${esc(c.name)}</h1>
    <form class="edit" data-kind="club" data-id="${esc(c.id)}" data-label="${esc(c.name)}">
      <div class="card"><h3>Logo</h3><div class="imgrow">${crest(c.name)}<label class="file">Upload a logo<input type="file" name="image" accept="image/png,image/jpeg,image/webp"></label></div><p class="hint">A square picture with a transparent background works best.</p></div>
      <div class="card"><h3>Club colour</h3><label class="fld">Colour<input type="color" name="color" value="${esc(c.color || "#2346b0")}"></label><p class="hint">Used for the crest and the stickers of everyone at the club.</p></div>
      <div class="card"><h3>About the club</h3><textarea name="about" rows="5" maxlength="600" placeholder="Stadium, nickname, history…">${esc(c.about || "")}</textarea></div>
      ${kitEditor(c.name, c.kits, (() => { const q = D.players.find(x => norm(x.club) === norm(c.name) && x.num); return q ? {name: q.shirt || q.name.split(/\s+/).slice(-1)[0], number: q.num} : {name: "", number: 10}; })())}
      ${mgrPick(c.manager || "", c.name, false)}
      ${tacticsForm(c)}
      <div class="actions"><button class="btn big" type="submit">Save changes</button><span class="status" role="status"></span></div></form>`;
  }
  const p = D.players.find(x => x.id === decodeURIComponent(id));
  if (!p || !canPlayer(p)) return `<div class="empty">Only this player's owner or SSA staff can edit him.</div>`;
  const inp = (n, l, v, t = "text", x = "", hint = "") => `<label class="fld">${l}<input name="${n}" type="${t}" value="${esc(v ?? "")}" ${x}>${hint ? `<small>${hint}</small>` : ""}</label>`;
  const posSel = `<label class="fld">Main position<select name="pos">${Object.entries(POS_NAMES).map(([k, v]) => `<option value="${k}" ${p.pos === k ? "selected" : ""}>${k} · ${v}</option>`).join("")}</select><small>Where he plays most. His rating is worked out for this position.</small></label>`;
  const altBox = `<fieldset class="ticks"><legend>Other positions he can play</legend>${Object.entries(POS_NAMES).map(([k, v]) => `<label class="tick" title="${v}"><input type="checkbox" name="alt" value="${k}" ${(p.alt || []).includes(k) ? "checked" : ""}><span>${k}</span></label>`).join("")}<small>Up to 4.</small></fieldset>`;
  const footSel = `<label class="fld">Stronger foot<select name="foot">${[["", "Not set"], ["Right", "Right"], ["Left", "Left"], ["Both", "Both feet"]].map(([v, l]) => `<option value="${v}" ${p.foot === v ? "selected" : ""}>${l}</option>`).join("")}</select></label>`;
  const gk = p.pos === "GK" || Object.keys(p.attrs || {}).some(k => GK_INFO[k]);
  const attrRows = [...Object.entries(gk ? GK_INFO : ATTR_INFO), ["mental", MENTAL_INFO]].map(([k, [label, desc]]) => {
    const v = (p.attrs || {})[k] ?? (k === "mental" ? mentalGuess(p) : 50), subs = Object.entries(SUB_INFO).filter(([, x]) => x[2] === k);
    return `<div class="attr"><div class="attr-top"><div><b>${label}</b><small>${desc}</small></div><output>${v}</output></div>
      <input type="range" min="1" max="99" name="attrs.${k}" value="${v}" aria-label="${label}"><span class="tier">${tierWord(v)}</span>
      ${k === "mental" ? `<p class="hint" style="margin:4px 0 0">${(p.attrs || {}).mental == null ? "Not set yet, so this is a guess from his rating and age. " : ""}Doesn't change his overall rating. The match engine uses it for decisions, reading the game, movement and late concentration.</p>` : ""}
      ${subs.length && (k === "mental" || !gk) ? `<details><summary>Detailed ${label.toLowerCase()} stats</summary><p class="hint" style="margin:6px 0 0">${label} is worked out from these, so changing one moves ${label} too. Moving ${label} shifts all of them together.</p>${subs.map(([sk, [sl, sd]]) => { const sv = (p.sub || {})[sk] ?? v; return `<div class="attr sub"><div class="attr-top"><div><b>${sl}</b><small>${sd}</small></div><output>${sv}</output></div><input type="range" min="1" max="99" name="sub.${sk}" value="${sv}" aria-label="${sl}"><span class="tier">${tierWord(sv)}</span></div>`; }).join("")}</details>` : ""}</div>`;
  }).join("");
  const T = D.meta?.traits || {}, PSY = D.meta?.playstyles || {};
  const traitBoxes = Object.entries(T).map(([cat, list]) => `<fieldset class="ticks"><legend>${cat === "Negative" ? "Weaknesses" : cat}<small>${TRAIT_CATS[cat] || ""}</small></legend>${list.map(t => `<label class="tick ${cat === "Negative" ? "neg" : ""}"><input type="checkbox" name="traits" value="${esc(t)}" ${p.traits.includes(t) ? "checked" : ""}><span>${esc(t)}</span></label>`).join("")}</fieldset>`).join("");
  const extraTraits = p.traits.filter(t => !Object.values(T).flat().includes(t));
  const psBoxes = `<div class="ps-grid">${Object.entries(PSY).map(([n, d]) => `<label class="ps"><input type="checkbox" name="playstyles" value="${esc(n)}" ${p.playstyles.includes(n) ? "checked" : ""}><span><b>${esc(n)}</b><small>${esc(d)}</small></span></label>`).join("")}</div>`;
  const extraPs = p.playstyles.filter(t => !PSY[t]);
  return `<a class="back" href="#/player/${encodeURIComponent(p.id)}">Back to ${esc(p.name)}</a><h1 class="page">Edit ${esc(p.name)}</h1>
  <p class="sub">Same rules as the /ssa player commands. Changes go live a minute or two after you save, while Kairo is online.</p>
  <div class="seg nt-switch" role="tablist"><button type="button" class="on" data-ntm="club">Club</button><button type="button" data-ntm="nt">🌍 National team</button></div>
  <form class="edit" data-kind="player" data-id="${esc(p.id)}" data-label="${esc(p.name)}">
    ${ntCard(p, gk)}
    <div class="card"><h3>Faceclaim</h3><div class="imgrow"><div class="mini">${sticker(p)}</div><label class="file">Upload a picture<input type="file" name="image" accept="image/png,image/jpeg,image/webp"></label></div><p class="hint">A portrait works best. It's shrunk to 640 pixels before it's sent.</p></div>
    <div class="card"><h3>Action shot</h3><div class="act-wrap">
      <div class="act-crop${p.act ? "" : " empty"}" data-x="${(p.actpos || {}).x ?? 50}" data-y="${(p.actpos || {}).y ?? 25}" data-z="${(p.actpos || {}).z ?? 1}" title="Drag to move the picture">
        <img class="act-img" src="${p.act ? esc(p.act) : ""}" alt="" draggable="false"${p.act ? "" : " hidden"}><span class="act-empty"${p.act ? " hidden" : ""}>No action shot yet</span>
        <span class="act-mock"><span class="act-mock-l"></span><span class="act-mock-row"><i>${crest(p.club)}</i><b>2 - 1</b><i></i></span><small>FULL-TIME</small></span></div>
      <div class="act-ctl"><label class="file">${p.act ? "Upload a new one" : "Upload an action shot"}<input type="file" name="action" accept="image/png,image/jpeg,image/webp"></label>
        <label class="fld">Zoom<input type="range" class="act-z" min="1" max="3" step="0.05" value="${(p.actpos || {}).z ?? 1}"></label>
        <label class="fld">Left to right<input type="range" class="act-x" min="0" max="100" step="1" value="${(p.actpos || {}).x ?? 50}"></label>
        <label class="fld">Top to bottom<input type="range" class="act-y" min="0" max="100" step="1" value="${(p.actpos || {}).y ?? 25}"></label>
        <button type="button" class="opt sm act-reset">Reset framing</button>
        ${p.act ? `<label class="opt sm"><input type="checkbox" name="_act_rm"> Remove it</label>` : ""}</div></div><p class="hint">A wide picture of them celebrating or in action, landscape works best. It's the background of their full-time cards on Home and their "here we go" transfer posts. Without one, the faceclaim is used. Any png, jpg or webp works: it's shrunk to 1400 pixels on its longest side and saved as a JPEG before it's sent, and it has to end up under 1.2 MB, which almost every picture does. Drag the preview or use the sliders to frame it. The box at the bottom shows where the score sits.</p></div>
    <div class="card"><h3>Position</h3><div class="fgrid">${posSel}${footSel}</div>${altBox}</div>
    <div class="card"><h3>Details</h3><div class="fgrid">
      ${inp("ovr", "Overall rating", p.ovr, "number", 'min="40" max="99"', "40 to 99. If his rating follows his attributes, it updates by itself.")}
      ${inp("pot", "Potential", p.pot, "number", 'min="40" max="99"', "The highest he can reach.")}
      ${inp("age", "Age", p.age, "number", 'min="15" max="45"')}
      ${inp("value", "Market value in €", p.value, "number", 'min="0" step="100000"')}
      ${inp("nation", "Nation", p.nation, "text", "", "Two nations? Write Japan / USA.")}
      ${inp("height", "Height", p.height, "text", 'placeholder="5\'11"')}
      ${inp("number", "Club shirt number", p.num ?? "", "number", 'min="1" max="99"', "Shows on his shirt in sims and on the site.")}
      ${inp("shirt_name", "Name on the shirt", p.shirt || "", "text", `maxlength="16" placeholder="${esc(p.name.split(/\s+/).slice(-1)[0])}"`, "Leave empty to use his last name.")}
      ${inp("birthday", "Birthday", p.birthday, "text", 'placeholder="07-21"', "Month-day, like 07-21.")}</div></div>
    <div class="card"><h3>Rating and stats</h3><p class="hint" style="margin:0 0 6px">What should happen to his overall rating when you change his stats?</p>
      <fieldset class="ticks radio ovrmode">${[["", `Server default (${OVR_MODES[D.ovr_default || "follow"][0].toLowerCase()})`], ["follow", OVR_MODES.follow[0]], ["attributes", OVR_MODES.attributes[0]], ["manual", OVR_MODES.manual[0]]].map(([v, l]) => `<label class="tick"><input type="radio" name="ovr_mode" value="${v}" ${(p.om || "") === v ? "checked" : ""}><span>${esc(l)}</span></label>`).join("")}
      <small>${Object.values(OVR_MODES).map(([l, h]) => `<b>${l}</b>: ${h}`).join(" · ")}</small></fieldset>
      <p class="ovrprev" id="ovrprev" role="status"></p></div>
    ${careerCard(p)}
    <div class="card"><h3>Personality</h3><textarea name="personality" rows="3" maxlength="500" placeholder="How he acts on and off the pitch">${esc(p.personality)}</textarea></div>
    <div class="card"><h3>Attributes</h3><p class="hint" style="margin:0 0 10px">Drag to set each one. 90+ is world class, 80s are very good, 70s are solid, below 60 is a weakness.</p>${attrRows}</div>
    <div class="card"><h3>Playstyles</h3><p class="hint" style="margin:0 0 10px">These change what happens in match sims. Tick the ones that fit him.</p>${psBoxes}${extraPs.length ? `<p class="hint">Also on his card: ${extraPs.map(esc).join(", ")}. These stay as they are.</p>` : ""}</div>
    <div class="card"><h3>Traits</h3><p class="hint" style="margin:0 0 6px">Football Manager style habits. Pick a handful (up to 14), including at least one weakness so he isn't perfect.</p>${traitBoxes}${extraTraits.length ? `<p class="hint">Also on his card: ${extraTraits.map(esc).join(", ")}. These stay as they are.</p>` : ""}</div>
    <div class="actions"><button class="btn big" type="submit">Save changes</button><span class="status" role="status"></span></div></form>`;
};
// the national team version of a player: who he plays for, where, his shirt, his own rating, caps
function ntCard(p, gk) {
  const v = p.nt || {}, nats = String(p.nation || "").split(/\s*[\/,&]\s*|\s+and\s+/i).map(x => x.trim()).filter(Boolean);
  const cur = v.retired ? "__retired" : v.nation || "";
  const A = {...(p.attrs || {}), ...(v.attrs || {})};
  const rows = Object.entries(gk ? GK_INFO : ATTR_INFO).map(([k, [label, desc]]) => { const x = A[k] ?? 50;
    return `<div class="attr"><div class="attr-top"><div><b>${label}</b><small>${desc}</small></div><output>${x}</output></div><input type="range" min="1" max="99" name="ntattr.${k}" value="${x}" aria-label="${label} for his national team"><span class="tier">${tierWord(x)}</span></div>`; }).join("");
  const num = (n, l, val, x = "") => `<label class="fld">${l}<input name="nt.${n}" type="number" value="${esc(val ?? "")}" ${x}></label>`;
  return `<div class="nt-only">
    <div class="card nt-head"><h3>🌍 ${esc(p.name)} for his country</h3><p class="hint" style="margin:0">Everything here only counts for international games. His club settings stay as they are.</p></div>
    <div class="card"><h3>Who he plays for</h3><div class="fgrid">
      <label class="fld">National team<select name="nt.nation"><option value=""${cur === "" ? " selected" : ""}>${nats.length > 1 ? "Not decided (any of his nations can call him up)" : nats.length ? esc(nats[0]) : "No nation set"}</option>
        ${nats.length > 1 ? nats.map(n => `<option value="${esc(n)}"${norm(cur) === norm(n) ? " selected" : ""}>${esc(n)}</option>`).join("") : ""}
        <option value="__retired"${cur === "__retired" ? " selected" : ""}>Retired from international football</option></select><small>His nations come from the Nation field on the Club side${nats.length ? `: ${nats.map(esc).join(" / ")}` : ""}.</small></label>
      <label class="fld">Position for his country<select name="nt.pos"><option value="">Same as for his club (${esc(p.pos)})</option>${Object.entries(POS_NAMES).map(([k, x]) => `<option value="${k}"${v.pos === k ? " selected" : ""}>${k} · ${x}</option>`).join("")}</select></label>
      ${num("number", "Shirt number", v.number, 'min="1" max="99" placeholder="e.g. 10"')}</div></div>
    <div class="card"><h3>International rating</h3>
      <label class="fld" style="max-width:420px">Rating for internationals<select name="nt.custom" class="nt-custom"><option value="no"${v.custom ? "" : " selected"}>Same as for his club (${p.ovr})</option><option value="yes"${v.custom ? " selected" : ""}>Give him his own rating and attributes</option></select></label>
      <div class="nt-rate"${v.custom ? "" : " hidden"}><div class="fgrid">${num("ovr", "International overall", v.ovr ?? p.ovr, 'min="40" max="99"')}
      <label class="fld">When you change his international stats<select name="nt.ovr_mode">${[["", `Server default (${OVR_MODES[D.ovr_default || "follow"][0].toLowerCase()})`], ["follow", OVR_MODES.follow[0]], ["attributes", OVR_MODES.attributes[0]], ["manual", OVR_MODES.manual[0]]].map(([x, l]) => `<option value="${x}"${(v.ovr_mode || "") === x ? " selected" : ""}>${l}</option>`).join("")}</select><small>${Object.values(OVR_MODES).map(([l, h]) => `<b>${l}</b>: ${h}`).join(" · ")} If you type a new overall yourself, that number wins.</small></label></div>
        <p class="hint" style="margin:6px 0 10px">Used in every international sim instead of his club numbers. Anything you leave alone stays the same as for his club.</p>${rows}</div></div>
    <div class="card"><h3>His place in the squad</h3><div class="fgrid">
      <label class="fld">Role for his country<select name="nt.role">${[["", "Not set"], ["star", "Star man"], ["key", "Key player"], ["regular", "Regular starter"], ["rotation", "Rotation"], ["depth", "Squad depth"], ["prospect", "Prospect"]].map(([x, l]) => `<option value="${x}"${(v.role || "") === x ? " selected" : ""}>${l}</option>`).join("")}</select></label>
      <label class="fld">Name on his national team shirt<input name="nt.shirt" maxlength="16" value="${esc(v.shirt || "")}" placeholder="${esc(p.shirt || p.name.split(/\s+/).slice(-1)[0])}"></label></div>
      <div class="attr"><div class="attr-top"><div><b>Handling the pressure</b><small>How he copes with a whole country watching: anthems, penalties, must-win nights</small></div><output>${v.pressure ?? 60}</output></div><input type="range" min="1" max="99" name="nt.pressure" value="${v.pressure ?? 60}" aria-label="Handling the pressure"><span class="tier">${tierWord(v.pressure ?? 60)}</span></div>
      <label class="fld">What he's like for his country<textarea name="nt.style" rows="3" maxlength="300" placeholder="e.g. Plays freer than at his club, takes every set piece, the dressing room leader">${esc(v.style || "")}</textarea></label></div>
    ${ntCurveCard(v)}
    <div class="card"><h3>International career</h3><div class="fgrid">${num("caps", "Caps", v.caps ?? 0, 'min="0" max="999"')}${num("goals", "Goals", v.goals ?? 0, 'min="0" max="999"')}${num("assists", "Assists", v.assists ?? 0, 'min="0" max="999"')}
      <label class="fld">Debut<input name="nt.debut" maxlength="60" value="${esc(v.debut || "")}" placeholder="e.g. vs Brazil, 2027"></label></div></div></div>`;
}
// how he plays for his country as the games get bigger: like a career curve, but by the size of the game
const NTC_LV = ["Friendly", "Qualifier", "Tournament", "Knockout", "Final"];
const NTC_PRE = [["same", "Same as for his club", [0, 0, 0, 0, 0]], ["up", "Steps up for his country (Shaqiri, Ochoa)", [1, 2, 4, 6, 7]], ["big", "Big-game player", [-1, 0, 2, 5, 8]],
  ["flat", "Never bothered by friendlies", [-3, 0, 1, 1, 1]], ["down", "Club player: not the same for his country", [-1, -2, -3, -3, -4]], ["shrink", "Shrinks on the big stage", [0, 0, -2, -5, -7]]];
function ntCurveCard(v) {
  const c = (v.curve && v.curve.length === 5) ? v.curve : [0, 0, 0, 0, 0];
  return `<div class="card ntc"><h3>When it matters</h3><p class="hint" style="margin:0 0 10px">How much better or worse he plays for his country as the games get bigger. Some players are a different man in a national shirt (think Shaqiri or Ochoa at a World Cup), others never find their club form. Sims add this to his international rating.</p>
    <div class="ntc-pre">${NTC_PRE.map(([k, l, a]) => `<button type="button" class="opt sm" data-ntcp="${a.join(",")}">${l}</button>`).join("")}</div>
    <svg class="ntc-svg" viewBox="0 0 500 170" aria-hidden="true"></svg>
    <div class="ntc-cols">${NTC_LV.map((l, i) => `<label class="ntc-col"><output>${c[i] > 0 ? "+" : ""}${c[i]}</output><input type="range" min="-10" max="10" step="1" name="nt.c${i}" value="${c[i]}" aria-label="${l}"><span>${l}</span></label>`).join("")}</div>
    <p class="hint ntc-sum"></p></div>`;
}
function bindNtCurve(form) {
  const box = form.querySelector(".ntc"); if (!box) return;
  const R = [...box.querySelectorAll("input[name^='nt.c']")], svg = box.querySelector(".ntc-svg");
  const draw = () => { const v = R.map(r => +r.value), X = i => 70 + i * 95, Y = d => 85 - d * 7.5;
    let g = [-10, -5, 0, 5, 10].map(d => `<line x1="40" x2="490" y1="${Y(d)}" y2="${Y(d)}" class="${d ? "ntc-g" : "ntc-z"}"/><text x="32" y="${Y(d) + 4}" text-anchor="end" class="ntc-l">${d > 0 ? "+" : ""}${d}</text>`).join("");
    const pts = v.map((d, i) => `${X(i)},${Y(d)}`).join(" ");
    g += `<polygon points="70,85 ${pts} 450,85" class="ntc-a"/><polyline points="${pts}" class="ntc-p"/>` + v.map((d, i) => `<circle cx="${X(i)}" cy="${Y(d)}" r="6" class="${d > 0 ? "up" : d < 0 ? "dn" : ""}"/>`).join("");
    svg.innerHTML = g;
    R.forEach((r, i) => r.parentElement.querySelector("output").textContent = (v[i] > 0 ? "+" : "") + v[i]);
    const avg = v.reduce((a, b) => a + b, 0) / 5, fin = v[4];
    box.querySelector(".ntc-sum").textContent = !v.some(Boolean) ? "He plays exactly like he does for his club." : `${fin > 3 ? "Comes alive in finals" : fin < -3 ? "Goes missing in finals" : avg > 1 ? "Better for his country" : avg < -1 ? "Not quite his club self for his country" : "Mixed"}: ${v.map((d, i) => `${NTC_LV[i].toLowerCase()} ${d > 0 ? "+" : ""}${d}`).join(", ")} overall.`; };
  R.forEach(r => r.addEventListener("input", draw));
  box.querySelectorAll("[data-ntcp]").forEach(b => b.onclick = () => { b.dataset.ntcp.split(",").forEach((x, i) => R[i].value = x); draw(); });
  draw();
}
const POS_NAMES = {GK: "Goalkeeper", RB: "Right back", RWB: "Right wing-back", CB: "Centre back", LB: "Left back", LWB: "Left wing-back", CDM: "Defensive midfielder", CM: "Central midfielder", RM: "Right midfielder", LM: "Left midfielder", CAM: "Attacking midfielder", RW: "Right winger", LW: "Left winger", CF: "Centre forward", ST: "Striker"};
// career curve: rough shape of a career for each development type (same numbers the bot uses for training and seasons)
function devCurve(v) {
  const [, , , g1, g2, g3, ceil, dshift] = v; let o = 58; const pts = [];
  for (let a = 16; a <= 38; a++) {
    pts.push([a, o]);
    const grow = a <= 21 ? 3.2 * g1 : a <= 26 ? 1.6 * g2 : a <= 29 ? 0.6 * g3 : 0;
    const dStart = 30 + dshift, dec = a >= dStart ? Math.min(4, 0.8 + (a - dStart) * 0.45) : 0;
    o = Math.min(92 + ceil, o + grow) - dec;
  }
  return pts;
}
function devSvg(v, age) {
  const pts = devCurve(v), W = 150, H = 54, x = a => (a - 16) / 22 * (W - 8) + 4, y = o => H - 4 - (o - 45) / 55 * (H - 8);
  const d = pts.map(([a, o], i) => `${i ? "L" : "M"}${x(a).toFixed(1)},${y(o).toFixed(1)}`).join("");
  const me = age ? pts.find(([a]) => a === Math.max(16, Math.min(38, age))) : null;
  return `<svg class="devsvg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="2.5" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>${me ? `<circle cx="${x(me[0])}" cy="${y(me[1])}" r="4" class="devme"/>` : ""}</svg>`;
}
/* custom career curve editor: ages 15-40 across, OVR 40-99 up */
const CC = {W: 640, H: 340, L: 44, R: 14, T: 14, B: 34};
const ccX = a => CC.L + (a - 15) / 25 * (CC.W - CC.L - CC.R), ccY = o => CC.T + (99 - o) / 59 * (CC.H - CC.T - CC.B);
const ccA = x => Math.round(15 + (x - CC.L) / (CC.W - CC.L - CC.R) * 25), ccO = y => Math.round(99 - (y - CC.T) / (CC.H - CC.T - CC.B) * 59);
const CCS = {pts: [], mode: "target", sel: null, p: null};
function ccDefault(p) {   // a sensible starting curve from where he is now
  const age = p.age || 20, o = p.ovr || 70, peak = Math.min(99, Math.max(o, o + Math.max(0, 27 - age) * 1.6));
  const pts = {}; pts[Math.max(15, Math.min(age, 38))] = o;
  if (age < 27) pts[27] = Math.round(peak);
  if (age < 31) pts[31] = Math.round(peak - 1);
  if (age < 35) pts[35] = Math.round(peak - 7);
  pts[38] = Math.round(Math.max(40, peak - 14));
  return pts;
}
function ccPanel(p) {
  const cv = p.dcurve || {};
  return `<div class="cc"><div class="cc-head"><b>Draw his career</b>
    <span class="seg cc-mode"><button type="button" data-ccm="target" class="${(cv.mode || "target") === "target" ? "on" : ""}">He reaches these ratings</button><button type="button" data-ccm="cap" class="${cv.mode === "cap" ? "on" : ""}">Limit: he can't go above this</button></span></div>
    <svg id="ccsvg" viewBox="0 0 ${CC.W} ${CC.H}" role="application" aria-label="Career curve editor"></svg>
    <p class="hint" id="ccinfo"></p>
    <p class="hint">Click the chart to add a point, drag a point to move it, double-click a point to remove it. Between points the line is straight; after the last point he stays there. <button type="button" class="ghost sm" data-cca="reset">Start over</button></p></div>`;
}
function ccDraw() {
  const svg = $("#ccsvg"); if (!svg) return;
  const pts = CCS.pts.slice().sort((a, b) => a[0] - b[0]), p = CCS.p;
  let g = "";
  for (let o = 40; o <= 99; o += 10) g += `<line x1="${CC.L}" x2="${CC.W - CC.R}" y1="${ccY(o)}" y2="${ccY(o)}" class="cc-grid"/><text x="${CC.L - 8}" y="${ccY(o) + 4}" class="cc-lab" text-anchor="end">${o}</text>`;
  for (let a = 15; a <= 40; a += 5) g += `<line y1="${CC.T}" y2="${CC.H - CC.B}" x1="${ccX(a)}" x2="${ccX(a)}" class="cc-grid"/><text x="${ccX(a)}" y="${CC.H - CC.B + 18}" class="cc-lab" text-anchor="middle">${a}</text>`;
  g += `<text x="${CC.W - CC.R}" y="${CC.H - 4}" class="cc-lab" text-anchor="end">age</text><text x="6" y="${CC.T + 4}" class="cc-lab">OVR</text>`;
  [[90, "world class"], [80, "very good"]].forEach(([o, l]) => g += `<text x="${CC.W - CC.R - 4}" y="${ccY(o) - 4}" class="cc-lab cc-tier" text-anchor="end">${l}</text>`);
  if (p.age) g += `<line y1="${CC.T}" y2="${CC.H - CC.B}" x1="${ccX(p.age)}" x2="${ccX(p.age)}" class="cc-now"/><text x="${ccX(p.age) + 5}" y="${CC.T + 12}" class="cc-lab">now</text>`;
  if (pts.length) {
    const last = pts[pts.length - 1], first = pts[0];
    const d = pts.map(([a, o], i) => `${i ? "L" : "M"}${ccX(a)},${ccY(o)}`).join("") + (last[0] < 40 ? `L${ccX(40)},${ccY(last[1])}` : "");
    if (CCS.mode === "cap") g += `<path d="${d}L${ccX(40)},${CC.T}L${ccX(first[0])},${CC.T}Z" class="cc-capfill"/>`;
    g += `<path d="${d}" class="cc-line ${CCS.mode}"/>`;
    pts.forEach(([a, o]) => g += `<g class="cc-pt ${CCS.sel === a ? "sel" : ""}" data-a="${a}"><circle cx="${ccX(a)}" cy="${ccY(o)}" r="9"/><text x="${ccX(a)}" y="${ccY(o) - 14}" text-anchor="middle" class="cc-val">${o}</text></g>`);
  }
  if (p.age && p.ovr) g += `<circle cx="${ccX(p.age)}" cy="${ccY(p.ovr)}" r="6" class="cc-me"><title>Now: ${p.ovr} at ${p.age}</title></circle>`;
  svg.innerHTML = g;
  const peak = pts.reduce((m, x) => x[1] > m[1] ? x : m, [0, 0]);
  $("#ccinfo").innerHTML = pts.length < 2 ? "Add at least two points." :
    `${CCS.mode === "target" ? "He'll reach" : "He can't go above"} <b>${peak[1]}</b> at <b>${peak[0]}</b>${p.age && p.ovr ? `, from ${p.ovr} at ${p.age} now` : ""}. ` +
    (CCS.mode === "target" ? "Each summer his rating moves to the line, and training can't take him past it." : "He develops normally, but never above the line. If the line drops, so does he.");
  const inp = document.querySelector("input[name=dev_curve]");
  if (inp && pts.length >= 2) inp.value = JSON.stringify({mode: CCS.mode, pts: Object.fromEntries(pts.map(([a, o]) => [String(a), o]))});
  inp && inp.dispatchEvent(new Event("change", {bubbles: true}));
}
function bindCurve(form, p) {
  const wrap = $("#cc-wrap"); if (!wrap) return;
  CCS.p = p; CCS.mode = p.dcurve?.mode || "target"; CCS.sel = null;
  CCS.pts = Object.entries(p.dcurve?.pts || ccDefault(p)).map(([a, o]) => [+a, +o]);
  const show = () => { const on = form.querySelector("input[name=regen_dev]:checked")?.value === "custom"; wrap.hidden = !on; if (on) ccDraw(); };
  form.querySelectorAll("input[name=regen_dev]").forEach(r => r.addEventListener("change", show));
  wrap.addEventListener("click", e => {
    const m = e.target.closest("[data-ccm]"), r = e.target.closest("[data-cca]");
    if (m) { CCS.mode = m.dataset.ccm; wrap.querySelectorAll("[data-ccm]").forEach(b => b.classList.toggle("on", b === m)); ccDraw(); }
    if (r) { CCS.pts = Object.entries(ccDefault(p)).map(([a, o]) => [+a, +o]); ccDraw(); }
  });
  const svg = $("#ccsvg"); let drag = null;
  const at = e => { const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; const q = pt.matrixTransform(svg.getScreenCTM().inverse()); return [Math.max(15, Math.min(40, ccA(q.x))), Math.max(40, Math.min(99, ccO(q.y)))]; };
  svg.addEventListener("pointerdown", e => {
    const g = e.target.closest(".cc-pt"); e.preventDefault();
    if (g) { drag = +g.dataset.a; CCS.sel = drag; svg.setPointerCapture(e.pointerId); ccDraw(); return; }
    const [a, o] = at(e); CCS.pts = CCS.pts.filter(x => x[0] !== a); CCS.pts.push([a, o]); CCS.sel = drag = a; svg.setPointerCapture(e.pointerId); ccDraw();
  });
  svg.addEventListener("pointermove", e => {
    if (drag == null) return; const [a, o] = at(e);
    if (a !== drag && CCS.pts.some(x => x[0] === a)) { const i = CCS.pts.findIndex(x => x[0] === drag); CCS.pts[i][1] = o; }
    else { const i = CCS.pts.findIndex(x => x[0] === drag); CCS.pts[i] = [a, o]; drag = CCS.sel = a; }
    ccDraw();
  });
  svg.addEventListener("pointerup", () => { drag = null; });
  svg.addEventListener("dblclick", e => { const g = e.target.closest(".cc-pt"); if (g && CCS.pts.length > 2) { CCS.pts = CCS.pts.filter(x => x[0] !== +g.dataset.a); CCS.sel = null; ccDraw(); } });
  show();
}
function careerCard(p) {
  const DV = D.meta?.dev || {}; if (!Object.keys(DV).length) return "";
  const auto = DV[p.dev_auto] || DV.standard;
  const opt = (k, v, label, desc) => `<label class="devopt"><input type="radio" name="regen_dev" value="${k}" ${(p.dev || "") === k ? "checked" : ""}><span><b>${label}</b><small>${esc(desc)}</small>${devSvg(v, p.age)}</span></label>`;
  return `<div class="card"><h3>Career trajectory</h3><p class="hint" style="margin:0 0 10px">How he develops over the years. This drives his training gains, how his rating moves each season, when he starts to decline and how injury-prone he is.</p>
    <label class="fld" style="max-width:420px">Regen of<input name="regen" value="${esc(p.regen || "")}" maxlength="100" placeholder="e.g. Kaka, or Ronaldinho / Okocha"><small>The real player(s) he's based on. Famous names pick a curve automatically.</small></label>
    <div class="devgrid">${opt("", auto, `🧬 Automatic`, `From his regen. Right now: ${auto[1]} ${auto[0]}`)}${Object.entries(DV).map(([k, v]) => opt(k, v, `${v[1]} ${v[0]}`, v[2].charAt(0).toUpperCase() + v[2].slice(1))).join("")}</div>
    <p class="hint">The line is the rough shape of a career from 16 to 38${p.age ? `. The dot is where he is now (${p.age})` : ""}.</p>
    <div id="cc-wrap" ${p.dev === "custom" ? "" : "hidden"}>${ccPanel(p)}</div>
    <input type="hidden" name="dev_curve" value="${p.dcurve ? esc(JSON.stringify(p.dcurve)) : ""}"></div>`;
}
const OVR_MODES = {follow: ["Moves with his stats", "raise his stats and his OVR goes up by the same amount, lower them and it drops"],
  attributes: ["Exactly his stats", "OVR is always what his attributes work out to for his position"],
  manual: ["Set by hand", "stats never change his OVR"]};
const OVR_W = {ST: {pace: .18, shooting: .42, passing: .07, dribbling: .2, physical: .13}, W: {pace: .28, shooting: .2, passing: .17, dribbling: .33, physical: .02},
  CAM: {pace: .08, shooting: .22, passing: .35, dribbling: .3, physical: .05}, CM: {pace: .05, shooting: .12, passing: .38, dribbling: .22, defending: .13, physical: .1},
  CDM: {pace: .04, shooting: .04, passing: .3, dribbling: .1, defending: .37, physical: .15}, FB: {pace: .25, shooting: .02, passing: .17, dribbling: .14, defending: .3, physical: .12},
  CB: {pace: .1, passing: .1, dribbling: .05, defending: .55, physical: .2}, GK: {diving: .24, handling: .22, kicking: .06, reflexes: .26, speed: .04, positioning: .18}};
const POS_W = {ST: "ST", CF: "ST", RW: "W", LW: "W", RM: "W", LM: "W", CAM: "CAM", CM: "CM", CDM: "CDM", RB: "FB", LB: "FB", RWB: "FB", LWB: "FB", CB: "CB", GK: "GK"};
function ovrRaw(attrs, pos) { const w = OVR_W[POS_W[pos]]; if (!w || !Object.keys(w).every(k => attrs[k] != null)) return null; let t = 0, ws = 0; for (const [k, v] of Object.entries(w)) { t += attrs[k] * v; ws += v; } return t / ws; }
const MENTAL_INFO = ["Mental", "Game intelligence: decisions, reading the game, movement, concentration and leadership."];
const mentalGuess = p => { const a = p.age; return Math.max(20, Math.min(99, (p.ovr || 70) - 4 + (a == null ? 0 : a <= 19 ? -5 : a <= 21 ? -3 : a <= 26 ? 0 : a <= 31 ? 2 : 4))); };
const ATTR_INFO = {pace: ["Pace", "How fast he is, from a standing start and at full sprint."], shooting: ["Shooting", "Finishing, shot power and how well he scores from range."], passing: ["Passing", "Short and long passes, crosses and vision."], dribbling: ["Dribbling", "Close control, agility and keeping the ball under pressure."], defending: ["Defending", "Tackling, interceptions and reading the game without the ball."], physical: ["Physical", "Strength, stamina, jumping and aggression."]};
const GK_INFO = {diving: ["Diving", "Reaching shots towards the corners."], handling: ["Handling", "Holding on to the ball instead of spilling it."], kicking: ["Kicking", "Goal kicks and long distribution."], reflexes: ["Reflexes", "Reacting to close-range shots."], speed: ["Speed", "How quickly he gets off his line."], positioning: ["Positioning", "Being in the right place before the shot."]};
const SUB_INFO = {acceleration: ["Acceleration", "First few yards", "pace"], sprint_speed: ["Sprint speed", "Top speed", "pace"],
  att_position: ["Positioning", "Getting into scoring spots", "shooting"], finishing: ["Finishing", "Scoring inside the box", "shooting"], shot_power: ["Shot power", "How hard he hits it", "shooting"], long_shots: ["Long shots", "Scoring from distance", "shooting"], volleys: ["Volleys", "Hitting it first time in the air", "shooting"], penalties: ["Penalties", "From the spot", "shooting"],
  vision: ["Vision", "Seeing the killer pass", "passing"], crossing: ["Crossing", "Balls into the box", "passing"], fk_accuracy: ["Free-kick accuracy", "Dead balls", "passing"], short_passing: ["Short passing", "Keeping it simple and accurate", "passing"], long_passing: ["Long passing", "Switches and long balls", "passing"], curve: ["Curve", "Bending the ball", "passing"],
  agility: ["Agility", "Changing direction", "dribbling"], balance: ["Balance", "Staying on his feet", "dribbling"], reactions: ["Reactions", "Quick to loose balls", "dribbling"], ball_control: ["Ball control", "First touch", "dribbling"], close_dribbling: ["Dribbling", "Taking players on", "dribbling"], composure: ["Composure", "Calm under pressure", "dribbling"],
  interceptions: ["Interceptions", "Cutting out passes", "defending"], heading: ["Heading accuracy", "Directing headers", "defending"], def_awareness: ["Defensive awareness", "Reading danger early", "defending"], standing_tackle: ["Standing tackle", "Winning the ball on his feet", "defending"], sliding_tackle: ["Sliding tackle", "Last-ditch tackles", "defending"],
  jumping: ["Jumping", "Height he reaches", "physical"], stamina: ["Stamina", "Lasting 90 minutes", "physical"], strength: ["Strength", "Winning physical battles", "physical"], aggression: ["Aggression", "Going in hard", "physical"],
  decisions: ["Decisions", "Picking the right option: shoot, pass, or keep it", "mental"], anticipation: ["Anticipation", "Reading play before it happens", "mental"],
  off_the_ball: ["Off the ball", "Movement into space without the ball", "mental"], concentration: ["Concentration", "Staying switched on late and in big moments", "mental"],
  work_rate: ["Work rate", "Pressing and tracking back for 90 minutes", "mental"], teamwork: ["Teamwork", "Plays for the team, not himself", "mental"],
  leadership: ["Leadership", "Lifts the players around him", "mental"]};
const SUB_W = {acceleration: .45, sprint_speed: .55, att_position: .05, finishing: .45, shot_power: .2, long_shots: .2, volleys: .05, penalties: .05,
  vision: .2, crossing: .2, fk_accuracy: .05, short_passing: .35, long_passing: .15, curve: .05, agility: .1, balance: .05, reactions: .05, ball_control: .3,
  close_dribbling: .5, composure: 0, interceptions: .2, heading: .1, def_awareness: .3, standing_tackle: .3, sliding_tackle: .1, jumping: .05, stamina: .25, strength: .5, aggression: .2,
  decisions: .25, anticipation: .2, off_the_ball: .15, concentration: .15, work_rate: .1, teamwork: .1, leadership: .05};
const TRAIT_CATS = {Attacking: "How he looks to score.", Dribbling: "How he carries the ball.", Passing: "How he moves the ball on.", Defending: "What he does without the ball.", Goalkeeping: "Goalkeepers only.", Mentality: "Big-game temperament.", Negative: "Flaws that can cost his team."};
const tierWord = v => v >= 90 ? "World class" : v >= 80 ? "Very good" : v >= 70 ? "Good" : v >= 60 ? "Decent" : v >= 45 ? "Weak" : "Very weak";

const TAC = {
  mentality: ["Mentality", "How much risk the team takes. Attacking sides create more and concede more.", [["defensive", "Defensive", "Sit deep, fewer chances both ways"], ["balanced", "Balanced", "No change"], ["attacking", "Attacking", "More shots, a bit more open at the back"], ["all-out", "All-out attack", "Throw everything forward"]]],
  press: ["Pressing", "Where the team wins the ball back.", [["low", "Low block", "Compact, fewer chances"], ["mid", "Mid block", "No change"], ["high", "High press", "Wins it high early, legs go after 65'"]]],
  tempo: ["Tempo", "How quickly they move the ball forward.", [["slow", "Patient", "Fewer, better-built attacks"], ["normal", "Normal", "No change"], ["fast", "Fast", "More attacks, more turnovers"]]],
  width: ["Width", "Where attacks go. Shown on the club page and used by the commentary.", [["narrow", "Narrow", "Through the middle"], ["normal", "Normal", "Mixed"], ["wide", "Wide", "Down the flanks"]]],
  style: ["Style", "The team's identity. Shown on the club page and used by the commentary.", [["possession", "Possession", "Keep the ball"], ["direct", "Direct", "Get it forward quickly"], ["counter", "Counter-attack", "Sit and break"], ["mixed", "Mixed", "A bit of everything"]]],
};
function tacticsForm(c, sq, nation) {
  const t = c.tactics || {}, F = D.meta?.formations || {}, lu = c.lineup || {};
  const squad = sq || D.players.filter(p => norm(p.club) === norm(c.name) && !p.retired).sort((a, b) => b.ovr - a.ovr);
  const form = lu.formation && F[lu.formation] ? lu.formation : Object.keys(F)[0] || "4-3-3";
  const radios = (k) => { const [label, desc, opts] = TAC[k], cur = t[k] || (k === "style" ? "mixed" : opts[1][0]); return `<fieldset class="ticks radio"><legend>${label}<small>${desc}</small></legend>${opts.map(([v, l, h]) => `<label class="tick" title="${h}"><input type="radio" name="tac_${k}" value="${v}" ${cur === v ? "checked" : ""}><span>${l}</span></label>`).join("")}<small>${opts.map(([, l, h]) => `<b>${l}</b>: ${h}`).join(" · ")}</small></fieldset>`; };
  const who = (k, label) => `<label class="fld">${label}<select name="tac_${k}"><option value="">Not set</option>${squad.map(p => `<option ${t[k] === p.name ? "selected" : ""}>${esc(p.name)}</option>`).join("")}</select></label>`;
  return `<div class="card"><h3>Lineup</h3><p class="hint" style="margin:0 0 10px">${nation ? "The XI the bot shows on the national team page and uses for international sims." : "This is the XI the bot uses for match sims and for <code>/transfer fit</code>."} Card colours show how well each player suits his spot. Empty spots are filled by an unnamed NPC (${NPC_OVR}).</p>
    <div id="luwrap">${(luInit(c, sq), luEditor())}</div></div>
   <div class="card"><h3>Tactics</h3><p class="hint" style="margin:0 0 6px">Mentality, pressing and tempo change how live match sims play out for this ${nation ? "team" : "club"}.</p>${radios("mentality")}${radios("press")}${radios("tempo")}${radios("width")}${radios("style")}</div>
   <div class="card"><h3>Set pieces${nation ? "" : " and captain"}</h3><div class="fgrid">${nation ? "" : who("captain", "Captain")}${who("penalties", "Penalty taker")}${who("free_kicks", "Free kicks")}${who("corners", "Corners")}</div>
    <label class="fld" style="margin-top:12px">Notes for the bot and the commentary<textarea name="tac_notes" rows="2" maxlength="500" placeholder="e.g. full-backs overlap, target the far post on corners">${esc(t.notes || "")}</textarea></label></div>`;
}
/* ---------------- formation maker: custom shapes, roles and individual instructions (site club manager + Ultimate Team) ---------------- */
const RMETA = () => (D.meta && D.meta.roles) || (typeof UT !== "undefined" && UT.st && UT.st.roles) || null;
const ROLE_POS = ["GK", "RB", "RWB", "CB", "LB", "LWB", "CDM", "CM", "CAM", "RM", "LM", "RW", "LW", "CF", "ST"];
const rolesFor = pos => { const R = RMETA(); return R ? (R.roles[R.group[pos] || "CM"] || []).map(x => x[0]) : []; };
const ROLE_TIP = {shot: "shoots more", assist: "creates more", drb: "dribbles more", def: "tackles more", int: "reads the game more", block: "blocks more", foul: "fouls more"};
function roleTip(name) { const R = RMETA(); if (!R) return ""; const w = (Object.values(R.roles).flat().find(x => x[0] === name) || R.inst[name] && [name, R.inst[name]] || [, {}])[1] || {};
  return Object.entries(w).map(([k, v]) => `${v > 1 ? "+" : "−"}${Math.round(Math.abs(v - 1) * 100)}% ${(ROLE_TIP[k] || k).replace("more", v > 1 ? "more" : "less").replace(/^(\w+) less/, "$1 less")}`).join(", "); }
// st: {shape, roles, inst, editing, fname, custom}; names: player names per slot
function fmPanel(st, names) {
  const R = RMETA(); if (!R) return "";
  const ed = !!st.editing;
  return `<div class="fm-panel"><div class="fm-head"><b>${ed ? "Formation maker" : "Roles and instructions"}</b>
      ${ed ? `<label class="fm-name">Name <input data-fname value="${esc(st.fname || "")}" maxlength="30" placeholder="My formation"></label>` : ""}
      <button type="button" class="opt sm" data-fedit>${ed ? "Done editing shape" : "✎ Edit formation shape"}</button></div>
    ${ed ? `<p class="hint">Pick a position for every slot. The keeper stays in slot 1. Save to keep it as one of your formations.</p>` : `<p class="hint">Give each player a role and an instruction. They change who takes the shots, makes the chances and wins the ball in sims.</p>`}
    <div class="fm-rows">${st.shape.map((pos, i) => { const rs = rolesFor(pos), r = (st.roles || [])[i] || "", ins = (st.inst || [])[i] || "";
      return `<div class="fm-row"><span class="fm-n">${i + 1}</span>
        ${ed && i > 0 ? `<select data-fpos="${i}" aria-label="Position for slot ${i + 1}">${ROLE_POS.filter(p => p !== "GK").map(p => `<option ${p === pos ? "selected" : ""}>${p}</option>`).join("")}</select>` : `<span class="fm-pos">${esc(pos)}</span>`}
        <span class="fm-pl">${esc(names[i] || "Empty")}</span>
        <select data-frole="${i}" aria-label="Role for slot ${i + 1}" title="${esc(roleTip(r))}"><option value="">Role: default</option>${rs.map(x => `<option ${x === r ? "selected" : ""}>${esc(x)}</option>`).join("")}</select>
        <select data-finst="${i}" aria-label="Instruction for slot ${i + 1}" title="${esc(roleTip(ins))}"><option value="">No instruction</option>${Object.keys(R.inst).map(x => `<option ${x === ins ? "selected" : ""}>${esc(x)}</option>`).join("")}</select></div>`; }).join("")}</div></div>`;
}
// wires a container's formation-maker controls to a state object; redraw() re-renders
function fmBind(box, st, redraw) {
  if (!box) return;
  box.addEventListener("change", e => {
    const t = e.target;
    if (t.dataset.fpos != null) { const i = +t.dataset.fpos; st.shape = st.shape.slice(); st.shape[i] = t.value; if (st.roles && !rolesFor(t.value).includes(st.roles[i])) st.roles[i] = ""; st.custom = true; redraw(); }
    else if (t.dataset.frole != null) { (st.roles ||= Array(11).fill(""))[+t.dataset.frole] = t.value; redraw(); }
    else if (t.dataset.finst != null) { (st.inst ||= Array(11).fill(""))[+t.dataset.finst] = t.value; redraw(); }
  });
  box.addEventListener("input", e => { if (e.target.dataset.fname != null) { st.fname = e.target.value; const h = box.querySelector("[name='lu.fname']"); if (h) h.value = st.fname; } });
  box.addEventListener("click", e => { if (e.target.closest("[data-fedit]")) { st.editing = !st.editing; if (st.editing) { st.custom = true; st.fname ||= "My formation"; } redraw(); } });
}
const SLOT_Y = {GK: 89, CB: 73, RB: 70, LB: 70, RWB: 60, LWB: 60, CDM: 57, CM: 44, RM: 41, LM: 41, CAM: 30, RW: 20, LW: 20, CF: 19, ST: 9};
const SLOT_X = {LB: 13, LWB: 10, LM: 12, LW: 15, RB: 87, RWB: 90, RM: 88, RW: 85};
function slotXY(shape) {
  const n = {}, seen = {};
  shape.forEach(s => n[s] = (n[s] || 0) + 1);
  const spread = {1: [50], 2: [63, 37], 3: [74, 50, 26], 4: [80, 60, 40, 20]};
  // spread the outfield lines evenly over the pitch, so a formation with few lines doesn't leave a hole in the middle
  const ys = [...new Set(shape.filter(p => p !== "GK").map(p => SLOT_Y[p] ?? 50))].sort((a, b) => b - a), rows = [];
  for (const y of ys) { const r = rows[rows.length - 1]; if (r && r[0] - y <= 6) r.push(y); else rows.push([y]); }
  const top = 11, deep = 73, ymap = {};
  rows.forEach((r, i) => { const mean = r.reduce((t, v) => t + v, 0) / r.length, tgt = rows.length > 1 ? deep - i * (deep - top) / (rows.length - 1) : 45; r.forEach(v => ymap[v] = tgt + (v - mean)); });
  return shape.map(s => { const k = seen[s] = (seen[s] || 0) + 1, y0 = SLOT_Y[s] ?? 50; return [SLOT_X[s] ?? (spread[n[s]] || spread[1])[k - 1] ?? 50, s === "GK" ? y0 : Math.max(8, Math.min(78, ymap[y0] ?? y0))]; });
}
// FIFA-style card on the pitch
function luCard(pos, p, i, xy, edit) {
  const [r, m] = p ? fitJ(p, pos) : [null, ""];
  const rate = p ? (r != null ? r : p.ovr - 12) : NPC_OVR;
  const cls = !p ? "npc" : m === "✅" ? "nat" : m === "🔁" ? "alt" : m === "↪️" ? "near" : "off";
  const face = p && p.img ? `style="background-image:url('${esc(p.img)}')"` : "";
  const ini = p ? p.name.split(/\s+/).map(w => w[0]).slice(0, 2).join("") : "+";
  const tag = edit ? "button" : "a";
  const attrs = edit ? `type="button" data-slot="${i}" draggable="true"` : p ? `href="#/player/${encodeURIComponent(p.id)}"` : "";
  return `<${tag} class="pc ${cls}" ${attrs} style="left:${xy[0]}%;top:${xy[1]}%" title="${esc(p ? `${p.name}: ${rate} at ${pos}${cls === "nat" ? "" : ` (plays ${p.pos})`}` : `${POS_NAMES[pos] || pos}: NPC`)}">
    <span class="pc-top"><b>${rate}</b><i>${pos}</i></span><span class="pc-face${face ? " img" : ""}" ${face}>${face ? "" : esc(ini)}</span><span class="pc-name">${esc(p ? p.name.split(/\s+/).slice(-1)[0] : "NPC")}</span></${tag}>`;
}
function pitchView(shape, xi, edit, sel) {
  const xy = slotXY(shape);
  return `<div class="fpitch${edit ? " edit" : ""}"><i class="box top"></i><i class="box bot"></i><i class="six top"></i><i class="six bot"></i>${shape.map((pos, i) => luCard(pos, xi[i], i, xy[i], edit).replace('class="pc ', `class="pc ${sel === i ? "sel " : ""}`)).join("")}</div>`;
}
function luRating(shape, xi) { return shape.reduce((t, pos, i) => { const p = xi[i]; if (!p) return t + NPC_OVR; const r = fitJ(p, pos)[0]; return t + (r != null ? r : p.ovr - 12); }, 0) / (shape.length || 1); }
const LU = {};
function luInit(c, sq) {
  const F = D.meta?.formations || {}, lu = c.lineup || {};
  LU.c = c; LU.sel = null; LU.q = "";
  LU.squad = sq ? [...sq] : D.players.filter(p => norm(p.club) === norm(c.name) && !p.retired).sort((a, b) => b.ovr - a.ovr);
  LU.forms = c.forms || {}; LU.roles = [...(lu.roles || [])]; LU.inst = [...(lu.inst || [])]; LU.editing = false;
  LU.form = lu.formation && (F[lu.formation] || lu.shape) ? lu.formation : null;
  LU.custom = !!(LU.form && !F[LU.form]); LU.fname = LU.custom ? LU.form : "";
  LU.shape = LU.form ? (lu.shape || F[LU.form]).slice() : null;
  if (LU.form && lu.players) { const by = {}; LU.squad.forEach(p => by[norm(p.name)] = p); const used = new Set(); LU.xi = LU.shape.map((_, i) => { const p = by[norm(lu.players[i] || "")]; if (p && !used.has(p.name)) { used.add(p.name); return p; } return null; }); }
  else { const [xi, f] = currentXi(c, LU.squad); LU.form = f || Object.keys(F)[0]; LU.shape = (F[LU.form] || []).slice(); LU.xi = LU.shape.map((_, i) => xi[i] && xi[i][1] ? xi[i][1][0] : null); }
}
function luEditor() {
  const F = D.meta?.formations || {}, shape = LU.shape || F[LU.form] || [], names = Object.keys(F), mine = Object.keys(LU.forms || {}).filter(k => !F[k]);
  const inXi = new Set(LU.xi.filter(Boolean).map(p => p.name));
  const selPos = LU.sel != null ? shape[LU.sel] : null;
  const roleR = p => { const r = fitJ(p, selPos)[0]; return r != null ? r : p.ovr - 12; };
  const bench = LU.squad.filter(p => !inXi.has(p.name) && (!LU.q || norm(p.name).includes(norm(LU.q)) || (p.pos || "").toLowerCase() === LU.q.toLowerCase()));
  if (selPos) bench.sort((a, b) => roleR(b) - roleR(a));
  const benchRow = p => { const [r, m] = selPos ? fitJ(p, selPos) : [p.ovr, ""]; const v = selPos ? (r != null ? r : p.ovr - 12) : p.ovr;
    return `<button type="button" class="bp" data-name="${esc(p.name)}" draggable="true"><span class="pc-face sm${p.img ? " img" : ""}" ${p.img ? `style="background-image:url('${esc(p.img)}')"` : ""}>${p.img ? "" : esc(p.name.split(/\s+/).map(w => w[0]).slice(0, 2).join(""))}</span><span class="bp-n">${esc(p.name)}<small>${esc(p.pos)}${altsOf(p).length ? " · " + altsOf(p).join(" ") : ""}</small></span><b class="${selPos ? (m === "✅" ? "nat" : m === "🔁" ? "alt" : m === "↪️" ? "near" : "off") : ""}">${v}</b></button>`; };
  return `<div class="lu-bar">
      <button type="button" class="lu-arrow" data-step="-1" aria-label="Previous formation">‹</button>
      <select name="lu.formation" id="luform" aria-label="Formation">${names.map(f => `<option ${f === LU.form && !LU.custom ? "selected" : ""}>${esc(f)}</option>`).join("")}${mine.length || LU.custom ? `<optgroup label="Your formations">${[...new Set([...mine, ...(LU.custom ? [LU.form] : [])])].map(f => `<option ${f === LU.form && LU.custom ? "selected" : ""}>${esc(f)}</option>`).join("")}</optgroup>` : ""}<option value="__new">＋ New custom formation…</option></select>
      <button type="button" class="lu-arrow" data-step="1" aria-label="Next formation">›</button>
      <span class="lu-rate">Team rating <b>${luRating(shape, LU.xi).toFixed(1)}</b></span>
      <span class="lu-acts"><button type="button" class="ghost" data-act="auto">Best XI</button><button type="button" class="ghost" data-act="clear">Clear</button></span>
    </div>
    <div class="lu-grid">
      ${pitchView(shape, LU.xi, true, LU.sel)}
      <aside class="lu-bench" data-drop="bench">
        <div class="lu-bench-h">${selPos ? `Choose a <b>${selPos}</b> · ${esc(POS_NAMES[selPos] || "")}${LU.xi[LU.sel] ? ` <button type="button" class="ghost sm" data-act="out">Take ${esc(LU.xi[LU.sel].name.split(/\s+/).slice(-1)[0])} off</button>` : ""}` : "Reserves"}</div>
        <input type="search" id="luq" placeholder="Search name or position" value="${esc(LU.q)}" aria-label="Search the squad">
        <div class="lu-list">${bench.map(benchRow).join("") || `<p class="hint">${LU.q ? "No one in the squad matches." : "Everyone in the squad is in the XI."}</p>`}</div>
        <p class="hint">${selPos ? "Click a reserve to bring him in, or another card on the pitch to swap them." : "Click a card on the pitch to change who plays there, or drag players around."}</p>
      </aside>
    </div>
    ${shape.map((_, i) => `<input type="hidden" name="lu.${i}" value="${esc(LU.xi[i] ? LU.xi[i].name : "")}">`).join("")}
    <input type="hidden" name="lu.shape" value="${esc(JSON.stringify(shape))}"><input type="hidden" name="lu.roles" value="${esc(JSON.stringify(LU.roles || []))}"><input type="hidden" name="lu.inst" value="${esc(JSON.stringify(LU.inst || []))}">
    <input type="hidden" name="lu.custom" value="${LU.custom ? 1 : ""}"><input type="hidden" name="lu.fname" value="${esc(LU.fname || "")}">
    ${fmPanel({shape, roles: LU.roles, inst: LU.inst, editing: LU.editing, fname: LU.fname}, shape.map((_, i) => LU.xi[i] ? LU.xi[i].name : ""))}
    <p class="lu-key"><span class="k nat"></span>Natural position <span class="k alt"></span>Alt position <span class="k near"></span>Close <span class="k off"></span>Out of position <span class="k npc"></span>NPC</p>`;
}
function bindLu(form) {
  const w = $("#luwrap"); if (!w) return;
  const F = D.meta?.formations || {};
  const draw = LU.redraw = (focusQ) => { w.innerHTML = luEditor(); if (focusQ) { const q = $("#luq"); q.focus(); q.setSelectionRange(q.value.length, q.value.length); } };
  const setForm = f => {   // keep the players, moving each to the most similar slot in the new shape
    if (f === "__new") { LU.custom = true; LU.editing = true; LU.fname = "My formation"; LU.form = LU.fname; draw(); return; }
    const old = LU.xi.filter(Boolean), shape = (F[f] || (LU.forms || {})[f]).slice();
    const xi = pickXi(old, shape).map(([, s_]) => s_ ? s_[0] : null);
    LU.custom = !F[f]; LU.fname = LU.custom ? f : ""; LU.editing = false;
    LU.form = f; LU.shape = shape; LU.xi = xi; LU.roles = []; LU.inst = []; LU.sel = null; draw();
  };
  if (w._fm) return; w._fm = 1;
  const fst = {get shape() { return LU.shape; }, set shape(v) { LU.shape = v; }, get roles() { return LU.roles; }, set roles(v) { LU.roles = v; }, get inst() { return LU.inst; }, set inst(v) { LU.inst = v; },
    get editing() { return LU.editing; }, set editing(v) { LU.editing = v; }, get fname() { return LU.fname; }, set fname(v) { LU.fname = v; LU.form = v || LU.form; }, get custom() { return LU.custom; }, set custom(v) { LU.custom = v; }};
  fmBind(w, fst, () => draw());
  const put = (i, p) => { const j = LU.xi.findIndex(x => x && p && x.name === p.name); if (j >= 0) LU.xi[j] = LU.xi[i]; LU.xi[i] = p; };
  const byName = n => LU.squad.find(p => p.name === n);
  w.onclick = e => {
    const st = e.target.closest("[data-step]"), act = e.target.closest("[data-act]"), card = e.target.closest(".pc"), bp = e.target.closest(".bp");
    if (st) { const ks = [...Object.keys(F), ...Object.keys(LU.forms || {}).filter(k => !F[k])], k = (Math.max(0, ks.indexOf(LU.form)) + +st.dataset.step + ks.length) % ks.length; setForm(ks[k]); return; }
    if (act) {
      const a = act.dataset.act;
      if (a === "auto") { LU.xi = pickXi(LU.squad, LU.shape).map(([, s_]) => s_ ? s_[0] : null); LU.sel = null; }
      if (a === "clear") { LU.xi = LU.xi.map(() => null); LU.sel = null; }
      if (a === "out" && LU.sel != null) LU.xi[LU.sel] = null;
      draw(); return;
    }
    if (card) { const i = +card.dataset.slot; if (LU.sel == null) LU.sel = i; else if (LU.sel === i) LU.sel = null; else { [LU.xi[LU.sel], LU.xi[i]] = [LU.xi[i], LU.xi[LU.sel]]; LU.sel = null; } draw(); return; }
    if (bp) { const p = byName(bp.dataset.name); let i = LU.sel; if (i == null) { i = LU.xi.findIndex(x => !x); if (i < 0) { const sh = LU.shape; i = sh.map((pos, k) => [fitJ(p, pos)[0] ?? -1, k]).sort((a, b) => b[0] - a[0])[0][1]; } } put(i, p); LU.sel = null; draw(); }
  };
  w.addEventListener("change", e => { if (e.target.id === "luform") setForm(e.target.value); });
  w.oninput = e => { if (e.target.id === "luq") { LU.q = e.target.value; draw(true); } };
  // drag and drop: card ↔ card swaps, reserve → card brings him in, card → reserves takes him off
  w.ondragstart = e => { const c = e.target.closest(".pc,.bp"); if (!c) return; e.dataTransfer.setData("text/plain", c.dataset.slot != null ? "s:" + c.dataset.slot : "p:" + c.dataset.name); e.dataTransfer.effectAllowed = "move"; c.classList.add("drag"); };
  w.ondragend = () => w.querySelectorAll(".drag,.over").forEach(x => x.classList.remove("drag", "over"));
  w.ondragover = e => { const t = e.target.closest(".pc,.lu-bench"); if (t) { e.preventDefault(); w.querySelectorAll(".over").forEach(x => x !== t && x.classList.remove("over")); t.classList.add("over"); } };
  w.ondrop = e => {
    e.preventDefault(); const d = e.dataTransfer.getData("text/plain"), t = e.target.closest(".pc,.lu-bench"); if (!t || !d) return;
    if (t.classList.contains("pc")) { const i = +t.dataset.slot; if (d.startsWith("s:")) { const j = +d.slice(2); [LU.xi[i], LU.xi[j]] = [LU.xi[j], LU.xi[i]]; } else put(i, byName(d.slice(2))); }
    else if (d.startsWith("s:")) LU.xi[+d.slice(2)] = null;
    LU.sel = null; draw();
  };
}
function readForm(form) {
  const o = {};
  for (const el of form.elements) {
    if (!el.name || el.type === "file") continue;
    if (el.type === "checkbox") { (o[el.name] ||= []); if (el.checked) o[el.name].push(el.value); continue; }
    if (el.name.includes(".")) { const [g, a] = el.name.split("."); (o[g] ||= {})[a] = (g === "attrs" || g === "sub") ? +el.value : el.value; continue; }
    if (el.type === "radio") { if (el.checked) o[el.name] = el.value; else if (!(el.name in o)) o[el.name] = ""; continue; }
    o[el.name] = ["ovr", "pot", "age", "value"].includes(el.name) ? (el.value === "" ? "" : +el.value) : el.value;
  }
  return o;
}
function bindEdit() {
  const form = $("form.edit"); if (!form) return;
  bindMgrPick(form);
  if (form.dataset.id.startsWith("manager:")) {
    const box = $("#mgcar"), hid = form.querySelector("input[name=career]");
    const read = () => [...box.querySelectorAll(".mg-crow")].map(r => Object.fromEntries([...r.querySelectorAll("[data-c]")].map(i => [i.dataset.c, i.value.trim()]))).filter(x => x.club);
    const sync = () => { hid.value = JSON.stringify(read()); };
    const row = i => `<div class="mg-crow"><input placeholder="Club" data-c="club" list="mgclubs" maxlength="50"><input placeholder="Role" data-c="role" maxlength="30"><input placeholder="From" data-c="from" maxlength="9"><input placeholder="To" data-c="to" maxlength="9"><input placeholder="What happened (titles, stories)" data-c="note" maxlength="200" class="mg-cnote"><button type="button" class="opt" data-crm aria-label="Remove this job">✕</button></div>`;
    $("#mgcadd").onclick = () => { box.insertAdjacentHTML("beforeend", row()); box.lastElementChild.querySelector("input").focus(); };
    box.addEventListener("click", e => { const b = e.target.closest("[data-crm]"); if (b) { b.closest(".mg-crow").remove(); sync(); } });
    box.addEventListener("input", sync);
    bindMpick(form);
    document.querySelectorAll("[data-jump]").forEach(a => a.onclick = e => { e.preventDefault(); document.getElementById(a.dataset.jump)?.scrollIntoView({behavior: "smooth", block: "start"}); });
    form.querySelectorAll("input[name=mtraits]").forEach(c => c.addEventListener("change", () => { if (form.querySelectorAll("input[name=mtraits]:checked").length > 8) c.checked = false; }));
  }
  bindLu(form);
  if (form.dataset.id.startsWith("nation:")) {
    const n = form.dataset.label, base = ntSquad(n);
    const sync = () => {
      const drop = new Set([...form.querySelectorAll("input[name=drop]:checked")].map(x => x.value));
      const add = [...form.querySelectorAll("input[name=callup]:checked")].map(x => findP(x.value)).filter(Boolean);
      LU.squad = [...base.filter(p => !drop.has(p.name)), ...add].sort((a, b) => b.ovr - a.ovr);
      LU.xi = LU.xi.map(p => p && LU.squad.includes(p) ? p : null);
      $("#ntcount").textContent = `${LU.squad.length} called up`;
      form.querySelectorAll(".ntrow").forEach(r => { const c = r.querySelector("input[type=checkbox]"); r.classList.toggle("on", !!(c && c.checked)); });
      LU.redraw && LU.redraw();
    };
    form.querySelectorAll("input[name=drop], input[name=callup]").forEach(c => c.onchange = sync);
    const q = $("#ntq"); if (q) q.oninput = () => form.querySelectorAll("#ntel .ntrow").forEach(r => r.hidden = q.value && !norm(r.textContent).includes(norm(q.value)));
  }
  if (form.dataset.kind === "player") {
    const p = D.players.find(x => x.id === form.dataset.id);
    const prev = () => {
      const f = readForm(form), mode = f.ovr_mode || D.ovr_default || "follow", now = ovrRaw(f.attrs || {}, f.pos || p.pos), raw0 = ovrRaw(p.attrs || {}, f.pos || p.pos), el = $("#ovrprev");
      if (el && +f.ovr !== p.ovr) { el.innerHTML = `You typed a new overall rating (<b>${f.ovr}</b>), so that's what he gets. Stat changes in the same save don't move it.`; return; }
      if (!el) return;
      let txt;
      if (mode === "manual") txt = `His OVR stays at <b>${p.ovr}</b> whatever you do to his stats.`;
      else if (now == null) txt = "Set his attributes to see what they do to his OVR.";
      else if (mode === "attributes") { const n = Math.round(now); txt = n === p.ovr ? `His stats work out to <b>${n}</b>, same as his OVR now.` : `When you save, his OVR goes <b>${p.ovr} → ${n}</b>, exactly what his stats work out to.`; }
      else if (raw0 == null) txt = "He had no attributes saved before, so his OVR won't move this time. From the next change on, it follows his stats.";
      else { const d = Math.trunc(now - raw0); txt = d ? `When you save, his OVR goes <b>${p.ovr} → ${Math.max(40, Math.min(99, p.ovr + d))}</b> (${d > 0 ? "+" : ""}${d}).` : `His OVR stays <b>${p.ovr}</b>${Math.abs(now - raw0) >= 0.05 ? ` (stats moved ${(now - raw0 > 0 ? "+" : "") + (now - raw0).toFixed(1)}, not a full point yet)` : ""}.`; }
      el.innerHTML = txt;
    };
    form.addEventListener("input", prev); form.addEventListener("change", prev); prev();
  }
  if (form.dataset.kind === "player") bindCurve(form, D.players.find(x => x.id === form.dataset.id));
  bindKitEditor(form);
  if (form.dataset.kind === "player") {
    const sw = document.querySelector(".nt-switch"), cs = form.querySelector(".nt-custom");
    if (sw) sw.querySelectorAll("button").forEach(b => b.onclick = () => { sw.querySelectorAll("button").forEach(x => x.classList.toggle("on", x === b)); form.classList.toggle("nt-mode", b.dataset.ntm === "nt"); scrollTo({top: 0, behavior: "smooth"}); });
    if (cs) cs.onchange = () => form.querySelector(".nt-rate").hidden = cs.value !== "yes";
    bindNtCurve(form);
    { // international overall follows his international stats live, the same way the club one does
      const p = D.players.find(x => x.id === form.dataset.id), v = p.nt || {}, oi = form.querySelector("input[name='nt.ovr']"), mi = form.querySelector("select[name='nt.ovr_mode']");
      if (oi && mi) {
        const A0 = {...(p.attrs || {}), ...(v.attrs || {})}, base = v.ovr ?? p.ovr; let typed = false;
        oi.addEventListener("input", () => { typed = true; });
        const hint = document.createElement("p"); hint.className = "ovrprev"; oi.closest(".fgrid").after(hint);
        const upd = () => {
          const f = readForm(form), mode = mi.value || p.ovr_mode || D.ovr_default || "follow", pos = (f.nt || {}).pos || p.pos;
          const A1 = {...A0, ...Object.fromEntries(Object.entries(f.ntattr || {}).map(([k, x]) => [k, +x]))}, now = ovrRaw(A1, pos), raw0 = ovrRaw(A0, pos);
          if (typed) { hint.innerHTML = `You typed <b>${oi.value}</b>, so that's his international overall.`; return; }
          let n = base;
          if (mode === "attributes" && now != null) n = Math.round(now); else if (mode === "follow" && now != null && raw0 != null) n = base + Math.trunc(now - raw0);
          n = Math.max(40, Math.min(99, n)); oi.value = n;
          hint.innerHTML = mode === "manual" ? `Set by hand: his international overall stays <b>${base}</b> unless you type a new one.` : n === base ? `His international overall stays <b>${base}</b>.` : `His international overall goes <b>${base} → ${n}</b> when you save.`;
        };
        form.querySelectorAll("input[name^='ntattr.']").forEach(r => r.addEventListener("input", upd)); mi.addEventListener("change", upd);
        const ps = form.querySelector("select[name='nt.pos']"); if (ps) ps.addEventListener("change", upd);
        upd();
      }
    }
    { const pr = form.querySelector("input[name='nt.pressure']"); if (pr) pr.addEventListener("input", () => { const a = pr.closest(".attr"); a.querySelector("output").textContent = pr.value; a.querySelector(".tier").textContent = tierWord(+pr.value); }); }
    form.querySelectorAll("input[name^='ntattr.']").forEach(r => r.addEventListener("input", () => { const a = r.closest(".attr"); a.querySelector("output").textContent = r.value; a.querySelector(".tier").textContent = tierWord(+r.value); }));
  }
  const orig = readForm(form);
  const show = r => { const a = r.closest(".attr"); a.querySelector(":scope > .attr-top output").textContent = r.value; a.querySelector(":scope > .tier").textContent = tierWord(+r.value); };
  const subsOf = parent => [...form.querySelectorAll(`input[name^="sub."]`)].filter(x => SUB_INFO[x.name.slice(4)]?.[2] === parent);
  form.querySelectorAll('input[type=range]').forEach(r => {
    r.dataset.last = r.value;
    r.oninput = () => {
      show(r);
      if (r.name.startsWith("sub.")) {            // detailed stat moved: recompute its main attribute (same weights as the bot)
        const parent = SUB_INFO[r.name.slice(4)][2], subs = subsOf(parent);
        const w = subs.reduce((t, x) => t + SUB_W[x.name.slice(4)], 0);
        const pr = form.querySelector(`input[name="attrs.${parent}"]`);
        if (pr && w) { pr.value = Math.round(subs.reduce((t, x) => t + (+x.value) * SUB_W[x.name.slice(4)], 0) / w); pr.dataset.last = pr.value; show(pr); }
      } else if (r.name.startsWith("attrs.")) {   // main attribute moved: shift its detailed stats by the same amount
        const d = +r.value - +r.dataset.last;
        subsOf(r.name.slice(6)).forEach(x => { x.value = Math.max(1, Math.min(99, +x.value + d)); show(x); });
      }
      r.dataset.last = r.value;
    };
  });
  form.querySelectorAll('input[name=alt]').forEach(c => c.onchange = () => { const on = form.querySelectorAll('input[name=alt]:checked'); if (on.length > 4) c.checked = false; });
  form.querySelectorAll('input[name=traits]').forEach(c => c.onchange = () => { if (form.querySelectorAll('input[name=traits]:checked').length > 14) { c.checked = false; form.querySelector(".status").textContent = "That's the limit of 14 traits."; } });
  const actIn = form.querySelector('input[name=action]'), crop = form.querySelector(".act-crop");
  if (crop) {
    const img = crop.querySelector(".act-img"), X = form.querySelector(".act-x"), Y = form.querySelector(".act-y"), Z = form.querySelector(".act-z");
    const orig0 = [crop.dataset.x, crop.dataset.y, crop.dataset.z].join();
    const paint = () => { img.style.objectPosition = `${X.value}% ${Y.value}%`; img.style.transformOrigin = `${X.value}% ${Y.value}%`; img.style.transform = `scale(${Z.value})`;
      form._actpos = [X.value, Y.value, Z.value].join() !== orig0 ? {x: +X.value, y: +Y.value, z: +Z.value} : null; };
    [X, Y, Z].forEach(r => r.oninput = paint);
    form.querySelector(".act-reset").onclick = () => { X.value = 50; Y.value = 25; Z.value = 1; paint(); };
    let drag = null;
    crop.onpointerdown = e => { if (img.hidden) return; drag = {x: e.clientX, y: e.clientY, X: +X.value, Y: +Y.value}; crop.setPointerCapture(e.pointerId); crop.classList.add("drag"); };
    crop.onpointermove = e => { if (!drag) return; const r = crop.getBoundingClientRect(), k = 100 / Math.max(1, +Z.value);
      X.value = Math.max(0, Math.min(100, drag.X - (e.clientX - drag.x) / r.width * k * 1.6)); Y.value = Math.max(0, Math.min(100, drag.Y - (e.clientY - drag.y) / r.height * k * 1.6)); paint(); };
    crop.onpointerup = crop.onpointercancel = () => { drag = null; crop.classList.remove("drag"); };
    paint();
    if (actIn) actIn.onchange = async e => { const f = e.target.files[0]; if (!f) return;
      try { form._action = await shrink(f, 1400, true); if (form._action.length > 1_550_000) throw new Error("That picture is still over 1.2 MB after shrinking. Try a smaller or less detailed one."); img.src = form._action; img.hidden = false; crop.querySelector(".act-empty").hidden = true; crop.classList.remove("empty"); X.value = 50; Y.value = 25; Z.value = 1; paint(); form._actpos = {x: 50, y: 25, z: 1}; }
      catch (err) { form.querySelector(".status").textContent = err.message; } };
  }
  const fileIn = form.querySelector('input[type=file]');
  if (fileIn) fileIn.onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    try { form._img = await shrink(f); const prev = form.querySelector(".stk-face, .crest, .mg-av"); if (prev && prev.classList.contains("mg-av")) { prev.classList.add("img"); prev.style.backgroundImage = `url('${form._img}')`; } else if (prev) { if (prev.classList.contains("crest")) prev.outerHTML = `<img class="crest logo" src="${form._img}" alt="">`; else { prev.style.backgroundImage = `url('${form._img}')`; prev.classList.add("has-img"); const i = prev.querySelector(".stk-ini"); if (i) i.remove(); } } }
    catch (err) { form.querySelector(".status").textContent = err.message; }
  };
  form.onsubmit = async e => {
    e.preventDefault();
    const st = form.querySelector(".status"), btn = form.querySelector("button[type=submit]");
    const now = readForm(form), changes = {};
    for (const [k, v] of Object.entries(now)) {
      if (JSON.stringify(v) === JSON.stringify(orig[k])) continue;
      if (k === "attrs" || k === "sub") { const d = {}; for (const [a, x] of Object.entries(v)) if (x !== orig[k][a]) d[a] = x; changes[k] = d; }
      else if (k === "dev_curve") { if (v && (now.regen_dev === "custom")) changes.dev_curve = JSON.parse(v); }
      else if (k === "lu") { let shape = []; try { shape = JSON.parse(v.shape || "[]"); } catch (e) {} if (!shape.length) shape = (D.meta?.formations || {})[v.formation] || [];
        const js = x => { try { return JSON.parse(x || "[]"); } catch (e) { return []; } };
        changes.lineup = {formation: v.custom ? (v.fname || "Custom") : v.formation, shape, players: shape.map((_, i) => v[String(i)] || ""), roles: js(v.roles), inst: js(v.inst)}; }
      else if (k.startsWith("tac_")) { (changes.tactics ||= {})[k.slice(4)] = v; }
      else if (k === "kits") { try { changes.kits = JSON.parse(v); } catch (e) {} }
      else if (k === "traits" || k === "playstyles") { const p = D.players.find(x => x.id === form.dataset.id); const known = k === "traits" ? Object.values(D.meta?.traits || {}).flat() : Object.keys(D.meta?.playstyles || {}); changes[k] = [...v, ...(p ? p[k].filter(t => !known.includes(t)) : [])]; }
      else changes[k] = v;
    }
    if ("manager" in changes || "manager_new" in changes) { if (now.manager === "__new") { const nm = (now.manager_new || "").trim(); if (!nm) { st.textContent = "Type the new manager's name."; return; } changes.manager = nm; } delete changes.manager_new; if (changes.manager === undefined) delete changes.manager; }
    delete changes._act_rm;
    if (form._action) changes._action = form._action; else if (form.querySelector('input[name=_act_rm]:checked')) changes._action = "remove";
    if (form._actpos && !form.querySelector('input[name=_act_rm]:checked')) changes._actpos = form._actpos;
        if (!Object.keys(changes).length && !form._img) { st.textContent = "Nothing changed yet."; return; }
    if (changes._give && !confirm(`Give ${form.dataset.label} to ${(D.users[changes._give] || {}).name || "them"}? You won't be able to edit him any more.`)) return;
    btn.disabled = true; st.textContent = "Saving…";
    try {
      await api("/edit", {method: "POST", body: JSON.stringify({kind: form.dataset.kind, id: form.dataset.id, label: form.dataset.label, changes, image: form._img || null})});
      st.innerHTML = "Sent. Kairo applies it within a minute or two while the bot is online, then the site updates. Check progress in <a href='#/settings'>Settings</a>.";
    } catch (err) { st.textContent = err.message; btn.disabled = false; }
  };
}

/* ---------------- Team of the Week / Season / Tournament ---------------- */
let TOT = {kind: "totw", src: "", league: "", season: "", comp: "", days: "7"};
const TOT_INFO = {totw: ["Team of the Week", "The best XI from a round of games."], tots: ["Team of the Season", "The best XI over a whole season."], tott: ["Team of the Tournament", "The best XI from one competition."]};
const compBase = c => String(c || "").replace(/\s*[·|-]\s*.*$/, "").replace(/\b(Final|Semi-Final|Quarter-Final|Round of \d+|Group [A-H]|Opening day|Title decider|Derby)\b.*$/i, "").trim() || c;
function totBoost(kind, r, i) { if (kind === "tots") return i < 3 ? 5 : 4; if (kind === "tott") return r >= 8.3 ? 4 : 3; return r >= 8.5 ? 3 : r >= 8 ? 2 : 1; }
function totCandidates() {
  // placeholder NPCs never make the award teams
  const agg = {}, add = (name, r, g, a, apps, cs, club) => { const p = findP(name); if (!p || p.retired || p.npc || /^NPC\b/.test(name)) return; const x = agg[p.id] ||= {p, rs: 0, apps: 0, g: 0, a: 0, cs: 0, club: club || p.club}; x.rs += r * apps; x.apps += apps; x.g += g || 0; x.a += a || 0; x.cs += cs || 0; };
  let label = "", minApps = 1;
  if (TOT.kind === "tots") {
    const ss = Object.keys(D.stats || {}); const s = TOT.season || ss[ss.length - 1]; label = `${s}${TOT.league ? " · " + TOT.league : ""}`;
    const rows = (D.stats[s] || []).filter(r => !TOT.league || r.league === TOT.league);
    rows.forEach(r => add(r.name, r.rating || 0, r.goals, r.assists, r.apps, r.cs, r.club));
    const mx = Math.max(0, ...rows.map(r => r.apps)); minApps = Math.max(3, Math.round(mx * .45));
  } else if (TOT.kind === "tott") {       // UCL / UEL / UECL: every game of that competition played by the engine this season
    const c = ((D.cups || {}).comps || {})[TOT.comp]; label = c ? `${c.name} ${(D.cups || {}).season || ""}`.trim() : "";
    const mids = new Set(((c || {}).fixtures || []).map(f => f.mid).filter(Boolean)), napp = {};
    (D.matches || []).filter(m => mids.has(m.id)).forEach(m => { const conc = {home: m.score.away, away: m.score.home};
      (m.rt || []).forEach(([n, side, r, g, a]) => { add(n, r, g, a, 1, conc[side] === 0 ? 1 : 0, m[side]); napp[n] = (napp[n] || 0) + 1; }); });
    minApps = Math.max(2, Math.round(Math.max(0, ...Object.values(napp)) * 0.4));
  } else if (TOT.src.startsWith("r")) {
    const rd = (D.rounds || [])[+TOT.src.slice(1)]; if (rd) {
      const rows = rd.rows.filter(x => !TOT.league || x[2] === TOT.league);
      const gw = [...new Set(rows.map(x => x[4] === x[5] ? `GW ${x[4]}` : `GW ${x[4]}–${x[5]}`))];
      label = `${rd.season} · ${gw.length === 1 ? gw[0] : "simmed round"}${TOT.league ? " · " + TOT.league : ""}`;
      rows.forEach(x => add(x[0], x[10], x[7], x[8], x[6], x[9], x[1]));
    }
  } else {
    const since = TOT.days === "all" ? 0 : Date.now() / 1000 - (+TOT.days || 7) * 86400;
    label = TOT.days === "all" ? "every played match" : `played matches, last ${TOT.days} days`;
    (D.matches || []).filter(m => (m.t || 0) >= since).forEach(m => (m.rt || []).forEach(([n, side, r, g, a]) => add(n, r, g, a, 1, 0, m[side])));
  }
  const list = Object.values(agg).filter(x => x.apps >= minApps).map(x => { const r = x.rs / x.apps; return {...x, r, score: r * 10 + (TOT.kind === "tots" ? 6 : 2.5) * (x.g + .7 * x.a) / x.apps + (x.p.pos === "GK" || ["CB", "LB", "RB", "LWB", "RWB"].includes(x.p.pos) ? (TOT.kind === "tots" ? 4 : 1.5) * x.cs / x.apps : 0)}; });
  return {list, label};
}
// individual awards for whatever the selection is: player of the week / season / tournament and the rest
function totAwards(t) {
  const {list} = totCandidates(); if (!list.length) return "";
  const per = TOT.kind === "totw" ? "Week" : TOT.kind === "tots" ? "Season" : "Tournament", ab = TOT.kind === "totw" ? "POTW" : TOT.kind === "tots" ? "POTS" : "POTT";
  const G = p => p.pos === "GK", DF = p => ["CB", "LB", "RB", "LWB", "RWB"].includes(p.pos), MF = p => ["CDM", "CM", "CAM", "LM", "RM"].includes(p.pos), FW = p => ["ST", "CF", "LW", "RW", "LF", "RF"].includes(p.pos);
  const best = (f, k = "score") => list.filter(x => f(x)).sort((a, b) => (b[k] - a[k]) || (b.score - a.score))[0];
  const A = [
    [ab, `Player of the ${per}`, t.star || best(() => true), x => `${x.r.toFixed(2)} average · ${x.g}G ${x.a}A`, "gold"],
    [TOT.kind === "tots" ? "YPOTS" : "YP", `Young Player of the ${per}`, best(x => x.p.age && x.p.age <= 21), x => `${x.p.age} years old · ${x.r.toFixed(2)} average`, "cyan"],
    ["👟", "Golden Boot", best(x => x.g > 0, "g"), x => `${x.g} goal${x.g === 1 ? "" : "s"} in ${x.apps}`, "amber"],
    ["🎯", "Playmaker", best(x => x.a > 0, "a"), x => `${x.a} assist${x.a === 1 ? "" : "s"} in ${x.apps}`, "violet"],
    ["🧤", "Golden Glove", TOT.kind === "tots" ? best(x => G(x.p) && x.cs > 0, "cs") : best(x => G(x.p)), x => x.cs ? `${x.cs} clean sheet${x.cs === 1 ? "" : "s"}` : `${x.r.toFixed(2)} average`, "green"],
    ["🛡️", `Defender of the ${per}`, best(x => DF(x.p)), x => `${x.r.toFixed(2)} average${x.cs ? ` · ${x.cs} clean sheets` : ""}`, "blue"],
    ["⚙️", `Midfielder of the ${per}`, best(x => MF(x.p)), x => `${x.r.toFixed(2)} average · ${x.g}G ${x.a}A`, "blue"],
    ["⚡", `Forward of the ${per}`, best(x => FW(x.p)), x => `${x.r.toFixed(2)} average · ${x.g}G ${x.a}A`, "blue"]].filter(a => a[2]);
  return `<h2 class="sec">Individual awards <small class="tr-count">${esc(t.label || "")}</small></h2><div class="aw-grid">${A.map(([tag, title, x, line, tone], i) => `<a class="aw aw-${tone}${i === 0 ? " big" : ""}" href="#/player/${encodeURIComponent(x.p.id)}" style="--tc:${clubColor(x.club)}">
    <span class="aw-face"${x.p.img ? ` style="background-image:url('${esc(x.p.img)}')"` : ""}>${x.p.img ? "" : esc(x.p.name.split(/\s+/).map(w => w[0]).join("").slice(0, 2))}</span>
    <span class="aw-t"><em>${esc(tag)}</em><small>${esc(title)}</small><b>${esc(x.p.name)}</b><span>${crest(x.club)} ${esc(x.club)} · ${esc(x.p.pos)}</span><i>${esc(line(x))}</i></span></a>`).join("")}</div>`;
}
function totBuild() {
  const {list, label} = totCandidates(); if (list.length < 5) return {label, xi: null};
  const F = D.meta?.formations || {}, forms = ["4-3-3", "4-2-3-1", "4-4-2", "3-5-2", "4-3-3 (attacking)", "3-4-3"].filter(f => F[f]);
  const pseudo = list.map(x => ({...x.p, ovr: Math.round(x.score), _x: x}));
  let best = null;
  // award teams only use a player in his own position or one of his listed other positions (no striker at CM)
  const pickTot = shape => { const pairs = []; shape.forEach((pos, i) => pseudo.forEach(p => { const [r, m] = fitJ(p, pos); if (r != null && (m === "✅" || m === "🔁")) pairs.push([r, i, p, m]); }));
    pairs.sort((a, b) => b[0] - a[0]); const slots = shape.map(() => null), used = new Set();
    for (const [r, i, p, m] of pairs) if (!slots[i] && !used.has(p.id)) { slots[i] = [p, r, m]; used.add(p.id); }
    return shape.map((pos, i) => [pos, slots[i]]); };
  for (const f of forms) { const xi = pickTot(F[f]), sc = xi.reduce((t, [, s_]) => t + (s_ ? s_[1] : 50), 0); if (!best || sc > best[0]) best = [sc, f, xi]; }
  const [, form, xi] = best, used = new Set(xi.filter(x => x[1]).map(x => x[1][0].id));
  // a real bench: a keeper, two defenders, two midfielders and two forwards (topped up with the best left if a line is short)
  const lineOf = q => { const p_ = String(q.pos || "").toUpperCase(); return p_ === "GK" ? "GK" : /^(CB|LB|RB|LWB|RWB)$/.test(p_) ? "DEF" : /^(CDM|CM|CAM|LM|RM)$/.test(p_) ? "MID" : "ATT"; };
  const left_ = pseudo.filter(q => !used.has(q.id)).sort((a, b) => b._x.score - a._x.score), bpick = [];
  [["GK", 1], ["DEF", 2], ["MID", 2], ["ATT", 2]].forEach(([ln, k]) => left_.filter(q => lineOf(q) === ln && !bpick.includes(q)).slice(0, k).forEach(q => bpick.push(q)));
  left_.forEach(q => { if (bpick.length < 7 && !bpick.includes(q)) bpick.push(q); });
  const LO = {GK: 0, DEF: 1, MID: 2, ATT: 3};
  const bench = bpick.sort((a, b) => LO[lineOf(a)] - LO[lineOf(b)] || b._x.score - a._x.score).map(q => q._x);
  const order = xi.filter(x => x[1]).map(x => x[1][0]._x).sort((a, b) => b.score - a.score);
  return {label, form, shape: F[form], xi: xi.map(([pos, s_]) => [pos, s_ ? s_[0]._x : null]), bench, star: order[0], rank: new Map(order.map((x, i) => [x.p.id, i]))};
}
function promoCard(x, kind, pos, i, xy, star) {
  const p = x.p, boost = totBoost(kind, x.r, i), o = Math.min(99, p.ovr + boost);
  const face = p.img ? `style="background-image:url('${esc(p.img)}')"` : "";
  const line = kind === "tots" ? `${x.g}G ${x.a}A · ${x.apps} apps` : x.g || x.a ? `${x.g ? x.g + "G " : ""}${x.a ? x.a + "A" : ""}` : `${x.apps} app${x.apps > 1 ? "s" : ""}`;
  return `<a class="promo p-${kind}${star ? " star" : ""}" href="#/player/${encodeURIComponent(p.id)}" ${xy ? `style="left:${xy[0]}%;top:${xy[1]}%"` : ""} title="${esc(p.name)}: ${x.r.toFixed(2)} average rating">
    <span class="pr-top"><b>${o}</b><i>${esc(pos || p.pos)}</i></span><span class="pr-face${face ? " img" : ""}" ${face}>${face ? "" : esc(p.name.split(/\s+/).map(w => w[0]).slice(0, 2).join(""))}</span>
    <span class="pr-name">${esc(p.name.split(/\s+/).slice(-1)[0])}</span><span class="pr-rt">★ ${x.r.toFixed(1)}</span><span class="pr-line">${line}</span>${star ? `<span class="pr-crown" aria-label="Player of the ${kind === "totw" ? "week" : kind === "tots" ? "season" : "tournament"}">👑</span>` : ""}</a>`;
}
V.tots = () => {
  const kinds = Object.entries(TOT_INFO).map(([k, [l]]) => `<a href="#" data-tk="${k}" class="${TOT.kind === k ? "on" : ""}">${l}</a>`).join("");
  const leagues = [...new Set([...(D.clubs || []).map(c => c.league).filter(Boolean)])];
  let ctl = "";
  if (TOT.kind === "totw") {
    const rds = (D.rounds || []).map((r, i) => { const gws = r.rows.map(x => x[5]); return [`r${i}`, `${r.season} · simmed up to GW ${Math.max(...gws)} · ${date(r.t)}`]; }).reverse();
    if (!TOT.src) TOT.src = rds.length ? rds[0][0] : "live";
    ctl = `<label class="fld">Games<select id="tot-src">${rds.map(([v, l]) => `<option value="${v}" ${TOT.src === v ? "selected" : ""}>${esc(l)}</option>`).join("")}<option value="live" ${TOT.src === "live" ? "selected" : ""}>Played matches (/match)</option></select></label>
      ${TOT.src === "live" ? `<label class="fld">Window<select id="tot-days">${[["7", "Last 7 days"], ["14", "Last 2 weeks"], ["30", "Last 30 days"], ["all", "All time"]].map(([v, l]) => `<option value="${v}" ${TOT.days === v ? "selected" : ""}>${l}</option>`).join("")}</select></label>` : `<label class="fld">League<select id="tot-lg"><option value="">All leagues</option>${leagues.map(l => `<option ${TOT.league === l ? "selected" : ""}>${esc(l)}</option>`).join("")}</select></label>`}`;
  } else if (TOT.kind === "tots") {
    const ss = Object.keys(D.stats || {}); if (!TOT.season) TOT.season = ss[ss.length - 1] || "";
    ctl = `<label class="fld">Season<select id="tot-season">${ss.slice().reverse().map(s => `<option ${TOT.season === s ? "selected" : ""}>${esc(s)}</option>`).join("")}</select></label>
      <label class="fld">League<select id="tot-lg"><option value="">All leagues</option>${leagues.map(l => `<option ${TOT.league === l ? "selected" : ""}>${esc(l)}</option>`).join("")}</select></label>`;
  } else {
    const cs = (D.cups || {}).comps || {}, comps = ["ucl", "uel", "uecl"].filter(k => cs[k]);
    if (!comps.includes(TOT.comp)) TOT.comp = comps[0] || "";
    ctl = `<label class="fld">Competition<select id="tot-comp">${comps.map(k => `<option value="${k}" ${TOT.comp === k ? "selected" : ""}>${esc(cs[k].name)}</option>`).join("") || "<option>No European competitions yet</option>"}</select></label>`;
  }
  const t = totBuild();
  const body = !t.xi ? `<div class="empty card">Not enough rated games here yet. ${TOT.kind === "totw" ? "Team of the Week fills in from <code>/season sim</code> rounds and finished <code>/match</code> games." : TOT.kind === "tott" ? "Team of the Tournament needs finished <code>/match</code> games with ratings in that competition." : "Season stats come from <code>/season sim</code>."}</div>` : (() => {
    const xy = slotXY(t.shape);
    return `<div class="tot-wrap p-${TOT.kind}"><div class="tot-head"><div><b class="tot-title">${TOT_INFO[TOT.kind][0]}</b><small>${esc(t.label)} · ${esc(t.form)}</small></div>
      <div class="tot-star">👑 <span>${TOT.kind === "totw" ? "Player of the week" : TOT.kind === "tots" ? "Player of the season" : "Player of the tournament"}</span><b>${esc(t.star.p.name)}</b><small>${t.star.r.toFixed(2)} average · ${esc(t.star.club)}</small></div></div>
      <div class="tot-pitch fpitch"><i class="box top"></i><i class="box bot"></i><i class="six top"></i><i class="six bot"></i>${t.xi.map(([pos, x], i) => x ? promoCard(x, TOT.kind, pos, t.rank.get(x.p.id), xy[i], x === t.star) : "").join("")}</div>
      <div class="tot-bench"><b>Bench</b><div>${t.bench.map(x => promoCard(x, TOT.kind, x.p.pos, 9, null, false)).join("")}</div></div></div>
      <p><button class="btn" id="tot-copy" type="button">Copy for Discord</button> <span class="status" id="tot-st"></span></p>${totAwards(t)}`;
  })();
  return `<h1 class="page">${TOT_INFO[TOT.kind][0]}</h1><p class="sub">The best XI from any round, season or competition, picked from match ratings, goals, assists and clean sheets. Generate one whenever you like. Their cards get an in-form boost, like FIFA.</p>
    <div class="chips" id="tot-kinds">${kinds}</div><div class="card tot-ctl">${ctl}</div>${body}`;
};
function bindTots() {
  document.querySelectorAll("[data-tk]").forEach(a => a.onclick = e => { e.preventDefault(); TOT.kind = a.dataset.tk; route(); });
  const on = (id, k) => { const el = $(id); if (el) el.onchange = () => { TOT[k] = el.value; route(); }; };
  on("#tot-src", "src"); on("#tot-days", "days"); on("#tot-lg", "league"); on("#tot-season", "season"); on("#tot-comp", "comp");
  const c = $("#tot-copy"); if (c) c.onclick = async () => {
    const t = totBuild(), em = {totw: "⭐", tots: "🏆", tott: "🌍"}[TOT.kind];
    const lines = [`${em} **${TOT_INFO[TOT.kind][0]}** · ${t.label} (${t.form})`, ...t.xi.filter(([, x]) => x).map(([pos, x]) => `\`${pos.padEnd(3)}\` **${x.p.name}** ${Math.min(99, x.p.ovr + totBoost(TOT.kind, x.r, t.rank.get(x.p.id)))} · ${x.r.toFixed(2)}${x.g ? ` · ${x.g}G` : ""}${x.a ? ` ${x.a}A` : ""} · ${x.club}`), `👑 **${t.star.p.name}**`, `Bench: ${t.bench.map(x => x.p.name).join(", ")}`];
    try { await navigator.clipboard.writeText(lines.join("\n")); $("#tot-st").textContent = "Copied. Paste it in Discord."; } catch (e) { $("#tot-st").textContent = "Couldn't copy here."; }
  };
}


/* ---------------- hard refresh: the same as Ctrl+F5, for phones ---------------- */
async function hardRefresh() {
  const b = document.getElementById("hard-refresh"); if (b) b.textContent = "Refreshing…";
  try {
    if ("caches" in window) for (const k of await caches.keys()) await caches.delete(k);
    if (navigator.serviceWorker) for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister();
    const ix = await fetch("index.html", {cache: "reload"}).then(r => r.text()).catch(() => "");
    const files = ["./", "index.html", "data.json", "ut.json", "noface.svg", ...[...ix.matchAll(/(?:src|href)="([^"#:]+\.(?:js|css)(?:\?[^"]*)?)"/g)].map(m => m[1])];
    await Promise.all(files.map(f => fetch(f, {cache: "reload"}).catch(() => null)));
  } catch (e) {}
  const u = new URL(location.href); u.searchParams.set("fresh", Date.now()); location.replace(u.toString());
}
document.addEventListener("click", e => { if (e.target.closest && e.target.closest("#hard-refresh, [data-hardrefresh]")) { e.preventDefault(); hardRefresh(); } });
try { const u = new URL(location.href); if (u.searchParams.has("fresh")) { u.searchParams.delete("fresh"); history.replaceState(null, "", u.pathname + u.search + u.hash); } } catch (e) {}

/* ---------------- updates: phones keep old copies of the site, so check for a newer version and offer it ---------------- */
const MY_VER = ((document.querySelector('script[src*="app.js"]') || {}).src || "").split("v=")[1] || "";
async function checkUpdate(auto) {
  if (!MY_VER) return;
  try {
    const ix = await fetch("index.html?u=" + Date.now(), {cache: "no-store"}).then(r => r.text());
    const v = (ix.match(/app\.js\?v=([0-9a-f]+)/) || [])[1];
    if (!v || v === MY_VER) return;
    if (auto) return hardRefresh();
    if (document.getElementById("upd-bar")) return;
    const b = document.createElement("button"); b.id = "upd-bar"; b.type = "button"; b.dataset.hardrefresh = "1";
    b.textContent = "⟳ A new version of the site is out. Tap to update"; document.body.append(b);
  } catch (e) {}
}
setTimeout(() => checkUpdate(false), 4000);
setInterval(() => checkUpdate(false), 5 * 60e3);
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") checkUpdate(!document.querySelector("#ut-modal:not([hidden])") && !/edit|settings/.test(location.hash) && !(location.hash.includes("ut") && UT.tab === "make")); });

/* ---------------- quick sound switch, bottom left on every page ---------------- */
function soundOn() { return SET.sound === "on" || (SET.sound !== "off" && !matchMedia("(pointer:coarse)").matches); }
function sndBtn() {
  let b = document.getElementById("snd-toggle");
  if (!b) { b = document.createElement("button"); b.id = "snd-toggle"; b.type = "button"; document.body.append(b);
    b.onclick = () => { SET.sound = soundOn() ? "off" : "on"; saveSet(); sndBtn(); if (soundOn()) setTimeout(() => SFX.coin(), 50); }; }
  const on = soundOn(); b.textContent = on ? "🔊" : "🔇"; b.title = on ? "Sound effects on (tap to mute)" : "Sound effects off (tap to turn on)"; b.setAttribute("aria-label", b.title); b.classList.toggle("off", !on);
}
document.addEventListener("DOMContentLoaded", sndBtn); if (document.readyState !== "loading") setTimeout(sndBtn, 0);

/* ---------------- sound effects: all made live with Web Audio, no audio files ---------------- */
const SFX = (() => {
  let ctx = null, master = null, noiseBuf = null;
  const on = () => SET.sound === "on" || (SET.sound !== "off" && !matchMedia("(pointer:coarse)").matches);
  const vol = () => ({low: .25, medium: .5, high: .9})[SET.vol] ?? .5;
  function init() {
    if (!on()) return null;
    if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); master = ctx.createGain(); master.connect(ctx.destination);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } catch (e) { return null; } }
    if (ctx.state === "suspended") ctx.resume();
    master.gain.value = vol();
    return ctx;
  }
  addEventListener("pointerdown", () => { if (on()) init(); }, {once: false, passive: true});
  const T = (d = 0) => ctx.currentTime + d;
  function tone(f, d = 0, len = .2, {type = "sine", g = .3, f2 = null, att = .005, q = null} = {}) {
    if (!init()) return; const o = ctx.createOscillator(), a = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, T(d));
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, T(d + len));
    a.gain.setValueAtTime(0, T(d)); a.gain.linearRampToValueAtTime(g, T(d + att)); a.gain.exponentialRampToValueAtTime(.0001, T(d + len));
    o.connect(a); a.connect(master); o.start(T(d)); o.stop(T(d + len + .05));
  }
  function noise(d = 0, len = .3, {g = .3, type = "bandpass", f = 1200, f2 = null, q = 1, att = .005} = {}) {
    if (!init()) return; const n = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), a = ctx.createGain(); n.buffer = noiseBuf; n.loop = true;
    fl.type = type; fl.frequency.setValueAtTime(f, T(d)); if (f2) fl.frequency.exponentialRampToValueAtTime(f2, T(d + len)); fl.Q.value = q;
    a.gain.setValueAtTime(0, T(d)); a.gain.linearRampToValueAtTime(g, T(d + att)); a.gain.exponentialRampToValueAtTime(.0001, T(d + len));
    n.connect(fl); fl.connect(a); a.connect(master); n.start(T(d)); n.stop(T(d + len + .05));
  }
  const chord = (fs, d, len, o = {}) => fs.forEach(f => tone(f, d, len, o));
  const S = {
    click: () => tone(1800, 0, .04, {type: "square", g: .05}),
    coin: () => { tone(1568, 0, .12, {type: "square", g: .08}); tone(2093, .07, .3, {type: "square", g: .08}); },
    whoosh: (d = 0) => noise(d, .45, {f: 300, f2: 4000, q: .8, g: .35, att: .2}),
    thump: (d = 0, g = .7) => tone(120, d, .35, {f2: 40, g}),
    boom: (d = 0) => { tone(90, d, 1.2, {f2: 30, g: .9}); noise(d, .8, {type: "lowpass", f: 900, f2: 100, g: .5}); },
    flip: (d = 0, i = 0) => { noise(d, .12, {f: 2500, q: 2, g: .15}); tone(500 + i * 70, d + .05, .12, {type: "triangle", g: .12}); },
    pack: n => { S.whoosh(0); S.thump(.35); for (let i = 0; i < Math.min(n, 30); i++) S.flip(.45 + i * .14, i); },
    drumroll: (len = 2) => { for (let t = 0, i = 0; t < len; i++) { noise(t, .08, {f: 1800, q: .7, g: .12 + .25 * t / len}); t += Math.max(.035, .12 - t * .04); } },
    fanfare: (d = 0) => { chord([523, 659, 784], d, .25, {type: "sawtooth", g: .07}); chord([587, 740, 880], d + .22, .25, {type: "sawtooth", g: .07}); chord([659, 831, 988, 1319], d + .44, 1.1, {type: "sawtooth", g: .07}); },
    arp: (d = 0) => [523, 659, 784, 1047].forEach((f, i) => tone(f, d + i * .08, .3, {type: "triangle", g: .15})),
    heartbeat: (d = 0) => { tone(70, d, .18, {g: .9}); tone(60, d + .22, .22, {g: .7}); },
    thunder: (d = 0) => { noise(d, 2.2, {type: "lowpass", f: 600, f2: 60, g: .8, att: .02}); noise(d, .25, {f: 3000, q: .5, g: .4}); },
    whistle: (d = 0, len = .5) => { if (!init()) return; const o = ctx.createOscillator(), lfo = ctx.createOscillator(), lg = ctx.createGain(), a = ctx.createGain();
      o.frequency.value = 2900; lfo.frequency.value = 28; lg.gain.value = 120; lfo.connect(lg); lg.connect(o.frequency);
      a.gain.setValueAtTime(0, T(d)); a.gain.linearRampToValueAtTime(.12, T(d + .02)); a.gain.setValueAtTime(.12, T(d + len)); a.gain.linearRampToValueAtTime(0, T(d + len + .05));
      o.connect(a); a.connect(master); o.start(T(d)); lfo.start(T(d)); o.stop(T(d + len + .1)); lfo.stop(T(d + len + .1)); },
    cheer: (d = 0, len = 2) => { noise(d, len, {f: 900, q: .4, g: .35, att: .25}); noise(d + .1, len * .8, {f: 2200, q: .6, g: .15, att: .3}); },
    ooh: (d = 0) => noise(d, .9, {f: 500, f2: 350, q: 1.5, g: .2, att: .2}),
    slam: (d = 0) => { tone(160, d, .25, {f2: 50, g: .8}); noise(d, .15, {f: 1500, q: .6, g: .3}); },
    goat: (d = 0) => { S.boom(d); chord([65, 98, 131, 196, 262], d, 3.5, {type: "sawtooth", g: .05, att: .05}); chord([523, 659, 784, 1047], d + .1, 3, {type: "triangle", g: .06, att: .3}); S.cheer(d + .2, 3.5); },
    // one opening sting per walkout background
    sting: bg => ({
      rays: () => S.fanfare(),
      aurora: () => chord([392, 494, 587, 740], 0, 1.6, {type: "sine", g: .08, att: .3}),
      holo: () => [0, 1, 2, 3, 4, 5].forEach(i => tone(880 * Math.pow(1.122, i), i * .07, .9, {type: "sine", g: .07})),
      glitch: () => { for (let i = 0; i < 10; i++) tone(200 + Math.random() * 1800, i * .06, .05, {type: "square", g: .08}); },
      scan: () => tone(200, 0, .9, {type: "sawtooth", f2: 2400, g: .06}),
      lightning: () => S.thunder(),
      sepia: () => { for (let i = 0; i < 20; i++) noise(Math.random() * 1.4, .02, {f: 3000, q: 3, g: .2}); chord([262, 330, 392], .2, 1.2, {type: "triangle", g: .06}); },
      news: () => { tone(880, 0, .12, {type: "square", g: .08}); tone(880, .18, .12, {type: "square", g: .08}); tone(1320, .36, .3, {type: "square", g: .08}); },
      shock: () => S.boom(),
      pulse: () => [0, .35, .7].forEach(d => tone(55, d, .3, {g: .7})),
    }[bg] || S.fanfare)(),
  };
  return S;
})();
/* ---------------- Ultimate Team ---------------- */
const UT = {pool: null, st: null, tab: "home", busy: false, f: {tier: "", ver: "", pos: "", q: ""}, sel: new Set(), squad: null, slot: null};
// the pack catalogue comes from the Worker (state.catalog), so the store always matches what the server sells
const utPacks = () => (UT.st && UT.st.catalog) || [];
const utPackName = k => (utPacks().find(p => p.k === k) || {name: k}).name;
const utOdds = p => { const o = Object.entries(p.odds || {}).filter(([, v]) => v > 0).map(([t, v]) => `${Math.round(v * 100)}% ${t}`).join(" · ");
  const bits = [o]; if (p.rareMin) bits.push(p.rareMin >= p.n ? "all rare" : `${p.rareMin} rare`);
  if (p.specialMin) bits.push(`${p.specialMin} special`); else if (p.special) bits.push(`${+(p.special * 100).toFixed(1)}% special`);
  if (p.pick) bits.unshift(`Keep ${p.pick} of ${p.n}`); return bits.join(" · "); };
const utVal = c => { if (c[8] === "goat") return 0; const o = c[3]; let v = o < 75 ? 20 + Math.max(0, o - 60) * 4 : o < 83 ? 120 + (o - 75) * 18 : 250 + (o - 83) * 40 + Math.pow(Math.max(0, o - 88), 2) * 20; if (c[10]) v *= 1.25; if (c[9] === "special") v *= 1.5; return Math.round(v / 10) * 10; };
// a card you own, with its Evolution upgrades applied
function utC(id) { const c = UT.pool.byId[id]; const e = UT.st && UT.st.evo && UT.st.evo[id]; if (!c || !e || !e.boost) return c || null;
  const x = c.slice(); x[3] = Math.min(c[8] === "goat" ? 105 : 99, c[3] + e.boost); if (c[9] !== "special") x[9] = x[3] >= 83 ? "gold" : x[3] >= 75 ? "silver" : "bronze"; x.evo = e; return x; }
const coins = n => (n || 0).toLocaleString("en-GB");
async function utLoad(force) {
  if (!UT.pool || force) { const u = await fetch("ut.json", {cache: "no-cache"}).then(r => r.json()); UT.pool = {byId: Object.fromEntries(u.cards.map(c => [c[0], c])), extra: u.extra || {}, versions: u.versions, cards: u.cards, custom: u.custom || [], fusions: u.fusions || {}}; }
  if (me() && D.api && (!UT.st || force)) { const r = await api("/ut", {method: "POST", body: JSON.stringify({action: "state"})}); UT.st = r.state; }
  utApplyOvr();
}
async function utAct(body) { const r = await api("/ut", {method: "POST", body: JSON.stringify(body)}); UT.st = r.state; utApplyOvr(); return r; }
// sooin's card edits (from the Worker) laid over the published cards
function utApplyOvr() {
  if (!UT.pool || !UT.st) return;
  UT.pool.orig ||= {};
  for (const [id, c0] of Object.entries(UT.pool.orig)) { const c = UT.pool.byId[id]; if (c) { c[3] = c0[0]; c[4] = c0[1]; c[11] = c0[2]; c[12] = c0[3]; } }
  for (const [id, o] of Object.entries(UT.st.ovr || {})) {
    const c = UT.pool.byId[id]; if (!c) continue;
    UT.pool.orig[id] ||= [c[3], c[4], c[11], c[12]];
    if (o.o) c[3] = o.o; if (o.p) { c[4] = o.p; c[11] = []; } if (o.k === 0) c[12] = 0; if (o.k === 1) c[12] = 1;
  }
}
// FUT-style card. Scales with --w (everything inside is sized relative to the card width)
const UT_STAT_KEYS = [["pace", "PAC"], ["shooting", "SHO"], ["passing", "PAS"], ["dribbling", "DRI"], ["defending", "DEF"], ["physical", "PHY"]];
const UT_GK_KEYS = [["diving", "DIV"], ["handling", "HAN"], ["kicking", "KIC"], ["reflexes", "REF"], ["speed", "SPD"], ["positioning", "POS"]];
const UT_2K = new Set(["emerald", "sapphire", "ruby", "amethyst", "diamond", "pinkdiamond", "galaxy", "darkmatter", "evo", "glitched", "invincible"]);
const UT_GEM = new Set(["emerald", "sapphire", "ruby", "amethyst", "diamond", "pinkdiamond", "galaxy", "darkmatter", "invincible"]);
const NOFACE = "noface.svg";
const UT_PAT = {stripes: "repeating-linear-gradient(135deg,rgba(255,255,255,.07) 0 3px,transparent 3px 12px)", dots: "radial-gradient(rgba(255,255,255,.16) 1.5px,transparent 2px) 0 0/9px 9px",
  waves: "repeating-radial-gradient(circle at 50% 120%,rgba(255,255,255,.09) 0 4px,transparent 4px 14px)", holo: "linear-gradient(115deg,rgba(255,0,200,.18),rgba(0,255,255,.18),rgba(255,255,0,.16),rgba(255,0,200,.18))",
  carbon: "repeating-linear-gradient(45deg,rgba(0,0,0,.25) 0 4px,rgba(255,255,255,.04) 4px 8px)", plain: "linear-gradient(transparent,transparent)"};
// each special type gets its own emblem, and the rarer the type the more the card moves (foil, holo edge, aura)
const UT_EMB = {totw: "★", tots: "✪", icon: "♕", hero: "⚡", future: "✧", mcs: "🎬", captain: "Ⓒ", otw: "👁", boot: "👟", potm: "◆", moments: "⏱", rulebreakers: "⚠", shapeshifters: "⇄",
  birthday: "🎂", silverstars: "✦", scream: "☠", flashback: "↺", trophy: "🏆", winter: "❄", headliners: "📰", futties: "🎉", radioactive: "☢", centurions: "Ⅽ", numbers: "#", fantasy: "✺",
  golazo: "⚽", unbreakables: "⛨", trailblazers: "➶", evo: "⬆", glitched: "▦", fusion: "⚭", goat: "♛", invincible: "∞", showtime: "✶", nextgen: "⟡", cornerstones: "◈", ucl: "✯", ballon: "⚜",
  reborn: "✦", ascended: "☼", limitbreaker: "⛓", capbreakers: "⤒", emerald: "◇", sapphire: "◇", ruby: "◇", amethyst: "◆", diamond: "◆", pinkdiamond: "◆", galaxy: "✷", darkmatter: "✹"};
const UT_REBV = new Set(["reborn", "ascended"]);
const UT_LB = new Set(["limitbreaker", "goat", "capbreakers"]);
function utRTier(c) { if (!c || c[9] !== "special") return ""; if (c[8] === "goat") return "goat"; const r = (UT.st && UT.st.rarity || {})[c[8]] ?? .5;
  return r <= .02 ? "mythic" : r <= .1 ? "legend" : r <= .25 ? "epic" : ""; }
function utCard(c, o = {}) {
  if (!c) return "";
  const fu = c.fusion || utFus(c) || null, p2 = fu ? D.players.find(x => x.id === fu.b) || {} : null;
  const p0 = D.players.find(x => x.id === c[1]) || {}, p = p2 ? {...p0, ovr: Math.max(p0.ovr || 0, p2.ovr || 0), attrs: Object.fromEntries([...new Set([...Object.keys(p0.attrs || {}), ...Object.keys(p2.attrs || {})])].map(k => [k, Math.max((p0.attrs || {})[k] ?? 0, (p2.attrs || {})[k] ?? 0)]))} : p0;
  const boost = c[3] - (p.ovr || c[3]);
  const A = p.attrs || {}, keys = c[4] === "GK" ? UT_GK_KEYS : UT_STAT_KEYS;
  const ex = (UT.pool.extra || {})[c[0]], X = (ex && ex.x) || {};
  const top = k => UT_LB.has(c[8]) ? 199 : 99;     // only Limit Breaker (and G.O.A.T) cards break the 99 limit
  const stat = ([k, l]) => `<span${X[k] ? ` class="${X[k] > 0 ? "ex" : "neg"}"` : ""}><b>${A[k] != null ? Math.max(1, Math.min(top(k), A[k] + boost + (X[k] || 0))) : Math.max(1, Math.min(top(k), c[3] - 8 + (X[k] || 0)))}</b>${l}</span>`;
  const face = p2 ? "" : p.img ? `style="background-image:url('${esc(p.img)}')"` : "";
  const cls = c[9] === "special" ? `v-${c[8]}` : `t-${c[9]}${c[10] ? " rare" : ""}`, ver = c[9] === "special" ? (UT.pool.versions[c[8]] || [""])[0] : "";
  const k2 = UT_2K.has(c[8]) ? (UT_GEM.has(c[8]) ? " k2 k2g" : " k2") : "";
  const cv = c[9] === "special" && UT.pool.versions[c[8]], cst = cv && cv[2] ? `;--c1:${cv[2]};--c2:${cv[3] || cv[2]};--c3:#05050a;--tx:${cv[4] || "#fff"};--line:rgba(255,255,255,.4);--pat:radial-gradient(circle at 50% 28%,rgba(255,255,255,.35),transparent 50%),${UT_PAT[cv[6]] || UT_PAT.stripes}` : "";
  const rt = utRTier(c), emb = c[9] === "special" && UT_EMB[c[8]];
  return `<div class="fut ${cls}${k2}${o.sel ? " picked" : ""}${rt ? " r-" + rt : ""}" style="--w:${o.w || 150}px${cst}" ${o.attr || ""} title="${esc(c[2])}${ver ? " · " + esc(fu ? fu.name : ver) : ""}${fu && fu.why ? " · " + esc(fu.why) : ""} · ${esc(c[5])}">
    <div class="fut-bg"></div>${emb ? `<span class="fut-emb">${emb}</span>` : ""}${rt && rt !== "goat" ? `<span class="fut-sheen"></span>` : ""}
    <div class="fut-side"><b>${c[3]}</b><i>${esc(c[4])}</i>${fu && fu.pos2 && fu.pos2 !== c[4] ? `<i class="fus-p2">+${esc(fu.pos2)}</i>` : ""}${c[6] ? `<span class="fut-flag">${flagImg(c[6])}</span>` : ""}<span class="fut-crest">${crest(c[5] === "Free Agent" ? "" : c[5])}</span></div>
    ${p2 ? `<div class="fut-face fus-face"><i style="background-image:url('${esc(p0.img || NOFACE)}')"></i><i style="background-image:url('${esc(p2.img || NOFACE)}')"></i></div>` : `<div class="fut-face${face ? " img" : ""}" ${face}>${face ? "" : `<span>${esc(c[2].split(/\s+/).map(w => w[0]).slice(0, 2).join(""))}</span>`}</div>`}
    ${ver ? `<div class="fut-ver">${esc(fu ? fu.name : ex && ex.l && c[8] === "totw" ? "TOTW · " + ex.l : ver)}</div>` : ""}${ex && ex.live && ex.live.up ? `<div class="fut-live" title="Live upgrade: ${esc(ex.live.why)}">▲${ex.live.up}</div>` : ""}
    <div class="fut-name" style="--nf:${Math.min(9, 68 / Math.max(1, (fu ? c[2] : c[2].split(/\s+/).slice(-1)[0]).length)).toFixed(2)}cqw"${fu ? "" : ` data-first="${esc(c[2].split(/\s+/).slice(0, -1).join(" "))}"`}>${esc(fu ? c[2] : c[2].split(/\s+/).slice(-1)[0])}</div>
    <div class="fut-bar"><i style="width:${Math.max(8, Math.min(100, (c[3] - 40) / 59 * 100))}%"></i></div>
    <div class="fut-stats"><div>${keys.slice(0, 3).map(stat).join("")}</div><div>${keys.slice(3).map(stat).join("")}</div></div>
    <div class="fut-club">${esc(c[5])}</div>
    ${fu ? `<div class="fus-seam"></div><div class="fus-tag">FUSION</div>` : ""}
    ${c[8] === "goat" ? `<div class="fut-crown">♛</div><div class="fut-serial">1 / 1</div><div class="fut-foil"></div>` : ""}
    ${c.evo ? `<span class="fut-evo" title="Evolved">EVO ${c.evo.lvl}${c.evo.done ? " ✓" : ""}</span>` : ""}
    ${o.count > 1 ? `<span class="fut-n">×${o.count}</span>` : ""}</div>`;
}
const UT_NAV = [
  ["", [["home", "Home", "🏠"]]],
  ["Collect", [["store", "Store", "🛒"], ["club", "My club", "🗂️"], ["types", "Card types", "🃏"], ["make", "Card creator", "🎨"]]],
  ["Build", [["squad", "Squad", "⚽"], ["evo", "Evolutions", "🧬"], ["sbc", "SBCs", "🧩"], ["tu", "Trade up", "🔁"]]],
  ["Play", [["battles", "Squad battles", "⚔️"], ["cups", "Tournaments", "🏆"], ["duels", "Duels", "🤝"], ["mg", "Mini-games", "🎲"]]],
  ["Club", [["obj", "Progress", "📈"], ["rebirth", "Rebirth", "✦"], ["identity", "Club identity", "🛡️"], ["social", "Managers", "👥"]]]];
// ---- club identity: badge and kit drawn from the manager's colours
function utBadge(cl, sz = 64) { cl = cl || {}; if (cl.img) return `<span class="utb img" style="--sz:${sz}px"><img src="${esc(cl.img)}" alt=""></span>`; const c1 = cl.c1 || "#d8b45a", c2 = cl.c2 || "#11141b", t = cl.badge || (cl.short || (cl.name || "FC").split(/\s+/).map(w => w[0]).join("")).slice(0, 3);
  return `<span class="utb" style="--b1:${esc(c1)};--b2:${esc(c2)};--sz:${sz}px"><i>${esc(t)}</i></span>`; }
function utKit(cl, sz = 90) { cl = cl || {}; const a = cl.c1 || "#d8b45a", b = cl.c2 || "#11141b", k = cl.kit || "plain", id = "k" + Math.random().toString(36).slice(2, 7);
  const pat = {stripes: `<pattern id="${id}" width="16" height="10" patternUnits="userSpaceOnUse"><rect width="8" height="10" fill="${b}"/></pattern>`, hoops: `<pattern id="${id}" width="10" height="18" patternUnits="userSpaceOnUse"><rect width="10" height="9" fill="${b}"/></pattern>`}[k] || "";
  const over = k === "stripes" || k === "hoops" ? `<path d="M30 8 L18 14 L4 34 L16 42 L22 34 L22 92 L78 92 L78 34 L84 42 L96 34 L82 14 L70 8 Q50 20 30 8Z" fill="url(#${id})"/>`
    : k === "halves" ? `<path d="M50 14 L50 92 L78 92 L78 34 L84 42 L96 34 L82 14 L70 8 Q60 15 50 14Z" fill="${b}"/>`
    : k === "sash" ? `<path d="M26 10 L36 10 L78 80 L78 92 L70 92 L22 22Z" fill="${b}"/>`
    : k === "chevron" ? `<path d="M22 40 L50 62 L78 40 L78 52 L50 74 L22 52Z" fill="${b}"/>` : "";
  return `<svg class="utkit" viewBox="0 0 100 100" width="${sz}" height="${sz}" aria-hidden="true"><defs>${pat}</defs><path d="M30 8 L18 14 L4 34 L16 42 L22 34 L22 92 L78 92 L78 34 L84 42 L96 34 L82 14 L70 8 Q50 20 30 8Z" fill="${a}"/>${over}<path d="M30 8 Q50 20 70 8" stroke="${b}" stroke-width="4" fill="none"/><path d="M30 8 L18 14 L4 34 L16 42 L22 34 L22 92 L78 92 L78 34 L84 42 L96 34 L82 14 L70 8 Q50 20 30 8Z" fill="none" stroke="rgba(0,0,0,.35)" stroke-width="1.5"/></svg>`; }
function utIdentity() {
  const cl = UT.idf ||= {...(UT.st.club || {}), name: (UT.st.club || {}).name || ((me() || {}).name || "My") + " FC", c1: (UT.st.club || {}).c1 || "#d8b45a", c2: (UT.st.club || {}).c2 || "#11141b", kit: (UT.st.club || {}).kit || "plain"};
  const kits = [["plain", "Plain"], ["stripes", "Stripes"], ["hoops", "Hoops"], ["halves", "Halves"], ["sash", "Sash"], ["chevron", "Chevron"]];
  return `<div class="utid"><div class="card utid-form"><h3>Club identity</h3><p class="hint">Your club's name, badge, colours and kit show at the top of Ultimate Team, in matches and on the Managers page.</p>
      <div class="fgrid"><label class="fld">Club name<input id="id-name" maxlength="32" value="${esc(cl.name || "")}"></label>
        <label class="fld">Short name<input id="id-short" maxlength="4" value="${esc(cl.short || "")}" placeholder="e.g. SFC"></label>
        <label class="fld">Badge text or emoji<input id="id-badge" maxlength="4" value="${esc(cl.badge || "")}" placeholder="🦁 or SFC"></label>
        <label class="fld">Stadium<input id="id-stadium" maxlength="40" value="${esc(cl.stadium || "")}" placeholder="e.g. The Forge"></label>
        <label class="fld">Primary colour<input type="color" id="id-c1" value="${esc(cl.c1)}"></label><label class="fld">Secondary colour<input type="color" id="id-c2" value="${esc(cl.c2)}"></label>
        <div class="fld utid-badgepick" style="grid-column:1/-1">Badge picture<span class="utid-bp">${utBadge(cl, 44)}
          <label class="opt sm">Upload your own<input type="file" id="id-img" accept="image/png,image/jpeg,image/webp" hidden></label>
          <select id="id-ssa"><option value="">Or use an SSA club's badge…</option>${D.clubs.filter(c => c.logo).sort((a, b) => a.name.localeCompare(b.name)).map(c => `<option value="${esc(c.logo)}" ${cl.img === c.logo ? "selected" : ""}>${esc(c.name)}</option>`).join("")}</select>
          ${cl.img ? `<button type="button" class="opt sm" id="id-noimg">Use the shield instead</button>` : ""}</span><small>Square pictures with a transparent background look best. Without a picture, your badge is a shield in your colours with the badge text.</small></div>
        <label class="fld" style="grid-column:1/-1">Motto<input id="id-motto" maxlength="60" value="${esc(cl.motto || "")}" placeholder="A line under your club name"></label></div>
      <div class="utid-kits">${kits.map(([k, l]) => `<button type="button" class="utid-kit${cl.kit === k ? " on" : ""}" data-kit="${k}">${utKit({...cl, kit: k}, 54)}<small>${l}</small></button>`).join("")}</div>
      <p><button class="btn" id="id-save">Save club identity</button> <span class="status" id="id-st"></span></p></div>
    <div class="card utid-prev" style="--b1:${esc(cl.c1)};--b2:${esc(cl.c2)}"><div class="utid-banner">${utBadge(cl, 96)}<div><h2>${esc(cl.name || "")}</h2>${cl.motto ? `<p>${esc(cl.motto)}</p>` : ""}${cl.stadium ? `<small>🏟️ ${esc(cl.stadium)}</small>` : ""}</div></div>
      <div class="utid-kitbig">${utKit(cl, 170)}</div></div></div>`;
}
// ---- Rebirth: everything about prestige in one place
function utRebirth() {
  const st = UT.st, R = st.rebirth, lvl = st.prestige || 0, nx = lvl + 1, can = !!st.canPrestige, won = st.cupWon || {};
  if (!R) return `<div class="card"><p class="hint">The Rebirth section turns on with the newest Worker.</p></div>`;
  const keepN = Math.min(5, nx); UT.keep ||= new Set();
  const own = id => (st.col || {})[id] > 0, all = UT.pool.cards;
  const coll = v => { const L = all.filter(c => c[8] === v); return [L.filter(c => own(c[0])).length, L.length]; };
  const [rb, rbN] = coll("reborn"), [as, asN] = coll("ascended");
  const road = ["pantheon", "olympus", "eternity", "final"].map(k => [k, (st.cups || []).find(x => x.k === k)]);
  const mine = Object.keys(st.col || {}).map(utC).filter(c => c && c[8] !== "goat" && c[3] <= 85).sort((a, b) => b[3] - a[3]).slice(0, 40);
  const lockTxt = n => lvl >= n ? `<span class="rb-ok">Open</span>` : `<span class="rb-lock">Rebirth ${n}</span>`;
  return `<div class="rb-hero card"><div class="rb-orb"><b>${lvl}</b><small>REBIRTH</small></div><div class="rb-txt">
      <h2>${lvl ? `Rebirth ${lvl}` : "Not reborn yet"}</h2>
      <p>${can ? `You've beaten The Final Stage. You can be reborn whenever you like: right now, or after you've played on with everything you have.` : `Win The Final Stage to unlock your ${lvl ? "next " : ""}rebirth. You need The Pantheon, Mount Olympus and The Eternity Cup first.`}</p>
      <div class="rb-road">${road.map(([k, c]) => `<span class="${won[k] > 0 ? "done" : ""}">${won[k] > 0 ? "✓" : "○"} ${esc(c ? c.name : k)}</span>`).join("")}</div></div></div>
    ${can ? `<div class="card rb-go"><h3><span>Rebirth ${nx}</span><span class="mono">keep ${keepN} heirloom${keepN > 1 ? "s" : ""}</span></h3>
      <p class="hint">Pick up to ${keepN} card${keepN > 1 ? "s" : ""} rated 85 or lower to keep through the reset (finished Evolutions come with them). You also get a Rebirth Gift pack: a new starting XI rated 70 to 87. Everything else resets: coins, cards, squad, level, cups and objectives. Your club identity and formations stay.</p>
      <div class="ut-grid sm rb-keep">${mine.map(c => `<div class="ut-cell" data-heir="${esc(c[0])}">${utCard(c, {w: 96, sel: UT.keep.has(c[0])})}</div>`).join("")}</div>
      <p><button class="btn" id="ut-prestige">✦ Be reborn${UT.keep.size ? ` with ${UT.keep.size} heirloom${UT.keep.size > 1 ? "s" : ""}` : ""}</button></p></div>` : ""}
    <div class="card"><h3>Rebirth perks</h3><div class="scroll"><table class="tbl rb-perks"><thead><tr><th>Rebirth</th><th>Starting coins</th><th>Packs</th><th>XP</th><th>Start at level</th><th>Heirlooms</th></tr></thead>
      <tbody>${R.perks.map(p => `<tr class="${p.lvl === nx ? "next" : p.lvl <= lvl ? "got" : ""}"><td><b>✦ ${p.lvl}</b>${p.lvl === nx ? " <small>next</small>" : ""}</td><td>+${coins(p.coins)}</td><td>${p.megas != null ? `${p.megas} Elite Mega, ${p.reborn} Reborn` : "Rebirth Gift"}</td><td>+${p.xp}%</td><td>${p.startLvl}</td><td>${p.heirlooms}</td></tr>`).join("")}</tbody></table></div></div>
    <div class="grid g2"><div class="card"><h3>Rebirth packs</h3>${R.packs.map(p => { const k = utPacks().find(x => x.k === p.k) || {name: p.k, desc: ""}; return `<div class="rb-row"><div><b>${esc(k.name)}</b><small>${esc(k.desc)}</small></div>${lockTxt(p.reb)}</div>`; }).join("")}</div>
      <div class="card"><h3>Rebirth cups</h3>${R.cups.map(c => `<div class="rb-row"><div><b>${esc(c.name)}</b><small>${esc(c.desc)} Club level ${c.lvl}.</small></div>${lockTxt(c.reb)}</div>`).join("")}</div>
      <div class="card"><h3>Rebirth Evolutions</h3>${R.evos.map(e => `<div class="rb-row"><div><b>${esc(e.name)}</b><small>${esc(e.desc)}</small></div>${lockTxt(e.reb)}</div>`).join("")}</div>
      <div class="card"><h3>Rebirth SBCs</h3>${R.sbcs.map(e => `<div class="rb-row"><div><b>${esc(e.name)}</b><small>${esc(e.desc)}</small></div>${lockTxt(e.reb)}</div>`).join("")}</div></div>
    <div class="card"><h3>Rebirth cards</h3><div class="rb-coll"><div><b>${rb}/${rbN}</b><small>Reborn cards collected</small><span class="utx-bar"><i style="width:${rbN ? rb / rbN * 100 : 0}%"></i></span></div><div><b>${as}/${asN}</b><small>Ascended cards collected</small><span class="utx-bar"><i style="width:${asN ? as / asN * 100 : 0}%"></i></span></div></div>
      <div class="ut-grid sm">${all.filter(c => c[8] === "ascended").map(c => `<div class="ut-cell${own(c[0]) ? "" : " rb-dim"}">${utCard(c, {w: 96})}</div>`).join("")}</div></div>
    ${(st.prestigeLog || []).length ? `<div class="card"><h3>Your rebirths</h3>${st.prestigeLog.map(x => `<div class="rb-row"><div><b>✦ Rebirth ${x.lvl}</b><small>${date(x.t / 1000)} · left behind ${coins(x.cards)} cards and ${coins(x.coins)} coins${x.cups ? ` · ${x.cups} trophies` : ""}</small></div></div>`).join("")}</div>` : ""}`;
}
const utLv = () => (UT.st && UT.st.lv) || {lvl: 1, into: 0, need: 200, xp: 0};
function utHero() {
  const L = utLv(), st = UT.st, owned = Object.values(st.col || {}).reduce((t, n) => t + n, 0), max = st.maxLvl || 50;
  const next = (st.lvlTrack || []).find(x => x.lvl > L.lvl && x.unlocks.length);
  const pct = L.need ? Math.min(100, L.into / L.need * 100) : 100, rec = st.rec || {W: 0, D: 0, L: 0};
  return `<header class="utx-hero">
    <div class="utx-id">${st.club ? utBadge(st.club, 74) : ""}<div class="utx-ring" style="--p:${pct}"><b>${L.lvl}</b><small>LEVEL</small></div>
      <div><h1>${esc((st.club && st.club.name) || ((me() || {}).name || "My") + " FC")}</h1>
        <p class="utx-xp"><span class="utx-bar"><i style="width:${pct}%"></i></span>${L.lvl >= max ? "Max level" : `${coins(L.into)} / ${coins(L.need)} XP`}${st.xpMult > 1 ? ` <em>×${+st.xpMult.toFixed(2)} XP</em>` : ""}</p>
        <p class="utx-next">${L.lvl >= max ? "Every pack and cup is open to you." : next ? `Level ${next.lvl} unlocks <b>${esc(next.unlocks.slice(0, 3).join(", "))}</b>` : `Next level: <b>${coins((st.lvlTrack || [])[L.lvl - 1]?.coins || 0)}</b> coins`}</p></div></div>
    <div class="utx-stats">
      <div class="utx-coins"><span class="coin"></span><b>${coins(st.coins)}</b></div>
      <div><small>Cards</small><b>${coins(owned)}</b></div><div><small>Record</small><b>${rec.W}-${rec.D}-${rec.L}</b></div>
      ${st.prestige ? `<div class="utx-reb" title="Rebirth ${st.prestige}"><small>Rebirth</small><b>✦ ${st.prestige}</b></div>` : ""}</div></header>`;
}
V.ut = () => {
  const u = me();
  const head = `<h1 class="page">Ultimate Team</h1><p class="sub">Open packs of SSA player cards, collect the special versions, and build the best squad with the highest chemistry.</p>`;
  if (!D.api) return head + `<div class="empty card">Ultimate Team needs the login backend.</div>`;
  if (!u) return `<div class="utx utx-gate"><div class="utx-gate-in"><h1>Ultimate Team</h1><p>Open packs of SSA player cards, collect the special versions, level up your club and take on the bosses.</p><a class="btn big" href="${esc(D.api)}/login">Log in with Discord</a></div></div>`;
  if (!UT.pool || !UT.st) return `<div class="utx"><div class="utx-loading" id="ut-load"><div class="utx-spin"></div><p>Opening your club…</p></div></div>`;
  if (UT.tab === "obj" && !UT.st.lv) UT.tab = "obj";
  const nav = UT_NAV.map(([g, items]) => `<div class="utx-grp${g ? "" : " home"}"><small>${g || "&nbsp;"}</small><div>${items.map(([k, l, i]) => `<a href="#" data-ut="${k}" class="${UT.tab === k ? "on" : ""}"><span>${i}</span>${l}</a>`).join("")}</div></div>`).join("")
    + (UT.st.admin ? `<div class="utx-grp"><small>Staff</small><div><a href="#" data-ut="adm" class="${UT.tab === "adm" ? "on" : ""}"><span>🛠️</span>Admin</a></div></div>` : "");
  const p1 = (UT.st.prestige || 0) + 1;
  return `<div class="utx">${utHero()}<nav class="utx-nav">${nav}</nav>
    ${UT.st.canPrestige && !UT.prestigeHide && UT.tab !== "rebirth" ? `<div class="card ut-complete"><div><h2>🌌 You've completed SSA Ultimate Team</h2>
      <p>You beat The Final Stage${UT.st.completed > 1 ? ` (${UT.st.completed} times now)` : ""}. Keep playing with everything you have, or be <b>reborn</b>: start again from nothing as Rebirth ${p1}.</p>
      <p class="hint">Rebirth resets your coins, cards, squad, club level, cups, objectives and Evolutions. Your G.O.A.T cards go back into the game for others to find. You keep your Rebirth level and its perks: ${coins(50000 * p1)} extra starting coins, a Rebirth Gift pack, +${50 * p1}% XP, and the Rebirth-only packs, Reborn and Ascended cards and The Afterlife cup.</p></div>
      <p class="sim-btns"><a class="btn" href="#" data-ut="rebirth">✦ Rebirth options</a> <button class="opt" id="ut-keepplay">Keep playing</button></p></div>` : ""}
    ${UT.st.event ? `<div class="utx-event">📣 ${esc(UT.st.event)}${UT.st.sale ? ` <b>${UT.st.sale}% off packs</b>` : ""}</div>` : UT.st.sale ? `<div class="utx-event">🏷️ <b>${UT.st.sale}% off</b> every pack in the store</div>` : ""}
    ${(UT.st.inbox || []).length ? `<div class="card ut-inbox"><div>${UT.st.inbox.slice(0, 6).map(m => `<p>${/^Club level/.test(m.text) ? "⬆️" : "🎁"} ${esc(m.text)}${m.coins ? ` <b>${m.coins > 0 ? "+" : "−"}${coins(Math.abs(m.coins))}</b>` : ""}${m.pack ? ` <b>+1 ${esc(utPackName(m.pack))}</b>` : ""}</p>`).join("")}</div><button class="opt" id="ut-ack">Got it</button></div>` : ""}
    <div id="ut-body" class="utx-body">${UT.tab === "home" ? utHome() : UT.tab === "store" ? utStore() : UT.tab === "club" ? utClub() : UT.tab === "squad" ? utSquad() : UT.tab === "battles" ? utBattles() : UT.tab === "obj" ? utProgress() : UT.tab === "evo" ? utEvo() : UT.tab === "sbc" ? utSbc() : UT.tab === "tu" ? utTu() : UT.tab === "cups" ? utCups() : UT.tab === "duels" ? utDuels() : UT.tab === "mg" ? utMgList() : UT.tab === "social" ? utSocial() : UT.tab === "adm" && UT.st.admin ? utAdmin() : UT.tab === "make" ? utMake() : UT.tab === "identity" ? utIdentity() : UT.tab === "rebirth" ? utRebirth() : utTypes()}</div>
    <div id="ut-modal" hidden></div></div>`;
};
// ---- Home: everything that needs you today, at a glance
function utHome() {
  const st = UT.st, L = utLv(), left = st.daily ? 20 * 3600e3 - (Date.now() - st.daily) : 0, all = utPacks(), byK = Object.fromEntries(all.map(p => [p.k, p]));
  const dy = st.day || {list: [], prog: {}, done: []}, b = st.br, cups = st.cups || [], cur = st.cup && !st.cup.over ? cups.find(c => c.k === st.cup.k) : null, fc = cups.find(c => c.k === st.featCup);
  const sq = st.squad && st.squad.slots ? utCards(st.squad.slots) : [], shape = st.squad ? utShape(st.squad) : null, ch = shape && sq.filter(Boolean).length ? chCalc(shape, sq) : null;
  const evos = Object.entries(st.evo || {}).filter(([, e]) => !e.done), top = Object.keys(st.col || {}).map(utC).filter(Boolean).sort((a, b) => b[3] - a[3]).slice(0, 6);
  const nx = (st.lvlTrack || []).find(x => x.lvl === L.lvl + 1), owned = Object.entries(st.packs || {}), feat = all.filter(p => p.feat && p.store), deal = all.find(p => p.deal);
  const ob = o => { const v = Math.min(o.need, o.key === "all" ? dy.done.filter(x => x !== "all").length : dy.prog[o.key] || 0), d = dy.done.includes(o.id); return `<div class="hm-ob${d ? " done" : ""}"><span>${d ? "✅" : "○"} ${esc(o.text)}</span><i><b style="width:${v / o.need * 100}%"></b></i></div>`; };
  const go = (tab, label) => `<a href="#" class="btn sm" data-ut="${tab}">${label}</a>`;
  return `<div class="hm-grid">
    <div class="hm-tile hm-daily${left > 0 ? "" : " ready"}"><small>Daily pack</small><h3>${left > 0 ? `Back in ${Math.floor(left / 3600e3)}h ${Math.floor(left % 3600e3 / 60e3)}m` : "Ready to open"}</h3><p>${st.streak > 1 ? `🔥 ${st.streak}-day streak` : "4 cards and 3,000 coins"}</p>${left > 0 ? "" : `<button class="btn sm" data-open="daily">Open free</button>`}</div>
    ${owned.length ? `<div class="hm-tile"><small>Your packs</small><h3>${owned.reduce((t, [, n]) => t + n, 0)} to open</h3><p>${owned.slice(0, 3).map(([k, n]) => `${n}× ${esc(utPackName(k))}`).join(", ")}${owned.length > 3 ? "…" : ""}</p>${go("store", "Open them")}</div>` : ""}
    <div class="hm-tile hm-cup"><small>Tournaments</small>${cur ? `<h3>${esc(cur.name)}</h3><p>You're in the ${esc(UT_RNAMES[st.cup.round] || "next round")}. Keep going!</p>${go("cups", "Play next round")}` : `<h3>${fc ? `${esc(fc.name)} is featured` : "Enter a cup"}</h3><p>${fc ? "1.5x prize money this week." : "Big prizes, knockout games."} ${st.cupsWon ? `${st.cupsWon} trophies so far.` : ""}</p>${go("cups", "See the cups")}`}</div>
    ${b ? `<div class="hm-tile hm-br"><small>Battle Rank this week</small><h3>${esc(b.tiers[b.tier].name)} · ${coins(b.pts)} pts</h3>${b.tiers[b.tier + 1] ? `<i class="hm-bar"><b style="width:${Math.min(100, (b.pts - b.tiers[b.tier].at) / (b.tiers[b.tier + 1].at - b.tiers[b.tier].at) * 100)}%"></b></i><p>${coins(b.tiers[b.tier + 1].at - b.pts)} to ${esc(b.tiers[b.tier + 1].name)} · ${Math.max(0, 5 - (st.winsToday || 0))} double-XP wins left today</p>` : "<p>Top rank reached.</p>"}${go("battles", "Play a battle")}</div>` : ""}
    <div class="hm-tile hm-obj"><small>Today's objectives</small>${dy.list.slice(0, 4).map(ob).join("") || `<p>All done for today.</p>`}${go("obj", "All objectives")}</div>
    <div class="hm-tile hm-sq"><small>Your squad</small>${ch ? `<h3>${ch.rating} rated · ${ch.total} chemistry</h3><p>${esc(st.squad.form)}</p>` : `<h3>No squad yet</h3><p>Open your starter pack to get an XI.</p>`}${go("squad", "Edit squad")}</div>
    ${evos.length ? `<div class="hm-tile"><small>Evolutions running</small><h3>${evos.length} card${evos.length > 1 ? "s" : ""}</h3><p>${evos.map(([id, e]) => { const c = UT.pool.byId[id]; return c ? `${esc(c[2].split(" ").pop())} lvl ${e.lvl}` : ""; }).filter(Boolean).join(", ")}</p>${go("evo", "See progress")}</div>` : ""}
    ${nx ? `<div class="hm-tile hm-lvl"><small>Next level</small><h3>Level ${nx.lvl}</h3><p><span class="coin"></span> ${coins(nx.coins)}${nx.pack ? ` + ${esc(utPackName(nx.pack))}` : ""}${nx.unlocks.length ? ` · unlocks ${esc(nx.unlocks.join(", "))}` : ""}</p><i class="hm-bar"><b style="width:${L.need ? L.into / L.need * 100 : 100}%"></b></i></div>` : ""}
  </div>
  ${feat.length || deal ? `<section class="pk-shelf"><div class="pk-shelf-h"><h2>In the store now</h2><p>${deal ? `Deal of the day: ${esc(deal.name)} at −40%` : ""}</p></div><div class="hm-packs">${[deal, ...feat].filter(Boolean).map(p => `<a href="#" class="hm-pack" data-ut="store">${pkArt(p, p.pick ? `${p.pick}/${p.n}` : p.n, p.name)}<b>${esc(p.name)}</b><small><span class="coin"></span> ${coins(p.cost)}</small></a>`).join("")}</div></section>` : ""}
  ${top.length ? `<section class="pk-shelf"><div class="pk-shelf-h"><h2>Your best cards</h2><p><a href="#" data-ut="club">See your whole club</a></p></div><div class="hm-cards">${top.map(c => utCard(c, {w: 120})).join("")}</div></section>` : ""}`;
}
// ---- Progress: the club level track (rewards and unlocks), then objectives
function utProgress() {
  const L = utLv(), tr = UT.st.lvlTrack || [], xt = UT.st.xpTable || {};
  const lbl = {battles: "Play a squad battle", wins: "Win a battle", goals: "Score a goal", cs: "Keep a clean sheet", upset: "Beat a stronger team", bigwin: "Win by 3+", cupwin: "Win a tournament", sbc: "Complete an SBC", tradeup: "Do a trade-up", evo: "Start an Evolution", evodone: "Finish an Evolution", mg: "Play a mini-game", daily: "Open the daily pack", sold: "Quick sell a card"};
  const show = tr.filter(x => x.lvl >= Math.max(2, L.lvl - 2)).slice(0, 14);
  return `<div class="utx-track card"><h3><span>Club level</span><span class="mono">Level ${L.lvl} of ${UT.st.maxLvl || 50} · ${coins(L.xp)} XP</span></h3>
    <div class="utx-steps">${show.map(x => { const got = x.lvl <= L.lvl, now = x.lvl === L.lvl + 1;
      return `<div class="utx-step${got ? " got" : ""}${now ? " now" : ""}${x.pack || x.unlocks.length ? " big" : ""}"><b>${x.lvl}</b>
        <span><span class="coin"></span> ${coins(x.coins)}</span>${x.pack ? `<em>📦 ${esc(utPackName(x.pack))}</em>` : ""}${x.unlocks.length ? `<small>🔓 ${esc(x.unlocks.join(", "))}</small>` : ""}${now ? `<i class="utx-stepbar"><i style="width:${L.need ? L.into / L.need * 100 : 0}%"></i></i>` : ""}</div>`; }).join("")}</div>
    <div class="utx-xpways">${Object.entries(xt).map(([k, v]) => `<span>${esc(lbl[k] || k)} <b>+${v < 1 ? v : v}</b></span>`).join("")}<span>Buy a pack <b>+1 per 400 coins</b></span><span>Win a cup round <b>+60 to +100</b></span><span>Daily / weekly / milestone objective <b>+60 / +200 / +300</b></span></div>
    <p class="hint">Every level pays coins, and bigger levels a pack. Levels unlock store packs and tournaments.${UT.st.prestige ? ` Rebirth ${UT.st.prestige} gives you ×${+UT.st.xpMult.toFixed(2)} XP.` : ""}</p></div>` + utObj();
}
const pkArt = (p, big, nm) => `<div class="pk-art${p.light ? " light" : ""}${nm ? " big" : ""} pk-c-${esc(p.cat)}" style="--k1:${p.col[0]};--k2:${p.col[1]}"><em>${esc(p.cat === "2K" ? "MyTEAM" : p.cat === "Specials" ? "SSA" : p.cat)}</em>${nm ? `<b class="pk-nm">${esc(nm)}</b>` : ""}<span>${big}</span><small>${p.mystery ? "mystery" : p.pick ? "pick" : p.n === 1 ? "card" : "cards"}</small></div>`;
// ---- pack value: a quick simulation of each pack with the same weights the server uses, so every pack shows what it's worth
const PK_ICON = {Elite: "👑", Specials: "✨", Classic: "🟡", Mega: "📦", Rated: "📈", Promos: "🎉", "2K": "💎", Leagues: "🏟️", Nations: "🌍", Positions: "🧭", Picks: "🎯"};
const PK_CAT_ORDER = ["Elite", "Specials", "Promos", "Classic", "Mega", "Rated", "Picks", "2K", "Leagues", "Nations", "Positions"];
function utPkStats(p) {
  UT._pks ||= {}; const key = p.k + "|" + UT.pool.cards.length; if (UT._pks[key]) return UT._pks[key];
  if (p.weak || p.starter) return UT._pks[key] = null;
  if (p.mystery) { const opts = utPacks().filter(x => x.cost >= 7500 && x.cost <= 200000 && !x.mystery && !x.weak && !x.pick && x.k !== "daily" && !x.deal);
    const w = opts.map(x => Math.pow(x.was || x.cost, -.55)), tw = w.reduce((a, b) => a + b, 0); let ev = 0, p85 = 0, ps = 0, big = 0;
    opts.forEach((x, i) => { const st = utPkStats(x); if (!st) return; ev += st.ev * w[i] / tw; p85 += st.p85 * w[i] / tw; ps += st.ps * w[i] / tw; if ((x.was || x.cost) >= 60000) big += w[i] / tw; });
    return UT._pks[key] = {ev, p85, ps, big}; }
  const rr = UT.st.rarity || {}, nTotw = UT.pool.cards.filter(c => c[8] === "totw" && c[12] !== 0).length, tf = Math.min(1, 20 / Math.max(1, nTotw));
  const rare = c => c[9] === "special" ? (rr[c[8]] ?? .5) * (c[8] === "totw" ? tf : 1) : 1;
  const wgt = c => 1 / (1 + Math.pow(Math.max(0, c[3] - 72), 1.7) / 25) * (c[10] ? .7 : 1) * rare(c);
  const ok = c => (c[12] !== 0 || (p.reb && UT_REBV.has(c[8]))) && c[8] !== "goat" && (!p.cl || p.cl.includes(c[5]));
  const pool = UT.pool.cards.filter(ok);
  const mk = (list, flat) => { const cum = []; let t = 0; for (const c of list) { t += flat ? rare(c) : wgt(c); cum.push(t); } return {list, cum, t}; };
  const draw = L => { if (!L.list.length) return null; const x = Math.random() * L.t; let lo = 0, hi = L.cum.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (L.cum[m] < x) lo = m + 1; else hi = m; } return L.list[lo]; };
  const fl = p.fl || {};
  const base = pool.filter(c => (!fl.lg || c[7] === fl.lg) && (!fl.min || c[3] >= fl.min) && (!fl.max || c[3] <= fl.max) && (!fl.nat || fl.nat.includes(c[6])) && (!fl.pos || fl.pos.includes(c[4])) && (!fl.fa || c[5] === "Free Agent"));
  const spec = mk(base.filter(c => c[9] === "special" && (!p.ver || p.ver.includes(c[8]))), !!(p.pick || p.ver));
  const tiers = {}; ["bronze", "silver", "gold"].forEach(t => tiers[t] = mk(base.filter(c => c[9] === t && !p.ver)));
  const anyL = mk(base.filter(c => c[9] !== "special"));
  const rareL = {}; ["bronze", "silver", "gold"].forEach(t => rareL[t] = mk(base.filter(c => c[9] === t && c[10] && !p.ver)));
  const N = 160, n = Math.max(1, p.n || 1); let ev = 0, h85 = 0, hs = 0;
  for (let k = 0; k < N; k++) {
    const got = [];
    for (let i = 0; i < n; i++) {
      let c = null;
      if (spec.list.length && (Math.random() < (p.special || 0) || (p.specialMin && i < p.specialMin))) c = draw(spec);
      if (!c) { let x = Math.random(), t = "gold"; for (const [tt, w] of Object.entries(p.odds || {gold: 1})) { x -= w; if (x <= 0) { t = tt; break; } }
        c = draw(p.rareMin && i < p.rareMin && rareL[t].list.length ? rareL[t] : tiers[t].list.length ? tiers[t] : anyL.list.length && !p.ver ? anyL : spec); }
      if (c) got.push(c);
    }
    const vals = got.map(utVal);
    ev += p.pick ? Math.max(0, ...vals) : vals.reduce((a, b) => a + b, 0);
    if (got.some(c => c[3] >= 85)) h85++; if (got.some(c => c[9] === "special")) hs++;
  }
  return UT._pks[key] = {ev: ev / N, p85: h85 / N, ps: hs / N};
}
function utPkBadge(p, st) {
  if (p.weak) return `<span class="pk-badge up">Upgrade for your XI</span>`;
  if (!st || !p.cost) return "";
  const r = st.ev / p.cost;
  if (p.deal) return `<span class="pk-badge deal">Deal: 40% off</span>`;
  if (p.cat === "Elite") return `<span class="pk-badge elite">👑 Elite</span>`;
  if (p.mystery) return `<span class="pk-badge gamble">Gamble</span>`;
  if (r >= .3) return `<span class="pk-badge great">Great value</span>`;
  if (r >= .18) return `<span class="pk-badge fair">Fair value</span>`;
  if (p.specialMin || p.ver) return `<span class="pk-badge chase">Special hunt</span>`;
  return `<span class="pk-badge gamble">Big-pull chase</span>`;
}
const pct = x => x >= .995 ? "100%" : x < .01 ? (x > 0 ? "<1%" : "0%") : Math.round(x * 100) + "%";
const UT_SHELF = [["Everyday", "Cheap packs to build your first squads", ["bronze", "silver", "gold", "premium", "pk_gold", "fixxi", "mystery"]],
  ["Promos and picks", "Special cards, Team of the Week and player picks", ["promo", "totw", "pk_sp"]],
  ["Big packs", "Bulk rares and high-rated packs", ["jumbo", "ultimate", "p87x2", "p90"]],
  ["Elite", "Every card a promo or special", ["el_mega", "el_vault", "el_black", "el_cosmos"]],
  ["Rebirth", "Only for managers who have been reborn. Reborn and Ascended cards drop nowhere else", ["reb_pack", "reb_pick", "reb_relic", "reb_asc", "reb_eternal", "reb_ascpick"]]];
function utStore() {
  const left = UT.st.daily ? 20 * 3600e3 - (Date.now() - UT.st.daily) : 0, all = utPacks(), L = utLv().lvl, reb = UT.st.prestige || 0, free = UT.st.admin;
  if (!all.length) return `<div class="card ut-welcome">The store is being updated. Check back in a few minutes.</div>`;
  if (!all.some(p => "store" in p)) all.forEach(p => { p.store = p.k === "daily" || UT_SHELF.some(x => x[2].includes(p.k)); p.lvl = 0; });
  const byK = Object.fromEntries(all.map(p => [p.k, p])), daily = byK.daily, deal = all.find(p => p.deal), cat = UT.pcat || "all";
  const lockOf = p => free ? "" : p.reb && reb < p.reb ? `Rebirth${p.reb > 1 ? " " + p.reb : ""} only` : p.lvl > L ? `Level ${p.lvl}` : "";
  const box = (p, cls = "") => { const lock = lockOf(p), dis = !!lock || p.cost > UT.st.coins, st = lock ? null : utPkStats(p);
    const gtd = [p.pick ? `Keep ${p.pick} of ${p.n}` : `${p.n} cards`, p.specialMin ? (p.specialMin >= p.n ? "All specials" : `${p.specialMin} special${p.specialMin > 1 ? "s" : ""}`) : "", p.jackMin ? `${p.jackMin} jackpot${p.jackMin > 1 ? "s" : ""}` : "", p.rareMin ? `${p.rareMin} rare${p.rareMin > 1 ? "s" : ""}` : ""].filter(Boolean);
    return `<div class="pk-box ${cls}${p.cat === "Elite" ? " elite" : ""}${p.reb ? " reb" : ""}${lock ? " locked" : dis ? " cant" : ""}" style="--k1:${p.col[0]};--k2:${p.col[1]}">
      <div class="pk-box-art">${lock ? `<span class="pk-lock">🔒 ${esc(lock)}</span>` : utPkBadge(p, st)}${pkArt(p, p.mystery ? "?" : p.pick ? `${p.pick}/${p.n}` : p.n, p.name)}</div>
      <div class="pk-box-info"><b>${esc(p.name)}</b><div class="pk-gtd">${gtd.map(g => `<span>${esc(g)}</span>`).join("")}</div><p>${esc(p.desc)}</p>
        ${st ? `<details class="pk-odds"><summary>Odds and value</summary><div class="pk-stats"><div><small>Avg value</small><b>${coins(Math.round(st.ev / 10) * 10)}</b></div><div><small>An 85+</small><b>${pct(st.p85)}</b></div><div><small>${p.mystery ? "A 60k+ pack" : "A special"}</small><b>${pct(p.mystery ? st.big : st.ps)}</b></div></div></details>` : ""}</div>
      <button class="btn pk-buy" data-open="${p.k}" ${dis ? "disabled" : ""}>${lock ? `🔒 ${esc(lock)}` : `<span class="coin"></span> ${coins(p.cost)}${p.was ? ` <s>${coins(p.was)}</s>` : ""}`}</button></div>`; };
  const feat = all.filter(p => p.feat && p.store), owned = Object.entries(UT.st.packs || {});
  const shelves = UT_SHELF.map(([nm, sub, ks]) => [nm, sub, ks.map(k => byK[k]).filter(p => p && p.store && (!UT.pafford || p.cost <= UT.st.coins))]);
  const cats = [["all", "Everything", "🏬", 0], ...(owned.length ? [["mine", "Your packs", "🎁", owned.reduce((t, [, n]) => t + n, 0)]] : []), ...(feat.length ? [["week", "This week", "⭐", feat.length]] : []),
    ...shelves.map(([nm, , ps]) => [nm, nm, {Everyday: "📦", "Promos and picks": "✨", "Big packs": "💎", Elite: "👑", Rebirth: "✦"}[nm] || "📦", ps.length])];
  const msLeft = (() => { const d = new Date(); d.setUTCHours(24, 0, 0, 0); return d - Date.now(); })();
  const mine = owned.length ? `<section class="st2-sec"><div class="pk-shelf-h"><h2>🎁 Your packs</h2><p>Rewards and packs you've earned</p></div><div class="st2-owned">${owned.map(([k, n]) => { const p = byK[k] || {k, name: k, cat: "", col: ["#555", "#222"], n: 0};
    return `<div class="st2-own" style="--k1:${p.col[0]};--k2:${p.col[1]}">${pkArt(p, n + "×")}<div><b>${esc(p.name)}</b><small>${p.n ? (p.pick ? `Keep ${p.pick} of ${p.n}` : p.n + " cards") : ""}</small></div><button class="btn sm" data-openown="${k}">Open</button></div>`; }).join("")}</div></section>` : "";
  const sec = (nm, sub, ps, cls = "") => ps.length ? `<section class="st2-sec ${cls}"><div class="pk-shelf-h"><h2>${esc(nm)}</h2><p>${esc(sub)}</p></div><div class="st2-grid">${ps.map(p => box(p)).join("")}</div></section>` : "";
  const main = cat === "mine" ? mine : cat === "week" ? sec("This week", "Two packs that change every Monday", feat, "feat")
    : cat !== "all" ? shelves.filter(x => x[0] === cat).map(([nm, sub, ps]) => sec(nm, sub + (nm === "Rebirth" && !reb && !free ? ". Beat The Final Stage and be reborn to open them." : ""), ps, nm === "Rebirth" ? "reb" : nm === "Elite" ? "elite" : "")).join("")
    : `${mine}${feat.length ? sec("This week", "Two packs that change every Monday", feat, "feat") : ""}${shelves.map(([nm, sub, ps]) => sec(nm, sub, ps, nm === "Rebirth" ? "reb" : nm === "Elite" ? "elite" : "")).join("")}`;
  return `${UT.st.pick ? `<div class="card ut-welcome">🎯 You still have a <b>${esc(UT.st.pick.name)}</b> to finish. <button class="btn" id="ut-finpick">Choose your player</button></div>` : ""}
  <div class="st2-top">
    ${deal ? `<div class="st2-deal" style="--k1:${deal.col[0]};--k2:${deal.col[1]}"><div class="st2-deal-txt"><small>Deal of the day · ${Math.floor(msLeft / 3600e3)}h ${Math.floor(msLeft % 3600e3 / 60e3)}m left</small><h3>${esc(deal.name)}</h3><p>${esc(deal.desc)}</p>
      <p class="pk-deal-price"><b><span class="coin"></span> ${coins(deal.cost)}</b> <s>${coins(deal.was)}</s> <em>−40%</em></p>${lockOf(deal) ? `<button class="btn" disabled>🔒 ${esc(lockOf(deal))}</button>` : `<button class="btn" data-open="${deal.k}" ${deal.cost > UT.st.coins ? "disabled" : ""}>Open now</button>`}</div>${pkArt(deal, deal.pick ? `${deal.pick}/${deal.n}` : deal.n, deal.name)}</div>` : ""}
    <div class="st2-side">${daily ? `<div class="st2-daily${left > 0 ? "" : " ready"}"><div><b>🎁 Daily pack</b><small>${UT.st.streak > 1 ? `🔥 ${UT.st.streak}-day streak` : "4 cards + 3,000 coins every 20 hours"}</small></div><button class="btn sm" data-open="daily" ${left > 0 ? "disabled" : ""}>${left > 0 ? `${Math.floor(left / 3600e3)}h ${Math.floor(left % 3600e3 / 60e3)}m` : "Open free"}</button></div>` : ""}
      ${(() => { const pm = UT.st.pityMax || 30, pv = UT.st.pity || 0; return `<div class="st2-luck"><div><b>🍀 Luck meter</b><small>${pv ? `+${+(pv * .15).toFixed(1)}% jackpot chance per card` : "Fills with every pack that has no jackpot"}</small></div><div class="ut-luckbar"><i style="width:${Math.min(100, pv / pm * 100)}%"></i><span>${Math.round(pv)}/${pm}</span></div></div>`; })()}</div></div>
  <div class="st2">
    <aside class="st2-nav">${cats.map(([k, l, i, n]) => `<a href="#" data-pcat="${esc(k)}" class="${cat === k ? "on" : ""}"><span>${i}</span>${esc(l)}${n ? `<em>${n}</em>` : ""}</a>`).join("")}
      <label class="st2-aff"><input type="checkbox" id="pk-afford" ${UT.pafford ? "checked" : ""}> Only what I can afford</label></aside>
    <div class="st2-main">${main || `<p class="hint">Nothing here right now.</p>`}
      <p class="hint">Odds and value: the average quick-sell value of a pack's cards (for picks, the best card), and the chance of at least one 85+ or special, from simulating each pack with the real drop rates. Packs you've earned open from Your packs even if they aren't sold in the store.</p></div></div>`;
}
function utOwned() {
  const f = UT.f;
  return Object.entries(UT.st.col || {}).map(([id, n]) => [utC(id), n]).filter(([c]) => c)
    .filter(([c]) => (!f.tier || (f.tier === "special" ? c[9] === "special" : c[9] === f.tier)) && (!f.ver || c[8] === f.ver) && (!f.pos || c[4] === f.pos) && (!f.q || norm(c[2]).includes(norm(f.q))))
    .sort((a, b) => b[0][3] - a[0][3] || a[0][2].localeCompare(b[0][2]));
}
function utClub() {
  const list = utOwned(), dupes = Object.entries(UT.st.col || {}).filter(([, n]) => n > 1);
  const inSq = new Set((UT.st.squad && UT.st.squad.slots || []).filter(Boolean)), locked = id => (inSq.has(id) && (UT.st.col[id] || 0) <= 1) || (/\|goat$/.test(id) && !(UT.st.goatTest > 0));
  [...UT.sel].forEach(id => { if (locked(id) || !UT.st.col[id]) UT.sel.delete(id); });
  const selVal = [...UT.sel].reduce((t, id) => t + (UT.pool.byId[id] ? utVal(UT.pool.byId[id]) : 0), 0);
  const vers = Object.entries(UT.pool.versions).filter(([k]) => k !== "base");
  return `<div class="card ut-filters"><input id="utq" placeholder="Search your cards" value="${esc(UT.f.q)}">
    <select id="utt"><option value="">All cards</option>${[["gold", "Gold"], ["silver", "Silver"], ["bronze", "Bronze"], ["special", "Specials"]].map(([v, l]) => `<option value="${v}" ${UT.f.tier === v ? "selected" : ""}>${l}</option>`).join("")}</select>
    <select id="utv"><option value="">Every version</option>${vers.map(([k, [l]]) => `<option value="${k}" ${UT.f.ver === k ? "selected" : ""}>${esc(l)}</option>`).join("")}</select>
    <select id="utp"><option value="">Every position</option>${Object.keys(POS_NAMES).map(k => `<option ${UT.f.pos === k ? "selected" : ""}>${k}</option>`).join("")}</select>
    <span class="ut-acts">${dupes.length ? `<button class="opt" id="ut-selldupes">Quick sell duplicates (${dupes.reduce((t, [, n]) => t + n - 1, 0)})</button>` : ""}${UT.sel.size ? `<button class="btn" id="ut-sellsel">Sell ${UT.sel.size} for ${coins(selVal)}</button>` : ""}</span></div>
    <p class="hint">${list.length} card${list.length === 1 ? "" : "s"} shown. Click cards to pick them for selling. Each pick sells one copy. Cards in your saved squad can't be sold.</p>
    <div class="ut-grid">${list.map(([c, n]) => `<div class="ut-cell${locked(c[0]) ? " locked" : ""}">${utCard(c, {w: 150, count: n, sel: UT.sel.has(c[0]), attr: locked(c[0]) ? "" : `data-pick="${esc(c[0])}"`})}<small>${c[8] === "goat" ? (UT.st.goatTest > 0 ? "Test copy · sells for 0" : "1 of 1 · can't be sold") : locked(c[0]) ? "In your squad" : `<span class="ut-price"><span class="coin"></span> ${coins(utVal(c))}</span>`}${locked(c[0]) ? "" : utUseTag(utUse(c))}<button class="ut-info" data-view="${esc(c[0])}">ⓘ Details</button></small></div>`).join("") || `<div class="empty">No cards here yet. Open some packs in the Store.</div>`}</div>`;
}
// ---- FUT-style chemistry: links between neighbouring positions, 0-10 per player, 0-100 for the team
const CH_Y = {GK: 90, CB: 73, RB: 70, LB: 70, RWB: 60, LWB: 60, CDM: 57, CM: 44, RM: 41, LM: 41, CAM: 30, RW: 20, LW: 20, CF: 19, ST: 9};
const CH_X = {LB: 13, LWB: 10, LM: 12, LW: 15, RB: 87, RWB: 90, RM: 88, RW: 85};
function chSlots(shape) {
  const n = {}, seen = {}, spread = {1: [50], 2: [63, 37], 3: [74, 50, 26], 4: [80, 60, 40, 20]};
  shape.forEach(s => n[s] = (n[s] || 0) + 1);
  return shape.map(s => { const k = seen[s] = (seen[s] || 0) + 1; return [CH_X[s] ?? (spread[n[s]] || spread[1])[k - 1] ?? 50, CH_Y[s] ?? 50]; });
}
function chGraph(shape) {
  const xy = chSlots(shape), E = new Set();
  const dist = (i, j) => Math.hypot(xy[i][0] - xy[j][0], (xy[i][1] - xy[j][1]) * 1.1), key = (i, j) => i < j ? i + "-" + j : j + "-" + i;
  xy.forEach((a, i) => xy.map((b, j) => [dist(i, j), j]).filter(([, j]) => j !== i).sort((p, q) => p[0] - q[0]).slice(0, 3)
    .forEach(([d, j]) => { if (d < 42) E.add(key(i, j)); }));
  // every outfield player links forward to the nearest player in a line ahead of him, so no line is cut off (e.g. strikers in a 4-4-2)
  xy.forEach((a, i) => { if (shape[i] === "GK") return; const ahead = xy.map((b, j) => j).filter(j => xy[j][1] < a[1] - 6);
    if (!ahead.length || ahead.some(j => E.has(key(i, j)))) return; E.add(key(i, ahead.sort((p, q) => dist(i, p) - dist(i, q))[0])); });
  // and the whole team is one connected web
  const par = xy.map((_, i) => i), f = x => par[x] === x ? x : (par[x] = f(par[x]));
  for (const e of E) { const [p, q] = e.split("-").map(Number); par[f(p)] = f(q); }
  for (let guard = 0; guard < 11; guard++) { const roots = new Set(xy.map((_, i) => f(i))); if (roots.size < 2) break; let best = null;
    for (let i = 0; i < xy.length; i++) for (let j = 0; j < xy.length; j++) if (f(i) !== f(j) && (!best || dist(i, j) < best[0])) best = [dist(i, j), i, j];
    E.add(key(best[1], best[2])); par[f(best[1])] = f(best[2]); }
  return [...E].map(e => e.split("-").map(Number));
}
// card: [id, pid, name, ovr, pos, club, nation, league, version, tier, rare, alts]
const utFus = c => c && UT.pool && UT.pool.fusions && UT.pool.fusions[c[0]];
const chSides = c => { const f = utFus(c); if (!f) return [c]; const d = c.slice(); d[5] = f.club2; d[6] = f.nat2; d[7] = f.lg2; return [c, d]; };
function chLink(a, b) {
  if (!a || !b) return 0;
  if (utFus(a) || utFus(b)) { let best = 0; for (const x of chSides(a)) for (const y of chSides(b)) best = Math.max(best, chLink1(x, y)); return best; }
  return chLink1(a, b);
}
function chLink1(a, b) {
  if (a[8] === "goat" || b[8] === "goat") return 2;
  if (a[8] === "icon" || b[8] === "icon") return a[6] && a[6] === b[6] ? 2 : 1;
  if ((a[8] === "hero" || b[8] === "hero") && a[7] && a[7] === b[7]) return 2;   // Heroes: green with anyone in their league
  const club = a[5] && a[5] === b[5] && a[5] !== "Free Agent", lg = a[7] && a[7] === b[7], nat = a[6] && a[6] === b[6];
  return club || (lg && nat) ? 2 : lg || nat ? 1 : 0;          // 2 green, 1 yellow, 0 red
}
function chPos(c, pos) { const f = utFus(c); return !c ? 0 : c[4] === pos || (f && f.pos2 === pos) ? 2 : (c[11] || []).includes(pos) ? 1 : 0; }  // 2 natural, 1 alt, 0 out
function chCalc(shape, cards) {
  const G = chGraph(shape), nb = shape.map(() => []);
  const links = G.map(([i, j]) => { const q = chLink(cards[i], cards[j]); nb[i].push(q); nb[j].push(q); return [i, j, cards[i] && cards[j] ? q : -1]; });
  const per = shape.map((pos, i) => { const c = cards[i]; if (!c) return 0; const p = chPos(c, pos); const avg = nb[i].length ? nb[i].reduce((a, b) => a + b, 0) / (2 * nb[i].length) : 0;
    const v = Math.round((p === 2 ? 4 : p === 1 ? 3 : 0) + avg * 6 + (c[8] === "icon" || c[8] === "goat" ? 1 : 0)); return p ? Math.min(10, v) : Math.min(3, v); });
  const ovrs = cards.map(c => c ? c[3] : 0), avg = ovrs.reduce((a, b) => a + b, 0) / 11;
  return {per, links, total: Math.min(100, per.reduce((a, b) => a + b, 0)), rating: cards.some(Boolean) ? Math.round(avg + ovrs.reduce((t, o) => t + Math.max(0, o - avg), 0) / 11) : 0};
}

const utCards = slots => slots.map(id => id ? utC(id) : null);
const posOk = (c, pos) => chPos(c, pos) > 0;
// would this card help my saved XI? best change in squad rating over the slots he can play (same maths as the server's luck meter)
function utUse(c) {
  const sq = UT.st && UT.st.squad, shape = sq && utShape(sq);
  if (!c || !sq || !shape || (sq.slots || []).filter(Boolean).length < 11) return null;
  if (sq.slots.includes(c[0])) return {own: 1, g: 0};
  const base = chCalc(shape, utCards(sq.slots)), same = sq.slots.findIndex(id => id && UT.pool.byId[id] && UT.pool.byId[id][1] === c[1]);
  let best = null;
  shape.forEach((pos, i) => {
    if (same >= 0 && i !== same) return;
    if (!posOk(c, pos)) return;
    const t = sq.slots.slice(); t[i] = c[0];
    const r = chCalc(shape, utCards(t)), cur = UT.pool.byId[sq.slots[i]];
    const d = {g: Math.round((r.rating - base.rating) * 10) / 10, pos, over: cur ? cur[2] : "", od: cur ? c[3] - cur[3] : 0, ch: r.total - base.total};
    if (!best || d.g > best.g || d.g === best.g && d.od > best.od) best = d;
  });
  return best || {none: 1, g: -99, pos: c[4]};
}
function utUseTag(u) {
  if (!u) return "";
  if (u.own) return `<span class="ut-use own">In your XI</span>`;
  if (u.none) return `<span class="ut-use no" title="Your ${esc(UT.st.squad.form)} has no ${esc(u.pos)} slot">No slot in your ${esc(UT.st.squad.form)}</span>`;
  if (u.g >= 1 || u.g > 0 && u.od >= 3) return `<span class="ut-use up" title="Replaces ${esc(u.over)} at ${esc(u.pos)}">▲ Upgrade: +${u.g} team rating at ${esc(u.pos)}</span>`;
  if (u.g > 0 || u.od > 0) return `<span class="ut-use mild" title="Replaces ${esc(u.over)} at ${esc(u.pos)}">Small upgrade at ${esc(u.pos)}${u.ch < 0 ? " (costs chemistry)" : ""}</span>`;
  if (u.od >= -3) return `<span class="ut-use depth" title="Close to ${esc(u.over)} at ${esc(u.pos)}">Squad depth at ${esc(u.pos)}</span>`;
  return `<span class="ut-use no" title="${esc(u.over)} is better at ${esc(u.pos)}">Not needed · sell or use for evos</span>`;
}
function utBest(shape, mine) {     // fill each spot only with players who can play it (natural first), best rated first
  const byP = {}; mine.forEach(c => { if (!byP[c[1]] || byP[c[1]][3] < c[3]) byP[c[1]] = c; });
  const cards = Object.values(byP), pairs = [];
  shape.forEach((pos, i) => cards.forEach(c => { const f = chPos(c, pos); if (f) pairs.push([c[3] + (f === 2 ? 3 : 0), i, c]); }));
  pairs.sort((a, b) => b[0] - a[0]);
  const slots = shape.map(() => null), used = new Set();
  for (const [, i, c] of pairs) if (!slots[i] && !used.has(c[1])) { slots[i] = c[0]; used.add(c[1]); }
  // second pass: swap in players from the same club/league/nation if it raises team chemistry without losing much rating
  for (let round = 0; round < 2; round++) shape.forEach((pos, i) => {
    let best = chCalc(shape, utCards(slots)).total * 1 + 0;
    for (const c of cards) { if (used.has(c[1]) || !chPos(c, pos)) continue; const cur = slots[i] ? utC(slots[i]) : null; if (cur && c[3] < cur[3] - 4) continue;
      const trial = slots.slice(); trial[i] = c[0]; const t = chCalc(shape, utCards(trial)).total; if (t > best + 6) { if (cur) used.delete(cur[1]); slots[i] = c[0]; used.add(c[1]); best = t; } }
  });
  return slots;
}
// ---- auto-build: several ways to pick a best squad from the cards you own
const UT_AUTO = [["balanced", "Balanced", "High rating with good chemistry"], ["ovr", "Best OVR", "The highest rated player at every position, chemistry ignored"],
  ["chem", "Max chemistry", "As close to 100 chemistry as your cards allow, then rating"], ["naturals", "Naturals only", "Only players in their natural position"],
  ["league", "Best league XI", "Everyone from one league"], ["nation", "Best nation XI", "Everyone from one nation"], ["club", "Best club XI", "As many from one club as possible"],
  ["form", "Best formation", "Tries every formation and keeps the best balanced squad"]];
function utAutoBuild(shape, mine, mode) {
  const byP = {}; mine.forEach(c => { if (!byP[c[1]] || byP[c[1]][3] < c[3]) byP[c[1]] = c; });
  let cards = Object.values(byP);
  const ok = (c, pos) => mode === "naturals" ? chPos(c, pos) === 2 : chPos(c, pos) > 0;
  const score = slots => { const ch = chCalc(shape, utCards(slots)), n = slots.filter(Boolean).length * 1000;
    return n + (mode === "ovr" || mode === "naturals" ? ch.rating * 10 + ch.total * .01 : mode === "chem" ? ch.total * 10 + ch.rating * .5 : ch.rating * 10 + ch.total * 1.2); };
  // greedy start: best rated first, natural positions preferred
  const pairs = []; shape.forEach((pos, i) => cards.forEach(c => { const f = chPos(c, pos); if (f && ok(c, pos)) pairs.push([c[3] + (f === 2 ? 3 : 0), i, c]); }));
  pairs.sort((a, b) => b[0] - a[0]);
  const slots = shape.map(() => null), used = new Set();
  for (const [, i, c] of pairs) if (!slots[i] && !used.has(c[1])) { slots[i] = c[0]; used.add(c[1]); }
  if (mode === "ovr") return slots;
  // local search: try every owned card in every spot, and swapping two spots, keep anything that scores higher
  let best = score(slots);
  for (let round = 0; round < 4; round++) {
    let moved = false;
    shape.forEach((pos, i) => {
      for (const c of cards) { if (!ok(c, pos)) continue; const cur = slots[i] ? slots[i].split("|")[0] : null; if (used.has(c[1]) && c[1] !== cur) continue;
        const t = slots.slice(); t[i] = c[0]; const sc = score(t); if (sc > best + .001) { if (cur) used.delete(cur); used.add(c[1]); slots[i] = c[0]; best = sc; moved = true; } }
      for (let j = i + 1; j < shape.length; j++) { if (!slots[i] || !slots[j]) continue; const a = utC(slots[i]), b = utC(slots[j]); if (!ok(a, shape[j]) || !ok(b, pos)) continue;
        const t = slots.slice(); [t[i], t[j]] = [t[j], t[i]]; const sc = score(t); if (sc > best + .001) { [slots[i], slots[j]] = [slots[j], slots[i]]; best = sc; moved = true; } }
    });
    if (!moved) break;
  }
  return slots;
}
function utAuto(mode) {
  const F = D.meta.formations, mine = Object.keys(UT.st.col).map(utC).filter(Boolean);
  const run = (form, list, m) => { const shape = form === UT.squad.form ? utShape(UT.squad) : F[form], sl = utAutoBuild(shape, list, m), ch = chCalc(shape, utCards(sl)); return {form, slots: sl, ch, full: sl.filter(Boolean).length, sc: sl.filter(Boolean).length * 1000 + ch.rating * 10 + ch.total * 1.2}; };
  let res;
  if (mode === "form") res = Object.keys(F).map(f => run(f, mine, "balanced")).sort((a, b) => b.sc - a.sc)[0];
  else if (mode === "league" || mode === "nation" || mode === "club") {
    const k = mode === "league" ? 7 : mode === "nation" ? 6 : 5, groups = {};
    mine.forEach(c => { const v = c[k]; if (v && v !== "Free Agent") (groups[v] ||= []).push(c); });
    const cands = Object.entries(groups).filter(([, l]) => new Set(l.map(c => c[1])).size >= (mode === "club" ? 5 : 11));
    if (!cands.length) return {err: mode === "club" ? "You don't have 5 players from any one club yet." : `You don't have 11 players from one ${mode} yet.`};
    res = cands.map(([v, l]) => { let r = run(UT.squad.form, l, "chem");
      if (mode === "club" && r.full < 11) { const shape = utShape(UT.squad), used = new Set(r.slots.filter(Boolean).map(id => id.split("|")[0]));
        const rest = mine.filter(c => !used.has(c[1])), fill = utAutoBuild(shape, rest, "balanced"); r.slots = r.slots.map((id, i) => id || fill[i]); r.ch = chCalc(shape, utCards(r.slots)); r.full = 11; }
      r.sc = r.full * 1000 + r.ch.rating * 10 + r.ch.total * 1.2; r.label = v; return r; }).sort((a, b) => b.sc - a.sc)[0];
  } else res = run(UT.squad.form, mine, mode);
  return res;
}
const utShape = sq => { const F = D.meta?.formations || {}; return (sq && (sq.shape || F[sq.form] || ((UT.st && UT.st.forms) || {})[sq.form])) || F["4-3-3"]; };
function utSquad() {
  const F = D.meta?.formations || {};
  if (!UT.squad) { const s0 = UT.st.squad; UT.squad = s0 && (F[s0.form] || s0.shape) ? {form: s0.form, slots: [...s0.slots], shape: s0.shape ? [...s0.shape] : null, roles: [...(s0.roles || [])], inst: [...(s0.inst || [])], custom: !F[s0.form], fname: !F[s0.form] ? s0.form : ""} : {form: "4-3-3", slots: Array(11).fill(null), roles: [], inst: []}; }
  const shape = utShape(UT.squad), xy = slotXY(shape), cs = utCards(UT.squad.slots), ch = chCalc(shape, cs), mineF = Object.keys(UT.st.forms || {}).filter(k => !F[k]);
  const lines = ch.links.map(([i, j, q]) => `<line x1="${xy[i][0]}" y1="${xy[i][1]}" x2="${xy[j][0]}" y2="${xy[j][1]}" class="lk q${q}"/>`).join("");
  const pitch = shape.map((pos, i) => { const c = cs[i]; const f = chPos(c, pos);
    return `<button type="button" class="ut-slot${UT.slot === i ? " sel" : ""}" data-slot="${i}" style="left:${xy[i][0]}%;top:${xy[i][1]}%">${c ? utCard(c, {w: 84}) + `<span class="ut-chem c${ch.per[i] >= 7 ? "hi" : ch.per[i] >= 4 ? "mid" : "lo"}" title="Chemistry ${ch.per[i]}/10${f === 0 ? " · out of position" : ""}">${ch.per[i]}</span>${f === 0 ? `<span class="ut-oop">${pos}</span>` : ""}` : `<span class="ut-empty">+<small>${pos}</small></span>`}</button>`; }).join("");
  let picker = "";
  if (UT.slot != null) {
    const pos = shape[UT.slot], used = new Set(UT.squad.slots.filter(Boolean).map(id => id.split("|")[0]));
    const mine = Object.keys(UT.st.col || {}).map(utC).filter(Boolean).filter(c => !used.has(c[1]) || UT.squad.slots[UT.slot] === c[0]);
    const nat = mine.filter(c => chPos(c, pos) === 2).sort((a, b) => b[3] - a[3]), alt = mine.filter(c => chPos(c, pos) === 1).sort((a, b) => b[3] - a[3]);
    const other = mine.filter(c => !chPos(c, pos)).sort((a, b) => b[3] - a[3]).slice(0, 18);
    const grid = l => `<div class="ut-grid sm">${l.map(c => utCard(c, {w: 96, attr: `data-put="${esc(c[0])}"`})).join("")}</div>`;
    picker = `<div class="card ut-picker"><h3><span>${pos} · ${esc(POS_NAMES[pos] || "")}</span>${UT.squad.slots[UT.slot] ? `<button class="opt" id="ut-clear">Remove</button>` : ""}</h3>
      ${nat.length ? `<h4>Natural ${pos}</h4>${grid(nat)}` : `<p class="hint">You don't own a natural ${pos} yet.</p>`}
      ${alt.length ? `<h4>Can also play ${pos}</h4>${grid(alt)}` : ""}
      ${other.length ? `<details><summary>Out of position (chemistry capped at 3)</summary>${grid(other)}</details>` : ""}</div>`;
  }
  return `<div class="ut-squad"><div><div class="ut-sqbar"><select id="ut-form">${Object.keys(F).map(f => `<option ${f === UT.squad.form && !UT.squad.custom ? "selected" : ""}>${esc(f)}</option>`).join("")}${mineF.length || UT.squad.custom ? `<optgroup label="Your formations">${[...new Set([...mineF, ...(UT.squad.custom ? [UT.squad.form] : [])])].map(f => `<option ${f === UT.squad.form && UT.squad.custom ? "selected" : ""}>${esc(f)}</option>`).join("")}</optgroup>` : ""}<option value="__new">＋ New custom formation…</option></select>
      <span class="ut-meter"><small>Rating</small><b>${ch.rating || "–"}</b></span><span class="ut-meter chem"><small>Chemistry</small><b>${ch.total}<i>/100</i></b><span class="bar"><i style="width:${ch.total}%"></i></span></span>
      <button class="btn" id="ut-save">Save squad</button><span class="status" id="ut-sst"></span></div>
    <div class="ut-autos"><small>Best squad</small>${UT_AUTO.map(([k, l, d]) => `<button class="opt${UT.autoMode === k ? " on" : ""}" data-auto="${k}" title="${esc(d)}">${l}</button>`).join("")}${UT.autoNote ? `<span class="ut-autonote">${UT.autoNote}</span>` : ""}</div>
    <div class="fpitch ut-pitch"><i class="box top"></i><i class="box bot"></i><i class="six top"></i><i class="six bot"></i><svg class="ut-links" viewBox="0 0 100 100" preserveAspectRatio="none">${lines}</svg>${pitch}</div>

    <p class="hint">Like FUT: the lines are chemistry links. <b class="lk-g">Green</b> means same club, or same league and nation. <b class="lk-y">Yellow</b> means same league or same nation. <b class="lk-r">Red</b> means no link. Each player's chemistry (0 to 10) comes from his links plus playing in his own position. Out of position caps him at 3. Chemistry lifts your players in squad battles.</p></div>${picker || `<div class="ut-side"><div id="ut-fm">${fmPanel({shape, roles: UT.squad.roles, inst: UT.squad.inst, editing: UT.squad.editing, fname: UT.squad.fname}, shape.map((_, i) => { const c = cs[i]; return c ? c[2] : ""; }))}</div></div>`}</div>`;
}
function utObj() {
  const w = UT.st.week || {list: [], prog: {}, done: []}, dy = UT.st.day || {list: [], prog: {}, done: []}, ms = UT.st.ms || {list: [], life: {}, done: []}, rec = UT.st.rec || {W: 0, D: 0, L: 0};
  const rw = r => [r.coins ? `<span class="coin"></span> ${coins(r.coins)}` : "", r.pack ? `📦 ${esc(utPackName(r.pack))}` : ""].filter(Boolean).join(" + ");
  const ob = (o, prog, done, allDone) => { const v = Math.min(o.need, o.key === "all" ? dy.done.filter(x => x !== "all").length : prog[o.key] || 0), d = done.includes(o.id);
    return `<div class="ut-ob${d ? " done" : ""}"><div><b>${d ? "✅ " : ""}${esc(o.text)}</b><small>${rw(o.rw)}</small></div><div class="bar"><i style="width:${v / o.need * 100}%"></i></div><span class="ut-obn">${v}/${o.need}</span></div>`; };
  const left = (() => { const t = new Date(), m = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate() + 1)); const h = (m - t) / 3600e3; return `${Math.floor(h)}h ${Math.floor(h % 1 * 60)}m`; })();
  const msOpen = ms.list.filter(o => !ms.done.includes(o.id)), msDone = ms.list.filter(o => ms.done.includes(o.id));
  return `<div class="grid g2"><div class="card"><h3><span>Today</span><span class="mono">new in ${left}</span></h3>${dy.list.map(o => ob(o, dy.prog, dy.done)).join("")}</div>
    <div class="card"><h3><span>This week</span><span class="mono">${esc(w.k || "")}</span></h3>${w.list.map(o => ob(o, w.prog, w.done)).join("")}<p class="hint">New weekly objectives every Monday.</p></div></div>
    <div class="card"><h3><span>Milestones</span><span class="mono">${msDone.length} of ${ms.list.length}</span></h3><p class="hint">Once ever. They count everything you've done since your club started.</p>
      <div class="ut-msgrid">${msOpen.map(o => ob(o, ms.life, ms.done)).join("")}${msDone.map(o => ob(o, ms.life, ms.done)).join("")}</div></div>
    <div class="card"><h3>Every way to earn</h3><ul class="ut-earn">
      <li><b>Squad battles</b>: no limit. A win pays 1,000 plus 70 for every rating point the opponent has over 60, +100 per goal and +300 for a clean sheet. <b>Upsets pay big</b>: beat a team rated higher than yours and you get a bonus that grows fast with the gap (5 higher: +6,750 · 10 higher: +21,000 · 15 higher: +42,750). Draws with a much stronger team pay part of it.</li>
      <li><b>Ladder</b>: a one-off bonus the first time you beat each step, up to 60,000 for Ultimate.</li>
      <li><b>Mini-games</b>: up to 2,250 for a perfect shootout, 2,000 for 5 of 5 in Guess the player, and more the longer your Higher or lower streak.</li>
      <li><b>Daily pack</b>: 3,000 coins every 20 hours, plus up to 4,500 more for a login streak.</li>
      <li><b>Daily, weekly and milestone objectives</b> above.</li>
      <li><b>Your OCs in the RP</b>: coins when your OC plays, scores, assists or keeps a clean sheet, in sims and /match games. Team of the Week +2,000, Team of the Season +5,000.</li>
      <li><b>Quick selling</b> cards you don't need.</li></ul>
      <p class="hint">Battle record: ${rec.W}W ${rec.D}D ${rec.L}L · ${UT.st.opened || 0} packs opened</p></div>`;
}
function utBrPanel() {
  const b = UT.st.br; if (!b) return "";
  const T = b.tiers, cur = T[b.tier], nx = T[b.tier + 1], w = UT.st.winsToday || 0;
  const pct = nx ? (b.pts - cur.at) / (nx.at - cur.at) * 100 : 100;
  const rw = r => r ? [r.pack ? esc(utPackName(r.pack)) : "", r.coins ? coins(r.coins) + " coins" : ""].filter(Boolean).join(" + ") : "";
  return `<div class="card mode-card mode-sb"><div class="mode-h"><div><small>Squad Battles</small><h3>Battle Rank: ${esc(cur.name)}</h3><p>${coins(b.pts)} points this week from ${b.g} game${b.g === 1 ? "" : "s"}${nx ? ` · ${coins(nx.at - b.pts)} to ${esc(nx.name)} (${rw(nx.rw)})` : " · top rank reached"}</p></div>
      <div class="mode-x2${w >= 5 ? " used" : ""}"><b>${Math.min(w, 5)}/5</b><small>double-XP wins today</small></div></div>
    <div class="br-track">${T.slice(1).map((t, i) => `<div class="br-step${b.tier >= i + 1 ? " got" : ""}"><b>${esc(t.name)}</b><small>${coins(t.at)} pts</small><em>${rw(t.rw)}</em></div>`).join("")}</div>
    <div class="utx-bar br-bar"><i style="width:${Math.max(0, Math.min(100, pct))}%"></i></div>
    <p class="hint">Every game scores points: a win 30+ (more against stronger teams, upsets and big wins), a draw 12, a loss 4. Each rank pays its reward the moment you reach it. Ranks reset every Monday. Your first 5 wins each day earn double XP.</p></div>`;
}
function utBattles() {
  if (!UT.opps) return `<div class="card" id="ut-opps"><p class="hint">Finding opponents…</p></div>`;
  const sq = UT.st.squad && UT.st.squad.slots.filter(Boolean).length === 11, O = UT.opps;
  try { const shp = utShape(UT.st.squad); UT.squadRating = sq && shp ? chCalc(shp, utCards(UT.st.squad.slots)).rating : 0; } catch (e) { UT.squadRating = 0; }
  // an older Worker doesn't send ladderWon: then nothing is locked here (the Worker decides)
  const won = UT.st.ladderWon || [], lockedStep = o => Array.isArray(UT.st.ladderWon) && o.kind === "ladder" && +o.id.slice(7) > 0 && !won.includes(+o.id.slice(7));
  const row = o => lockedStep(o) ? `<div class="ut-opp locked"><div><b>🔒 ${esc(o.name)}</b><small>Beat ${esc((O.ladder[+o.id.slice(7) - 1] || {}).name || "the step before")} to unlock</small></div><span class="ut-meter"><small>Rating</small><b>${o.rating}</b></span><button class="btn" disabled>Locked</button></div>` : `<div class="ut-opp"><div><b>${o.kind === "ladder" && won.includes(+o.id.slice(7) + 1) ? "✅ " : ""}${esc(o.name)}</b><small>${esc(o.note || (o.kind === "club" ? "SSA club, their real XI" : "Another manager's squad"))}</small></div><span class="ut-meter"><small>Rating</small><b>${o.rating}</b>${gapPay(o.rating) ? `<span class="ut-upset" title="Upset bonus if you win">🔥 +${coins(gapPay(o.rating))}</span>` : ""}</span><button class="btn" data-battle="${esc(o.id)}" ${sq ? "" : "disabled"}>Play</button></div>`;
  const groups = [["ladder", "Ladder", "Eight steps from Sunday League to Ultimate", O.ladder], ["clubs", "SSA clubs", "Each club's real XI. Manager-run clubs in good form in the RP play above their rating", (O.clubs || []).map(o => ({...o, note: o.note || "SSA club, their real XI", name: o.formMod ? `🔥 ${o.name}` : o.name}))],
    ["nations", "National teams", "The best XI from each country", O.nations], ["leagues", "League all-stars", "The best of each league", O.leagues],
    ["promos", "Promo XIs", "Teams made only of one card type", O.promos], ["elite", "Elite", "Superteams rated 92 to 99, and the G.O.A.T Squad at 100+", O.elite], ["users", "Managers", "Other people's saved squads", (O.users || []).map(o => ({...o, note: "Another manager's squad"}))]].filter(g => g[3]);
  if (!groups.some(g => g[0] === UT.oppTab)) UT.oppTab = "ladder";
  const cur = groups.find(g => g[0] === UT.oppTab) || groups[0];
  const gapPay = r => { const g = (r || 0) - (UT.squadRating || 99); return g > 0 ? Math.round(g * g * 150 + g * 600) : 0; };
  return `${sq ? "" : `<div class="card ut-welcome">Save a full squad of 11 in the Squad tab to play battles.</div>`}
    ${utBrPanel()}
    <p class="hint">No limit, no entry fee. A win pays 1,000 plus more the stronger the opponent, +100 per goal, +300 for a clean sheet, and a big bonus for beating a team rated higher than you. Your squad: <b>${UT.squadRating || "?"}</b> rated.</p>
    <div class="chips ut-pcats">${groups.map(([k, l, , list]) => `<button class="opt${k === cur[0] ? " on" : ""}" data-opptab="${k}">${l} <small>${(list || []).length}</small></button>`).join("")}</div>
    <div class="card"><h3>${cur[1]}</h3><p class="hint">${cur[2]}</p><div class="ut-opps">${(cur[3] || []).map(row).join("") || `<p class="hint">Nobody here yet.</p>`}</div></div>`;
}
function utMatch(r) {
  const m = r.match, M = $("#ut-modal"); M.hidden = false;
  // players on a horizontal pitch: home attacks to the right, away to the left
  const place = (t, home) => { const xy = slotXY(t.players.map(p => p.pos)); const ds = t.players.map((p, i) => (100 - xy[i][1]) / 100);
    const of = ds.filter((d, i) => t.players[i].pos !== "GK"), lo = Math.min(...of), hi = Math.max(...of);
    return t.players.map((p, i) => ({p, home, d: hi > lo ? (ds[i] - lo) / (hi - lo) : .5, lat: 8 + xy[i][0] * .84, bx: home ? 4 + ds[i] * 42 : 96 - ds[i] * 42, by: 8 + xy[i][0] * .84})); };
  const H = place(m.home, true), A = place(m.away, false), all = [...H, ...A];
  const [KH, KA] = r.site ? matchKits(m.home.name, m.away.name) : [{...kitsOf(m.home.name).home, ...(UT.st && UT.st.club ? {c1: UT.st.club.c1 || "#d8b45a", c2: UT.st.club.c2 || "#11141b", num: UT.st.club.c2 || "#11141b", c3: UT.st.club.c2 || "#11141b"} : {})}, kitsOf(m.away.name).away];
  const abbr = n => { const k = CLUB_ABBR[norm(n)] || CLUB_ABBR[norm(String(n || "").replace(/\s*\(.*\)$/, ""))]; if (k) return k;
    const w = String(n || "").replace(/^(FC|AC|AS|SS|RC|1\.|SC|CF)\s+/i, "").split(/\s+/).filter(Boolean); return (w.length > 1 && w[0].length <= 3 && /^[A-Z]+$/.test(w[0]) ? w[0] : w.length > 1 ? (w[0].slice(0, 2) + w[1][0]) : (w[0] || "???").slice(0, 3)).toUpperCase(); };
  const numOf = (d, k) => { const q = D.players && D.players.find(x => x.name === d.p.name); const nt = q && q.nt && Object.keys(D.nations || {}).some(n => norm(n) === norm(d.home ? m.home.name : m.away.name)); return (q && (nt ? q.nt.number : q.num)) || ""; };
  all.forEach((d, i) => { d.no = numOf(d) || ""; });
  const dot = (d, i) => `<span class="um-p ${d.home ? "h" : "a"}${d.p.pos === "GK" ? " gk" : ""}" id="ump${i}" style="left:${d.bx}%;top:${d.by}%" title="${esc(d.p.name)}"><i style="${d.p.pos === "GK" ? `background:${d.home ? "#f2c230" : "#25c4a0"};color:#111;border-color:#111` : kitDot(d.home ? KH : KA)}">${esc(String(d.no || d.p.pos))}</i><b>${esc(d.p.name.replace(/ \(.*\)$/, "").split(/\s+/).slice(-1)[0])}</b></span>`;
  const banner = (kind, title, sub, s) => { const b = $("#um-ban"); if (!b) return; const k = s === 0 ? KH : KA;
    b.innerHTML = `<div class="ub ub-${kind}" style="--k1:${k.c1};--k2:${k.num}"><span class="ub-tag">${kind === "goal" ? "GOAL" : kind === "red" ? "RED CARD" : kind === "yellow" ? "YELLOW CARD" : esc(kind)}</span><span class="ub-team">${esc(abbr(s === 0 ? m.home.name : m.away.name))}</span><span class="ub-txt"><b>${esc(title)}</b>${sub ? `<small>${esc(sub)}</small>` : ""}</span></div>`;
    b.classList.remove("show"); void b.offsetWidth; b.classList.add("show"); };
  const pitchSvg = `<svg class="um-lines" viewBox="0 0 100 60" preserveAspectRatio="none"><rect x="1" y="1" width="98" height="58" /><line x1="50" y1="1" x2="50" y2="59"/><circle cx="50" cy="30" r="8"/><rect x="1" y="16" width="15" height="28"/><rect x="84" y="16" width="15" height="28"/><rect x="1" y="24" width="5" height="12"/><rect x="94" y="24" width="5" height="12"/><circle cx="50" cy="30" r=".6" class="f"/></svg>`;
  M.innerHTML = `<div class="ut-match fifa"><div class="um-head"><div class="um-bug"><span class="ug-clock" id="um-min">0:00</span><span class="ug-t" style="--k:${KH.c1};--kn:${KH.num}"><i></i>${esc(abbr(m.home.name))}</span><span class="ug-sc" id="um-sc">0 - 0</span><span class="ug-t a" style="--k:${KA.c1};--kn:${KA.num}">${esc(abbr(m.away.name))}<i></i></span></div>
      <div class="um-meta"><b>${esc(m.home.name)}</b> v <b>${esc(m.away.name)}</b>${r.comp ? ` <span>· ${esc(r.comp)}</span>` : ""}</div>
      <span class="um-speed"><button data-sp="1" class="on">1×</button><button data-sp="3">3×</button><button data-sp="99">Skip ⏭</button></span></div>
    <div class="um-clock"><div class="bar"><i id="um-bar" style="width:0"></i><span class="um-ht"></span></div></div>
    <div class="um-pitch2" id="um-pitch">${pitchSvg}${all.map(dot).join("")}<span class="um-ball" id="um-ball"></span><div class="um-goal" id="um-goal">GOAL!</div><div class="um-ban" id="um-ban"></div>
      <div class="um-poss"><span style="--k:${KH.c1}" id="um-ph">50%</span><em>Possession</em><span style="--k:${KA.c1}" id="um-pa">50%</span></div></div>
    <div class="um-feed" id="um-feed"><p class="ev-info"><span>0'</span> Kick-off. ${esc(m.home.name)} get us under way.</p></div><div id="um-end"></div></div>`;
  let pi = 0, min = 0, sp = 1, sc = [0, 0], i = 0, poss = Math.random() < .5 ? 0 : 1, carrier = null;
  M.querySelectorAll("[data-sp]").forEach(b => b.onclick = () => { sp = +b.dataset.sp; M.querySelectorAll("[data-sp]").forEach(x => x.classList.toggle("on", x === b)); });
  const ball = $("#um-ball"), feed = $("#um-feed"), side = s => s === 0 ? m.home.name : m.away.name;
  const setBall = (x, y) => { ball.style.left = x + "%"; ball.style.top = y + "%"; };
  // ball position (x: 0 = home goal, 100 = away goal); both teams' shapes follow it like a real block
  let bX = 50, bY = 50;
  const layout = () => all.forEach((d, k) => { const el = $("#ump" + k); if (!el) return;
    const mine = (d.home ? 0 : 1) === poss, p = d.home ? bX : 100 - bX; // ball progress in this team's attacking direction
    const back = mine ? Math.max(14, Math.min(62, p - 32)) : Math.max(6, Math.min(50, p - 16)), span = mine ? 40 : 30;
    let x = d.p.pos === "GK" ? 4 + Math.max(0, back - 14) * .35 : back + d.d * span;
    let y = d.p.pos === "GK" ? 50 + (bY - 50) * .15 : d.lat * .8 + bY * .2;
    x += (Math.random() - .5) * 3; y += (Math.random() - .5) * 3;
    d.x = Math.max(2, Math.min(98, d.home ? x : 100 - x)); d.y = Math.max(4, Math.min(96, y));
    el.style.left = d.x + "%"; el.style.top = d.y + "%"; });
  const toPlayer = d => { if (!d) return; layout(); setBall(d.x, d.y); carrier = d; };
  // the player of the side in possession nearest the ball gets it
  const nearest = s => { layout(); let best = null, bd = 1e9; team(s).forEach(d => { if (d.p.pos === "GK") return; const q = (d.x - bX) ** 2 + ((d.y - bY) * .6) ** 2 + Math.random() * 40; if (q < bd) { bd = q; best = d; } }); return best; };
  const advance = () => { const dir = poss === 0 ? 1 : -1, step = (Math.random() * 24 - 8) * dir; bX = Math.max(8, Math.min(92, bX + step)); bY = Math.max(10, Math.min(90, bY + (Math.random() - .5) * 34)); };
  const team = s => s === 0 ? H : A, find = (s, name) => team(s).find(d => d.p.name === name);
  const FLAVOUR = ["keep it patiently at the back", "work it down the left", "switch play to the right", "look for a way through the middle", "win a free kick in midfield", "go long, but it's cleared", "press high and win it back", "string a few passes together"];
  const line = e => e.t === "goal" ? `⚽ <b>GOAL!</b> ${esc(e.who)} scores for ${esc(side(e.s))}${e.ast ? `, set up by ${esc(e.ast)}` : ""}.` : e.t === "save" ? `🧤 ${esc(e.who)} shoots, and ${esc(e.gk)} saves.` : e.t === "miss" ? `🎯 ${esc(e.who)} goes for goal, just wide.` : `🟨 ${esc(e.who)} is booked.`;
  const tick = () => {
    if (!$("#um-min")) return;
    min += 1; $("#um-min").textContent = (Math.min(90, min) < 10 ? "0" : "") + Math.min(90, min) + ":" + String(Math.floor(Math.random() * 60)).padStart(2, "0"); $("#um-bar").style.width = Math.min(100, min / 90 * 100) + "%";
    if (min % 5 === 0 && $("#um-ph")) { const ph = Math.round(m.stats[0].poss + (Math.random() - .5) * 8 * (1 - min / 90)); $("#um-ph").textContent = ph + "%"; $("#um-pa").textContent = (100 - ph) + "%"; }
    if (min === 46 && sp < 99) SFX.whistle(0, .35), SFX.whistle(.45, .5);
    if (min === 46) { feed.insertAdjacentHTML("afterbegin", `<p class="ev-info"><span>HT</span> Half time: ${sc[0]} – ${sc[1]}.</p>`); if (sp < 99) banner("HALF TIME", `${m.home.name} ${sc[0]} - ${sc[1]} ${m.away.name}`, "", 0); }
    if (Math.random() < .3) { const np = Math.random() < (m.stats[0].poss / 100) ? 0 : 1; if (np !== poss) { poss = np; } }
    advance(); const c = nearest(poss); if (c) { bX = c.x; bY = c.y; toPlayer(c); }
    let had = false, pause = 0;
    while (i < m.events.length && m.events[i].min <= min) {
      const e = m.events[i++]; had = true; poss = e.s;
      const shooter = find(e.s, e.who);
      if (e.t === "goal" || e.t === "save" || e.t === "miss") { bX = e.s === 0 ? 80 : 20; bY = 35 + Math.random() * 30; if (shooter) { layout(); shooter.x = bX; shooter.y = bY; const el = $("#ump" + all.indexOf(shooter)); if (el) { el.style.left = bX + "%"; el.style.top = bY + "%"; } }
        setBall(bX, bY); pause = 1; setTimeout(() => setBall(e.s === 0 ? 98 : 2, 44 + Math.random() * 12), 120);
        if (e.t === "goal") { bX = 50; bY = 50; poss = 1 - e.s; } else { poss = 1 - e.s; bX = e.s === 0 ? 88 : 12; } }
      else if (shooter) toPlayer(shooter);
      if (sp < 99) { if (e.t === "goal") SFX.cheer(0, 2.4); else if (e.t === "save" || e.t === "miss") SFX.ooh(); }
      if (sp < 99) { if (e.t === "goal") banner("goal", e.who.replace(/ \(.*\)$/, ""), `${e.min}'${e.ast ? " · Assist: " + e.ast.replace(/ \(.*\)$/, "") : ""}`, e.s); else if (e.t === "card") banner(/red/i.test(e.who) ? "red" : "yellow", e.who, `${e.min}'`, e.s); }
      if (e.t === "goal") { sc[e.s]++; $("#um-sc").textContent = `${sc[0]} - ${sc[1]}`; $("#um-sc").classList.remove("flash"); void $("#um-sc").offsetWidth; $("#um-sc").classList.add("flash");
        const g = $("#um-goal"); g.textContent = `GOAL! ${e.who.split(/\s+/).slice(-1)[0]}`; g.classList.remove("show"); void g.offsetWidth; g.classList.add("show"); }
      if (!r.plays) feed.insertAdjacentHTML("afterbegin", `<p class="ev-${e.t}"><span>${e.min}'</span> ${line(e)}</p>`);
    }
    if (r.plays) { while (pi < r.plays.length && r.plays[pi][0] <= min) { const [pm, pk, pt] = r.plays[pi++]; if (sp < 99 || pk !== "info") feed.insertAdjacentHTML("afterbegin", `<p class="ev-${pk === "goal" ? "goal" : pk === "card" ? "yellow" : "info"}"><span>${pm}'</span> ${esc(pt.replace(/^(\D{0,3})\d{1,3}' /, "$1"))}</p>`); } }
    else if (!had && sp < 99 && Math.random() < .12 && carrier) feed.insertAdjacentHTML("afterbegin", `<p class="ev-info"><span>${min}'</span> ${esc(side(poss))} ${FLAVOUR[Math.floor(Math.random() * FLAVOUR.length)]}.</p>`);
    if (min >= 90) return end();
    setTimeout(tick, sp >= 99 ? 0 : (pause ? 1100 : 300) / sp);
  };
  const end = () => {
    SFX.whistle(0, .25); SFX.whistle(.35, .25); SFX.whistle(.7, .7); if ((r.evoUps || []).length) SFX.arp(1.5);
    const res = r.site ? [esc(r.comp || "Full time"), "draw"] : r.result === "W" ? ["You win", "win"] : r.result === "D" ? ["A draw", "draw"] : ["You lose", "loss"];
    const rows = t => t.players.slice().sort((a, b) => b.r - a.r).map(p => `<li class="${p.name === m.motm ? "is-motm" : ""}"><span class="mono">${esc(p.pos)}</span><b>${esc(p.name)}</b><em class="rt r${p.r >= 8 ? "h" : p.r >= 7 ? "m" : p.r >= 6 ? "n" : "l"}">${p.r.toFixed(1)}</em></li>`).join("");
    const st = (l, a, b) => { const x = +a || 0, y = +b || 0, t = x + y || 1; return `<div class="um-st fs"><b class="${x > y ? "lead" : ""}">${a}</b><div><small>${l}</small><span class="fs-bars"><span><i style="width:${x / t * 100}%;background:${KH.c1}"></i></span><span><i style="width:${y / t * 100}%;background:${KA.c1}"></i></span></span></div><b class="${y > x ? "lead" : ""}">${b}</b></div>`; };
    const FS = m.score || sc, gl = (m.allEv ? m.allEv.filter(e => /goal/.test(e.t)).map(e => ({s: e.side === "away" ? 1 : 0, who: e.who || "", min: e.min || 0, og: e.t === "own_goal", pen: e.t === "pen_goal"})) : m.events.filter(e => e.t === "goal").map(e => ({s: e.s, who: e.who, min: e.min})));
    const scorers = s0 => { const by = {}; gl.filter(g => g.s === s0).forEach(g => (by[g.who.replace(/ \(.*\)$/, "")] ||= []).push(g.min + "'" + (g.pen ? " (P)" : g.og ? " (OG)" : ""))); return Object.entries(by).map(([n, mm]) => `<li>⚽ ${esc(n)} <small>${mm.join(", ")}</small></li>`).join(""); };
    const crestOr = (n, k) => { const c = clubByName[norm(n)]; return c && c.logo ? `<img class="mf-crest" src="${esc(c.logo)}" alt="">` : `<span class="mf-crest">${shirtSvg(k, {size: 58})}</span>`; };
    $("#um-end").innerHTML = `<div class="mf-head ${res[1]}" style="--kh:${KH.c1};--ka:${KA.c1}"><div class="mf-top"><span>FULL TIME</span>${r.comp || !r.site ? `<em>${esc(r.site ? r.comp : res[0])}</em>` : ""}</div>
        <div class="mf-row"><div class="mf-side">${crestOr(m.home.name, KH)}<b>${esc(m.home.name)}</b><ul>${scorers(0)}</ul></div>
          <div class="mf-score"><b>${FS[0]}</b><i>-</i><b>${FS[1]}</b>${r.pens ? `<small>${r.pens[0]} - ${r.pens[1]} on penalties</small>` : ""}</div>
          <div class="mf-side a">${crestOr(m.away.name, KA)}<b>${esc(m.away.name)}</b><ul>${scorers(1)}</ul></div></div>
        ${r.site ? "" : `<div class="mf-pay">${r.paid ? `<span class="coin"></span> +${coins(r.coins)}` : "No coins this time"}</div>`}</div>
      <h4 class="mf-h">Match facts</h4>
      <div class="um-stats2 mf-stats">${st("Possession", m.stats[0].poss, m.stats[1].poss)}${st("Shots", m.stats[0].sh, m.stats[1].sh)}${st("On target", m.stats[0].sot, m.stats[1].sot)}
        ${m.more ? (() => { const H = m.more.home || {}, A = m.more.away || {}, pct = x => x.passes ? Math.round((x.passes_ok || 0) / x.passes * 100) : 0;
          return st("Passes", H.passes || 0, A.passes || 0) + st("Pass accuracy %", pct(H), pct(A)) + st("Tackles won", H.tackles_won || 0, A.tackles_won || 0) + st("Corners", H.corners || 0, A.corners || 0) + st("Fouls", H.fouls || 0, A.fouls || 0) + st("Offsides", H.offsides || 0, A.offsides || 0) + st("Yellow cards", H.yellows || 0, A.yellows || 0) + st("Red cards", H.reds || 0, A.reds || 0); })() : ""}</div>
      ${m.allEv ? `<div class="um-tl"><h4>Timeline</h4>${m.allEv.filter(e => ["goal", "pen_goal", "own_goal", "yellow", "red", "sub"].includes(e.t)).map(e => `<div class="um-tle ${e.side === "away" ? "aw" : "hm"}"><b>${e.min || 0}'</b> ${{goal: "⚽", pen_goal: "⚽ (pen)", own_goal: "⚽ (og)", yellow: "🟨", red: "🟥", sub: "🔁"}[e.t]} ${e.t === "sub" ? `${esc(e.on || "")} <small>for ${esc(e.off || "")}</small>` : esc(e.who || "")}${e.assist ? ` <small>assist ${esc(e.assist)}</small>` : ""}</div>`).join("") || `<p class="hint">Nothing to note.</p>`}</div>` : ""}
      <div class="um-rts"><div><h4>${esc(m.home.name)}</h4><ul>${rows(m.home)}</ul></div><div><h4>${esc(m.away.name)}</h4><ul>${rows(m.away)}</ul></div></div>
      ${m.pst && Object.keys(m.pst).length ? (() => { const tbl = sd => { const L = (m.rt || []).filter(x => x[1] === sd).sort((a, b) => b[2] - a[2]);
          return `<div class="scroll"><table class="tbl um-pst"><thead><tr><th>${esc(sd === "home" ? m.home.name : m.away.name)}</th><th class="n">Rtg</th><th class="n">G</th><th class="n">A</th><th class="n" title="Shots (on target)">Sh</th><th class="n" title="Key passes">KP</th><th class="n" title="Passes completed / attempted">Pass</th><th class="n" title="Tackles won">Tkl</th><th class="n" title="Interceptions">Int</th><th class="n" title="Dribbles won">Drb</th><th class="n" title="Aerials won">Air</th><th class="n" title="Saves">Sv</th></tr></thead><tbody>
            ${L.map(([n, , r, g, a]) => { const x = m.pst[n] || []; return `<tr class="${n === m.motm ? "is-motm" : ""}"><td>${esc(n.replace(/ \(.*\)$/, ""))}</td><td class="n"><b>${(+r).toFixed(1)}</b></td><td class="n">${g || ""}</td><td class="n">${a || ""}</td><td class="n">${x[0] ? `${x[0]} (${x[1]})` : ""}</td><td class="n">${x[2] || ""}</td><td class="n">${x[3] ? `${x[4]}/${x[3]}` : ""}</td><td class="n">${x[5] || ""}</td><td class="n">${x[6] || ""}</td><td class="n">${x[7] || ""}</td><td class="n">${x[10] || ""}</td><td class="n">${x[8] || ""}</td></tr>`; }).join("")}</tbody></table></div>`; };
        return `<details class="um-more" open><summary>Player stats</summary>${tbl("home")}${tbl("away")}</details>`; })() : ""}
      ${m.motm ? (() => { const mp = [...m.home.players.map(p => [p, 0]), ...m.away.players.map(p => [p, 1])].find(([p]) => p.name === m.motm); const k = mp && mp[1] ? KA : KH, q = D.players && D.players.find(x => x.name === m.motm);
        return `<div class="mf-motm" style="--k1:${k.c1};--k2:${k.num}"><div class="mf-motm-l"><small>PLAYER OF THE MATCH</small><b>${esc(m.motm.replace(/ \(.*\)$/, ""))}</b><span>${esc(mp ? (mp[1] ? m.away.name : m.home.name) : "")}${mp ? ` · ${esc(mp[0].pos)}` : ""}</span></div>${mp ? `<em>${mp[0].r.toFixed(1)}</em>` : ""}${q && q.num ? `<span class="mf-motm-s">${shirtSvg(k, {back: true, number: q.num, name: q.shirt || q.name.split(/\s+/).slice(-1)[0], size: 84})}</span>` : ""}</div>`; })() : ""}
      ${r.pens ? `<p class="um-pay"><span>Penalties <b>${r.pens[0]}–${r.pens[1]}</b></span></p>` : ""}${r.round ? `<p class="um-pay"><span>${esc(r.round)}: <b>${r.result === "W" ? (r.champion ? "🏆 Champions!" : "through to the next round") : "knocked out"}</b></span></p>` : ""}
      ${r.pay ? `<p class="um-pay">${[["Result", r.pay.base], ["Goals", r.pay.goals], ["Clean sheet", r.pay.cs], ["🔥 Upset bonus", r.pay.upset], ["🪜 Ladder first win", r.ladderBonus]].filter(x => x[1]).map(([l, v]) => `<span>${l} <b>+${coins(v)}</b></span>`).join("")}</p>` : ""}
      ${r.brPts ? `<p class="um-pay"><span>🎖️ Battle Rank <b>+${r.brPts} pts</b></span>${r.dblXp ? `<span>⚡ Double XP win</span>` : ""}${(r.brUp || []).map(t => `<span>Reached <b>${esc(t)}</b>!</span>`).join("")}</p>` : ""}
      ${r.firstWin ? `<p class="um-pay"><span>🏅 First win bonus <b>+${esc(utPackName(r.firstWin.pack))}</b></span></p>` : ""}${r.featured && r.champion ? `<p class="um-pay"><span>⭐ Featured Cup: prize ×1.5 and +400 XP</span></p>` : ""}
      ${(r.evoUps || []).map(u => `<p class="um-evo">🧬 <b>${esc(u.name)}</b> reached Evolution level ${u.lvl}: now <b>${u.ovr}</b>${u.done ? ". Evolution complete!" : ""}</p>`).join("")}
      <div class="um-btns"><button class="btn" id="um-done">Done</button></div>`;
    $("#um-done").onclick = () => { M.hidden = true; M.innerHTML = ""; if (r.site) { if (r.onDone) r.onDone(); } else utRender(); };
    $("#um-end").scrollIntoView({behavior: "smooth", block: "start"});
  };
  poss = 0; layout(); setBall(50, 50); SFX.whistle(.2, .6);
  setTimeout(tick, 500);
}
// ---- staff card creator: build a card, see it live, send it to the bot (it shows up after the next site update)
const UT_POSLIST = ["GK", "RB", "RWB", "CB", "LB", "LWB", "CDM", "CM", "CAM", "RM", "LM", "RW", "LW", "CF", "ST"];
function utMakeCard() {
  const f = UT.mk, p = D.players.find(x => x.name.toLowerCase() === (f.player || "").toLowerCase());
  if (!p) return null;
  const club = clubByName[norm(p.club)] || {}, ver = f.ver === "new" ? "c_preview" : f.ver;
  const q = f.ver === "fusion" && D.players.find(x => x.name.toLowerCase() === (f.partner || "").toLowerCase() && x.id !== p.id);
  if (f.ver === "fusion" && !q) return null;
  const c = [p.id + "|" + ver, p.id, q ? `${p.name.split(" ").pop()} + ${q.name.split(" ").pop()}` : p.name, Math.max(40, Math.min(UT_LB.has(f.ver) ? 150 : 105, +f.ovr || p.ovr)), f.pos || p.pos, p.club || "Free Agent", (p.nation || "").split(/\s*[\/,&]\s*/)[0], club.league || "", ver, "special", 1, f.pos ? [] : (p.alt || []), 1];
  if (q) c.fusion = {b: q.id, name: f.fname || "Fusion", pos2: q.pos, club2: q.club, nat2: (q.nation || "").split(/\s*[\/,&]\s*/)[0], lg2: (clubByName[norm(q.club)] || {}).league || ""};
  return c;
}
function M_ut_make_bind(rd) {
  const redraw = () => { rd(); UT.mkOpen = !!($(".mk-deep") && $(".mk-deep").open); const y = scrollY; utRender(); scrollTo(0, y); };
  const f = UT.mk, free = !!UT.st.freeCards;
  UT_STAT_KEYS.forEach(([k]) => { const el = $("#mkx-" + k); if (!el) return; el.oninput = () => { el.nextElementSibling.textContent = (+el.value > 0 ? "+" : "") + el.value; }; el.onchange = () => {
    const nx = {...f.x, [k]: +el.value}; if (!free && Object.values(nx).reduce((t, v) => t + Math.max(0, v), 0) > 15) { alertBox("Bought cards can add 15 stat points at most in total."); el.value = f.x[k] || 0; return; } f.x = nx; redraw(); }; });
  document.querySelectorAll("[data-mkalt]").forEach(b => b.onchange = () => { const a = b.dataset.mkalt; f.alts = b.checked ? [...new Set([...f.alts, a])] : f.alts.filter(x => x !== a); redraw(); });
  document.querySelectorAll("[data-mkps]").forEach(b => b.onclick = () => { const a = b.dataset.mkps, mx = 999; f.ps = f.ps.includes(a) ? f.ps.filter(x => x !== a) : f.ps.length < mx ? [...f.ps, a] : f.ps; if (f.ps.length >= mx && !f.ps.includes(a)) alertBox(`Up to ${mx} PlayStyles+.`); redraw(); });
  ["mk-live", "mk-pat", "mk-wp", "mk-wbg"].forEach(id => { const el = $("#" + id); if (el) el.onchange = () => { f[id.slice(3)] = el.value; redraw(); }; });
  if ($("#mk-lbl")) $("#mk-lbl").onchange = e => { f.lbl = e.target.value; redraw(); };
  if ($("#mk-walk")) $("#mk-walk").onclick = () => { const c = utMakeCard(); if (!c) return; $("#ut-modal").hidden = false; utWalkout(c, () => { $("#ut-modal").hidden = true; $("#ut-modal").innerHTML = ""; }); };
  ["mk-ver", "mk-pos", "mk-rarity", "mk-packable", "mk-give"].forEach(id => { const el = $("#" + id); if (el) el.onchange = redraw; });
  ["mk-ovr", "mk-c1", "mk-c2", "mk-tx"].forEach(id => { const el = $("#" + id); if (el) el.onchange = redraw; });
  ["mk-player", "mk-type_name", "mk-desc", "mk-partner", "mk-fname"].forEach(id => { const el = $("#" + id); if (el) el.onchange = redraw; });
  $("#mk-save").onclick = async () => { rd(); const f = UT.mk, st = $("#mk-st");
    if (!UT.st.freeCards && !confirm(`Buy a ${f.ovr} ${f.type_name || "custom"} card of ${f.player} for ${coins(UT.st.cardPrice || 500000)} coins?`)) return; $("#mk-save").disabled = true; st.textContent = "Sending…";
    try { await api("/edit", {method: "POST", body: JSON.stringify({kind: "utcard", id: "new", label: `Card: ${f.player}`, changes: {...f, ovr: +f.ovr, x: Object.fromEntries(Object.entries(f.x).filter(([, v]) => +v))}})});
      st.textContent = UT.st.freeCards ? "Sent. The bot makes it within a minute, then it shows up after the site updates." : "Paid. The bot makes it within a minute and puts it in your club; it shows up after the site updates."; utLoad(true).then(() => { const c = $(".ut-coins b, #ut-coins"); }); }
    catch (e) { st.textContent = e.message; $("#mk-save").disabled = false; } };
  document.querySelectorAll("[data-mkdel]").forEach(b => b.onclick = async () => { if (!confirm("Remove this card? People who own it keep their copy.")) return;
    try { await api("/edit", {method: "POST", body: JSON.stringify({kind: "utcard", id: b.dataset.mkdel, label: "Remove card", changes: {_remove: b.dataset.mkdel}})}); b.textContent = "Removing…"; b.disabled = true; } catch (e) { alertBox(e.message); } });
}
function utMake() {
  UT.mk ||= {player: "", ver: "new", ovr: 90, pos: "", type_name: "", desc: "", c1: "#ff3d7f", c2: "#1b1464", tx: "#ffffff", rarity: "rare", packable: true, give: false};
  UT.mk.alts ||= []; UT.mk.x ||= {}; UT.mk.ps ||= []; UT.mk.lbl ??= ""; UT.mk.live ??= ""; UT.mk.pat ||= "stripes"; UT.mk.wp ||= "stars"; UT.mk.wbg ||= "aurora";
  const free = !!UT.st.freeCards, price = UT.st.cardPrice || 500000;
  if (!free) { UT.mk.ver = "new"; UT.mk.packable = false; UT.mk.give = false; }
  const f = UT.mk, vers = free ? Object.entries(UT.pool.versions).filter(([k]) => k !== "base" && k !== "goat" && k !== "c_preview") : [];
  const pl = D.players.find(x => x.name.toLowerCase() === (f.player || "").toLowerCase()), cap = free ? (UT_LB.has(f.ver) ? 150 : 105) : pl ? Math.min(99, pl.ovr + 6) : 99;
  if (pl && +f.ovr > cap) f.ovr = cap;
  UT.pool.versions.c_preview = [f.type_name || "New type", f.desc, f.c1, f.c2, f.tx, .45, f.pat, f.wp, f.wbg];
  const c = utMakeCard(), custom = UT.pool.cards.filter(x => (UT.pool.custom || []).includes(x[0]));
  const xsum = Object.values(f.x).reduce((t, v) => t + Math.max(0, +v || 0), 0), lbv = UT_LB.has(f.ver), xmax = free ? (lbv ? 80 : 20) : 8;
  if (c) { c[0] += "__mk"; if (f.alts.length) c[11] = f.alts.filter(a => a !== c[4]); UT.pool.extra[c[0]] = {x: Object.fromEntries(Object.entries(f.x).filter(([, v]) => +v).map(([k, v]) => [k, +v])), ps: f.ps.filter(Boolean), l: f.lbl}; }
  const PS_ALL = ["Finesse Shot+", "Power Shot+", "Chip Shot+", "Trivela+", "Acrobatic+", "Rapid+", "Quick Step+", "Technical+", "Trickster+", "Flair+", "First Touch+", "Press Proven+",
    "Incisive Pass+", "Pinged Pass+", "Long Ball Pass+", "Tiki Taka+", "Whipped Pass+", "Dead Ball+", "Intercept+", "Anticipate+", "Block+", "Bruiser+", "Jockey+", "Aerial+", "Relentless+", "Leadership+",
    "Footwork+", "Far Reach+", "Rush Out+", "Cross Claimer+", "Deflector+", "Gold: Floor General", "Gold: Clinical Finisher", "Hall of Fame: Anchor", "Hall of Fame: Limitless Range"];
  return `<div class="ut-make"><div class="card ut-make-form">
    <h3>Make a card</h3>
    ${free ? `<p class="hint">Free for you.</p>` : `<p class="ut-make-price"><span class="coin"></span> <b>${coins(price)}</b> coins per card. The card is yours: it goes straight into your club and never into packs. It gets its own new card type, and can be rated up to 6 above the player (99 at most).</p>`}
    <label>Player<input list="ut-mk-pl" id="mk-player" value="${esc(f.player)}" placeholder="Start typing a name"></label>
    <datalist id="ut-mk-pl">${D.players.filter(p => free || !p.retired).map(p => `<option value="${esc(p.name)}">`).join("")}</datalist>
    ${free ? "" : "<!--"}<label>Card type<select id="mk-ver"><option value="new"${f.ver === "new" ? " selected" : ""}>✨ New card type…</option>${vers.map(([k, v]) => `<option value="${k}"${f.ver === k ? " selected" : ""}>${esc(v[0])}</option>`).join("")}</select></label>${free ? "" : "-->"}
    ${f.ver === "new" ? `<div class="ut-make-new">
      <label>Type name<input id="mk-type_name" maxlength="30" value="${esc(f.type_name)}" placeholder="e.g. Fan Favourite"></label>
      <label>Description<input id="mk-desc" maxlength="140" value="${esc(f.desc)}" placeholder="How it's earned"></label>
      <div class="ut-make-cols"><label>Colour 1<input type="color" id="mk-c1" value="${esc(f.c1)}"></label><label>Colour 2<input type="color" id="mk-c2" value="${esc(f.c2)}"></label><label>Text<input type="color" id="mk-tx" value="${esc(f.tx)}"></label></div>
      <label>Rarity in packs<select id="mk-rarity">${["common", "uncommon", "rare", "very rare", "epic", "legendary", "mythic"].map(r => `<option${f.rarity === r ? " selected" : ""}>${r}</option>`).join("")}</select></label></div>` : ""}
    ${f.ver === "fusion" ? `<div class="ut-make-new"><label>Second player<input list="ut-mk-pl" id="mk-partner" value="${esc(f.partner || "")}" placeholder="Who he fuses with"></label>
      <label>Fusion name<input id="mk-fname" maxlength="30" value="${esc(f.fname || "")}" placeholder="e.g. Wall and Wrecker"></label></div>` : ""}
    <div class="ut-make-cols"><label>OVR${free ? "" : ` (max ${cap})`}<input type="number" id="mk-ovr" min="40" max="${cap}" value="${esc(f.ovr)}"></label>
      <label>Position<select id="mk-pos"><option value="">His own</option>${UT_POSLIST.map(x => `<option${f.pos === x ? " selected" : ""}>${x}</option>`).join("")}</select></label></div>
    <details class="mk-deep" ${UT.mkOpen ? "open" : ""}><summary>Stats, positions, PlayStyles+ and special rules</summary>
      <h4>Stat changes <small>on top of the rating boost · ${free ? (lbv ? "up to +80 each: Limit Breaker stats go past 99" : "up to +20 each, 99 at most. Pick the Limit Breaker type to break 99") : `up to +8 each, ${xsum}/15 points used`}</small></h4>
      <div class="mk-stats">${UT_STAT_KEYS.map(([k, l]) => `<label class="mk-stat"><span>${l}</span><input type="range" min="${free && lbv ? -60 : -15}" max="${xmax}" step="1" id="mkx-${k}" value="${+f.x[k] || 0}"><output>${(+f.x[k] || 0) > 0 ? "+" : ""}${+f.x[k] || 0}</output></label>`).join("")}</div>
      <h4>Extra positions <small>as many as you like, on top of his main one</small></h4>
      <div class="mk-pos">${UT_POSLIST.map(x => `<label class="chk sm"><input type="checkbox" data-mkalt="${x}"${f.alts.includes(x) ? " checked" : ""}> ${x}</label>`).join("")}</div>
      <h4>PlayStyles+ / badges <small>as many as you like</small></h4>
      <div class="mk-ps">${PS_ALL.map(x => `<button type="button" class="opt sm${f.ps.includes(x) ? " on" : ""}" data-mkps="${esc(x)}">${esc(x)}</button>`).join("")}</div>
      <h4>Special rule</h4>
      <select id="mk-live"><option value="">None: a fixed card</option><option value="club"${f.live === "club" ? " selected" : ""}>Live: upgrades with his club's league position (like Ones to Watch)</option>
        <option value="form"${f.live === "form" ? " selected" : ""}>Live: upgrades with his form (like Headliners)</option><option value="season"${f.live === "season" ? " selected" : ""}>Live: upgrades with his goals, assists and rating (like Fantasy FC)</option></select>
      <label>Card label <small>(shown in the card details)</small><input id="mk-lbl" maxlength="40" value="${esc(f.lbl)}" placeholder="e.g. Scored the derby winner"></label>
      ${f.ver === "new" ? `<h4>Design</h4><div class="ut-make-cols"><label>Pattern<select id="mk-pat">${["stripes", "dots", "waves", "holo", "carbon", "plain"].map(x => `<option${f.pat === x ? " selected" : ""}>${x}</option>`).join("")}</select></label>
        <label>Walkout particles<select id="mk-wp">${["sparks", "stars", "fire", "confetti", "digits", "gems", "snow", "bubbles"].map(x => `<option${f.wp === x ? " selected" : ""}>${x}</option>`).join("")}</select></label>
        <label>Walkout background<select id="mk-wbg">${["rays", "aurora", "glitch", "scan", "holo", "lightning", "sepia", "news", "shock", "pulse"].map(x => `<option${f.wbg === x ? " selected" : ""}>${x}</option>`).join("")}</select></label></div>
        <p><button type="button" class="opt sm" id="mk-walk"${c ? "" : " disabled"}>▶ Preview the walkout</button></p>` : ""}
    </details>
    ${free ? `<label class="chk"><input type="checkbox" id="mk-packable"${f.packable ? " checked" : ""}> Can be pulled from packs</label>
    <label class="chk"><input type="checkbox" id="mk-give"${f.give ? " checked" : ""}> Give one copy to the OC's owner</label>` : ""}
    <p><button class="btn" id="mk-save"${c && (free || UT.st.coins >= price) ? "" : " disabled"}>${free ? "Make card" : `Buy card · ${coins(price)}`}</button> <span class="hint" id="mk-st">${!free && UT.st.coins < price ? `You have ${coins(UT.st.coins)} coins.` : ""}</span></p>
    <p class="hint">Same player + same type replaces the old card. New cards show up after the next site update, about a minute or two. ${free ? "You can also use <b>/ssa ut-card</b> in Discord." : ""}</p>
  </div>
  <div class="ut-make-prev">${c ? utCard(c, {w: 240}) + `<p><button type="button" class="opt sm" data-view="${esc(c[0])}">ⓘ See every stat</button></p>` : `<div class="empty">${UT.mk.ver === "fusion" ? "Pick both players to see the Fusion card." : "Pick a player to see the card."}</div>`}</div></div>
  <h2 class="sec">Hand-made cards</h2>
  ${custom.length ? `<div class="ut-grid">${custom.map(x => `<div class="ut-cell">${utCard(x, {w: 130})}<small>${esc((UT.pool.versions[x[8]] || [x[8]])[0])}${x[12] === 0 ? " · not in packs" : ""} ${free ? `<button class="opt sm" data-mkdel="${esc(x[0])}">Remove</button>` : ""}</small></div>`).join("")}</div>` : `<p class="hint">No hand-made cards with their own type yet.</p>`}`;
}
function utEvo() {
  const T = UT.st.tracks || {}, E = UT.st.evo || {}, active = Object.entries(E).filter(([, e]) => !e.done), done = Object.entries(E).filter(([, e]) => e.done);
  const chainN = id => { const e = E[id]; return !e ? 0 : (e.hist || [{t: e.t}]).length; }, hasDone = (id, k) => { const e = E[id]; return e && (e.hist || [{t: e.t}]).some(h => h.t === k); };
  const ok = (tr, c) => { const r = tr.req || {}, e = c && E[c[0]], n = c ? chainN(c[0]) : 0; return c && c[8] !== "goat" && (!e || (e.done && n < 5 && !hasDone(c[0], UT.evoTrack))) && (!r.chain || n >= r.chain) && (!r.special || c[9] === "special") && (!r.base || c[8] === "base") && (!r.ver || r.ver.includes(c[8])) && (!r.min || c[3] >= r.min) && (!r.max || c[3] <= r.max) && (!r.pos || r.pos.includes(c[4])); };
  const row = ([id, e]) => { const c = utC(id), tr = T[e.t] || {}; if (!c) return "";
    const chain = (e.hist || []).filter(h => !(h.t === e.t && e.done)).map(h => (T[h.t] || {}).name || h.t);
    return `<div class="card ut-evo-row">${utCard(c, {w: 96})}<div><b>${esc(c[2])}</b><p>${esc(tr.name || e.t)} · level ${e.lvl} of ${tr.levels} · +${e.boost} in total</p>
      ${chain.length ? `<p class="ut-evo-chain">⛓ After ${chain.map(esc).join(" → ")}</p>` : ""}
      ${e.done ? `<p class="ut-evo-done">Complete. He keeps the upgrade for good.</p>` : `<div class="ut-evo-bar"><i style="width:${Math.min(100, e.p / tr.need * 100)}%"></i></div><small>${e.p} of ${tr.need} points to level ${e.lvl + 1}</small>`}</div></div>`; };
  const tr = UT.evoTrack && T[UT.evoTrack];
  const elig = tr ? Object.keys(UT.st.col || {}).map(id => utC(id)).filter(c => ok(tr, c)).sort((a, b) => b[3] - a[3]) : [];
  return `<p class="hint">Put a card on an Evolution, then play squad battles or tournament games with him in your saved squad. He earns 1 point per game, +1 for a win and +1 for each goal or assist. Every level adds rating for good. You can run 3 at once.
    <b>Chain them:</b> once a card finishes an Evolution, put him straight on another one and the upgrades stack, up to 5 per card. The Chain tracks are only for cards that already finished some.</p>
    ${active.length ? `<h2 class="sec">Running</h2><div class="ut-evo-list">${active.map(row).join("")}</div>` : ""}
    <h2 class="sec">Start an Evolution</h2>
    <div class="ut-evo-tracks">${Object.entries(T).map(([k, t]) => `<button class="card ut-evo-track${UT.evoTrack === k ? " on" : ""}${(t.req || {}).chain ? " chain" : ""}" data-evotrack="${k}"><b>${(t.req || {}).chain ? "⛓ " : ""}${esc(t.name)}</b><p>${esc(t.desc)}</p><small>${t.need} points a level · ${t.cost ? `<span class="coin"></span> ${coins(t.cost)}` : "Free"}</small></button>`).join("")}</div>
    ${tr ? `<h3 class="ut-evo-h">Your cards that fit ${esc(tr.name)}</h3>${elig.length ? `<div class="ut-grid">${elig.map(c => `<div class="ut-cell">${utCard(c, {w: 120, attr: `data-evostart="${esc(c[0])}"`})}<small>${E[c[0]] ? `⛓ Chain #${chainN(c[0]) + 1}` : "Start"}${tr.cost ? ` · ${coins(tr.cost)}` : ""}</small></div>`).join("")}</div>` : `<p class="hint">None of your cards fit this one yet.</p>`}` : ""}
    ${done.length ? `<h2 class="sec">Finished</h2><div class="ut-evo-list">${done.map(row).join("")}</div>` : ""}`;
}
const utRarityLabel = k => { if (k === "goat") return "1 of 1"; if (k === "base") return "Common"; const r = (UT.st && UT.st.rarity || {})[k] ?? .5;
  return r >= .8 ? "Uncommon" : r >= .4 ? "Rare" : r >= .2 ? "Very rare" : r >= .05 ? "Epic" : r >= .01 ? "Legendary" : "Mythic"; };
/* ---- card details: every stat, playstyle and trait on a card, from My club, Card types and pack reveals ---- */
function utCardStats(c) {
  // the card's stats: the player's own, lifted by the card's boost over his base rating. A Fusion takes the better of both players
  const p = D.players.find(x => x.id === c[1]) || {}, f = utFus(c), q = f ? D.players.find(x => x.id === f.b) || {} : null;
  const lift = Math.max(0, c[3] - (f ? Math.max(p.ovr || 0, (q || {}).ovr || 0) : (p.ovr || c[3]))), cap = c[8] === "goat" ? 105 : 99;
  const pick = (k, sub) => { const a = ((sub ? p.sub : p.attrs) || {})[k], b = q ? ((sub ? q.sub : q.attrs) || {})[k] : null; const v = Math.max(a ?? -1, b ?? -1); return v < 0 ? null : Math.min(cap, v + lift); };
  const attrs = {}, sub = {}, ex = (UT.pool.extra || {})[c[0]] || {}, X = ex.x || {};
  Object.keys(ATTR_INFO).forEach(k => { const v = pick(k); attrs[k] = v == null ? null : Math.min(cap, v + (X[k] || 0)); });
  Object.keys(SUB_INFO).forEach(k => { const v = pick(k, true); if (v != null) sub[k] = v; });
  const ps = [...new Set([...(p.playstyles || []), ...((q && q.playstyles) || [])])].filter(x => !(ex.ps || []).some(y => y.replace(/\+$/, "") === x)), tr = [...new Set([...(p.traits || []), ...((q && q.traits) || [])])];
  return {p, q, f, lift, attrs, sub, ps, tr, ex};
}
function utView(id) {
  const c = utC(id) || UT.pool.byId[id]; if (!c) return;
  const {p, q, f, lift, attrs, sub, ps, tr, ex} = utCardStats(c), ver = (UT.pool.versions[c[8]] || [c[8], ""]);
  const own = (UT.st && UT.st.col && UT.st.col[id]) || 0, u = utUse(c), pos2 = f && f.pos2;
  const bar = v => v == null ? `<b class="mono">–</b>` : `<i class="uv-bar"><i style="width:${Math.min(100, v)}%;background:${v >= 90 ? "#16a34a" : v >= 80 ? "#65a30d" : v >= 70 ? "#ca8a04" : v >= 60 ? "#ea580c" : "#dc2626"}"></i></i><b class="mono">${v}</b>`;
  const fact = (k, v) => v ? `<div><dt>${k}</dt><dd>${v}</dd></div>` : "";
  let el = $("#ut-view"); if (!el) { el = document.createElement("div"); el.id = "ut-view"; document.body.appendChild(el); }
  el.innerHTML = `<div class="uv-bg" data-uvclose></div><div class="uv card" role="dialog" aria-label="${esc(c[2])}">
    <button class="uv-x" data-uvclose aria-label="Close">✕</button>
    <div class="uv-top"><div class="uv-card">${utCard(c, {w: 210})}</div><div class="uv-head">
      <h2>${esc(c[2])}${f ? ` <small>+ ${esc((q || {}).name || "")}</small>` : ""}</h2>
      <p class="uv-type"><b>${esc(ver[0])}</b>${c[8] !== "base" ? ` · ${utRarityLabel(c[8])}` : ""}${lift ? ` · +${lift} over his base rating` : ""}${c.evo ? ` · Evolved +${c.evo.boost}` : ""}</p>
      ${ex && ex.l ? `<p class="uv-mech"><b>${esc(ex.l)}</b>${ex.r ? ` · match rating ${ex.r}` : ""}${ex.live ? ` · ${esc(ex.live.why || "")}` : ""}${Object.keys(ex.x || {}).length ? `<br><small>${Object.entries(ex.x).map(([k, v]) => `${v > 0 ? "+" : "−"}${Math.abs(v)} ${(ATTR_INFO[k] || [k])[0]}`).join(" · ")}${c[8] === "totw" ? " for the week he had" : ""}</small>` : ""}</p>` : ""}
      ${ver[1] ? `<p class="hint">${esc(ver[1])}</p>` : ""}${f && f.why ? `<p class="hint"><b>${esc(f.name)}</b> ${esc(f.why)}</p>` : ""}
      <dl class="uv-facts">${fact("Rating", `<b>${c[3]}</b>`)}${fact("Position", `${esc(c[4])}${pos2 ? " / " + esc(pos2) : ""}${(c[11] || []).length ? ` <small>also ${esc(c[11].join(", "))}</small>` : c[8] === "shapeshifters" ? " <small>only</small>" : ""}`)}
        ${fact("Club", esc(c[5]))}${fact("League", esc(c[7]))}${fact("Nation", esc(c[6]))}${fact("Age", p.age)}${fact("Foot", esc(p.foot || ""))}${fact("Height", esc(p.height || ""))}
        ${fact("Quick sell", c[8] === "goat" ? "Can't be sold" : `${coins(utVal(c))} coins`)}${fact("You own", own ? `${own}×` : "None")}</dl>
      ${u ? `<div class="uv-use">${utUseTag(u)}</div>` : ""}
      <p class="uv-links"><a class="opt" href="#/player/${encodeURIComponent(c[1])}" data-uvclose>Player profile</a>${f && q ? ` <a class="opt" href="#/player/${encodeURIComponent(f.b)}" data-uvclose>${esc(q.name)}'s profile</a>` : ""}</p></div></div>
    <h3>Card stats</h3><div class="uv-attrs">${Object.entries(ATTR_INFO).map(([k, [l]]) => `<div class="uv-a"><span>${l}</span>${bar(attrs[k])}</div>`).join("")}</div>
    ${Object.keys(sub).length ? `<h3>Detailed stats</h3><div class="uv-subs">${["pace", "shooting", "passing", "dribbling", "defending", "physical", "mental"].map(cat => { const ks = Object.entries(SUB_INFO).filter(([k, x]) => x[2] === cat && sub[k] != null);
      return ks.length ? `<div><h4>${cat === "mental" ? "Mental" : ATTR_INFO[cat][0]}</h4>${ks.map(([k, [l]]) => `<div class="uv-a sm"><span>${esc(l)}</span>${bar(sub[k])}</div>`).join("")}</div>` : ""; }).join("")}</div>` : ""}
    ${(ex.ps || []).length ? `<h3>${/Gold:|Hall of Fame:/.test(ex.ps[0]) ? "MyTEAM badges" : "Card PlayStyles+"}</h3><div class="uv-chips">${ex.ps.map(x => `<span class="chip psp">${esc(x)}</span>`).join("")}</div>` : ""}
    ${ps.length ? `<h3>PlayStyles</h3><div class="uv-chips">${ps.map(x => `<span class="chip ps">${esc(x)}</span>`).join("")}</div>` : ""}
    ${tr.length ? `<h3>Traits</h3><div class="uv-chips">${tr.map(x => `<span class="chip">${esc(x)}</span>`).join("")}</div>` : ""}
    ${p.personality ? `<h3>Personality</h3><p>${esc(p.personality)}</p>` : ""}
    ${lift ? `<p class="hint">Card stats are his own stats plus the card's +${lift} boost${f ? ", taking the better of the two players for each stat" : ""}.</p>` : ""}</div>`;
  el.hidden = false; document.body.classList.add("uv-open");
  el.querySelectorAll("[data-uvclose]").forEach(x => x.addEventListener("click", () => { el.hidden = true; document.body.classList.remove("uv-open"); }));
}
document.addEventListener("keydown", e => { const el = $("#ut-view"); if (e.key === "Escape" && el && !el.hidden) { el.hidden = true; document.body.classList.remove("uv-open"); } });
document.addEventListener("click", e => { const b = e.target.closest("[data-view]"); if (b) { e.preventDefault(); e.stopPropagation(); utView(b.dataset.view); } }, true);
function utTypes() {
  if (UT.typeSel && UT.pool.versions[UT.typeSel]) return utTypeDetail(UT.typeSel);
  const n = {}; UT.pool.cards.forEach(c => n[c[8]] = (n[c[8]] || 0) + 1);
  const ex = v => UT.pool.cards.filter(c => c[8] === v).sort((a, b) => b[3] - a[3])[0];
  return `<p class="hint">Tap a card type to see what it is and every card in it.</p><div class="ut-types">${Object.entries(UT.pool.versions).map(([k, [l, d]]) => `<button class="card ut-type" data-type="${k}">${utCard(ex(k) || UT.pool.cards[0], {w: 110})}<div><b>${esc(l)}</b><p>${esc(d)}</p><small>${n[k] || 0} cards · ${utRarityLabel(k)}</small></div></button>`).join("")}</div>
    <div class="card"><h3>Quick sell values</h3><p class="hint">Bronze up to about 80 · Silver 120–270 · Gold from 250, climbing faster past 88. Rares are worth 1.25×, special cards 1.5×. The G.O.A.T can't be sold.</p></div>`;
}
function utTypeDetail(k) {
  const [label, desc] = UT.pool.versions[k], cards = UT.pool.cards.filter(c => c[8] === k).sort((a, b) => b[3] - a[3] || a[2].localeCompare(b[2]));
  const live = cards.filter(c => c[12] !== 0 || UT_REBV.has(c[8])), gone = cards.filter(c => c[12] === 0 && !UT_REBV.has(c[8]));
  const boosts = cards.map(c => { const p = D.players.find(x => x.id === c[1]); return p && p.ovr ? c[3] - p.ovr : null; }).filter(x => x != null);
  const packs = k === "goat" ? [] : k === "base" ? utPacks().filter(p => !p.ver && p.k !== "goat_test") : utPacks().filter(p => p.ver ? p.ver.includes(k) : (p.special > 0 || p.specialMin) && !p.starter && p.k !== "goat_test");
  const own = id => (UT.st && UT.st.col && UT.st.col[id]) || 0, owned = cards.filter(c => own(c[0])).length;
  const odds = k === "goat" ? "Less than 0.0000001% on every card from every pack. Each G.O.A.T card exists exactly once: whoever packs one owns the only copy, and it can never drop again." :
    k === "base" ? "The normal cards in every pack." : `${utRarityLabel(k)}. ${UT.st && UT.st.rarity && UT.st.rarity[k] != null ? `When a pack draws a special card, this one turns up ${UT.st.rarity[k] >= 1 ? "as often as a common promo" : `${+(UT.st.rarity[k] * 100).toPrecision(2)}% as often as a common promo`}.` : ""}`;
  const MECH = {winter: "Wildcard: every card picks up a surprise new position, his stats bend towards it and he gets a PlayStyle+ for the new role.",
    rulebreakers: "Big gains where he's already best (+6 and +4), and a real drop in his weakest stat (−6).", unbreakables: "+5 Defending, +4 Physical, −2 Pace and a defensive PlayStyle+.",
    golazo: "+5 Shooting and a shooting PlayStyle+ (Finesse, Power or Chip Shot).", trailblazers: "+4 Pace, +3 Dribbling and Rapid+.", futties: "+2 to every stat, an extra position and two PlayStyles+.",
    tots: "+1 to every stat and two PlayStyles+ for his role.", silverstars: "Keeps a silver rating, but every stat gets +5.", glitched: "The stats come out scrambled: one jumps +8, another drops −5.",
    numbers: "Built on his season: +1 Shooting per 3 goals and +1 Passing per 3 assists (up to +6).", potm: "His best stat +3 and a PlayStyle+.", captain: "Leadership+ and +2 Physical.",
    hero: "Hero chemistry: green links to everyone in his league, like FC Heroes.", birthday: "+3 Dribbling and Trickster+.", future: "+3 Pace and a PlayStyle+.", flashback: "His two best stats lifted, like his peak season.",
    centurions: "+2 to every stat.", trophy: "+2 to his best stat and Physical, plus a PlayStyle+.", boot: "+4 Shooting and a finishing PlayStyle+.", moments: "His best stat +4.", mcs: "+7 to his best stat, −4 to his worst, and Flair+.",
    otw: "Live card: upgrades with his club's league position (+1 top half, +2 top two, +3 top). Changes as the season goes.", radioactive: "Live card: upgrades with his club's league position (+1 top half, +2 top two, +3 top).",
    scream: "Live card: upgrades with his club's league position (+1 top half, +2 top two, +3 top).", headliners: "Live card: upgrades with his form (+1 at 7.0 average over his last 5 games, +2 at 7.5, +3 at 8.0).",
    fantasy: "Live card: upgrades with his season (+1 at 0.4 goals+assists per game, +1 more at 0.8, +1 for a 7.3+ rating).",
    sapphire: "1 MyTEAM badge.", ruby: "1 MyTEAM badge.", amethyst: "2 MyTEAM badges.", diamond: "2 MyTEAM badges.", pinkdiamond: "3 Hall of Fame badges.", galaxy: "3 Hall of Fame badges and +2 to his best stat.", darkmatter: "4 Hall of Fame badges and +2 to his best stat.", invincible: "4 Hall of Fame badges and +2 to his best stat.",
    totw: "One card per week he made the Team of the Week. Each card lifts the stats that won him the spot, and each new one is rated higher than his last."}[k];
  const extra = {shapeshifters: "He plays one position only: one he has never played before. No secondary positions at all.", icon: "Icons link to anyone: green with the same nation, yellow with everyone else.", fusion: "Each Fusion pairs two players so one covers the other's weakness: a striker who can't defend gets a defender's tackling, a player who doesn't track back gets a Hard Worker's engine. The card takes the better of the two for every stat, plays both positions as natural ones, and links chemistry through both players' clubs, leagues and nations.", goat: "Links green with every player in your squad and gets +1 chemistry. It can't be quick sold.", evo: "Evolution cards can go on the Evolution card track: five levels of +1."}[k];
  return `<p><button class="opt" id="ut-typeback">← All card types</button></p>
    <div class="card ut-tdetail"><div class="ut-tdetail-card">${utCard(cards[0] || UT.pool.cards[0], {w: 170})}</div><div>
      <h2>${esc(label)}</h2><p>${esc(desc)}</p>${MECH ? `<p class="uv-mech"><b>How it works:</b> ${esc(MECH)}</p>` : ""}${extra ? `<p><b>${esc(extra)}</b></p>` : ""}
      <dl class="ut-tfacts"><div><dt>Rarity</dt><dd>${utRarityLabel(k)}</dd></div><div><dt>Cards</dt><dd>${live.length}${gone.length ? ` (+${gone.length} retired)` : ""}</dd></div>
        <div><dt>Boost</dt><dd>${boosts.length ? (Math.min(...boosts) === Math.max(...boosts) ? `+${boosts[0]}` : `+${Math.min(...boosts)} to +${Math.max(...boosts)}`) : "–"}</dd></div><div><dt>You own</dt><dd>${owned} of ${cards.length}</dd></div></dl>
      <p class="hint">${esc(odds)}</p>
      ${packs.length ? `<p class="hint">Found in: ${packs.slice(0, 12).map(p => esc(p.name)).join(", ")}${packs.length > 12 ? ` and ${packs.length - 12} more` : ""}.</p>` : ""}</div></div>
    <h2 class="sec">${cards.length} ${cards.length === 1 ? "card" : "cards"}</h2>
    <p class="hint">Tap any card to see all its stats, PlayStyles and traits.</p>
    <div class="ut-grid">${cards.map(c => `<div class="ut-cell${own(c[0]) ? " owned" : ""}" data-view="${esc(c[0])}" role="button" tabindex="0">${utCard(c, {w: 130})}<small>${utFus(c) && utFus(c).why ? `<b class="fus-why">${esc(utFus(c).name)}</b> ${esc(utFus(c).why)}<br>` : ""}${own(c[0]) ? `✓ You own ${own(c[0]) > 1 ? own(c[0]) + "×" : "it"}` : c[12] === 0 ? "No longer in packs" : esc(c[5])}</small></div>`).join("")}</div>`;
}
function utOpenAnim(ids, name, pick, luck) {
  const m = $("#ut-modal"), cards = ids.map(id => UT.pool.byId[id]).filter(Boolean);
  // walkouts are for the big ones only: 90+, the G.O.A.T, Fusions, or a very rare special (Very rare or rarer in Card types)
  const rr = c => (UT.st.rarity || {})[c[8]] ?? .5;
  const big = c => c && (c[8] === "goat" || c[8] === "fusion" || c[3] >= 90 || (c[9] === "special" && rr(c) <= .25 && c[3] >= 84));
  const best = cards.find(big) || cards[0], walkout = big(best);
  m.hidden = false;
  if (walkout && !UT._skipWalk) return utWalkout(best, () => { UT._skipWalk = true; utOpenAnim(ids, name, pick, luck); UT._skipWalk = false; });
  const chosen = new Set();
  m.innerHTML = `<div class="ut-open${walkout ? " walkout" : ""}${pick ? " picking" : ""}"><div class="ut-open-in"><b class="ut-open-t">${esc(name)}</b>
    ${pick ? `<p class="ut-pickhint">Tap ${pick === 1 ? "the card you want to keep" : `${pick} cards to keep`}. The rest are gone.</p>` : ""}
    <div class="ut-reveal">${cards.map((c, i) => `<div class="ut-flip" style="--d:${i * 140 + (walkout && c === best ? 900 : 0)}ms" ${pick ? `data-keep="${esc(c[0])}"` : ""}>${utCard(c, {w: 150})}${pick ? `<span class="ut-new">${utVal(c).toLocaleString("en-GB")} QS</span>` : UT.st.col[c[0]] > 1 ? `<span class="ut-dupe">Duplicate</span>` : `<span class="ut-new">New</span>`}${utUseTag(utUse(c))}${pick ? "" : `<button class="ut-info" data-view="${esc(c[0])}">ⓘ Details</button>`}</div>`).join("")}</div>
    ${luck ? `<p class="ut-lucknote">🍀 Luck meter +${luck.add}${luck.useful ? " · slower, because this pack had an upgrade for your XI" : " · faster, because nothing here helps your XI"}</p>` : ""}
    <p>${pick ? `<button class="btn" id="ut-keep" disabled>Keep</button> <button class="opt" id="ut-later">Decide later</button>` : `<button class="btn" id="ut-done">Done</button>`}</p></div></div>`;
  SFX.pack(cards.length);
  const close = () => { m.hidden = true; m.innerHTML = ""; utRender(); };
  if (!pick) { $("#ut-done").onclick = close; return; }
  m.querySelectorAll("[data-keep]").forEach(el => el.onclick = () => { const id = el.dataset.keep;
    if (chosen.has(id)) chosen.delete(id); else { if (chosen.size >= pick) chosen.delete([...chosen][0]); chosen.add(id); }
    m.querySelectorAll("[data-keep]").forEach(x => x.classList.toggle("kept", chosen.has(x.dataset.keep)));
    $("#ut-keep").disabled = chosen.size !== pick; });
  $("#ut-later").onclick = close;
  $("#ut-keep").onclick = async () => { $("#ut-keep").disabled = true; try { await utAct({action: "pick", ids: [...chosen]}); SFX.coin(); alertBox("Added to your club."); close(); } catch (e) { alertBox(e.message); $("#ut-keep").disabled = false; } };
}
// walkout: the big reveal for a special card or an 86+ (flare, then nation, position, club, then the card)
// every card type has its own walkout: colours, background, particles and an opening line
// p = particles (snow, stars, fire, confetti, digits, gems, sparks, bubbles), bg = background (rays, aurora, glitch, scan, holo, lightning, sepia, news, shock, pulse)
const WALK = {
  base: {c: "#f6d27a", c2: "#a5781f", p: "sparks", bg: "rays", t: "Walkout"},
  totw: {c: "#f3d27a", c2: "#111", p: "sparks", bg: "rays", t: "Team of the Week", sub: "In form"},
  tots: {c: "#53b4ff", c2: "#0b2f7a", p: "stars", bg: "rays", t: "Team of the Season", sub: "The best of the year"},
  icon: {c: "#fff4d6", c2: "#c8a96a", p: "sparks", bg: "rays", t: "Icon", sub: "A legend returns", slow: 1},
  future: {c: "#ff7ad9", c2: "#3b137a", p: "stars", bg: "aurora", t: "Future Stars", sub: "The next big thing"},
  mcs: {c: "#ff8a1f", c2: "#8a0f0f", p: "fire", bg: "lightning", t: "Main Character", sub: "It's his world, you're just in it"},
  captain: {c: "#3fd18b", c2: "#0a3d24", p: "sparks", bg: "rays", t: "Captain", sub: "Armband on"},
  otw: {c: "#ff5ac8", c2: "#ffaa3c", p: "sparks", bg: "aurora", t: "Ones to Watch", sub: "New club, new story"},
  hero: {c: "#7ff3ff", c2: "#1b0f48", p: "sparks", bg: "lightning", t: "Hero", sub: "Made for the big nights"},
  boot: {c: "#ffd34d", c2: "#2a2005", p: "fire", bg: "rays", t: "Golden Boot", sub: "Goals, goals, goals"},
  potm: {c: "#e94bd6", c2: "#6a2bd8", p: "confetti", bg: "pulse", t: "Player of the Month"},
  moments: {c: "#9ff3ff", c2: "#0b1a4a", p: "digits", bg: "scan", t: "Moments", sub: "Remember this one?"},
  rulebreakers: {c: "#ff5a6e", c2: "#11060a", p: "sparks", bg: "glitch", t: "Rulebreakers", sub: "Rules are made to be broken"},
  shapeshifters: {c: "#5ef0d8", c2: "#c02fa8", p: "bubbles", bg: "holo", t: "Shapeshifters", sub: "New position, new player"},
  birthday: {c: "#ff8fb8", c2: "#2fb5c8", p: "confetti", bg: "pulse", t: "Happy Birthday", sub: "🎂"},
  silverstars: {c: "#e5e9f0", c2: "#8f98a8", p: "stars", bg: "rays", t: "Silver Stars", sub: "Silver, but golden"},
  scream: {c: "#c6ff3d", c2: "#2b1a3d", p: "sparks", bg: "lightning", t: "Ultimate Scream", sub: "Somebody's getting wound up"},
  flashback: {c: "#e8c890", c2: "#5a3a1a", p: "sparks", bg: "sepia", t: "Flashback", sub: "Back to his best"},
  trophy: {c: "#ffd34d", c2: "#3a2a00", p: "confetti", bg: "rays", t: "Trophy Titans", sub: "Silverware"},
  winter: {c: "#bfe6ff", c2: "#1e3a8a", p: "snow", bg: "aurora", t: "Winter Wildcards", sub: "Something special for the cold"},
  headliners: {c: "#ff3b3b", c2: "#1a0000", p: "sparks", bg: "news", t: "Headliners", sub: "Breaking news"},
  futties: {c: "#f0abfc", c2: "#14b8a6", p: "confetti", bg: "holo", t: "FUTTIES", sub: "Party time"},
  radioactive: {c: "#a3ff3d", c2: "#052e16", p: "bubbles", bg: "pulse", t: "Radioactive", sub: "Handle with care"},
  centurions: {c: "#f5c77a", c2: "#24140a", p: "sparks", bg: "rays", t: "Centurions", sub: "Built on appearances"},
  numbers: {c: "#22d3ee", c2: "#000", p: "digits", bg: "scan", t: "Numbers Up", sub: "The stats don't lie"},
  fantasy: {c: "#f97316", c2: "#7c2d12", p: "confetti", bg: "rays", t: "Fantasy FC", sub: "Everyone picked him"},
  golazo: {c: "#fb923c", c2: "#431407", p: "fire", bg: "shock", t: "Golazo", sub: "Top bins"},
  unbreakables: {c: "#cbd5e1", c2: "#0f172a", p: "sparks", bg: "shock", t: "Unbreakables", sub: "You shall not pass"},
  trailblazers: {c: "#ff7a00", c2: "#ff2d55", p: "fire", bg: "aurora", t: "Trailblazers", sub: "Out of nowhere"},
  evo: {c: "#22d3ee", c2: "#0f172a", p: "digits", bg: "scan", t: "Evolution", sub: "Level up", k2: 1},
  emerald: {c: "#34d399", c2: "#022c22", p: "gems", bg: "rays", t: "Emerald", k2: 1},
  sapphire: {c: "#60a5fa", c2: "#0b1440", p: "gems", bg: "rays", t: "Sapphire", k2: 1},
  ruby: {c: "#fb7185", c2: "#3f0012", p: "gems", bg: "rays", t: "Ruby", k2: 1},
  amethyst: {c: "#c084fc", c2: "#2e1065", p: "gems", bg: "aurora", t: "Amethyst", k2: 1},
  diamond: {c: "#a5f3fc", c2: "#0e7490", p: "gems", bg: "holo", t: "Diamond", k2: 1},
  pinkdiamond: {c: "#f9a8d4", c2: "#831843", p: "gems", bg: "holo", t: "Pink Diamond", k2: 1},
  galaxy: {c: "#f0abfc", c2: "#0f0a2e", p: "stars", bg: "holo", t: "Galaxy Opal", sub: "Out of this world", k2: 1, slow: 1},
  darkmatter: {c: "#c084fc", c2: "#000", p: "stars", bg: "holo", t: "Dark Matter", sub: "The rarest tier", k2: 1, slow: 1},
  glitched: {c: "#00ff9c", c2: "#ff00c8", p: "digits", bg: "glitch", t: "Glitched", sub: "ERR: card not found", k2: 1},
  fusion: {c: "#e879f9", c2: "#1e1b4b", p: "stars", bg: "holo", t: "Fusion", sub: "Two players. One card.", slow: 1, shake: 1},
  invincible: {c: "#ffffff", c2: "#c77dff", p: "stars", bg: "holo", t: "Invincible", sub: "99. Nothing above it.", k2: 1, slow: 1, shake: 1},
};
// the G.O.A.T walkout: longer, darker, louder. One of one
function utGoatWalk(c, done) {
  const m = $("#ut-modal");
  const rain = Array.from({length: 60}, () => `<i style="--x:${Math.random() * 100}%;--d:${(Math.random() * 3).toFixed(2)}s;--t:${(1.8 + Math.random() * 2).toFixed(2)}s;--s:${(.5 + Math.random()).toFixed(2)}"></i>`).join("");
  const burst = Array.from({length: 90}, (_, i) => `<i style="--a:${(i / 90 * 360 + Math.random() * 4).toFixed(1)}deg;--r:${(28 + Math.random() * 40).toFixed(1)}vmin;--d:${(Math.random() * .25).toFixed(2)}s;--s:${(.5 + Math.random()).toFixed(2)}"></i>`).join("");
  m.innerHTML = `<div class="gw"><div class="gw-rays"></div><div class="gw-beat"></div><div class="gw-rain">${rain}</div><div class="gw-burst">${burst}</div><div class="gw-stage" id="gw-st"></div><button class="opt walk-skip" id="wk-skip">Skip</button></div>`;
  const W = m.querySelector(".gw"), st = $("#gw-st");
  const steps = [
    [1600, () => { SFX.heartbeat(0); SFX.heartbeat(.8); W.className = "gw s-dark"; return `<div class="gw-dots"><b>.</b><b>.</b><b>.</b></div>`; }],
    [2000, () => { SFX.thunder(.55); W.className = "gw s-bolt"; return `<p class="gw-line">This has never happened before.</p>`; }],
    [2600, () => { for (let k = 0; k < 7; k++) SFX.slam(k * .26 + .2); SFX.boom(2); W.className = "gw s-letters"; return `<div class="gw-crown">♛</div><div class="gw-goat">${"G.O.A.T".split("").map((ch, i) => `<span style="--i:${i}">${ch}</span>`).join("")}</div>`; }],
    [1500, () => { SFX.slam(0); SFX.boom(.05); W.className = "gw s-letters s-stamp"; return `<div class="gw-goat dim">G.O.A.T</div><div class="gw-stamp">1 OF 1</div>`; }],
    [1400, () => { SFX.slam(); W.className = "gw s-gold"; return `<div class="wk-big">${c[6] ? flagImg(c[6]).replace('class="flag"', 'class="flag wk-flag"') : "🌍"}</div><small>${esc(natName(c[6] || ""))}</small>`; }],
    [1400, () => SFX.slam() || `<div class="wk-big wk-pos">${esc(c[4])}</div><small>${esc(POS_NAMES[c[4]] || "")}</small>`],
    [1400, () => SFX.slam() || `<div class="wk-big">${crest(c[5]).replace('class="crest', 'class="crest wk-crest')}</div><small>${esc(c[5])}</small>`],
    [4200, () => { SFX.goat(); W.className = "gw s-gold s-reveal"; return `<div class="wk-card gw-card">${utCard(c, {w: 280})}</div><b class="wk-name gw-name">${esc(c[2])}</b><small>G.O.A.T · ${c[3]} · 1 of 1</small>`; }],
  ];
  let i = 0, t;
  const next = () => { if (!$("#gw-st")) return; if (i >= steps.length) return done();
    const [ms, f] = steps[i++]; st.innerHTML = f(); st.classList.remove("in"); void st.offsetWidth; st.classList.add("in"); t = setTimeout(next, ms); };
  $("#wk-skip").onclick = () => { clearTimeout(t); done(); };
  t = setTimeout(next, 300);
}
function utWalkout(c, done) {
  if (c[8] === "goat") return utGoatWalk(c, done);
  const m = $("#ut-modal"), sp = c[9] === "special", vv = UT.pool.versions[c[8]] || ["Walkout"], W = WALK[sp ? c[8] : "base"] || {...WALK.base, t: vv[0], sub: vv[1] || "", c: vv[2] || WALK.base.c, c2: vv[3] || "#000", p: vv[7] || "stars", bg: vv[8] || "aurora"};
  const col = !sp && c[3] < 90 ? "#f6d27a" : W.c;
  const parts = Array.from({length: W.p === "confetti" ? 70 : 46}, (_, i) => `<i style="--x:${Math.random() * 100}%;--y:${Math.random() * 100}%;--d:${(Math.random() * 4).toFixed(2)}s;--t:${(2 + Math.random() * 3).toFixed(2)}s;--s:${(.5 + Math.random()).toFixed(2)};--h:${Math.floor(Math.random() * 360)}">${W.p === "digits" ? Math.floor(Math.random() * 100) : W.p === "gems" ? "◆" : ""}</i>`).join("");
  m.innerHTML = `<div class="walk wb-${W.bg} wp-${W.p}${W.shake ? " wshake" : ""}" style="--wc:${col};--wc2:${W.c2}"><div class="walk-bg"></div><div class="walk-flare"></div><div class="wk-fx">${parts}</div>
    ${W.bg === "news" ? `<div class="wk-ticker"><span>BREAKING · ${esc(c[2].toUpperCase())} · ${esc(c[5].toUpperCase())} · BREAKING · ${esc(c[2].toUpperCase())} · ${esc(c[5].toUpperCase())} · </span></div>` : ""}
    <div class="walk-stage" id="wk-st"></div><button class="opt walk-skip" id="wk-skip">Skip</button></div>`;
  const stage = $("#wk-st"), steps = [
    () => `<div class="wk-title">${esc(W.t)}</div>${W.sub ? `<small>${esc(W.sub)}</small>` : ""}`,
    () => `<div class="wk-big">${c[6] ? flagImg(c[6]).replace('class="flag"', 'class="flag wk-flag"') : "🌍"}</div><small>${esc(natName(c[6] || ""))}</small>`,
    () => `<div class="wk-big wk-pos">${esc(c[4])}</div><small>${esc(POS_NAMES[c[4]] || "")}</small>`,
    () => `<div class="wk-big">${crest(c[5]).replace('class="crest', 'class="crest wk-crest')}</div><small>${esc(c[5])}</small>`,
    () => `<div class="wk-card">${utCard(c, {w: 260})}</div><b class="wk-name">${esc(c[2])}</b>${sp ? `<small>${esc((UT.pool.versions[c[8]] || [""])[0])}</small>` : ""}`];
  if (!sp && c[3] < 90) steps.shift();   // plain gold walkouts skip the title card
  const gap = W.slow ? 1700 : 1250;
  let i = 0, t;
  const next = () => { if (!$("#wk-st")) return; if (i >= steps.length) { t = setTimeout(done, 1800); return; }
    stage.innerHTML = steps[i++](); stage.classList.remove("in"); void stage.offsetWidth; stage.classList.add("in");
    if (i === steps.length) { m.querySelector(".walk").classList.add("reveal"); SFX.boom(); SFX.fanfare(.15); }
    else if (i === 1 && sp) SFX.sting(W.bg); else SFX.slam();
    t = setTimeout(next, i === steps.length ? 600 : gap); };
  $("#wk-skip").onclick = () => { clearTimeout(t); done(); };
  SFX.drumroll(.7);
  t = setTimeout(next, 700);
}
function utRender() { const y = scrollY; $("#app").innerHTML = V.ut(); bindUt(); scrollTo(0, y); }
async function bindUt() {
  duelPollStart();
  if ($("#ut-load")) { try { await utLoad(); utRender(); } catch (e) { $("#ut-load").innerHTML = `<p class="hint">Ultimate Team isn't switched on yet: ${esc(e.message)}. The Worker needs the latest update.</p>`; } return; }
  document.querySelectorAll("[data-ut]").forEach(a => a.onclick = e => { e.preventDefault(); UT.tab = a.dataset.ut; UT.slot = null; utRender(); });
  document.querySelectorAll("[data-pcat]").forEach(a => a.onclick = e => { e.preventDefault(); UT.pcat = a.dataset.pcat; utRender(); });
  const ack = $("#ut-ack"); if (ack) ack.onclick = async () => { await utAct({action: "ack"}); utRender(); };
  if ($("#ut-keepplay")) $("#ut-keepplay").onclick = () => { UT.prestigeHide = true; utRender(); };
  document.querySelectorAll("[data-heir]").forEach(el => el.onclick = () => { const id = el.dataset.heir, n = Math.min(5, (UT.st.prestige || 0) + 1); UT.keep ||= new Set();
    if (UT.keep.has(id)) UT.keep.delete(id); else if (UT.keep.size < n) UT.keep.add(id); else { alertBox(`You can keep ${n} card${n > 1 ? "s" : ""} this rebirth.`); return; } utRender(); });
  if ($("#ut-prestige")) $("#ut-prestige").onclick = async () => {
    if (!confirm(`Be reborn? Your coins, cards, squad, club level and progress all reset${UT.keep && UT.keep.size ? ` (you keep ${UT.keep.size} heirloom card${UT.keep.size > 1 ? "s" : ""})` : ""}. This can't be undone.`)) return;
    if (prompt('Type REBIRTH to confirm') !== "REBIRTH") return;
    try { const r = await utAct({action: "prestige", keep: [...(UT.keep || [])]}); UT.keep = new Set(); SFX.fanfare && SFX.fanfare(); UT.tab = "store"; alertBox(`✦ Rebirth ${r.prestige}! A fresh start: open your Starter pack.`); utRender(); } catch (e) { alertBox(e.message); } };
  document.querySelectorAll("[data-openown]").forEach(b => b.onclick = async () => { b.disabled = true; try { const r = await utAct({action: "open", pack: b.dataset.openown, owned: true}); utOpenAnim(r.cards, r.mystery ? `Mystery pack → ${r.mystery}` : utPackName(b.dataset.openown), r.pick, r.luck); } catch (e) { alertBox(e.message); b.disabled = false; } });
  if ($("#mk-save")) {
    const rd = () => { const f = UT.mk; ["player", "ver", "ovr", "pos", "type_name", "desc", "c1", "c2", "tx", "rarity", "partner", "fname"].forEach(k => { const el = $("#mk-" + k); if (el) f[k] = el.value; });
      if ($("#mk-packable")) { f.packable = $("#mk-packable").checked; f.give = $("#mk-give").checked; } };
    M_ut_make_bind(rd);
  }
  bindUtSocial(); bindDuels(); bindUtAdmin(); bindCups(); bindSbc(); bindTu();
  if ($("#id-save")) {
    const rd = () => { const f = UT.idf; ["name", "short", "badge", "stadium", "c1", "c2", "motto"].forEach(k => { const el = $("#id-" + k); if (el) f[k] = el.value; }); };
    document.querySelectorAll("#id-c1,#id-c2").forEach(el => el.onchange = () => { rd(); utRender(); });
    document.querySelectorAll("[data-kit]").forEach(b => b.onclick = () => { rd(); UT.idf.kit = b.dataset.kit; utRender(); });
    ["name", "short", "badge", "motto", "stadium"].forEach(k => { const el = $("#id-" + k); if (el) el.oninput = () => { rd(); const pv = $(".utid-prev"); if (pv) { const cl = UT.idf; pv.querySelector(".utid-banner").innerHTML = `${utBadge(cl, 96)}<div><h2>${esc(cl.name || "")}</h2>${cl.motto ? `<p>${esc(cl.motto)}</p>` : ""}${cl.stadium ? `<small>🏟️ ${esc(cl.stadium)}</small>` : ""}</div>`; } }; });
    if ($("#id-img")) $("#id-img").onchange = e => { const f = e.target.files[0]; if (!f) return; const im = new Image(), u = URL.createObjectURL(f);
      im.onload = () => { const S = 160, k = Math.min(1, S / Math.max(im.width, im.height)), cv = document.createElement("canvas"); cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k);
        cv.getContext("2d").drawImage(im, 0, 0, cv.width, cv.height); let d = cv.toDataURL("image/webp", .85); if (!d.startsWith("data:image/webp")) d = cv.toDataURL("image/png");
        if (d.length > 90000) { alertBox("That picture is too detailed. Try a simpler one."); return; } rd(); UT.idf.img = d; URL.revokeObjectURL(u); utRender(); };
      im.src = u; };
    if ($("#id-ssa")) $("#id-ssa").onchange = e => { rd(); UT.idf.img = e.target.value; utRender(); };
    if ($("#id-noimg")) $("#id-noimg").onclick = () => { rd(); UT.idf.img = ""; utRender(); };
    $("#id-save").onclick = async () => { rd(); try { await utAct({action: "club_set", club: UT.idf}); UT.idf = null; SFX.click && SFX.click(); alertBox("Club identity saved."); utRender(); } catch (e) { alertBox(e.message); } };
  }
  document.querySelectorAll("[data-type]").forEach(b => b.onclick = () => { UT.typeSel = b.dataset.type; utRender(); scrollTo(0, 0); });
  if ($("#ut-typeback")) $("#ut-typeback").onclick = () => { UT.typeSel = null; utRender(); };
  document.querySelectorAll("[data-evotrack]").forEach(b => b.onclick = () => { UT.evoTrack = UT.evoTrack === b.dataset.evotrack ? null : b.dataset.evotrack; utRender(); });
  document.querySelectorAll("[data-evostart]").forEach(b => b.onclick = async () => { const c = UT.pool.byId[b.dataset.evostart], tr = UT.st.tracks[UT.evoTrack];
    if (!confirm(`Put ${c[2]} on ${tr.name}?${tr.cost ? ` It costs ${coins(tr.cost)} coins.` : ""}`)) return;
    try { await utAct({action: "evo_start", id: c[0], track: UT.evoTrack}); SFX.arp(); UT.evoTrack = null; alertBox(`${c[2]} started ${tr.name}.`); utRender(); } catch (e) { alertBox(e.message); } });
  document.querySelectorAll("[data-pcat]").forEach(b => b.onclick = e => { e.preventDefault(); SFX.click(); UT.pcat = b.dataset.pcat; utRender(); });
  if ($("#pk-afford")) $("#pk-afford").onchange = e => { UT.pafford = e.target.checked; utRender(); };
  if ($("#pk-sort")) $("#pk-sort").onchange = e => { UT.psort = e.target.value; utRender(); };
  if ($("#ut-finpick")) $("#ut-finpick").onclick = () => utOpenAnim(UT.st.pick.ids, UT.st.pick.name, UT.st.pick.keep);
  document.querySelectorAll("[data-mg]").forEach(b => b.onclick = () => mgStart(b.dataset.mg));
  document.querySelectorAll("[data-opptab]").forEach(b => b.onclick = () => { UT.oppTab = b.dataset.opptab; utRender(); });
  if ($("#ut-opps")) { try { const r = await utAct({action: "opps"}); UT.opps = r; UT.st.battles = r.today; utRender(); } catch (e) { $("#ut-opps").innerHTML = `<p class="hint">${esc(e.message)}</p>`; } }
  document.querySelectorAll("[data-battle]").forEach(b => b.onclick = async () => { b.disabled = true; try { const r = await utAct({action: "battle", opp: b.dataset.battle}); utMatch(r); } catch (e) { alertBox(e.message); b.disabled = false; } });
  document.querySelectorAll("[data-open]").forEach(b => b.onclick = async () => {
    b.disabled = true; try { const r = await utAct({action: "open", pack: b.dataset.open}); if (r.streakBonus) alertBox(`🔥 Streak bonus: +${coins(r.streakBonus)} coins`); utOpenAnim(r.cards, r.mystery ? `Mystery pack → ${r.mystery}` : utPackName(b.dataset.open), r.pick, r.luck); } catch (e) { alertBox(e.message); b.disabled = false; }
  });
  const fl = (id, k) => { const el = $(id); if (el) el[el.tagName === "INPUT" ? "oninput" : "onchange"] = () => { UT.f[k] = el.value; const pos = el.selectionStart; utRender(); if (el.tagName === "INPUT") { const n = $(id); n.focus(); n.setSelectionRange(pos, pos); } }; };
  fl("#utq", "q"); fl("#utt", "tier"); fl("#utv", "ver"); fl("#utp", "pos");
  document.querySelectorAll("[data-pick]").forEach(c => c.onclick = () => { const id = c.dataset.pick; UT.sel.has(id) ? UT.sel.delete(id) : UT.sel.add(id); utRender(); });
  const sd = $("#ut-selldupes"); if (sd) sd.onclick = async () => { const ids = Object.entries(UT.st.col).flatMap(([id, n]) => Array(Math.max(0, n - 1)).fill(id)); try { const r = await utAct({action: "sell", cards: ids}); if (r.sold) SFX.coin(); UT.sel.clear(); utRender(); alertBox(`Sold ${r.sold} duplicates for ${coins(r.got)} coins.`); } catch (e) { alertBox(e.message); } };
  const ss = $("#ut-sellsel"); if (ss) ss.onclick = async () => { const want = UT.sel.size; ss.disabled = true; try { const r = await utAct({action: "sell", cards: [...UT.sel]}); if (r.sold) SFX.coin(); UT.sel.clear(); utRender(); alertBox(`Sold ${r.sold} card${r.sold === 1 ? "" : "s"} for ${coins(r.got)} coins.` + (r.sold < want ? ` ${want - r.sold} kept (in your squad).` : "")); } catch (e) { alertBox(e.message); ss.disabled = false; } };
  document.querySelectorAll("[data-slot]").forEach(b => b.onclick = () => { UT.slot = UT.slot === +b.dataset.slot ? null : +b.dataset.slot; utRender();
    const pk = $(".ut-picker"); if (pk && innerWidth < 860) pk.scrollIntoView({behavior: "smooth", block: "start"}); });
  document.querySelectorAll("[data-put]").forEach(c => c.onclick = () => { UT.squad.slots[UT.slot] = c.dataset.put; UT.slot = null; utRender(); });
  const cl = $("#ut-clear"); if (cl) cl.onclick = () => { UT.squad.slots[UT.slot] = null; UT.slot = null; utRender(); };
  const fm = $("#ut-form"); if (fm) fm.onchange = () => { const v = fm.value, F = D.meta.formations;
    if (v === "__new") { UT.squad.shape = [...utShape(UT.squad)]; UT.squad.custom = true; UT.squad.editing = true; UT.squad.fname = "My formation"; UT.squad.form = UT.squad.fname; }
    else { UT.squad.form = v; UT.squad.custom = !F[v]; UT.squad.shape = F[v] ? null : [...(UT.st.forms || {})[v]]; UT.squad.fname = UT.squad.custom ? v : ""; UT.squad.editing = false; UT.squad.roles = []; UT.squad.inst = []; }
    utRender(); };
  if ($("#ut-fm")) { const q = UT.squad; fmBind($("#ut-fm"), {get shape() { return utShape(q); }, set shape(v) { q.shape = v; }, get roles() { return q.roles; }, set roles(v) { q.roles = v; }, get inst() { return q.inst; }, set inst(v) { q.inst = v; },
    get editing() { return q.editing; }, set editing(v) { q.editing = v; if (v && !q.shape) q.shape = [...utShape(q)]; }, get fname() { return q.fname; }, set fname(v) { q.fname = v; q.form = v || q.form; }, get custom() { return q.custom; }, set custom(v) { q.custom = v; }}, () => utRender()); }
  document.querySelectorAll("[data-auto]").forEach(b => b.onclick = () => { const m = b.dataset.auto, r = utAuto(m), nm = (UT_AUTO.find(x => x[0] === m) || [])[1];
    if (r.err) { alertBox(r.err); return; }
    UT.squad = {...UT.squad, form: r.form, slots: r.slots, ...(m === "form" ? {shape: null, custom: false, roles: [], inst: []} : {})}; UT.autoMode = m; UT.slot = null;
    UT.autoNote = `${esc(nm)}${r.label ? ` (${esc(r.label)})` : ""}: rated <b>${r.ch.rating}</b>, chemistry <b>${r.ch.total}</b>${m === "form" ? ` in ${esc(r.form)}` : ""}. Save it to keep it.`; SFX.click && SFX.click(); utRender(); });
  const sv = $("#ut-save"); if (sv) sv.onclick = async () => { try { await utAct({action: "squad", form: UT.squad.custom ? (UT.squad.fname || "Custom") : UT.squad.form, shape: UT.squad.custom ? utShape(UT.squad) : undefined, slots: UT.squad.slots, roles: UT.squad.roles || [], inst: UT.squad.inst || []}); UT.opps = null; $("#ut-sst").textContent = "Saved."; } catch (e) { $("#ut-sst").textContent = e.message; } };
}
function alertBox(t) { let b = $("#toast"); if (!b) { b = document.createElement("div"); b.id = "toast"; document.body.append(b); } b.textContent = t; b.className = "show"; clearTimeout(b._t); b._t = setTimeout(() => b.className = "", 3200); }

/* ---------------- claims: "this is mine", approved by staff ---------------- */
function claimBtn(kind, id, label, owner) {
  const u = me(); if (!D.api || !u) return "";
  if (kind === "player" && (D.players.find(x => x.id === id) || {}).npc) return `<span class="tag" title="Leaves the squad when a real player takes his spot">Placeholder</span>`;
  if (owner && owner === u.id) return `<span class="claimbox unclaimbox" data-ckind="${kind}" data-cid="${esc(id)}" data-clabel="${esc(label)}"><button type="button" class="btn ghostbtn unclaim">Unclaim</button><span class="status" role="status"></span></span>`;
  const pend = (D.claims || []).some(c => c.id === id && c.user.id === u.id);
  if (pend) return `<span class="tag claim-pend" title="Waiting for staff">🙋 Claim pending</span>`;
  return `<span class="claimbox" data-ckind="${kind}" data-cid="${esc(id)}" data-clabel="${esc(label)}"><button type="button" class="btn ghostbtn claim-open">🙋 Claim</button>
    <span class="claim-form" hidden><textarea rows="2" maxlength="300" placeholder="${owner ? "This is registered to someone else. Say why it's yours" : "Anything staff should know? (optional)"}"></textarea><button type="button" class="btn claim-send">Send claim</button><span class="status" role="status"></span></span></span>`;
}
function bindClaims() {
  document.querySelectorAll(".unclaimbox").forEach(box => box.querySelector(".unclaim").onclick = async () => {
    if (!confirm(`Unclaim ${box.dataset.clabel}? It won't be yours any more and anyone can claim it.`)) return;
    const st = box.querySelector(".status"), b = box.querySelector(".unclaim"); b.disabled = true; st.textContent = "Sending…";
    try { await api("/edit", {method: "POST", body: JSON.stringify({kind: box.dataset.ckind, id: box.dataset.cid, label: `Unclaim: ${box.dataset.clabel}`, changes: {_unclaim: true}})});
      st.textContent = "Sent. Kairo lets go of it within a minute or two."; }
    catch (err) { st.textContent = err.message; b.disabled = false; }
  });
  document.querySelectorAll(".claimbox:not(.unclaimbox)").forEach(box => {
    box.querySelector(".claim-open").onclick = () => { const f = box.querySelector(".claim-form"); f.hidden = !f.hidden; if (!f.hidden) f.querySelector("textarea").focus(); };
    box.querySelector(".claim-send").onclick = async () => {
      const st = box.querySelector(".status"), b = box.querySelector(".claim-send"); b.disabled = true; st.textContent = "Sending…";
      try {
        await api("/edit", {method: "POST", body: JSON.stringify({kind: box.dataset.ckind, id: box.dataset.cid, label: `Claim: ${box.dataset.clabel}`, changes: {_claim: {note: box.querySelector("textarea").value}}})});
        st.textContent = isStaff(me()) ? "Done. As staff it goes through straight away, within a minute or two." : "Sent. Staff will approve or turn it down. You'll see the answer on your profile.";
      } catch (err) { st.textContent = err.message; b.disabled = false; }
    };
  });
  document.querySelectorAll("[data-decide]").forEach(b => b.onclick = async () => {
    const row = b.closest(".claim-row"), st = row.querySelector(".status"); row.querySelectorAll("button").forEach(x => x.disabled = true); st.textContent = "Sending…";
    try {
      await api("/edit", {method: "POST", body: JSON.stringify({kind: "club", id: "claims", label: `${b.dataset.decide === "1" ? "Approve" : "Turn down"} claim: ${row.dataset.label}`, changes: {_claim_decide: {cid: row.dataset.cid, ok: b.dataset.decide === "1"}}})});
      st.textContent = b.dataset.decide === "1" ? "Approved. It goes through within a minute or two." : "Turned down.";
      row.classList.add("done");
    } catch (err) { st.textContent = err.message; row.querySelectorAll("button").forEach(x => x.disabled = false); }
  });
}
function claimsSection(u) {
  const all = D.claims || [], mineP = all.filter(c => c.user.id === u.id);
  const link = c => c.kind === "player" ? `#/player/${encodeURIComponent(c.id)}` : c.id.startsWith("manager:") ? `#/manager/${encodeURIComponent(c.id.slice(8))}` : c.id.startsWith("nation:") ? `#/nations/${encodeURIComponent(c.id.slice(7))}` : `#/club/${encodeURIComponent(c.id)}`;
  const owner = c => { if (c.kind === "player") { const p = D.players.find(x => x.id === c.id); return p && p.o ? "registered to someone else" : "unclaimed"; }
    if (c.id.startsWith("manager:")) { const m = managersAll().find(x => x.id === c.id.slice(8)); return m && m.owner ? "played by someone else" : "unclaimed"; } if (c.id.startsWith("nation:")) return (D.nations[c.id.slice(7)] || {}).m ? "has a manager" : "no manager"; const cl = D.clubs.find(x => x.id === c.id); return cl && cl.m ? "has a manager" : "no manager"; };
  let out = "";
  if (isStaff(u) && all.length) out += `<h2 class="sec">Claims waiting for you <span class="mono">${all.length}</span></h2><div class="card">${all.map(c => `<div class="claim-row" data-cid="${esc(c.cid)}" data-label="${esc(c.label)}">
      <div><b>${esc(c.user.name)}</b> claims the ${esc(c.what || c.kind)} <a href="${link(c)}"><b>${esc(c.label)}</b></a> <span class="mute">(${owner(c)}) · ${date(c.t)}</span>${c.note ? `<p class="quote">“${esc(c.note)}”</p>` : ""}</div>
      <div class="claim-acts"><button class="btn" type="button" data-decide="1">Approve</button><button class="opt" type="button" data-decide="0">Turn down</button><span class="status" role="status"></span></div></div>`).join("")}</div>`;
  if (mineP.length) out += `<h2 class="sec">Your claims</h2><div class="card">${mineP.map(c => `<div class="claim-row"><div>🙋 <a href="${link(c)}"><b>${esc(c.label)}</b></a> <span class="mute">waiting for staff · ${date(c.t)}</span></div></div>`).join("")}</div>`;
  return out;
}




/* ---------------- Simulation: play matches with the bot's real engine from the website, replay every match ---------------- */
let SIMF = null, SIMWAIT = 0;
const simTeams = () => [...D.clubs.map(c => c.name), ...Object.keys(D.nations || {})].sort((a, b) => a.localeCompare(b));
const simLeagues = () => [...new Set(D.clubs.map(c => c.league).filter(Boolean))].sort();
function simMatchR(m) {
  // turn an archived match into what the live viewer plays
  const side = sd => {
    const sh = (m.shapes || {})[sd] || [], xi = (m.xi || {})[sd] || [], rt = Object.fromEntries((m.rt || []).filter(x => x[1] === sd).map(x => [x[0], x[2]]));
    const pos = (n, i) => (sh[1] || [])[i] || (D.players.find(p => p.name === n) || {}).pos || "CM";
    const names = xi.length ? xi : (m.rt || []).filter(x => x[1] === sd).map(x => x[0]).slice(0, 11);
    return {name: sd === "home" ? m.home : m.away, sub: (sh[0] || ""), players: names.map((n, i) => ({name: n, pos: pos(n, i), r: +(rt[n] || 6.5)})), rating: 0};
  };
  const ev = (m.events || []).filter(e => ["goal", "pen_goal", "own_goal", "yellow", "red"].includes(e.t)).map(e => ({min: e.min || 0, t: /goal/.test(e.t) ? "goal" : "card", s: e.side === "away" ? 1 : 0, who: e.who || "", ast: e.assist || ""})).sort((a, b) => a.min - b.min);
  const ts = m.ts || {home: {}, away: {}}, ph = m.poss || 50;
  return {site: true, comp: m.comp, plays: m.plays || [], match: {home: side("home"), away: side("away"), events: ev, motm: m.motm || "",
    score: [m.score ? m.score.home : 0, m.score ? m.score.away : 0], stats: [{poss: ph, sh: ts.home.shots || 0, sot: ts.home.sot || 0}, {poss: 100 - ph, sh: ts.away.shots || 0, sot: ts.away.sot || 0}],
    more: ts, pst: m.pst || {}, rt: m.rt || [], allEv: (m.events || []).slice().sort((a, b) => (a.min || 0) - (b.min || 0)), weather: m.weather || ""}};
}
let SIMBACK = false, SIMPREV = "", SIMH = {lg: "", pairs: [["", ""]]};
let HELD = {lg: "", pairs: null, off: []};
function keepY(f) { const y = window.scrollY; f(); requestAnimationFrame(() => window.scrollTo(0, y)); }
function heldBehind(L) { const t = (D.tables || {})[L] || [], top = Math.max(0, ...t.map(r => r.P || 0)); return t.filter(r => (r.P || 0) < top).map(r => r.team); }
function heldSaved(L) { const B = heldBehind(L); return ((D.held || {})[L] || []).filter(x => B.includes(x[0]) && B.includes(x[1])); }
function heldHtml(gw) {
  const lgs = simLeagues().filter(l => heldBehind(l).length); if (!lgs.length) return "";
  const L = lgs.includes(HELD.lg) ? HELD.lg : lgs[0], B = heldBehind(L), top = gw[L] || 0, SV = heldSaved(L);
  if (HELD.lg !== L) HELD = {lg: L, pairs: null, off: []};
  const head = `<h3>Sim the held-back matches</h3><p class="hint">Sims matches that were held back from a gameweek sim, like a normal season sim: the table, player stats and Results all move. Clubs a game behind: ${B.map(esc).join(", ")} (everyone else is on ${top}).</p>
    <p class="sim-season sim-hold"><select id="held-lg">${lgs.map(l => `<option${l === L ? " selected" : ""}>${esc(l)}</option>`).join("")}</select></p>`;
  if (SV.length) {
    const n = SV.length - HELD.off.length;
    return head + `<div class="held-list">${SV.map((x, i) => `<label class="held-m${HELD.off.includes(i) ? "" : " on"}"><input type="checkbox" data-heldchk="${i}"${HELD.off.includes(i) ? "" : " checked"}>${crest(x[0])}<b>${esc(x[0])}</b><span>v</span><b>${esc(x[1])}</b>${crest(x[1])}${x[2] ? `<small>held from gameweek ${x[2]}</small>` : ""}</label>`).join("")}</div>
      <p class="sim-btns"><button class="btn" id="held-go"${n ? "" : " disabled"}>Sim ${n === 1 ? "this match" : n ? `these ${n} matches` : "the ticked matches"}</button></p>`;
  }
  HELD.pairs ||= [["", ""]];
  const used = HELD.pairs.flat();
  const sel = (i, k, ph) => `<select data-held="${i}" data-hk="${k}"><option value="">${ph}</option>${B.map(t => `<option${t === HELD.pairs[i][k] ? " selected" : ""}${t !== HELD.pairs[i][k] && used.includes(t) ? " disabled" : ""}>${esc(t)}</option>`).join("")}</select>`;
  return head + `<p class="hint">These were held back before the site started remembering held matches, so pick who plays whom.</p>
    <div class="sim-holds">${HELD.pairs.map((p, i) => `<div class="sim-fx">${sel(i, 0, "Home team")}<b>v</b>${sel(i, 1, "Away team")}${HELD.pairs.length > 1 ? `<button class="opt sm" type="button" data-helddel="${i}">✕</button>` : ""}</div>`).join("")}</div>
    <p class="sim-btns"><button class="opt" type="button" id="held-add"${HELD.pairs.length * 2 + 2 > B.length ? " disabled" : ""}>+ Another match</button> <button class="btn" id="held-go">Sim ${HELD.pairs.length > 1 ? "these matches" : "this match"}</button></p>`;
}

window.addEventListener("hashchange", e => { const from = (e.oldURL.split("#")[1] || ""); SIMBACK = /^#\/sim\/./.test(location.hash) && !!from && !/^\/sim\/./.test(from); });
V.sim = (id, mode) => {
  const staff = isStaff(me()), all = (D.matches || []).slice().reverse();
  if (id) {
    const m = all.find(x => x.id === decodeURIComponent(id));
    if (!m) return `<div class="empty">That match isn't in the archive. <a href="#/sim">Back</a></div><div id="ut-modal" hidden></div>`;
    const facts = mode === "facts";
    setTimeout(() => { if (!UT.pool) utLoad().catch(() => {}); const mute = facts && window.SFX && SFX.on; utMatch({...simMatchR(m), onDone: () => { if (SIMBACK) history.back(); else location.hash = facts ? "#/results" : "#/sim"; }});
      if (facts) { const sk = document.querySelector('.um-speed [data-sp="99"]'); if (sk) sk.click(); } }, 30);
    return `<p><a href="#/${facts ? "results" : "sim"}">← ${facts ? "Results" : "Simulation"}</a> · ${facts ? `<a href="#/sim/${encodeURIComponent(m.id)}">▶ Watch the replay</a>` : `<a href="#/match/${encodeURIComponent(m.id)}">📊 Skip to the full stats</a>`}</p><div id="ut-modal" hidden></div><p class="hint">${facts ? "Full stats for" : "Replaying"} ${esc(m.home)} v ${esc(m.away)}…</p>`;
  }
  SIMF ||= [{home: "", away: "", comp: "", stage: ""}];
  const opt = (v, cur) => `<option${v === cur ? " selected" : ""}>${esc(v)}</option>`, teams = simTeams();
  const fx = SIMF.map((f, i) => `<div class="sim-fx"><select data-fx="${i}" data-k="home"><option value="">Home team</option>${teams.map(t => opt(t, f.home)).join("")}</select><b>v</b>
    <select data-fx="${i}" data-k="away"><option value="">Away team</option>${teams.map(t => opt(t, f.away)).join("")}</select>
    <input data-fx="${i}" data-k="comp" placeholder="Competition (optional)" value="${esc(f.comp)}"><input data-fx="${i}" data-k="stage" placeholder="Stage, like Matchday 12" value="${esc(f.stage)}">
    ${SIMF.length > 1 ? `<button class="opt sm" data-fxdel="${i}">✕</button>` : ""}</div>`).join("");
  const gw = Object.fromEntries(simLeagues().map(lg => [lg, Math.max(0, ...((D.tables || {})[lg] || []).map(r => r.P || 0))]));
  const card = m => `<a class="card sim-m" href="#/sim/${encodeURIComponent(m.id)}"><small>${esc(m.comp || "Friendly")}${m.t ? " · " + new Date(m.t * 1000).toLocaleDateString("en-GB", {day: "numeric", month: "short"}) : ""}</small>
    <span class="sim-row">${crest(m.home)}<b>${esc(m.home)}</b><em>${m.score ? m.score.home : "–"}</em></span><span class="sim-row">${crest(m.away)}<b>${esc(m.away)}</b><em>${m.score ? m.score.away : "–"}</em></span>
    <span class="sim-play">${(m.plays || []).length ? "▶ Watch the replay" : "▶ Watch"}</span></a>`;
  return `<h1 class="page">Simulation</h1><p class="lead">Every match is played by Kairo's real match engine, the same one as /match in Discord. Watch any of them back, minute by minute.</p>
    ${staff ? `<div class="card sim-staff"><h3>Play matches</h3><p class="hint">Uses each team's saved lineup and tactics. Results, ratings and form are saved like a normal /match. Up to 12 at once.</p>
      ${fx}<p class="sim-btns"><button class="opt" id="sim-add">+ Add a match</button>${simLeagues().map(lg => `<button class="opt" data-simround="${esc(lg)}">Random round: ${esc(lg)}</button>`).join("")}</p>
      <p><button class="btn" id="sim-go">▶ Play ${SIMF.length > 1 ? SIMF.length + " matches" : "match"}</button> <span class="hint" id="sim-st">${SIMWAIT ? "Kairo is playing it. It shows up here in a minute or two…" : ""}</span></p>
      <h3>Sim the season</h3><p class="hint">Moves the league tables, the date and birthdays forward, the same as /season sim. Current gameweeks: ${Object.entries(gw).map(([l, g]) => `${esc(l)} ${g}`).join(" · ") || "none"}.</p>
      <p class="sim-season"><label>To gameweek <input type="number" id="sim-gw" min="1" max="38" value="${Math.min(38, Math.max(...Object.values(gw), 0) + 1)}"></label>
        <select id="sim-lg"><option value="">All leagues</option>${simLeagues().map(l => `<option>${esc(l)}</option>`).join("")}</select>
        <button class="btn" id="sim-season">Sim the season</button></p>
      <h3>Sim the gameweek, except the matches you pick</h3><p class="hint">Sims every other game in the league's next gameweek and holds back the matches you pick, so you can set them up and play them yourself. They're added to Play matches above when the sim is sent.</p>
      ${(() => { const L = SIMH.lg || simLeagues()[0], T = (D.tables[L] || []).filter(r => r.P || !Math.max(0, ...(D.tables[L] || []).map(x => x.P || 0))).map(r => r.team), used = SIMH.pairs.flat();
        const sel = (i, k, ph) => `<select data-hold="${i}" data-hk="${k}"><option value="">${ph}</option>${T.map(t => `<option${t === SIMH.pairs[i][k] ? " selected" : ""}${t !== SIMH.pairs[i][k] && used.includes(t) ? " disabled" : ""}>${esc(t)}</option>`).join("")}</select>`;
        return `<p class="sim-season sim-hold"><select id="hold-lg">${simLeagues().map(l => `<option${l === L ? " selected" : ""}>${esc(l)}</option>`).join("")}</select><span class="hint">next up: gameweek <b>${(gw[L] || 0) + 1}</b></span></p>
          <div class="sim-holds">${SIMH.pairs.map((p, i) => `<div class="sim-fx">${sel(i, 0, "Home team")}<b>v</b>${sel(i, 1, "Away team")}${SIMH.pairs.length > 1 ? `<button class="opt sm" type="button" data-holddel="${i}">✕</button>` : ""}</div>`).join("")}</div>
          <p class="sim-btns"><button class="opt" type="button" id="hold-add"${SIMH.pairs.length * 2 + 2 > T.length || SIMH.pairs.length >= 12 ? " disabled" : ""}>+ Hold back another match</button> <button class="btn" id="sim-hold">Sim the rest</button></p>`; })()}
      ${heldHtml(gw)}
      ${jumpHtml()}
      ${advHtml()}
      ${(D.sim_undo || []).length ? `<h3>Undo a sim</h3><p class="hint">Puts the tables, player stats, Results, the date and ages back to how they were before the last season sim, held-match sim or time jump (a time jump also puts every player's ratings back). Only the most recent one can be undone; after that, the one before it moves up.</p>
        <div class="undo-row"><span><b>${esc(D.sim_undo[0].label)}</b><small>${new Date(D.sim_undo[0].t * 1000).toLocaleString("en-GB", {dateStyle: "medium", timeStyle: "short"})}${D.sim_undo[0].by ? " · by " + esc(D.sim_undo[0].by) : ""}</small></span><button class="opt" id="sim-undo" data-id="${esc(D.sim_undo[0].id)}">↶ Undo this sim</button></div>
        ${D.sim_undo.length > 1 ? `<p class="hint">Earlier: ${D.sim_undo.slice(1).map(x => esc(x.label)).join(" · ")}</p>` : ""}` : ""}</div>` : ""}
    <h2 class="sec">Latest matches</h2>
    <div class="sim-grid">${all.slice(0, 30).map(card).join("") || `<div class="empty">No matches yet.</div>`}</div>
    <p><a href="#/results">All results</a> · <a href="#/leagues">League tables</a> · <a href="#/stats">Stats</a></p>`;
};
// ---- Development: every automatic rating change (training, time jumps, the summer), so nobody has to guess what moved and why
let DEVF = {src: "", who: "", q: "", only: false};
let TRN = {club: "", focus: "plan", int: "normal", off: []};
const TRN_FOCUS = [["plan", "📋 Individual plans (by position)"], ["shooting", "🎯 Finishing & shooting"], ["passing", "🧠 Passing & vision"], ["dribbling", "🪄 Dribbling & technique"],
  ["defending", "🛡️ Defending"], ["physical", "💪 Fitness & strength"], ["pace", "⚡ Speed & sprints"], ["balanced", "⚖️ Balanced session"], ["mental", "🧩 Tactics & game IQ"]];
const TRN_INT = [["light", "🟢 Light (slower gains, no injury risk)"], ["normal", "🟡 Normal"], ["intense", "🔴 Intense (faster gains, more knocks)"]];
function trainHtml() {
  const u = me(); if (!u) return "";
  const staff = isStaff(u), mm = managersAll().filter(m => String(m.owner || "") === String(u.id)), myMgrs = new Set(mm.map(m => norm(m.name))), myClubs = new Set(mm.map(m => norm(m.club || "")).filter(Boolean));
  const clubs = D.clubs.filter(c => String(c.m) === String(u.id) || myClubs.has(norm(c.name)) || (c.manager && myMgrs.has(norm(String(c.manager).replace(/\s*\(.*?\)\s*$/, ""))))).sort((a, b) => a.name.localeCompare(b.name));
  if (!clubs.length) return "";
  if (!clubs.some(c => c.name === TRN.club)) TRN.club = (clubs.find(c => String(c.m) === String(u.id)) || clubs[0]).name;
  const now = Date.now() / 1000, sq = D.players.filter(p => p.club === TRN.club && !p.retired).sort((a, b) => (b.ovr || 0) - (a.ovr || 0));
  const rest = p => !staff && p.tl && now - p.tl < 20 * 3600, pick = sq.filter(p => !rest(p) && !TRN.off.includes(p.name));
  return `<section class="card trn"><h2 class="sec">🏋️ Training</h2><p class="hint">Young players with room to grow improve fastest; veterans mostly hold their level. Each player can train once every 20 hours${staff ? " (staff can skip the wait)" : ""}. What changes shows up below a minute or two after the session.</p>
    <div class="trn-row"><select id="trn-club">${clubs.map(c => `<option${c.name === TRN.club ? " selected" : ""}>${esc(c.name)}</option>`).join("")}</select>
      <select id="trn-focus">${TRN_FOCUS.map(([k, l]) => `<option value="${k}"${TRN.focus === k ? " selected" : ""}>${l}</option>`).join("")}</select>
      <select id="trn-int">${TRN_INT.map(([k, l]) => `<option value="${k}"${TRN.int === k ? " selected" : ""}>${l}</option>`).join("")}</select>
      <button class="btn" type="button" id="trn-go"${pick.length ? "" : " disabled"}>Train ${pick.length} player${pick.length === 1 ? "" : "s"}</button> <span class="status" id="trn-st"></span></div>
    <div class="trn-sq">${sq.map(p => { const r = rest(p), on = !r && !TRN.off.includes(p.name);
      return `<label class="trn-p${r ? " rest" : ""}${on ? " on" : ""}"><input type="checkbox" data-trn="${esc(p.name)}"${on ? " checked" : ""}${r ? " disabled" : ""}><b>${esc(p.name)}</b><small>${esc(p.pos || "")} · ${p.ovr}${p.age ? " · " + p.age : ""}${r ? ` · rested, again in ${Math.ceil((p.tl + 20 * 3600 - now) / 3600)}h` : ""}</small></label>`; }).join("") || `<p class="hint">Nobody in this squad.</p>`}</div>
    ${sq.length > 1 ? `<p class="trn-all"><button class="opt sm" type="button" data-trnall="1">Select all</button> <button class="opt sm" type="button" data-trnall="0">Select none</button></p>` : ""}</section>`;
}
function bindTrain() {
  const c = $("#trn-club"); if (!c) return;
  c.onchange = () => { TRN.club = c.value; TRN.off = []; keepY(route); };
  $("#trn-focus").onchange = e => { TRN.focus = e.target.value; };
  $("#trn-int").onchange = e => { TRN.int = e.target.value; };
  document.querySelectorAll("[data-trn]").forEach(x => x.onchange = () => { const n = x.dataset.trn; TRN.off = x.checked ? TRN.off.filter(y => y !== n) : [...TRN.off, n]; keepY(route); });
  document.querySelectorAll("[data-trnall]").forEach(b => b.onclick = () => { TRN.off = b.dataset.trnall === "1" ? [] : D.players.filter(p => p.club === TRN.club).map(p => p.name); keepY(route); });
  $("#trn-go").onclick = async () => { const b = $("#trn-go"), st = $("#trn-st"), names = [...document.querySelectorAll("[data-trn]:checked")].map(x => x.dataset.trn);
    if (!names.length) return; b.disabled = true; st.textContent = "Sending…";
    try { await api("/edit", {method: "POST", body: JSON.stringify({kind: "club", id: norm(TRN.club), label: `${TRN.club} training`, changes: {_train: {club: TRN.club, players: names, focus: TRN.focus, intensity: TRN.int}}})});
      const now = Date.now() / 1000; if (!isStaff(me())) D.players.forEach(p => { if (names.includes(p.name)) p.tl = now; });
      st.textContent = "Training. The results show up below in a minute or two."; simWatch(st); }
    catch (e) { st.textContent = e.message; b.disabled = false; } };
}
const DEV_SRC = {training: ["🏋️", "Training"], jump: ["⏩", "Time jump"], season: ["📅", "Summer / new season"]};
V.dev = () => {
  const L = (D.devlog || []).slice().reverse(), u = me(), byName = {};
  D.players.forEach(p => { byName[p.name] = p; });
  const ownerOpts = usersIndex().filter(x => x.ocs.length).map(x => [String(x.id), x.name || "Unknown member"]);
  const q = norm(DEVF.q), keep = r => { const p = byName[r.n]; if (DEVF.only && !(u && p && String(p.o) === String(u.id))) return false; if (DEVF.who && !(p && String(p.o) === DEVF.who)) return false;
    return !q || norm(r.n).includes(q) || norm(r.c || "").includes(q); };
  const ev = L.filter(e => !DEVF.src || e.src === DEVF.src).map(e => ({...e, rows: e.rows.filter(keep)})).filter(e => e.rows.length);
  const all = ev.flatMap(e => e.rows), up = all.filter(r => r.o1 > r.o0).length, down = all.filter(r => r.o1 < r.o0).length;
  const chips = (A, cls) => A.map(([k, v]) => `<span class="dv-chip ${cls}">${esc(k)} ${cls === "up" ? "+" : "−"}${v}</span>`).join("");
  const row = r => { const p = byName[r.n], mine = u && p && String(p.o) === String(u.id), d_ = (r.o1 || 0) - (r.o0 || 0);
    return `<li class="${mine ? "mine" : ""}"><span class="dv-face" style="${p && p.img ? `background-image:url('${esc(p.img)}')` : ""}"></span>
      <span class="dv-t"><b>${p ? `<a href="#/player/${encodeURIComponent(p.id)}">${esc(r.n)}</a>` : esc(r.n)}</b><small>${esc([r.c, r.p, r.a0 != null ? (r.a1 !== r.a0 ? r.a0 + " ➜ " + r.a1 : r.a0) : ""].filter(Boolean).join(" · "))}</small>
        <span class="dv-chips">${chips(r.g || [], "up")}${chips(r.l || [], "down")}</span></span>
      <span class="dv-ovr ${d_ > 0 ? "up" : d_ < 0 ? "down" : ""}"><small>${r.o0}</small><b>${r.o1}</b><i>${d_ > 0 ? "▲" + d_ : d_ < 0 ? "▼" + -d_ : "="}</i></span></li>`; };
  const card = e => { const [ic, nm] = DEV_SRC[e.src] || ["•", e.src], u_ = e.rows.filter(r => r.o1 > r.o0).length, d_ = e.rows.filter(r => r.o1 < r.o0).length;
    return `<article class="dv-ev card"><header><span class="dv-ic">${ic}</span><div><h3>${esc(e.label)}</h3><small>${nm} · ${new Date(e.t * 1000).toLocaleString("en-GB", {dateStyle: "medium", timeStyle: "short"})}${e.date ? " · in-game " + esc(e.date) : ""}</small></div>
      <span class="dv-sum">${u_ ? `<b class="up">▲ ${u_}</b>` : ""}${d_ ? `<b class="down">▼ ${d_}</b>` : ""}<b>${e.rows.length} changed</b></span></header>
      <ul class="dv-list">${e.rows.sort((a, b) => ((b.o1 - b.o0) - (a.o1 - a.o0)) || a.n.localeCompare(b.n)).map(row).join("")}</ul></article>`; };
  return `<header class="pl-hero"><div><h1 class="page">Development</h1><p class="sub">Train your squad, and see every rating the bot changed on its own: training sessions, time jumps and the summer between seasons. Changes people make by hand on the site are in the Changelog instead. Match sims don't change ratings.</p></div>
      <div class="pl-stats"><span><b>${all.length}</b><small>changes</small></span><span><b class="up">${up}</b><small>went up</small></span><span><b class="down">${down}</b><small>went down</small></span></div></header>
    ${trainHtml()}
    <div class="dv-filters"><div class="seg">${[["", "Everything"], ...Object.entries(DEV_SRC).map(([k, v]) => [k, v[0] + " " + v[1]])].map(([k, l]) => `<button type="button" data-dvsrc="${k}" class="${DEVF.src === k ? "on" : ""}">${l}</button>`).join("")}</div>
      <select id="dv-who"><option value="">Everyone's OCs</option>${ownerOpts.sort((a, b) => String(a[1]).localeCompare(String(b[1]))).map(([id, n]) => `<option value="${esc(id)}"${DEVF.who === id ? " selected" : ""}>${esc(n)}</option>`).join("")}</select>
      ${u ? `<label class="opt sm"><input type="checkbox" id="dv-only"${DEVF.only ? " checked" : ""}> Only my OCs</label>` : ""}
      <input id="dv-q" placeholder="Search a player or club" value="${esc(DEVF.q)}"></div>
    ${ev.length ? ev.map(card).join("") : `<div class="empty card">${(D.devlog || []).length ? "Nothing matches those filters." : "Nothing yet. Rating changes from training, time jumps and the summer show up here as they happen."}</div>`}`;
};
function bindDev() {
  bindTrain();
  document.querySelectorAll("[data-dvsrc]").forEach(b => b.onclick = () => { DEVF.src = b.dataset.dvsrc; keepY(route); });
  const w = $("#dv-who"); if (w) w.onchange = () => { DEVF.who = w.value; keepY(route); };
  const o = $("#dv-only"); if (o) o.onchange = () => { DEVF.only = o.checked; keepY(route); };
  const q = $("#dv-q"); if (q) q.oninput = () => { clearTimeout(q._t); q._t = setTimeout(() => { DEVF.q = q.value; keepY(route); const n = $("#dv-q"); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 250); };
}
// ---- International: national teams, tournaments and their winners in one place
const INTL_RE = /world cup|\beuros?\b|copa am[eé]rica|afcon|africa cup|asian cup|gold cup|nations league|olympic/i;
let INTL_NT = null;
const TM = {wc: {name: "FIFA World Cup", logo: "wc2030-logo.png", banner: "wc2030-banner.jpg", trophy: "wc-trophy.png", ic: "🏆"}, euro: {name: "UEFA EURO", ic: "⭐"}, afc: {name: "AFC Asian Cup", ic: "🌏"}};
const tmOn = () => D.tmode && D.tmode.on && TM[D.tmode.key] ? D.tmode : null;
const tmTitle = m => `${TM[m.key].name}${m.edition ? " " + m.edition : ""}`;
function tmApply() {      // tournament mode: retheme the site around the tournament that's on
  const m = tmOn(), h = document.documentElement;
  if (m) h.dataset.tmode = m.key; else delete h.dataset.tmode;
  const b = document.querySelector('.mg[data-g="intl"] .mg-t, .ngroup[data-g="intl"] .ngbtn');
  if (b) b.innerHTML = m ? `${TM[m.key].logo ? `<img class="tm-navlogo" src="${TM[m.key].logo}" alt="">` : TM[m.key].ic + " "}${esc(tmTitle(m))}` : "International";
}
function tmBanner() {
  const m = tmOn(); if (!m) return "";
  const T = (D.tourney || {})[m.key], A = TM[m.key];
  const st = T ? (T.champion ? `🏆 ${esc(T.champion)} are champions` : T.pos ? `Through ${esc(T.stages[T.pos - 1])}` : "Groups drawn") : "The draw is coming";
  return `<a class="tm-banner" href="#/intl" style="${A.banner ? `--tb:url('${A.banner}')` : ""}">${A.logo ? `<img src="${A.logo}" alt="">` : `<span class="tm-ic">${A.ic}</span>`}<div><small>Tournament mode</small><b>${esc(tmTitle(m))}</b><span>${st}</span></div><em>Open the hub →</em></a>`;
}
let TMOP = {to: ""}, TMX = null;
function tmStaff(key, T) {
  if (!isStaff(me())) return "";
  if (TMX === null) TMX = ((D.tourney || {})._exclude || []).slice();
  const m = tmOn(), A = TM[key] || {}, nats = Object.keys(D.nations || {}).filter(k => (D.nations[k].squad || []).length).sort();
  const st = !T ? ["Not started", "idle"] : T.champion ? [`Finished · ${T.champion} won`, "done"] : T.stage === "squads" ? ["Call-ups open", "wait"] : [`Next: ${T.stages[T.pos] || "–"}`, "live"];
  const steps = T && T.stage !== "squads" ? T.stages.map((s_, i) => `<li class="${i < T.pos ? "done" : i === T.pos && !T.champion ? "now" : ""}"><i>${i < T.pos ? "✓" : i + 1}</i><span>${esc(s_.replace("Group MD", "Matchday ").replace("Quarter-Final", "Quarters").replace("Semi-Final", "Semis"))}</span></li>`).join("") : "";
  const left = T && T.stage === "squads" ? (T.need || []).filter(n => !(T.squads || {})[n]) : [];
  return `<details class="card tmst"${T ? "" : " open"}><summary><span class="tmst-logo">${A.logo ? `<img src="${A.logo}" alt="">` : A.ic || "🏆"}</span><span class="tmst-tt"><b>Run the tournament</b><small>Staff only</small></span><span class="tmst-pill ${st[1]}">${esc(st[0])}</span><span class="tmst-chev" aria-hidden="true">▾</span></summary>
    <div class="tmst-body">
      <section class="tmst-card"><header><h4>🎨 Tournament mode</h4><span class="tmst-dot ${m ? "on" : ""}">${m ? "On" : "Off"}</span></header>
        <p class="hint">Rethemes the whole site around the tournament: banner, logo, colours and the nav.</p>
        <div class="tmst-row"><label class="tmst-f"><span>Tournament</span><select id="tm-key">${Object.entries(TM).map(([k, v]) => `<option value="${k}"${k === key ? " selected" : ""}>${v.ic} ${v.name}</option>`).join("")}</select></label>
          <label class="tmst-f sm"><span>Edition</span><input id="tm-ed" placeholder="2030" value="${esc((m && m.edition) || (T && T.edition) || "")}"></label></div>
        <div class="tmst-row">${m && m.key === key ? `<button class="tmst-btn ghost" type="button" data-tm="mode-off">Turn mode off</button>` : `<button class="tmst-btn" type="button" data-tm="mode-on">Turn ${esc((TM[key] || {}).name || "")} mode on</button>${m ? `<button class="tmst-btn ghost" type="button" data-tm="mode-off">Turn it off</button>` : ""}`}</div></section>
      <section class="tmst-card tmst-run"><header><h4>▶ Run it</h4>${T ? `<span class="hint">${(T.results || []).length} games played</span>` : ""}</header>
        ${steps ? `<ol class="tmst-steps">${steps}</ol>` : ""}
        ${T && T.champion ? (T.recorded ? `<div class="tmst-rec done"><b>📚 In the record books</b><span class="hint">${esc(T.champion)}'s win, the awards and every OC's caps, goals and assists are saved.${T.wcform ? " World Cup form is applied (see Player form)." : ""}</span>${T.wcform ? "" : `<div class="tmst-row"><button class="tmst-btn" type="button" data-tm="wcform">📈 Apply World Cup form</button></div>`}</div>` : `<div class="tmst-rec"><b>📚 Save it for good</b><span class="hint">Adds ${esc(T.champion)}'s win to the History, hands out the Golden Boot, Golden Ball, Golden Glove and Best Young Player, adds this tournament's caps, goals and assists to every OC's national record, and grades how everyone played (values move now, ratings at the summer development). Do this once, before you turn tournament mode off.</span><div class="tmst-row"><button class="tmst-btn big gold" type="button" data-tm="record">📚 Put it in the Record Books</button></div></div>`) : ""}
        ${!T || T.champion ? `<p class="hint">${T ? "This one's finished. Opening call-ups starts a new one (the old one is kept in the archive)." : "Opening call-ups lets nations with more than 15 called up pick their squads. Then you draw the groups."}</p><div class="tmst-row"><button class="tmst-btn big" type="button" data-tm="draw">📋 Open call-ups</button></div>`
          : T.stage === "squads" ? `<p class="hint">${left.length ? `Waiting for ${left.length} squad${left.length === 1 ? "" : "s"}: ${left.map(esc).join(", ")}.` : "Every squad is in. Ready for the draw."}</p><div class="tmst-row"><button class="tmst-btn big" type="button" data-tm="draw">🎲 Draw the groups</button>${left.length ? `<label class="tmst-chk"><input type="checkbox" id="tm-force"><span>Don't wait, auto-pick the rest</span></label>` : ""}</div>`
          : T.detail && T.detail.phase === "ht" ? `<p class="hint">⏸ <b>${esc(T.detail.a)} ${T.detail.score[0]}–${T.detail.score[1]} ${esc(T.detail.b)}</b> is at half-time (${esc(T.detail.stage)}). Everyone can read the story so far on the overview.</p><div class="tmst-row"><button class="tmst-btn big" type="button" data-tm="detail_finish">▶ Play the second half</button><button class="tmst-btn ghost" type="button" data-tm="detail_reset">↩ Back to 0–0 before kick-off</button></div>`
          : `<div class="tmst-row"><label class="tmst-f"><span>Sim up to</span><select id="tm-to">${T.stages.slice(T.pos).map(s_ => `<option>${esc(s_)}</option>`).join("")}</select></label><button class="tmst-btn big" type="button" data-tm="sim">▶ Sim</button></div>
            ${T.ko && T.ko.length && T.ko[T.ko.length - 1].some(t => !("w" in t)) ? `<div class="tmst-detail"><b>🎙️ Play a game in detail</b><span class="hint">Minute by minute with the full match engine, with a break at half-time and the story so far on the overview.</span><div class="tmst-row"><label class="tmst-f"><span>Game</span><select id="tm-tie">${T.ko[T.ko.length - 1].filter(t => !("w" in t)).map(t => `<option value="${esc(t.a + "|" + t.b)}">${esc(t.a)} v ${esc(t.b)}</option>`).join("")}</select></label><button class="tmst-btn" type="button" data-tm="detail_start">🎙️ Kick off</button></div></div>` : ""}`}
        <p class="tmst-status status" id="tm-st" aria-live="polite"></p>
        ${T ? `<div class="tmst-danger"><span>Start over? The tournament is kept in the archive file but disappears from the site.</span><button class="tmst-btn danger" type="button" data-tm="reset">🗑 Scrap it</button></div>` : ""}</section>
      <section class="tmst-card tmst-wide"><header><h4>🚫 Left out of tournaments</h4><span class="hint"><b id="tmx-n">${TMX.length}</b> left out · counts from the next draw</span></header>
        <input class="tmst-search" id="tmx-q" placeholder="Find a nation" aria-label="Find a nation">
        <div class="tmst-chips">${nats.map(k => `<label class="tmst-chip${TMX.includes(k) ? " on" : ""}" data-tmxn="${esc(k.toLowerCase())}"><input type="checkbox" data-tmx="${esc(k)}"${TMX.includes(k) ? " checked" : ""}>${flagImg(k)}<span>${esc(k)}</span><i>${(D.nations[k].squad || []).length}</i></label>`).join("")}</div>
        <div class="tmst-row"><button class="tmst-btn" type="button" data-tm="exclude">Save who's left out</button></div>
        <p class="hint">Every SSA national team with a squad qualifies unless it's ticked here. Real nations fill the rest, always rated below the SSA teams, so the story stays with the OCs.</p></section>
    </div></details>`;
}
function tmBracket(key, T) {      // the classic two-sided bracket: halves meet in the middle, trophy in the centre
  if (!T.ko || !T.ko.length) return `<div class="empty card">The knockouts start after the third group matchday.</div>`;
  const R = T.rounds || [], nR = R.length, th = TM[key] || {}, N0 = T.ko[0].length;
  const short = r => r.replace("Round of ", "R").replace("Quarter-Final", "Quarters").replace("Semi-Final", "Semis");
  const ties = i => T.ko[i] || Array.from({length: Math.max(1, N0 >> i)}, () => ({}));
  const tie = t => { const done = "w" in t, ix = done ? (T.results || []).findIndex(r => !r.group && r.a === t.a && r.b === t.b) : -1, odds = !done && t.a && t.b ? tmAdv(T, t.a, t.b) : null;
    const row = (n, k) => { if (!n) return `<div class="b2-r tbd"><span class="b2-fl"></span><span class="b2-n">TBD</span><b></b></div>`;
      return `<div class="b2-r${done ? (t.w === n ? " win" : " out") : ""}${T.champion === n ? " champ" : ""}"><span class="b2-fl">${flagImg(n)}</span><span class="b2-n${tmNpc(n)}" title="${esc(n)}">${esc(n)}</span><b class="${odds ? "odd" + (odds[k] >= 0.5 ? " fav" : "") : ""}">${done ? (k ? t.gb : t.ga) : odds ? Math.round(odds[k] * 100) + "%" : ""}</b></div>`; };
    return `<div class="b2-t${done ? " done tmm-go" : t.a ? " open" : " tbd"}"${ix >= 0 ? ` data-tmm="${ix}" role="button" tabindex="0" title="Match centre"` : ""}>${row(t.a, 0)}${row(t.b, 1)}${t.note ? `<small>${esc(t.note.replace(/^aet$/, "aet").replace(" pens", " pens"))}</small>` : ""}</div>`; };
  const col = (i, side) => { const L = ties(i), h = Math.ceil(L.length / 2), part = side === "l" ? L.slice(0, h) : L.slice(h); return `<div class="b2-col"><h5>${esc(short(R[i] || ""))}</h5><div class="b2-ties">${part.map(tie).join("")}</div></div>`; };
  const left = [], right = []; for (let i = 0; i < nR - 1; i++) { left.push(col(i, "l")); right.unshift(col(i, "r")); }
  const fin = ties(nR - 1)[0] || {};
  return `<section class="kt-wrap b2-wrap" data-th="${key}"><div class="kt-top"><span class="kt-logo">${th.logo ? `<img src="${th.logo}" alt="" style="width:44px">` : th.ic || "🏆"}</span><div><small>${esc(T.name)}${T.edition ? " " + esc(T.edition) : ""}</small><h2>Knockouts</h2></div>
      ${T.champion ? `<div class="kt-winner">${flagImg(T.champion)}<div><small>🏆 Champions</small><b>${esc(T.champion)}</b></div></div>` : ""}</div>
    <div class="b2-scroll"><div class="b2" style="--n:${nR - 1}"><div class="b2-side">${left.join("")}</div>
      <div class="b2-mid">${th.trophy ? `<img class="b2-trophy${T.champion ? " won" : ""}" src="${th.trophy}" alt="Trophy">` : `<span class="b2-trophy em">🏆</span>`}<h5>Final</h5>${tie(fin)}
        ${T.champion ? `<div class="b2-champ"><small>Champions</small><span>${flagImg(T.champion)}</span><b>${esc(T.champion)}</b></div>` : `<p class="b2-date">${esc(R[nR - 1] || "Final")}</p>`}</div>
      <div class="b2-side r">${right.join("")}</div></div></div></section>`;
}
function tmBracketOld(key, T) {
  if (!T.ko || !T.ko.length) return `<div class="empty card">The knockouts start after the third group matchday.</div>`;
  const tie = (t, final) => { const done = "w" in t, crowned = final && T.champion && t.w === T.champion;
    const row = n => `<div class="kt-r${done ? (t.w === n ? " win" : " out") : ""}${T.champion === n ? " champ" : ""}"><span class="tm-kflag">${flagImg(n)}</span><span class="kt-n" title="${esc(n)}"><a class="${T.teams[n] && T.teams[n].ssa ? "" : "tm-npc"}" href="#/nations/${encodeURIComponent(n)}">${esc(n)}</a></span>${done ? `<b class="kt-agg">${n === t.a ? t.ga : t.gb}</b>` : t.a && t.b && T.teams[t.a] && T.teams[t.b] ? (() => { const p = tmAdv(T, t.a, t.b)[n === t.a ? 0 : 1]; return `<b class="kt-agg kt-odd${p >= 0.5 ? " fav" : ""}" title="Chance to go through">${Math.round(p * 100)}%</b>`; })() : `<b class="kt-agg">–</b>`}</div>`;
    const ix = done ? (T.results || []).findIndex(r => !r.group && r.a === t.a && r.b === t.b) : -1;
    return `<div class="kt${done ? "" : " open"}${crowned ? " kt-crowned" : ""}${ix >= 0 ? " tmm-go" : ""}"${ix >= 0 ? ` data-tmm="${ix}" role="button" tabindex="0" title="Match centre"` : ""}>${crowned ? `<span class="kt-cup">${TM[key] && TM[key].trophy ? `<img src="${TM[key].trophy}" alt="">` : "🏆"}</span>` : ""}${row(t.a)}${row(t.b)}${t.note ? `<small class="kt-note">${esc(t.note.replace("pens", "on pens").replace(/^aet$/, "after extra time"))}</small>` : ""}</div>`; };
  let nTies = T.ko[T.ko.length - 1].length;
  const ghost = T.rounds.slice(T.ko.length).map(r => { nTies = Math.max(1, Math.floor(nTies / 2)); return `<div class="cup-col${r === "Final" ? " kt-final" : ""}"><h4>${esc(r)}</h4><div class="kt-col">${Array.from({length: nTies}, () => `<div class="kt open kt-tbd"><div class="kt-r"><span class="kt-n">TBD</span><b class="kt-agg">–</b></div><div class="kt-r"><span class="kt-n">TBD</span><b class="kt-agg">–</b></div></div>`).join("")}</div></div>`; });
  return `<section class="kt-wrap" data-th="${key}"><div class="kt-top"><span class="kt-logo">${TM[key].logo ? `<img src="${TM[key].logo}" alt="" style="width:44px">` : TM[key].ic}</span><div><small>${esc(T.name)}${T.edition ? " " + esc(T.edition) : ""}</small><h2>Knockouts</h2></div>
    ${T.champion ? `<div class="kt-winner">${flagImg(T.champion)}<div><small>🏆 Champions</small><b>${esc(T.champion)}</b></div></div>` : ""}</div>
    <div class="cup-bracket kt-bracket">${T.ko.map((rnd, i) => `<div class="cup-col${T.rounds[i] === "Final" ? " kt-final" : ""}"><h4>${esc(T.rounds[i])}</h4><div class="kt-col">${rnd.map(t => tie(t, T.rounds[i] === "Final")).join("")}</div></div>`).join("")}${ghost.join("")}</div></section>`;
}
// ---- the draw, played out like the real ceremony: pot by pot, ball by ball, into the groups
let TMD_PLAYING = false;
function tmDrawPlay(key, T) {
  if (TMD_PLAYING || !T || !T.groups) return; TMD_PLAYING = true;
  const A = TM[key] || {}, Ls = Object.keys(T.groups), pots = (T.pots && T.pots.length) ? T.pots : [0, 1, 2, 3].map(i => Ls.map(L => T.groups[L][i]));
  const npc = n => T.teams[n] && !T.teams[n].ssa;
  const ov = document.createElement("div"); ov.className = "tmd"; ov.id = "tmd";
  ov.innerHTML = `<div class="tmd-bg" style="${A.banner ? `--tb:url('${A.banner}')` : ""}"></div><button class="tmd-x" type="button" aria-label="Close">✕</button>
    <div class="tmd-stage"><header class="tmd-hd">${A.logo ? `<img src="${A.logo}" alt="">` : `<span>${A.ic || "🏆"}</span>`}<div><small>${esc(T.name)}${T.edition ? " " + esc(T.edition) : ""}</small><h2>The Draw</h2></div>
      <div class="tmd-ctl"><button type="button" data-tmdsp="1" class="on">1×</button><button type="button" data-tmdsp="2.5">2×</button><button type="button" data-tmdsp="skip">Skip ⏭</button></div></header>
      <div class="tmd-mid"><div class="tmd-bowl"><div class="tmd-potlbl">Pot 1</div><div class="tmd-balls"></div></div><div class="tmd-reveal"></div></div>
      <div class="tmd-groups">${Ls.map(L => `<div class="tmd-g" data-g="${L}"><h4>Group ${L}</h4>${[0, 1, 2, 3].map(i => `<div class="tmd-slot" data-s="${L}${i}"><span>${i + 1}</span></div>`).join("")}</div>`).join("")}</div></div>`;
  document.body.appendChild(ov); document.body.style.overflow = "hidden";
  let sp = 1, skip = false;
  const wait = ms => new Promise(r => setTimeout(r, skip ? 0 : ms / sp));
  const fill = (L, i, n) => { const sl = ov.querySelector(`[data-s="${L}${i}"]`); sl.innerHTML = `<span class="tmd-f">${flagImg(n)}</span><b class="${npc(n) ? "tm-npc" : ""}">${esc(n)}</b>`; sl.classList.add("in"); };
  const close = () => { ov.classList.add("out"); setTimeout(() => { ov.remove(); document.body.style.overflow = ""; TMD_PLAYING = false; }, skip ? 0 : 500); try { localStorage.setItem("tmd-" + key + "-" + T.t, "1"); } catch (e) {} };
  ov.addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return;
    if (b.classList.contains("tmd-x")) { skip = true; close(); return; }
    if (b.dataset.tmdsp === "skip") { skip = true; } else if (b.dataset.tmdsp) { sp = +b.dataset.tmdsp; ov.querySelectorAll("[data-tmdsp]").forEach(x => x.classList.toggle("on", x === b)); } });
  (async () => {
    await wait(900);
    const fillAll = () => Ls.forEach(L => (T.groups[L] || []).forEach((n, i) => { const sl = ov.querySelector(`[data-s="${L}${i}"]`); if (sl && !sl.classList.contains("in")) fill(L, i, n); }));
    for (let pi = 0; pi < 4 && !skip; pi++) {
      const pot = pots[pi] || [], lbl = ov.querySelector(".tmd-potlbl"), balls = ov.querySelector(".tmd-balls"), rv = ov.querySelector(".tmd-reveal");
      lbl.textContent = `Pot ${pi + 1}`; lbl.classList.remove("pop"); void lbl.offsetWidth; lbl.classList.add("pop");
      balls.innerHTML = pot.map((_, j) => `<i style="--d:${j * 40}ms;--x:${(j % 6) * 16 - 40}px;--y:${Math.floor(j / 6) * 18}px"></i>`).join("");
      await wait(1100);
      for (let j = 0; j < Ls.length && !skip; j++) {
        if (!ov.isConnected) return;
        const L = Ls[j], n = T.groups[L][pi]; if (!n) continue;
        const ball = balls.children[balls.children.length - 1]; if (ball) { ball.classList.add("pick"); await wait(380); ball.remove(); }
        rv.innerHTML = `<div class="tmd-card${npc(n) ? " npc" : ""}"><span class="tmd-big">${flagImg(n)}</span><b>${esc(n)}</b><small>Pot ${pi + 1} · ${T.teams[n] && T.teams[n].ssa ? "★ SSA" : "NPC nation"} · ${((T.teams[n] || {}).r || 0).toFixed(1)}</small><em>➜ Group ${L}</em></div>`;
        ov.querySelector(`[data-g="${L}"]`).classList.add("hot");
        await wait(pi === 0 ? 1500 : 1050);
        fill(L, pi, n); ov.querySelector(`[data-g="${L}"]`).classList.remove("hot"); rv.innerHTML = "";
        await wait(250);
      }
      await wait(600);
    }
    if (!ov.isConnected) return;
    fillAll(); ov.querySelector(".tmd-reveal") && (ov.querySelector(".tmd-reveal").innerHTML = ""); ov.querySelectorAll(".tmd-g.hot").forEach(g => g.classList.remove("hot"));
    const tags = tmGroupTags(T);
    Object.entries(tags).forEach(([L, ts]) => { const g = ov.querySelector(`[data-g="${L}"]`); if (g) g.insertAdjacentHTML("beforeend", `<div class="tmd-tag">${ts.map(t => t[0] + " " + esc(t[1])).join(" · ")}</div>`); if (ts.some(t => t[1] === "Group of Death")) g && g.classList.add("death"); });
    ov.querySelector(".tmd-mid").innerHTML = `<div class="tmd-done"><b>The draw is complete</b><small>${Object.values(tags).flat().some(t => t[1] === "Group of Death") ? "💀 Group " + Object.keys(tags).find(L => tags[L].some(t => t[1] === "Group of Death")) + " is the Group of Death" : ""}</small><button class="btn" type="button" id="tmd-end">See the groups</button></div>`;
    ov.querySelector("#tmd-end").onclick = () => { skip = true; close(); location.hash = "#/intl/groups"; };
    if (skip) { skip = false; }
  })();
}
function tmDrawCheck(key, T) {
  if (!T || (T.pos || 0) > 0 || !T.t || T.stage === "squads") return;
  let seen = false; try { seen = !!localStorage.getItem("tmd-" + key + "-" + T.t); } catch (e) { seen = true; }
  if (!seen && Date.now() / 1000 - T.t < 3 * 86400) setTimeout(() => tmDrawPlay(key, T), 300);
}
// talking points after the draw: the group of death, the easy ride, the derby...
const TM_RIVALS = [["England", "Germany"], ["Argentina", "Brazil"], ["Spain", "Portugal"], ["Japan", "South Korea"], ["USA", "Mexico"], ["France", "Italy"], ["Netherlands", "Germany"],
  ["England", "Scotland"], ["China", "Japan"], ["England", "Argentina"], ["Germany", "Italy"], ["Brazil", "Uruguay"], ["Argentina", "Uruguay"], ["Spain", "Italy"], ["France", "England"], ["Morocco", "Algeria"], ["Egypt", "Algeria"], ["Iran", "Saudi Arabia"], ["Greece", "Türkiye"], ["Serbia", "Croatia"], ["Netherlands", "Belgium"], ["Wales", "England"], ["Australia", "New Zealand"], ["Canada", "USA"], ["Russia", "Ukraine"], ["Denmark", "Sweden"], ["Norway", "Sweden"]];
function tmGroupTags(T) {
  const G = Object.entries(T.groups || {}), r = n => (T.teams[n] || {}).r || 0, out = {};
  if (G.length < 2) return out;
  const add = (L, ic, t, why) => (out[L] ||= []).push([ic, t, why]);
  const st = G.map(([L, ts]) => { const rs = ts.map(r).sort((a, b) => b - a); return {L, ts, avg: rs.reduce((a, b) => a + b, 0) / rs.length, gap: rs[0] - rs[1], spread: rs[0] - rs[rs.length - 1], ssa: ts.filter(n => T.teams[n].ssa).length, top: rs[0]}; });
  const seeds = Object.keys(T.teams).sort((a, b) => r(b) - r(a)).slice(0, 8);
  const death = st.slice().sort((a, b) => b.avg - a.avg)[0]; add(death.L, "💀", "Group of Death", `The strongest group on paper (average ${death.avg.toFixed(1)})`);
  const easy = st.filter(x => x.L !== death.L).sort((a, b) => a.avg - b.avg)[0]; add(easy.L, "🍀", "The Easy Ride", `The weakest group on paper (average ${easy.avg.toFixed(1)})`);
  const open = st.filter(x => !out[x.L]).sort((a, b) => a.spread - b.spread)[0]; if (open) add(open.L, "🎲", "Wide Open", `Only ${open.spread.toFixed(1)} between the best and the worst team`);
  const horse = st.filter(x => !out[x.L]).sort((a, b) => b.gap - a.gap)[0]; if (horse && horse.gap >= 3) { const fav = horse.ts.slice().sort((a, b) => r(b) - r(a))[0]; add(horse.L, "🐎", "One-Horse Race", `${fav} are ${horse.gap.toFixed(1)} clear of the rest`); }
  st.forEach(x => { const big = x.ts.filter(n => seeds.includes(n)); if (big.length >= 2) add(x.L, "🥊", "Clash of Giants", `${big.join(" and ")} are both top-8 sides`);
    TM_RIVALS.forEach(([a, b]) => { if (x.ts.some(n => natKey(n) === natKey(a)) && x.ts.some(n => natKey(n) === natKey(b))) add(x.L, "🔥", "Derby", `${a} vs ${b}`); });
  });
  return out;
}
function istatsTour(T) {
  const R = T.results || [], sq = {}, G = {}, A = {}, team = {}, hat = [];
  const tm = n => team[n] ||= {n, P: 0, W: 0, D: 0, L: 0, GF: 0, GA: 0, CS: 0};
  R.forEach(r => { const a = tm(r.a), b = tm(r.b); a.P++; b.P++; a.GF += r.ga; a.GA += r.gb; b.GF += r.gb; b.GA += r.ga; if (!r.gb) a.CS++; if (!r.ga) b.CS++;
    const w = r.w || (r.ga > r.gb ? r.a : r.gb > r.ga ? r.b : null); if (!w) { a.D++; b.D++; } else if (w === r.a) { a.W++; b.L++; } else { b.W++; a.L++; }
    const per = {}; (r.sc || []).forEach(([t, s_, as]) => { if (s_) { (G[s_] ||= {n: s_, t, v: 0, a: 0}).v++; per[s_] = (per[s_] || 0) + 1; per["@" + s_] = t; } if (as) { (A[as] ||= {n: as, t, v: 0}).v++; (G[as] ||= {n: as, t, v: 0, a: 0}).a++; } });
    Object.entries(per).forEach(([n, k]) => { if (n[0] !== "@" && k >= 3) hat.push([n, k, r, per["@" + n] === r.a ? r.b : r.a]); }); });
  const face = n => { const p = findP(n); return `<span class="dv-face" style="${p && p.img ? `background-image:url('${esc(p.img)}')` : ""}"></span>`; };
  const pl = n => { const p = findP(n); return p ? `<a href="#/player/${encodeURIComponent(p.id)}">${esc(n)}</a>` : esc(n); };
  const lb = (o, key, unit) => { const L = Object.values(o).filter(x => x[key] > 0).sort((a, b) => b[key] - a[key] || a.n.localeCompare(b.n)).slice(0, 10);
    return L.length ? `<ol class="is-lb">${L.map((x, i) => `<li><span class="is-rk">${i + 1}</span>${face(x.n)}<span class="is-nm"><b>${pl(x.n)}</b><small>${flagImg(x.t)} ${esc(x.t)}</small></span><em>${x[key]}<small>${unit}</small></em></li>`).join("")}</ol>` : `<p class="hint">Nothing yet.</p>`; };
  const ga = Object.values(G).map(x => ({...x, ga: x.v + x.a}));
  const tl = Object.values(team).sort((a, b) => b.GF - a.GF || (b.GF - b.GA) - (a.GF - a.GA));
  const big = R.slice().sort((a, b) => Math.abs(b.ga - b.gb) - Math.abs(a.ga - a.gb))[0], most = R.slice().sort((a, b) => (b.ga + b.gb) - (a.ga + a.gb))[0];
  const goals = R.reduce((t, r) => t + r.ga + r.gb, 0);
  const mrow = r => r ? `${flagImg(r.a)} ${esc(r.a)} <b>${r.ga}–${r.gb}</b> ${esc(r.b)} ${flagImg(r.b)} <small class="mute">${esc(r.stage)}</small>` : "–";
  if (!R.length) return `<div class="empty card">No matches played yet. Stats fill in from the first matchday.</div>`;
  return `<div class="pf-tiles"><div class="pf-tile"><small>Matches</small><b>${R.length}</b></div><div class="pf-tile"><small>Goals</small><b>${goals}</b><span>${(goals / R.length).toFixed(2)} a game</span></div>
      <div class="pf-tile"><small>Clean sheets</small><b>${tl.reduce((t, x) => t + x.CS, 0)}</b></div><div class="pf-tile"><small>Draws</small><b>${R.filter(r => r.ga === r.gb).length}</b></div><div class="pf-tile"><small>Hat-tricks</small><b>${hat.length}</b></div></div>
    <div class="is-cols"><div class="card"><h3>👟 Golden Boot</h3>${lb(G, "v", "goals")}</div><div class="card"><h3>🎯 Assists</h3>${lb(A, "v", "assists")}</div><div class="card"><h3>⚡ Goal involvements</h3>${lb(Object.fromEntries(ga.map(x => [x.n, x])), "ga", "G+A")}</div></div>
    <div class="grid g2" style="margin-top:16px"><div class="card"><h3>Records</h3><dl class="is-rec"><dt>Biggest win</dt><dd>${mrow(big)}</dd><dt>Most goals in a game</dt><dd>${mrow(most)}</dd>
      ${hat.map(([n, k, r, opp]) => `<dt>${k >= 4 ? `${k}-goal haul` : "Hat-trick"}</dt><dd>${pl(n)} vs ${flagImg(opp)} ${esc(opp)} <small class="mute">${esc(r.stage)}</small></dd>`).join("")}</dl></div>
      <div class="card"><h3>Team stats</h3><div class="scroll"><table class="tbl is-tt"><thead><tr><th>Team</th><th class="n">P</th><th class="n">W</th><th class="n">D</th><th class="n">L</th><th class="n">GF</th><th class="n">GA</th><th class="n">CS</th></tr></thead><tbody>
      ${tl.map(x => `<tr><td>${flagImg(x.n)} <a class="${T.teams[x.n] && T.teams[x.n].ssa ? "" : "tm-npc"}" href="#/nations/${encodeURIComponent(x.n)}">${esc(x.n)}</a></td><td class="n">${x.P}</td><td class="n">${x.W}</td><td class="n">${x.D}</td><td class="n">${x.L}</td><td class="n">${x.GF}</td><td class="n">${x.GA}</td><td class="n">${x.CS}</td></tr>`).join("")}</tbody></table></div></div></div>`;
}
let IST = "tour";
V.istats = () => {
  const m = tmOn(), ks = Object.keys(D.tourney || {}).filter(k => TM[k] && D.tourney[k].groups && Object.keys(D.tourney[k].groups).length), key = m && ks.includes(m.key) ? m.key : ks[0], T = key && D.tourney[key];
  const L = []; Object.entries(D.nations || {}).forEach(([n, nt]) => (nt.squad || []).forEach(r => { const p = findP(r.name); if (!p || p.retired) return; const v = p.nt || {}; L.push({p, n, caps: +v.caps || 0, g: +v.goals || 0, a: +v.assists || 0}); }));
  const top = (k, unit, f = x => x[k]) => `<ol class="is-lb">${L.filter(x => f(x) > 0).sort((a, b) => f(b) - f(a) || b.caps - a.caps).slice(0, 10).map((x, i) => `<li><span class="is-rk">${i + 1}</span><span class="dv-face" style="${x.p.img ? `background-image:url('${esc(x.p.img)}')` : ""}"></span><span class="is-nm"><b><a href="#/player/${encodeURIComponent(x.p.id)}">${esc(x.p.name)}</a></b><small>${flagImg(x.n)} ${esc(x.n)}</small></span><em>${typeof f(x) === "number" && f(x) % 1 ? f(x).toFixed(2) : f(x)}<small>${unit}</small></em></li>`).join("") || `<li class="hint">Nobody yet.</li>`}</ol>`;
  const byNat = {}; L.forEach(x => { const o = byNat[x.n] ||= {n: x.n, caps: 0, g: 0, a: 0, k: 0}; o.caps += x.caps; o.g += x.g; o.a += x.a; o.k++; });
  const all = `<div class="is-cols"><div class="card"><h3>🧢 Most caps</h3>${top("caps", "caps")}</div><div class="card"><h3>⚽ Most goals</h3>${top("g", "goals")}</div><div class="card"><h3>🎯 Most assists</h3>${top("a", "assists")}</div></div>
    <div class="grid g2" style="margin-top:16px"><div class="card"><h3>📈 Goals per cap <small class="mute">10+ caps</small></h3>${top("gpc", "per cap", x => x.caps >= 10 ? Math.round(x.g / x.caps * 100) / 100 : 0)}</div>
      <div class="card"><h3>Nations</h3><div class="scroll"><table class="tbl"><thead><tr><th>Nation</th><th class="n">OCs</th><th class="n">Caps</th><th class="n">Goals</th><th class="n">Assists</th></tr></thead><tbody>${Object.values(byNat).sort((a, b) => b.g - a.g || b.caps - a.caps).map(o => `<tr><td>${flagImg(o.n)} <a href="#/nations/${encodeURIComponent(o.n)}">${esc(o.n)}</a></td><td class="n">${o.k}</td><td class="n">${o.caps}</td><td class="n">${o.g}</td><td class="n">${o.a}</td></tr>`).join("")}</tbody></table></div></div></div>`;
  const t_ = T && IST === "tour" ? "tour" : "all";
  return `<header class="pl-hero"><div><h1 class="page">International stats</h1><p class="sub">${T ? `The ${esc(T.name)}${T.edition ? " " + esc(T.edition) : ""} so far, and every OC's record for their country.` : "Every OC's record for their country."}</p></div></header>
    <div class="dv-filters"><div class="seg">${T ? `<button type="button" data-ist="tour" class="${t_ === "tour" ? "on" : ""}">${TM[key].ic} ${esc(T.name)}</button>` : ""}<button type="button" data-ist="all" class="${t_ === "all" ? "on" : ""}">🌍 All-time</button></div></div>
    ${t_ === "tour" ? istatsTour(T) : all}`;
};
document.addEventListener("click", e => { const b = e.target.closest && e.target.closest("[data-ist]"); if (b) { IST = b.dataset.ist; keepY(route); } });
function tmCallWait(T) { const left = (T.need || []).filter(n => !(T.squads || {})[n]);
  return `<div class="empty card tm-callwait"><b>📋 Call-ups first, then the draw</b><span>${left.length ? `Waiting for ${left.length} squad${left.length === 1 ? "" : "s"}: ${left.map(esc).join(", ")}.` : "Every squad is in. The groups can be drawn."}</span><a class="opt" href="#/intl/squads">Go to squads</a></div>`; }
function tmTalk(T) { const tg = tmGroupTags(T), L = Object.entries(tg).flatMap(([g, ts]) => ts.map(t => [g, ...t])).sort((a, b) => a[0].localeCompare(b[0]));
  return L.length ? `<h2 class="sec">Talking points from the draw</h2><div class="tm-talk">${L.map(([g, ic, t, why]) => `<a class="card" href="#/intl/groups"><span>${ic}</span><div><b>${esc(t)} · Group ${g}</b><small>${esc(why)}</small><em>${(T.groups[g] || []).map(n => `${flagImg(n)} ${esc(n)}`).join(" · ")}</em></div></a>`).join("")}</div>` : ""; }
const TM_MD = [[[0, 1], [2, 3]], [[0, 2], [1, 3]], [[0, 3], [1, 2]]];
function tmSquadOf(T, n) { const pick = (T.squads || {})[n]; const all = D.nations[n] ? ntSquad(n) : []; return pick ? all.filter(p => pick.some(x => norm(x) === norm(p.name))) : all; }
// ---- odds: the same match model the bot uses (Poisson goals from the rating gap, +4 for SSA nations against fillers)
const tmLam = (x, y) => Math.max(0.2, Math.min(3.2, 1.3 * Math.exp(0.055 * (x - y))));
function tmRat(T, a, b) { let ra = (T.teams[a] || {}).r || 70, rb = (T.teams[b] || {}).r || 70; const sa = (T.teams[a] || {}).ssa, sb = (T.teams[b] || {}).ssa; if (sa && !sb) ra += 4; else if (sb && !sa) rb += 4; return [ra, rb]; }
function tmPmf(l) { const o = []; let p = Math.exp(-l); for (let k = 0; k < 11; k++) { o.push(p); p *= l / (k + 1); } return o; }
function tmMatchOdds(T, a, b) { const [ra, rb] = tmRat(T, a, b), A = tmPmf(tmLam(ra, rb)), B = tmPmf(tmLam(rb, ra)); let w = 0, d = 0, l = 0;
  A.forEach((pa, i) => B.forEach((pb, j) => { const p = pa * pb; if (i > j) w += p; else if (i === j) d += p; else l += p; })); const t = w + d + l; return [w / t, d / t, l / t]; }
function tmAdv(T, a, b) {        // knockout: chance each side goes through (90 minutes, extra time, then penalties)
  let ra = (T.teams[a] || {}).r || 70, rb = (T.teams[b] || {}).r || 70; const sa = (T.teams[a] || {}).ssa, sb = (T.teams[b] || {}).ssa; if (sa && !sb) ra += 6; else if (sb && !sa) rb += 6;
  const wdl = (la, lb) => { const A = tmPmf(la), B = tmPmf(lb); let w = 0, d = 0, l = 0; A.forEach((x, i) => B.forEach((y, j) => { const p = x * y; if (i > j) w += p; else if (i === j) d += p; else l += p; })); const t = w + d + l; return [w / t, d / t, l / t]; };
  const [w, d] = wdl(tmLam(ra, rb), tmLam(rb, ra)), [w2, d2] = wdl(tmLam(ra, rb) / 3, tmLam(rb, ra) / 3), pen = 0.5 + Math.max(-0.12, Math.min(0.12, (ra - rb) * 0.01));
  const p = w + d * (w2 + d2 * pen); return [p, 1 - p];
}
let TM_KO = null;
function tmKoSim(T) {           // title odds: play the rest of the bracket 4,000 times
  if (!T.ko || !T.ko.length) return null; const key = (T.t || 0) + ":" + (T.results || []).length; if (TM_KO && TM_KO.key === key) return TM_KO;
  const N = 4000, rnd = tmRng(T.results.length * 31 + 7), reach = {}, R = T.rounds || [];
  const adv = {}; const pAdv = (a, b) => adv[a + "|" + b] ||= tmAdv(T, a, b)[0];
  for (let s_ = 0; s_ < N; s_++) {
    let ties = T.ko[T.ko.length - 1].map(t => ({...t})), ri = T.ko.length - 1;
    while (ties.length) {
      const ws = ties.map(t => "w" in t ? t.w : (rnd() < pAdv(t.a, t.b) ? t.a : t.b));
      ties.forEach(t => [t.a, t.b].forEach(n => { const o = reach[n] ||= {}; o[ri] = (o[ri] || 0) + 1; }));
      if (ws.length === 1) { const o = reach[ws[0]] ||= {}; o.win = (o.win || 0) + 1; break; }
      ties = []; for (let i = 0; i < ws.length; i += 2) ties.push({a: ws[i], b: ws[i + 1]}); ri++;
    }
  }
  const out = {}; Object.entries(reach).forEach(([n, o]) => { out[n] = {win: (o.win || 0) / N}; R.forEach((r, i) => { out[n][r] = (o[i] || 0) / N; }); });
  TM_KO = {key, odds: out}; return TM_KO;
}
function tmRng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function tmPoisR(l, rnd) { const L = Math.exp(-l); let k = 0, p = 1; do { k++; p *= rnd(); } while (p > L); return k - 1; }
let TM_ODDS = null;
function tmSort(T, rows) { return rows.sort((x, y) => y.PTS - x.PTS || y.GD - x.GD || y.GF - x.GF || ((T.teams[y.t] || {}).r || 0) - ((T.teams[x.t] || {}).r || 0)); }
function tmQualify(T, tabs) {     // tabs: {L: sorted rows} -> Set of teams in the Round of 32
  const ns = T.nseconds || 0, nt = T.nthirds || 0, q = new Set(), by = i => tmSort(T, Object.values(tabs).map(r => r[i]).filter(Boolean));
  Object.values(tabs).forEach(r => { q.add(r[0].t); if (!ns) r[1] && q.add(r[1].t); });
  if (ns) by(1).slice(0, ns).forEach(x => q.add(x.t)); if (nt) by(2).slice(0, nt).forEach(x => q.add(x.t)); return q; }
function tmOdds(T) {
  const R = T.results || [], key = (T.t || 0) + ":" + R.length; if (TM_ODDS && TM_ODDS.key === key) return TM_ODDS;
  const left = []; Object.entries(T.groups || {}).forEach(([L, ts]) => TM_MD.forEach(pairs => pairs.forEach(([i, j]) => { const a = ts[i], b = ts[j]; if (a && b && !R.some(r => r.group === L && r.a === a && r.b === b)) left.push([L, a, b, ...tmRat(T, a, b)]); })));
  const base = {}; Object.entries(T.groups || {}).forEach(([L, ts]) => { base[L] = Object.fromEntries(ts.map(t => [t, {t, P: 0, W: 0, D: 0, L: 0, GF: 0, GA: 0, PTS: 0, GD: 0}])); });
  const add = (G, a, b, ga, gb) => { [[a, ga, gb], [b, gb, ga]].forEach(([t, f, ag]) => { const x = G[t]; x.P++; x.GF += f; x.GA += ag; x.GD = x.GF - x.GA; if (f > ag) { x.W++; x.PTS += 3; } else if (f === ag) { x.D++; x.PTS++; } else x.L++; }); };
  R.filter(r => r.group).forEach(r => add(base[r.group], r.a, r.b, r.ga, r.gb));
  const N = left.length ? 3000 : 1, rnd = tmRng(R.length * 7919 + 17), cnt = {};
  for (let s_ = 0; s_ < N; s_++) {
    const G = {}; for (const L in base) G[L] = Object.fromEntries(Object.entries(base[L]).map(([t, x]) => [t, {...x}]));
    left.forEach(([L, a, b, ra, rb]) => add(G[L], a, b, tmPoisR(tmLam(ra, rb), rnd), tmPoisR(tmLam(rb, ra), rnd)));
    const tabs = {}; for (const L in G) tabs[L] = tmSort(T, Object.values(G[L]));
    const q = tmQualify(T, tabs);
    for (const L in tabs) tabs[L].forEach((x, i) => { const c = cnt[x.t] ||= {w: 0, q: 0}; if (!i) c.w++; if (q.has(x.t)) c.q++; });
  }
  const odds = {}; for (const t in cnt) odds[t] = {w: cnt[t].w / N, q: cnt[t].q / N};
  // clinched / out, worked out exactly from points over every remaining result in the group
  const status = {};
  Object.entries(T.groups || {}).forEach(([L, ts]) => { const rem = left.filter(x => x[0] === L), pts0 = Object.fromEntries(ts.map(t => [t, base[L][t].PTS])); let first = new Set(ts), out = new Set(ts);
    const k = rem.length; for (let m = 0; m < 3 ** k; m++) { const pts = {...pts0}; let mm = m; rem.forEach(([, a, b]) => { const o = mm % 3; mm = Math.floor(mm / 3); if (o === 0) pts[a] += 3; else if (o === 1) { pts[a]++; pts[b]++; } else pts[b] += 3; });
      ts.forEach(t => { const above = ts.filter(u => u !== t && pts[u] >= pts[t]).length, strictly = ts.filter(u => u !== t && pts[u] > pts[t]).length; if (above > 0) first.delete(t); if (strictly < 3) out.delete(t); }); }
    ts.forEach(t => { status[t] = first.has(t) ? "won" : out.has(t) ? "out" : ""; }); });
  if (!left.length) { const tabs = {}; Object.entries(base).forEach(([L, G]) => tabs[L] = tmSort(T, Object.values(G))); const q = tmQualify(T, tabs); Object.values(tabs).flat().forEach(x => { status[x.t] = q.has(x.t) ? (status[x.t] === "won" ? "won" : "q") : "out"; }); }
  else Object.entries(odds).forEach(([t, o]) => { if (!status[t] && o.q >= 0.9995) status[t] = "q"; });
  TM_ODDS = {key, odds, status, left: left.length, base};
  return TM_ODDS;
}
const tmPct = p => p >= 1 ? "100%" : p >= 0.995 ? ">99%" : p <= 0.005 ? (p > 0 ? "<1%" : "0%") : Math.round(p * 100) + "%";
const TM_ST = {won: ["🥇", "Won the group", "st-won"], q: ["✅", "Through to the Round of 32", "st-q"], out: ["❌", "Out", "st-out"]};
function tmRace(T) {
  const O = tmOdds(T), tabs = {}; Object.entries(O.base).forEach(([L, G]) => tabs[L] = tmSort(T, Object.values(G)));
  const box = (i, n, title, why) => { const L = tmSort(T, Object.entries(tabs).map(([g, r]) => r[i] && {...r[i], g}).filter(Boolean));
    return `<div class="card tg-race"><h3>${title}</h3><p class="hint" style="margin-top:0">${why}</p><table class="tg-t"><thead><tr><th></th><th>Team</th><th>Grp</th><th>P</th><th>GD</th><th>GF</th><th>Pts</th><th>Qual</th></tr></thead><tbody>
      ${L.map((x, k) => `<tr class="${k < n ? "q" : ""}${k === n - 1 ? " cut" : ""}"><td>${k + 1}</td><td class="tg-n">${flagImg(x.t)} <a class="${T.teams[x.t] && T.teams[x.t].ssa ? "" : "tm-npc"}" href="#/nations/${encodeURIComponent(x.t)}">${esc(x.t)}</a></td><td>${x.g}</td><td>${x.P}</td><td>${x.GD > 0 ? "+" : ""}${x.GD}</td><td>${x.GF}</td><td><b>${x.PTS}</b></td><td class="tg-o">${tmPct((O.odds[x.t] || {}).q || 0)}</td></tr>`).join("")}</tbody></table></div>`; };
  if (!T.nseconds && !T.nthirds) return "";
  return `<h2 class="sec">Race for the knockouts</h2><p class="hint">All 16 group winners go through, along with the ${T.nseconds} best runners-up and the ${T.nthirds} best third-placed teams. Ranked by points, then goal difference, then goals scored.</p>
    <div class="grid g2">${T.nseconds ? box(1, T.nseconds, "Best runners-up", `Top ${T.nseconds} go through, the other ${Object.keys(tabs).length - T.nseconds} are out.`) : ""}${T.nthirds ? box(2, T.nthirds, "Best third-placed teams", `Top ${T.nthirds} go through like in real life.`) : ""}</div>`;
}
function tmGroupsFull(T) {
  const O = tmOdds(T);
  const TAGS = tmGroupTags(T), thirds = T.thirds || [], R = T.results || [];
  const form = n => R.filter(r => r.group && (r.a === n || r.b === n)).map(r => { const f = r.a === n ? r.ga : r.gb, a = r.a === n ? r.gb : r.ga; return f > a ? "W" : f < a ? "L" : "D"; });
  const nm = (n, cls = "") => `${flagImg(n)} <a class="${T.teams[n] && T.teams[n].ssa ? "" : "tm-npc"}${cls}" href="#/nations/${encodeURIComponent(n)}">${esc(n)}</a>`;
  return `<div class="tg-grid">${Object.entries(T.tables || {}).map(([L, rows]) => {
    const ts = T.groups[L] || [], rs = ts.map(n => (T.teams[n] || {}).r || 0), avg = rs.reduce((a, b) => a + b, 0) / (rs.length || 1), nssa = ts.filter(n => (T.teams[n] || {}).ssa).length;
    const done = R.filter(r => r.group === L).length;
    const fx = TM_MD.map((pairs, md) => `<div class="tg-md"><small>Matchday ${md + 1}</small>${pairs.map(([i, j]) => { const a = ts[i], b = ts[j]; if (!a || !b) return ""; const r = R.find(x => x.group === L && x.a === a && x.b === b);
      const od = r ? null : tmMatchOdds(T, a, b);
      return `<div class="tg-fx${r ? " done tmm-go" : ""}"${r ? ` data-tmm="${R.indexOf(r)}" role="button" tabindex="0" title="Match centre"` : ""}><span class="${r && r.ga > r.gb ? "w" : ""}${tmNpc(a)}">${esc(a)}</span><b>${r ? `${r.ga}–${r.gb}` : "v"}</b><span class="${r && r.gb > r.ga ? "w" : ""}${tmNpc(b)}">${esc(b)}</span></div>${od ? `<div class="tg-mo" title="${esc(a)} win · draw · ${esc(b)} win"><i style="flex:${od[0]}">${Math.round(od[0] * 100)}</i><i style="flex:${od[1]}">${Math.round(od[1] * 100)}</i><i style="flex:${od[2]}">${Math.round(od[2] * 100)}</i></div>` : ""}`; }).join("")}</div>`).join("");
    const keys = ts.filter(n => (T.teams[n] || {}).ssa).map(n => { const p = tmSquadOf(T, n)[0]; return p ? `<a href="#/player/${encodeURIComponent(p.id)}"><span class="dv-face" style="${p.img ? `background-image:url('${esc(p.img)}')` : ""}"></span><span><b>${esc(p.name)}</b><small>${flagImg(n)} ${esc(n)} · ${p.ovr}</small></span></a>` : ""; }).join("");
    return `<article class="card tg${(TAGS[L] || []).some(t => t[1] === "Group of Death") ? " death" : ""}"><header class="tg-h"><div><h3>Group ${L}</h3><small>Average ${avg.toFixed(1)} · ${nssa} SSA nation${nssa === 1 ? "" : "s"} · ${done}/6 played</small></div><div class="tm-tags">${(TAGS[L] || []).map(([ic, t, why]) => `<span title="${esc(why)}">${ic} ${esc(t)}</span>`).join("")}</div></header>
      ${(TAGS[L] || []).length ? `<p class="tg-why">${TAGS[L].map(t => esc(t[2])).join(". ")}.</p>` : ""}
      <div class="scroll"><table class="tg-t"><thead><tr><th></th><th>Team</th><th title="Team rating">Rtg</th><th>P</th><th>W</th><th>D</th><th>L</th><th>GF</th><th>GA</th><th>GD</th><th>Pts</th><th>Form</th><th title="Chance of winning the group">1st</th><th title="Chance of reaching the Round of 32">Qual</th></tr></thead><tbody>
      ${rows.map((x, i) => { const st = TM_ST[O.status[x.t]], od = O.odds[x.t] || {w: 0, q: 0}; return `<tr class="${st ? st[2] : ""}"><td>${i + 1}</td><td class="tg-n">${nm(x.t)}${T.teams[x.t] && T.teams[x.t].ssa ? ' <i class="tm-ssa" title="SSA national team">★</i>' : ""}${st ? ` <span class="tg-st ${st[2]}" title="${st[1]}">${st[0]} ${st[1].split(" ")[0] === "Through" ? "Through" : st[1]}</span>` : ""}</td><td class="tg-r">${((T.teams[x.t] || {}).r || 0).toFixed(1)}</td><td>${x.P}</td><td>${x.W}</td><td>${x.D}</td><td>${x.L}</td><td>${x.GF}</td><td>${x.GA}</td><td>${x.GD > 0 ? "+" : ""}${x.GD}</td><td><b>${x.P ? x.PTS : "–"}</b></td><td class="tg-f">${form(x.t).map(r => `<i class="f${r}">${r}</i>`).join("") || '<span class="mute">–</span>'}</td><td class="tg-o">${tmPct(od.w)}</td><td class="tg-o"><b>${tmPct(od.q)}</b></td></tr>`; }).join("")}</tbody></table></div>
      <div class="tg-fxs">${fx}</div>
      ${keys ? `<div class="tg-keys"><small>Players to watch</small><div>${keys}</div></div>` : ""}</article>`; }).join("")}</div>
    <p class="hint">${T.nseconds ? `Group winners, the ${T.nseconds} best runners-up and the ${T.nthirds} best third-placed teams go through to the Round of 32.` : "Top two in each group go through."} Rtg is the team's strength from its best XI. 1st and Qual are the chances of winning the group and of reaching the knockouts, from ${O.left ? "3,000 simulations of the games left" : "the final tables"}; the bars under each fixture are win / draw / win chances. 🥇 ✅ ❌ are settled for certain. ★ marks SSA national teams, NPC nations are in yellow.</p>${tmRace(T)}`;
}
function tmGroups(T, mini) {
  if (!mini) return tmGroupsFull(T);
  const TAGS = tmGroupTags(T);
  const nq = (T.groups && Object.keys(T.groups).length) ? 2 : 0, thirds = T.thirds || [];
  return `<div class="tm-groups${mini ? " mini" : ""}">${Object.entries(T.tables || {}).map(([L, rows]) => `<div class="card tm-g${(TAGS[L] || []).some(t => t[1] === "Group of Death") ? " death" : ""}"><header class="tm-gh"><h4>Group ${L}</h4><div class="tm-tags">${(TAGS[L] || []).map(([ic, t, why]) => `<span title="${esc(why)}">${ic} ${esc(t)}</span>`).join("")}</div></header><table><thead><tr><th></th><th>Team</th>${mini ? "" : '<th title="Played">P</th><th title="Goal difference">GD</th>'}<th>Pts</th></tr></thead><tbody>
    ${rows.map((x, i) => `<tr class="${i < nq && x.P ? "q" : thirds.includes(x.t) ? "q3" : ""}"><td>${i + 1}</td><td class="tm-gn">${flagImg(x.t)} <a class="${T.teams[x.t] && T.teams[x.t].ssa ? "" : "tm-npc"}" href="#/nations/${encodeURIComponent(x.t)}" title="${T.teams[x.t] && T.teams[x.t].ssa ? "" : "NPC nation"}">${esc(x.t)}</a>${T.teams[x.t] && T.teams[x.t].ssa ? ' <i class="tm-ssa" title="SSA national team">★</i>' : ""}</td>${mini ? "" : `<td title="${x.W}W ${x.D}D ${x.L}L">${x.P}</td><td>${x.GD > 0 ? "+" : ""}${x.GD}</td>`}<td><b>${x.P ? x.PTS : "–"}</b></td></tr>`).join("")}</tbody></table></div>`).join("")}</div>`;
}
let TM_CUR = null;
const tmNpc = n => TM_CUR && TM_CUR.teams && TM_CUR.teams[n] && !TM_CUR.teams[n].ssa ? " tm-npc" : "";
function tmMatchRow(r) {
  const sc = (r.sc || []).filter(g => g[1]);
  const ix = TM_CUR ? (TM_CUR.results || []).indexOf(r) : -1;
  return `<div class="tm-m${ix >= 0 ? " tmm-go" : ""}"${ix >= 0 ? ` data-tmm="${ix}" role="button" tabindex="0" title="Match centre"` : ""}><span class="tm-a${r.w === r.a || (!r.w && r.ga > r.gb) ? " w" : ""}${tmNpc(r.a)}">${esc(r.a)} ${flagImg(r.a)}</span><b>${r.ga}–${r.gb}</b><span class="tm-b${r.w === r.b || (!r.w && r.gb > r.ga) ? " w" : ""}${tmNpc(r.b)}">${flagImg(r.b)} ${esc(r.b)}</span>
    ${r.note ? `<small class="tm-note">${esc(r.note)}</small>` : ""}${sc.length ? `<small class="tm-sc">⚽ ${sc.map(g => `${esc(g[1])} ${g[3]}'`).join(" · ")}</small>` : ""}</div>`;
}
// ---- match centre: click any played tournament game
function tmHash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function tmMatchStats(T, r) {     // the sim only keeps the score and scorers, so the rest is built from the score and the two teams' strength, the same every time
  const rnd = tmRng(tmHash(r.stage + r.a + r.b + r.ga + r.gb)), [ra, rb] = tmRat(T, r.a, r.b), et = /aet|pens/.test(r.note || "") ? 1.33 : 1;
  const n = (m, sd) => m + (rnd() + rnd() + rnd() - 1.5) * sd;
  const posA = Math.round(Math.max(30, Math.min(70, n(50 + (ra - rb) * 1.1 - (r.ga - r.gb) * 1.5, 5))));
  const side = (g, la, pos, rt) => { const xg = Math.max(0.15, n(g * 0.45 + la * 0.4, 0.22)) * et; const shots = Math.max(g + 2, Math.round(n(xg * 4.5 + 5, 2) * (pos / 50) ** 0.3));
    const sot = Math.min(shots, Math.max(g, Math.round(n(shots * 0.37, 1)))), passes = Math.round(n(pos * 9.2 * et, 25)), acc = Math.round(Math.max(68, Math.min(92, n(74 + (rt - 70) * 0.6 + (pos - 50) * 0.15, 2))));
    return {pos, xg: xg.toFixed(2), shots, sot, passes, acc, corners: Math.max(0, Math.round(n(shots * 0.4, 1.3))), fouls: Math.max(4, Math.round(n(12 - (pos - 50) * 0.08, 2.5))), yel: Math.max(0, Math.round(n(1.7, 1.1))), off: Math.max(0, Math.round(n(1.8, 1.2))), saves: 0}; };
  const A = side(r.ga, tmLam(ra, rb), posA, ra), B = side(r.gb, tmLam(rb, ra), 100 - posA, rb);
  A.saves = Math.max(0, B.sot - r.gb); B.saves = Math.max(0, A.sot - r.ga);
  return [A, B];
}
function tmXi(T, n) { const ps = tmSquadOf(T, n); if (!ps.length) return []; const [xi] = currentXi({name: n}, ps); return (xi || []).map(([pos, sl]) => ({p: sl ? sl[0] : null, pos})); }
const TM_VENUES = {wc: [["Santiago Bernabéu", "Madrid", 83186], ["Spotify Camp Nou", "Barcelona", 104600], ["Riyadh Air Metropolitano", "Madrid", 70460], ["Estádio da Luz", "Lisbon", 64642], ["Estádio do Dragão", "Porto", 50033], ["Grand Stade Hassan II", "Casablanca", 115000], ["Stade Ibn Batouta", "Tangier", 75600], ["San Mamés", "Bilbao", 53289], ["Estadio La Cartuja", "Seville", 70000], ["Stade Prince Moulay Abdellah", "Rabat", 68700], ["Estadio de Gran Canaria", "Las Palmas", 44000], ["José Alvalade", "Lisbon", 50095]]};
const TM_FINAL_VENUE = {wc: ["Santiago Bernabéu", "Madrid", 83186]};
function tmMatchCentre(ix) {
  const T = TM_CUR, r = T && (T.results || [])[ix]; if (!r) return;
  const key = Object.keys(D.tourney || {}).find(k => D.tourney[k] === T) || "wc", th = TM[key] || {};
  const rnd = tmRng(tmHash("mc" + r.stage + r.a + r.b)), nz = sd => (rnd() + rnd() + rnd() - 1.5) * sd;
  const [A, B] = tmMatchStats(T, r), od = tmMatchOdds(T, r.a, r.b), win = r.w || (r.ga > r.gb ? r.a : r.gb > r.ga ? r.b : null);
  const ET = /aet|pens/.test(r.note || ""), FT = ET ? 120 : 90;
  const goals = (r.sc || []).slice().sort((x, y) => (x[3] || 0) - (y[3] || 0));
  const ht = [goals.filter(g => g[0] === r.a && g[3] <= 45).length, goals.filter(g => g[0] === r.b && g[3] <= 45).length];
  const ft90 = [goals.filter(g => g[0] === r.a && g[3] <= 90).length, goals.filter(g => g[0] === r.b && g[3] <= 90).length];
  const vs = TM_VENUES[key] || [], ven = r.stage === "Final" && TM_FINAL_VENUE[key] ? TM_FINAL_VENUE[key] : vs.length ? vs[tmHash(r.a + r.b + r.stage) % vs.length] : null;
  const att = ven ? Math.round(ven[2] * (0.86 + rnd() * 0.13)) : 0;
  // lineups + player ratings (built from the result, the same every time)
  const side = (n, gf, ga, S, won, lost) => { const xi = tmXi(T, n), ssa = (T.teams[n] || {}).ssa;
    const rows = (xi.length ? xi : ["GK", "RB", "CB", "CB", "LB", "CM", "CM", "CM", "RW", "ST", "LW"].map(pos => ({p: null, pos}))).map(x => ({...x, g: 0, a: 0, y: 0}));
    const find = nm => { let x = rows.find(y => y.p && y.p.name === nm); if (!x) { const p = findP(nm); x = {p, pos: p ? ((p.nt || {}).pos || p.pos) : "", g: 0, a: 0, y: 0, sub: true, nm}; rows.push(x); } return x; };
    goals.filter(g => g[0] === n).forEach(g => { if (g[1]) find(g[1]).g++; if (g[2]) find(g[2]).a++; });
    for (let k = 0; k < S.yel; k++) { const c = rows.filter(x => !x.sub && x.pos !== "GK"); if (c.length) { const x = c[Math.floor(rnd() * c.length)]; x.y++; x.ym = x.ym || Math.floor(10 + rnd() * (FT - 12)); } }
    rows.forEach(x => { const ovr = x.p ? x.p.ovr : 70, def = /GK|CB|LB|RB|WB/.test(x.pos);
      let v = 6.4 + (ovr - 76) * 0.025 + (won ? 0.35 : lost ? -0.3 : 0) + x.g * 1.05 + x.a * 0.6 - x.y * 0.15 + nz(0.35);
      if (x.pos === "GK") v += S.saves * 0.18 - gf * 0 - ga * 0.28 + (ga ? 0 : 0.5); else if (def) v += (ga ? -ga * 0.12 : 0.35);
      if (x.sub) v -= 0.3; x.r = Math.max(4.6, Math.min(10, Math.round(v * 10) / 10)); });
    return rows; };
  const RA = side(r.a, r.ga, r.gb, A, win === r.a, win === r.b), RB = side(r.b, r.gb, r.ga, B, win === r.b, win === r.a);
  const named = [...RA.map(x => [x, r.a]), ...RB.map(x => [x, r.b])].filter(([x]) => x.p || x.nm);
  const motmP = named.sort((x, y) => y[0].r - x[0].r)[0];
  const cards = []; [[RA, r.a], [RB, r.b]].forEach(([rows, n]) => rows.forEach(x => { if (x.y) cards.push([n, x.p ? x.p.name : "NPC", x.ym]); }));
  const ev = [...goals.map(g => ({t: g[0], m: g[3] || 0, k: "g", g})), ...cards.map(c => ({t: c[0], m: c[2], k: "y", c}))].sort((x, y) => x.m - y.m);
  const pl = nm => { const p = nm && findP(nm); return nm ? (p ? `<a href="#/player/${encodeURIComponent(p.id)}">${esc(nm)}</a>` : esc(nm)) : `<span class="mute">NPC</span>`; };
  let sa = 0, sb = 0;
  const evHtml = ev.map(e => { if (e.k === "g") { e.t === r.a ? sa++ : sb++; }
    const body = e.k === "g" ? `<span class="tmm-ic">⚽</span><span><b>${pl(e.g[1])}</b>${e.g[2] ? `<small>assist ${pl(e.g[2])}</small>` : ""}</span><em class="tmm-run">${sa}–${sb}</em>` : `<span class="tmm-ic tmm-yc"></span><span><b>${pl(e.c[1] === "NPC" ? "" : e.c[1])}</b><small>yellow card</small></span>`;
    return `<li class="${e.t === r.a ? "h" : "a"}${e.k === "y" ? " yc" : ""}"><span class="tmm-min">${e.m > 90 && e.m <= 120 && !ET ? "90+" + (e.m - 90) : e.m}'</span><span class="tmm-ev">${body}</span></li>`; });
  if (ev.some(e => e.m > 45)) { const k = ev.findIndex(e => e.m > 45); evHtml.splice(k < 0 ? evHtml.length : k, 0, `<li class="tmm-div"><span>Half-time ${ht[0]}–${ht[1]}</span></li>`); }
  if (ET && ev.some(e => e.m > 90)) { const k = ev.findIndex(e => e.m > 90); evHtml.splice(k + (ev.some(e => e.m > 45) ? 1 : 0), 0, `<li class="tmm-div"><span>90 minutes ${ft90[0]}–${ft90[1]} · extra time</span></li>`); }
  const track = `<div class="tmm-track"><div class="tmm-bar">${[45, ...(ET ? [90, 105] : [])].map(m => `<span class="tmm-tick" style="left:${m / FT * 100}%"><small>${m === 45 ? "HT" : m === 90 ? "90'" : ""}</small></span>`).join("")}
      ${ev.map(e => `<span class="tmm-dot ${e.t === r.a ? "h" : "a"} ${e.k}" style="left:${Math.min(99, e.m / FT * 100)}%" title="${e.m}' ${esc(e.k === "g" ? (e.g[1] || "Goal") : e.c[1] + " (yellow)")}">${e.k === "g" ? "⚽" : ""}</span>`).join("")}</div><div class="tmm-ends"><small>0'</small><small>${FT}'</small></div></div>`;
  const bar = (l, a, b, fmt = x => x, pct) => { const na = parseFloat(a), nb = parseFloat(b), t = na + nb || 1, lead = na > nb ? "h" : nb > na ? "a" : ""; return `<div class="tmm-st ${lead}"><b>${fmt(a)}</b><span>${l}</span><b>${fmt(b)}</b><i><em style="flex:${pct ? na : na / t * 100}"></em><em style="flex:${pct ? nb : nb / t * 100}"></em></i></div>`; };
  const big = [Math.max(r.ga, Math.round(A.sot * 0.45 + nz(0.8))), Math.max(r.gb, Math.round(B.sot * 0.45 + nz(0.8)))];
  const tck = [Math.round(14 + (50 - A.pos) * 0.2 + nz(3)), Math.round(14 + (50 - B.pos) * 0.2 + nz(3))];
  const rcls = v => v >= 8 ? "r-hi" : v >= 7 ? "r-good" : v >= 6.3 ? "r-ok" : "r-lo";
  const lineup = (n, rows) => `<div class="tmm-lu"><h5>${flagImg(n)} ${esc(n)} <small>${(T.teams[n] || {}).ssa ? "" : "NPC nation"}</small></h5><ol>${rows.map(x => `<li class="${x.sub ? "sub" : ""}"><span class="tmm-pos">${esc(x.sub ? "SUB" : x.pos)}</span><span class="tmm-nm">${x.p ? `<a href="#/player/${encodeURIComponent(x.p.id)}">${esc(x.p.name)}</a>` : x.nm ? esc(x.nm) : `<span class="mute">NPC</span>`}${"⚽".repeat(x.g)}${x.a ? `<i class="tmm-as" title="${x.a} assist${x.a > 1 ? "s" : ""}">🅰${x.a > 1 ? "×" + x.a : ""}</i>` : ""}${x.y ? `<i class="tmm-yc sm"></i>` : ""}${motmP && motmP[0] === x ? " ⭐" : ""}</span><b class="tmm-rt ${rcls(x.r)}">${x.r.toFixed(1)}</b></li>`).join("")}</ol></div>`;
  // what this result means
  let after = "";
  if (r.group) { const L = r.group, ts = T.groups[L] || [], upto = (T.results || []).slice(0, ix + 1).filter(x => x.group === L), rows = Object.fromEntries(ts.map(t => [t, {t, P: 0, GD: 0, GF: 0, PTS: 0}]));
    upto.forEach(x => [[x.a, x.ga, x.gb], [x.b, x.gb, x.ga]].forEach(([t, f, a]) => { const o = rows[t]; o.P++; o.GF += f; o.GD += f - a; o.PTS += f > a ? 3 : f === a ? 1 : 0; }));
    const tb = tmSort(T, Object.values(rows));
    after = `<div class="tmm-box"><h4>Group ${L} after this game</h4><table class="tg-t"><thead><tr><th></th><th>Team</th><th>P</th><th>GD</th><th>Pts</th></tr></thead><tbody>${tb.map((x, k) => `<tr class="${x.t === r.a || x.t === r.b ? "tmm-me" : ""}"><td>${k + 1}</td><td class="tg-n">${flagImg(x.t)} ${esc(x.t)}</td><td>${x.P}</td><td>${x.GD > 0 ? "+" : ""}${x.GD}</td><td><b>${x.PTS}</b></td></tr>`).join("")}</tbody></table></div>`; }
  else if (win) { const ri = (T.rounds || []).indexOf(r.stage), nxt = T.ko[ri + 1], tie = nxt && nxt.find(t => t.a === win || t.b === win), opp = tie ? (tie.a === win ? tie.b : tie.a) : null, rest = (T.rounds || [])[ri + 1];
    after = `<div class="tmm-box tmm-next"><h4>${r.stage === "Final" ? "🏆 Champions" : "What's next"}</h4>${r.stage === "Final" ? `<p class="tmm-champ">${flagImg(win)} <b>${esc(win)}</b> win the ${esc(T.name)}${T.edition ? " " + esc(T.edition) : ""}.</p>` : `<p>${flagImg(win)} <b>${esc(win)}</b> go through to the <b>${esc(rest || "next round")}</b>${opp ? ` and face ${flagImg(opp)} <b>${esc(opp)}</b>${"w" in tie ? ` (${tie.w === win ? "won" : "lost"} ${tie.a === win ? tie.ga : tie.gb}–${tie.a === win ? tie.gb : tie.ga})` : ""}` : ""}.</p><p class="hint">${esc(win === r.a ? r.b : r.a)} are out.</p>`}</div>`; }
  const prev = (T.results || []).slice(0, ix);
  const road = n => prev.filter(x => x.a === n || x.b === n).map(x => { const f = x.a === n ? x.ga : x.gb, a = x.a === n ? x.gb : x.ga, o = x.a === n ? x.b : x.a, res = x.w ? (x.w === n ? "W" : "L") : f > a ? "W" : f < a ? "L" : "D"; return `<span class="f${res}" title="${esc(x.stage)}: ${f}–${a} v ${esc(o)}">${res}</span>`; }).join("");
  const team = (n, rt) => `<a class="tmm-t${win === n ? " w" : win ? " l" : ""}${tmNpc(n)}" href="#/nations/${encodeURIComponent(n)}"><span class="nt-ball">${flagImg(n)}</span><b>${esc(n)}</b><small>${((T.teams[n] || {}).r || 0).toFixed(1)} rated${(T.teams[n] || {}).ssa ? "" : " · NPC"}</small></a>`;
  const ov = document.createElement("div"); ov.className = "tmm-ov"; ov.dataset.tm = key; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true"); ov.setAttribute("aria-label", `${r.a} ${r.ga}–${r.gb} ${r.b}`);
  ov.innerHTML = `<div class="tmm card"><button class="tmm-x" type="button" aria-label="Close">✕</button>
    <header class="tmm-hero" style="${th.banner ? `--tb:url('${th.banner}')` : ""}"><div class="tmm-top">${th.logo ? `<img src="${th.logo}" alt="">` : `<span>${th.ic || "🏆"}</span>`}<div><b>${esc(T.name)}${T.edition ? " " + esc(T.edition) : ""}</b><small>${esc(r.stage.replace("MD", "Matchday "))}</small></div></div>
      <div class="tmm-sb">${team(r.a)}<div class="tmm-sc"><b>${r.ga}<i>–</i>${r.gb}</b><small>${r.note ? esc(r.note.replace(/^aet$/, "After extra time").replace(/(\d+-\d+) pens/, "$1 on penalties")) : "Full time"}</small><small class="tmm-ht">HT ${ht[0]}–${ht[1]}${ET ? ` · 90' ${ft90[0]}–${ft90[1]}` : ""}</small></div>${team(r.b)}</div>
      ${ven ? `<p class="tmm-ven">🏟️ ${esc(ven[0])}, ${esc(ven[1])} · ${att.toLocaleString("en-GB")} fans</p>` : ""}</header>
    <div class="tmm-body">
      ${track}
      ${ev.length ? `<ul class="tmm-tl">${evHtml.join("")}</ul>` : `<p class="hint tmm-nil">Goalless.</p>`}
      ${motmP ? `<div class="tmm-motm"><span class="dv-face" style="${motmP[0].p && motmP[0].p.img ? `background-image:url('${esc(motmP[0].p.img)}')` : ""}"></span><div><small>⭐ Player of the match</small><b>${esc(motmP[0].p ? motmP[0].p.name : motmP[0].nm)}</b><span>${flagImg(motmP[1])} ${esc(motmP[1])} · ${[motmP[0].g ? `${motmP[0].g} goal${motmP[0].g > 1 ? "s" : ""}` : "", motmP[0].a ? `${motmP[0].a} assist${motmP[0].a > 1 ? "s" : ""}` : ""].filter(Boolean).join(", ") || esc(motmP[0].pos)}</span></div><b class="tmm-rt big ${rcls(motmP[0].r)}">${motmP[0].r.toFixed(1)}</b></div>` : ""}
      <div class="tmm-grid"><div class="tmm-box"><h4>Match stats</h4><div class="tmm-legend"><span>${flagImg(r.a)} ${esc(r.a)}</span><span>${esc(r.b)} ${flagImg(r.b)}</span></div>
        ${bar("Possession", A.pos, B.pos, x => x + "%", true)}${bar("Expected goals", A.xg, B.xg)}${bar("Shots", A.shots, B.shots)}${bar("On target", A.sot, B.sot)}${bar("Big chances", big[0], big[1])}${bar("Saves", A.saves, B.saves)}${bar("Passes", A.passes, B.passes)}${bar("Pass accuracy", A.acc, B.acc, x => x + "%", true)}${bar("Tackles", tck[0], tck[1])}${bar("Corners", A.corners, B.corners)}${bar("Fouls", A.fouls, B.fouls)}${bar("Offsides", A.off, B.off)}${bar("Yellow cards", A.yel, B.yel)}</div>
        <div class="tmm-col">${after}
          <div class="tmm-box"><h4>Before kick-off</h4><div class="tg-mo tmm-odds"><i style="flex:${od[0]}">${Math.round(od[0] * 100)}%</i><i style="flex:${od[1]}">${Math.round(od[1] * 100)}%</i><i style="flex:${od[2]}">${Math.round(od[2] * 100)}%</i></div><p class="hint" style="margin:4px 0 10px">${esc(r.a)} win · draw · ${esc(r.b)} win${win && od[win === r.a ? 0 : 2] < 0.3 ? ` · <b>an upset</b>` : ""}</p>
            ${road(r.a) || road(r.b) ? `<div class="tmm-road"><span>${esc(r.a)}</span><span class="tg-f">${road(r.a) || "–"}</span><span>${esc(r.b)}</span><span class="tg-f">${road(r.b) || "–"}</span></div>` : `<p class="hint">Both teams' first game of the tournament.</p>`}</div></div></div>
      <div class="tmm-box tmm-lus"><h4>Lineups and ratings</h4><div class="tmm-xis">${lineup(r.a, RA)}${lineup(r.b, RB)}</div></div>
    </div></div>`;
  const close = () => { ov.remove(); document.removeEventListener("keydown", escK); }, escK = e => { if (e.key === "Escape") close(); };
  ov.addEventListener("click", e => { if (e.target === ov || e.target.closest(".tmm-x") || e.target.closest("a")) close(); });
  document.addEventListener("keydown", escK); document.body.appendChild(ov); ov.querySelector(".tmm-x").focus();
}
document.addEventListener("click", e => { const t = e.target.closest && e.target.closest("[data-tmm]"); if (t && !e.target.closest("a")) tmMatchCentre(+t.dataset.tmm); });
document.addEventListener("keydown", e => { if ((e.key === "Enter" || e.key === " ") && e.target.dataset && e.target.dataset.tmm != null) { e.preventDefault(); tmMatchCentre(+e.target.dataset.tmm); } });
// Tournament squads: nations with more than 15 called up pick the 15-18 they take
let TSQ = {};
function tmSquads(key, T) {
  const need = T.need || [], sq = T.squads || {}, done = need.filter(n => sq[n]).length, started = T.stage !== "squads";
  const nats = Object.keys(T.teams || {}).filter(n => T.teams[n].ssa).sort((a, b) => (need.includes(b) - need.includes(a)) || a.localeCompare(b));
  const card = n => { const all = (D.nations[n] ? ntSquad(n) : []), req = need.includes(n), pick = sq[n], mine = canNation(n) && !started;
    const sel = TSQ[n] || (pick ? pick.slice() : []), cnt = sel.length, ok = cnt >= T.sqmin && cnt <= T.sqmax;
    const status = !req ? `<span class="tsq-s ok">Whole squad goes (${all.length})</span>` : pick ? `<span class="tsq-s ok">✓ ${pick.length} picked${(T.auto || []).includes(n) ? " (auto)" : ""}</span>` : `<span class="tsq-s wait">⏳ Waiting for a squad</span>`;
    return `<article class="card tsq${req && !pick ? " wait" : ""}"><header><span class="nt-ball tsq-flag">${flagImg(n)}</span><div><b>${esc(n)}</b><small>${all.length} called up${D.nations[n] && D.nations[n].manager ? " · " + esc(D.nations[n].manager) : ""}</small></div>${status}</header>
      ${req && mine ? `<p class="hint">Pick ${T.sqmin} to ${T.sqmax} players to take to the ${esc(T.name)}. <b class="${ok ? "up" : ""}">${cnt} picked</b></p>
        <div class="trn-sq">${all.map(p => { const on = sel.includes(p.name); return `<label class="trn-p${on ? " on" : ""}"><input type="checkbox" data-tsq="${esc(n)}" data-tsqp="${esc(p.name)}"${on ? " checked" : ""}><b>${esc(p.name)}</b><small>${esc((p.pos || "").split("/")[0])} · ${p.ovr}</small></label>`; }).join("")}</div>
        <p class="tsq-go"><button class="btn sm" type="button" data-tsqgo="${esc(n)}"${ok ? "" : " disabled"}>${pick ? "Update the squad" : "Send the squad"}</button> <button class="opt sm" type="button" data-tsqbest="${esc(n)}">Pick my best ${T.sqmax}</button> <span class="status" data-tsqst="${esc(n)}"></span></p>`
      : pick ? `<p class="tsq-names">${pick.map(x => `<span>${esc(x)}</span>`).join("")}</p>` : ""}</article>`; };
  return `<div class="card tsq-head"><b>${started ? "Squads are locked" : `Call-ups: ${done} of ${need.length} squads in`}</b><span class="hint">${started ? "Squads were locked when the groups were drawn." : `Nations with more than 15 called-up players choose ${T.sqmin} to ${T.sqmax} to take. The groups are drawn once every squad is in, so the squad you pick decides your pot (staff can draw without waiting, then the best ${T.sqmax} are picked automatically).`}</span></div>
    <div class="tsq-grid">${nats.map(card).join("")}</div>`;
}
// Team of the Tournament for an international tournament: national rating, goals, assists and how far the team got
// ---- toughest road: how hard each team's tournament was, from every game they played
const TM_STAGE_W = {"Round of 32": 1.2, "Round of 16": 1.35, "Quarter-Final": 1.55, "Semi-Final": 1.75, "Final": 2};
let TM_ROAD_ONLY = "";
function tmRoad(T) {
  const R = T.results || [], gAvg = {}; Object.entries(T.groups || {}).forEach(([L, ts]) => gAvg[L] = ts.reduce((a, n) => a + ((T.teams[n] || {}).r || 0), 0) / ts.length);
  const ranks = Object.values(gAvg).sort((a, b) => b - a), out = {};
  const rs = Object.values(T.teams || {}).map(t => t.r || 70), mean = rs.reduce((a, b) => a + b, 0) / (rs.length || 1), sd = Math.sqrt(rs.reduce((a, b) => a + (b - mean) ** 2, 0) / (rs.length || 1)) || 4;
  R.forEach(r => [[r.a, r.b, r.ga, r.gb], [r.b, r.a, r.gb, r.ga]].forEach(([me_, op, f, a]) => {
    const o = out[me_] ||= {n: me_, games: 0, wsum: 0, hsum: 0, oppR: 0, toughest: null, upsets: 0, close: 0, et: 0, pens: 0, w: 0, d: 0, l: 0, xp: 0, pts: 0};
    const ko = !r.group, w = ko ? (TM_STAGE_W[r.stage] || 1.3) : 1, opR = (T.teams[op] || {}).r || 70;
    let pExp; if (ko) pExp = tmAdv(T, me_, op)[0]; else { const [pw, pd] = tmMatchOdds(T, me_, op); pExp = pw + pd * 0.5; }
    const won = ko ? r.w === me_ : f > a, drew = !ko && f === a;
    o.games++; o.wsum += w; o.hsum += w * Math.max(0, Math.min(100, 50 + 16 * (opR - mean) / sd)); if (ko) o.ko = (o.ko || 0) + 1; o.oppR += opR; o.xp += pExp; o.pts += won ? 1 : drew ? 0.5 : 0;
    if (!o.toughest || opR > o.toughest[1]) o.toughest = [op, opR, r.stage, `${f}–${a}`];
    if (won && pExp < 0.4) o.upsets++; if (Math.abs(f - a) <= 1) o.close++; if (/aet/.test(r.note || "")) o.et++; if (/pens/.test(r.note || "")) o.pens++;
    won ? o.w++ : drew ? o.d++ : o.l++; }));
  const reach = {}; (T.ko || []).forEach((rnd, i) => rnd.forEach(t => { reach[t.a] = reach[t.b] = T.rounds[i]; })); if (T.champion) reach[T.champion] = "Champions";
  const grpOf = n => Object.keys(T.groups || {}).find(L => (T.groups[L] || []).includes(n));
  const L = Object.values(out).filter(o => (T.teams[o.n] || {}).ssa).map(o => { const g = grpOf(o.n), gr = g ? ranks.indexOf(gAvg[g]) : 8, grpBonus = Math.max(0, (8 - gr)) * 0.6;
    const base = o.hsum / o.wsum;      // how strong the teams they faced were, compared with the whole field, knockout games counting more
    const idx = Math.max(0, Math.min(100, base * 0.72 + (o.ko || 0) * 3.2 + grpBonus + o.close * 0.8 + o.et * 1.2 + o.pens * 2 + o.upsets * 1.5));
    return {...o, g, idx, avgOpp: o.oppR / o.games, reach: reach[o.n] || "Group stage", over: o.pts - o.xp}; }).sort((a, b) => b.idx - a.idx);
  const pct = x => L.filter(y => y.idx > x).length / L.length;      // grades go by where a team sits in the field
  const grade = x => { const p = pct(x); return p < 0.05 ? "A+" : p < 0.15 ? "A" : p < 0.3 ? "B+" : p < 0.5 ? "B" : p < 0.7 ? "C+" : p < 0.85 ? "C" : p < 0.95 ? "D" : "E"; };
  const blurb = x => { const b = [];
    if (x.reach === "Champions") b.push("won it all"); else if (x.reach !== "Group stage") b.push(`reached the ${x.reach}`); else b.push("went out in the groups");
    if (x.upsets) b.push(`${x.upsets} upset${x.upsets > 1 ? "s" : ""} along the way`); if (x.pens) b.push(`${x.pens} shootout${x.pens > 1 ? "s" : ""}`); else if (x.et) b.push(`${x.et} game${x.et > 1 ? "s" : ""} to extra time`);
    if (x.over >= 1) b.push("beat expectations"); else if (x.over <= -1) b.push("fell short of expectations");
    return b.join(", ").replace(/^./, c => c.toUpperCase()) + "."; };
  const rows = L;
  if (!rows.length) return `<div class="empty card">No games played yet.</div>`;
  const top = rows.slice(0, 3);
  return `<header class="tr-head"><div><h2 class="sec">Toughest roads</h2><p class="hint">How hard each SSA nation's tournament has been (NPC nations aren't graded). Every game counts: how strong the opponent was compared with the whole field, weighted up the further into the knockouts it was. On top: every knockout round survived, how tough their group was, upsets they pulled off, close games, extra time and shootouts. Grades go by where they sit in the field: A+ is the hardest road.</p></div>
</header>
    <div class="tr-top">${top.map((x, i) => `<div class="card tr-pod p${i + 1}"><span class="tr-grade g-${grade(x.idx).replace("+", "p")}">${grade(x.idx)}</span><span class="nt-ball">${flagImg(x.n)}</span><b class="${tmNpc(x.n).trim()}">${esc(x.n)}</b><small>${esc(x.reach)} · ${x.w}W ${x.d}D ${x.l}L</small><em>${x.idx.toFixed(1)}<small>difficulty</small></em><p>${esc(blurb(x))}</p></div>`).join("")}</div>
    <div class="card tr-tbl"><div class="scroll"><table class="tg-t"><thead><tr><th></th><th>Team</th><th>Grade</th><th>Index</th><th>Went to</th><th>Games</th><th>W-D-L</th><th title="Average rating of the teams they played">Avg opp</th><th>Toughest opponent</th><th title="Won a game they were expected to lose">Upsets</th><th title="Decided by one goal or less">Close</th><th title="Results against expectations">vs exp.</th></tr></thead><tbody>
    ${rows.map((x, i) => `<tr><td>${i + 1}</td><td class="tg-n">${flagImg(x.n)} <a class="${tmNpc(x.n).trim()}" href="#/nations/${encodeURIComponent(x.n)}">${esc(x.n)}</a>${(T.teams[x.n] || {}).ssa ? ' <i class="tm-ssa">★</i>' : ""}</td><td><span class="tr-grade sm g-${grade(x.idx).replace("+", "p")}">${grade(x.idx)}</span></td><td><b>${x.idx.toFixed(1)}</b><i class="tr-bar"><i style="width:${x.idx}%"></i></i></td><td>${esc(x.reach)}</td><td>${x.games}</td><td>${x.w}-${x.d}-${x.l}</td><td>${x.avgOpp.toFixed(1)}</td><td class="tg-n">${flagImg(x.toughest[0])} ${esc(x.toughest[0])} <small class="mute">${esc(x.toughest[3])}, ${esc(x.toughest[2].replace(/^Group (\w) · MD/, "Grp $1 MD"))}</small></td><td>${x.upsets || ""}</td><td>${x.close || ""}</td><td class="${x.over >= 0.5 ? "up" : x.over <= -0.5 ? "down" : ""}">${x.over > 0 ? "+" : ""}${x.over.toFixed(1)}</td></tr>`).join("")}</tbody></table></div></div>`;
}
document.addEventListener("click", e => { const b = e.target.closest && e.target.closest("[data-troad]"); if (b) { TM_ROAD_ONLY = b.dataset.troad; keepY(route); } });
let WCF = {q: "", only: ""};
function tmForm(T) {
  const R = T.wcform; if (!R) return `<div class="empty card">${T.champion ? "Not applied yet. Staff: use Put it in the Record Books (or Apply World Cup form) in the staff panel." : "This fills in once the tournament is over: every OC who played gets a grade that moves his value straight away and his rating at the next summer development."}</div>`;
  const q = norm(WCF.q), rows = R.filter(r => (!WCF.only || (WCF.only === "up" ? r.d > 0 : WCF.only === "down" ? r.d < 0 : r.d === 0)) && (!q || norm(r.n + " " + r.nation + " " + r.club).includes(q)));
  const up = R.filter(r => r.d > 0).length, dn = R.filter(r => r.d < 0).length, vsum = R.reduce((a, r) => a + (r.v1 - r.v0), 0);
  return `<header class="pl-hero"><div><h2 class="sec" style="margin:0">How the World Cup changed them</h2><p class="sub">Every OC who played was graded on goals, assists, clean sheets, how far his country went and their results, with young players gaining more and veterans dropping harder. Values have already moved; the rating change happens at the next summer development and shows in the Development tab then.</p></div>
      <div class="pl-stats"><span><b class="up">${up}</b><small>going up</small></span><span><b class="down">${dn}</b><small>going down</small></span><span><b>${vsum >= 0 ? "+" : ""}${money(vsum)}</b><small>value change</small></span></div></header>
    <div class="dv-filters"><div class="seg">${[["", "Everyone"], ["up", "📈 Rising"], ["down", "📉 Falling"], ["eq", "➖ Same"]].map(([k, l]) => `<button type="button" data-wcf="${k}" class="${WCF.only === k ? "on" : ""}">${l}</button>`).join("")}</div><input id="wcf-q" placeholder="Search a player, nation or club" value="${esc(WCF.q)}"></div>
    <div class="card nf-tbl"><table><thead><tr><th>Player</th><th>Nation</th><th>At the tournament</th><th>Rating now</th><th>Summer</th><th>Value</th></tr></thead><tbody>
    ${rows.map(r => { const p = D.players.find(x => x.id === r.id); return `<tr><td><span class="dv-face" style="${p && p.img ? `background-image:url('${esc(p.img)}')` : ""}"></span><a href="#/player/${encodeURIComponent(r.id)}">${esc(r.n)}</a><small>${esc(r.club)}</small></td><td>${flagImg(r.nation)} ${esc(r.nation)}</td><td class="nf-why">${esc(r.why)}</td><td>${r.o}</td>
      <td><i class="nf-d ${r.d > 0 ? "up" : r.d < 0 ? "down" : ""}">${r.d > 0 ? "▲" + r.d : r.d < 0 ? "▼" + -r.d : "="}</i>${r.d ? ` <small class="mute">→ ${r.o + r.d}</small>` : ""}</td><td>${money(r.v1)} ${r.v1 !== r.v0 ? `<small class="${r.v1 > r.v0 ? "up" : "down"}">${r.v1 > r.v0 ? "+" : ""}${Math.round((r.v1 / Math.max(1, r.v0) - 1) * 100)}%</small>` : ""}</td></tr>`; }).join("") || `<tr><td colspan="6" class="hint">Nobody matches.</td></tr>`}</tbody></table></div>`;
}
document.addEventListener("click", e => { const b = e.target.closest && e.target.closest("[data-wcf]"); if (b) { WCF.only = b.dataset.wcf; keepY(route); } });
document.addEventListener("input", e => { if (e.target && e.target.id === "wcf-q") { clearTimeout(e.target._t); e.target._t = setTimeout(() => { WCF.q = e.target.value; keepY(route); const n = $("#wcf-q"); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }, 220); } });
function tmTott(T) {
  const reach = {}; Object.keys(T.teams || {}).forEach(n => reach[n] = 0);
  (T.ko || []).forEach((rnd, i) => rnd.forEach(t => { reach[t.a] = Math.max(reach[t.a] || 0, i + 1); reach[t.b] = Math.max(reach[t.b] || 0, i + 1); }));
  if (T.champion) reach[T.champion] = (T.ko || []).length + 1;
  const G = {}, A = {}, GP = {}, CS = {};
  (T.results || []).forEach(r => { [r.a, r.b].forEach(t => GP[t] = (GP[t] || 0) + 1); if (!r.gb) CS[r.a] = (CS[r.a] || 0) + 1; if (!r.ga) CS[r.b] = (CS[r.b] || 0) + 1;
    (r.sc || []).forEach(([t, s_, a]) => { if (s_) G[s_ + "|" + t] = (G[s_ + "|" + t] || 0) + 1; if (a) A[a + "|" + t] = (A[a + "|" + t] || 0) + 1; }); });
  const pool = [];
  Object.keys(T.teams || {}).filter(n => T.teams[n].ssa && D.nations[n]).forEach(n => { const starters = new Set(tmXi(T, n).filter(x => x.p).map(x => x.p.name));
    tmSquadOf(T, n).forEach(p => { const pos = String((p.nt || {}).pos || p.pos || "").split(/[\/,]/)[0].trim().toUpperCase(), line = irkLine(pos), k = p.name + "|" + n, g = G[k] || 0, a = A[k] || 0, st = starters.has(p.name);
      let sc = g * 3 + a * 2 + (reach[n] || 0) * 2.2 + p.ovr * 0.25 + (line === "GK" ? (CS[n] || 0) * 2.5 : line === "DEF" ? (CS[n] || 0) * 1.5 : 0);
      if (!st && !g && !a) sc *= 0.5;
      pool.push({p, n, pos, line, sc, g, a, st, ball: g * 3 + a * 2 + (reach[n] || 0) * 1.5, cs: CS[n] || 0, gp: st ? GP[n] || 0 : 0}); }); });
  if (!pool.length) return `<div class="empty card">No SSA national teams in this tournament.</div>`;
  const take = (line, k, prefer) => { const L = pool.filter(x => x.line === line && !x.used).sort((a, b) => b.sc - a.sc), out = [];
    for (const want of prefer) { const i = L.findIndex(x => !x.used && want.includes(x.pos)); if (i >= 0) { L[i].used = true; out.push([out.length, L[i], want[0]]); } }
    while (out.length < k) { const x = L.find(y => !y.used); if (!x) break; x.used = true; out.push([out.length, x, x.pos]); } return out; };
  const gk = take("GK", 1, [["GK"]]), df = take("DEF", 4, [["LB", "LWB"], ["CB"], ["CB"], ["RB", "RWB"]]), md = take("MID", 3, [["CDM", "CM"], ["CM", "CAM"], ["CAM", "CM"]]), at = take("ATT", 3, [["LW", "LM"], ["ST", "CF"], ["RW", "RM"]]);
  const xi = [...gk, ...df, ...md, ...at], shape = xi.map(x => x[2] === "CF" ? "ST" : x[2]), ps = xi.map(x => x[1].p);
  const bench = [...take("GK", 1, []), ...take("DEF", 2, []), ...take("MID", 2, []), ...take("ATT", 2, [])];
  // individual awards (the record books ones once it's saved)
  const ballL = pool.filter(x => x.g || x.a).sort((a, b) => b.ball - a.ball || b.g - a.g);
  const bootL = pool.filter(x => x.g).sort((a, b) => b.g - a.g || b.a - a.a);
  const astL = pool.filter(x => x.a).sort((a, b) => b.a - a.a || b.g - a.g);
  const glove = pool.filter(x => x.line === "GK").sort((a, b) => b.cs - a.cs || (reach[b.n] || 0) - (reach[a.n] || 0) || b.p.ovr - a.p.ovr)[0];
  const young = ballL.filter(x => x.p.age && x.p.age <= 21)[0];
  const rec = T.recorded && T.recorded.awards ? Object.fromEntries(T.recorded.awards.map(a => [a[0].replace(/^.*?(Golden|Best|Silver|Bronze)/, "$1"), a])) : {};
  const fromRec = (nm, fb) => { const r = rec[nm]; if (!r) return fb; const x = pool.find(y => y.p.name === r[1] && y.n === r[2]); return x || fb; };
  const award = (ic, nm, x, why, cls = "") => x ? `<div class="tt-aw ${cls}"><span class="tt-ic">${ic}</span><span class="dv-face" style="${x.p.img ? `background-image:url('${esc(x.p.img)}')` : ""}"></span><div><small>${esc(nm)}</small><b><a href="#/player/${encodeURIComponent(x.p.id)}">${esc(x.p.name)}</a></b><span>${flagImg(x.n)} ${esc(x.n)} · ${why}</span></div></div>` : "";
  const ga = x => [x.g ? `${x.g} goal${x.g > 1 ? "s" : ""}` : "", x.a ? `${x.a} assist${x.a > 1 ? "s" : ""}` : ""].filter(Boolean).join(", ") || "–";
  const ball = fromRec("Golden Ball", ballL[0]), b2 = ballL.filter(x => x !== ball)[0], b3 = ballL.filter(x => x !== ball && x !== b2)[0];
  const boot = fromRec("Golden Boot", bootL[0]), s2 = bootL.filter(x => x !== boot)[0], s3 = bootL.filter(x => x !== boot && x !== s2)[0];
  const gl = fromRec("Golden Glove", glove), yg = fromRec("Best Young Player", young);
  const awards = `<section class="tt-awards"><header><h2 class="sec">Individual awards</h2><span class="tmst-pill ${T.recorded ? "done" : "live"}">${T.recorded ? "📚 In the record books" : T.champion ? "Final, not saved yet" : "If it ended now"}</span></header>
    <div class="tt-aw-grid">${award("🥇", "Golden Ball", ball, ga(ball || {}), "gold")}${award("🥈", "Silver Ball", b2, ga(b2 || {}), "silver")}${award("🥉", "Bronze Ball", b3, ga(b3 || {}), "bronze")}
      ${award("👟", "Golden Boot", boot, `${(boot || {}).g || 0} goals`, "gold")}${award("👟", "Silver Boot", s2, `${(s2 || {}).g || 0} goals`, "silver")}${award("👟", "Bronze Boot", s3, `${(s3 || {}).g || 0} goals`, "bronze")}
      ${award("🧤", "Golden Glove", gl, `${(gl || {}).cs || 0} clean sheet${(gl || {}).cs === 1 ? "" : "s"}`)}${award("⭐", "Best Young Player", yg, ga(yg || {}))}${award("🎯", "Top Playmaker", astL[0], `${(astL[0] || {}).a || 0} assists`)}</div>
    <p class="hint">Golden Ball goes on goals, assists and how far their country went; the Golden Glove to the keeper with the most clean sheets; Best Young Player is for OCs aged 21 or under.</p></section>`;
  const row = ([, x, pos], sub) => `<li class="${sub ? "sub" : ""}"><span class="tt-pos">${esc(pos === "CF" ? "ST" : pos)}</span><span class="dv-face" style="${x.p.img ? `background-image:url('${esc(x.p.img)}')` : ""}"></span><span class="tm-st"><b><a href="#/player/${encodeURIComponent(x.p.id)}">${esc(x.p.name)}</a>${x === ball ? ' <i class="tm-pot">Golden Ball</i>' : ""}</b><small>${flagImg(x.n)} ${esc(x.n)}${x.gp ? ` · ${x.gp} app${x.gp > 1 ? "s" : ""}` : ""}${x.g || x.a ? ` · ${ga(x)}` : ""}${x.line === "GK" || x.line === "DEF" ? ` · ${x.cs} CS` : ""}</small></span><em>${x.p.ovr}</em></li>`;
  return `${awards}<div class="tm-tott"><div class="card"><h3><span>Team of the Tournament</span><span class="mono">4-3-3</span></h3>${pitchView(shape, ps, false)}<p class="hint">Picked from the tournament squads: goals, assists, clean sheets for keepers and defenders, how far their country went, and a little for rating. Players who didn't start count for less unless they scored or assisted.</p></div>
    <div class="card"><h3>The XI</h3><ul class="tm-tott-l">${xi.map(x => row(x)).join("")}</ul><h3 style="margin-top:16px">Bench</h3><ul class="tm-tott-l">${bench.map(x => row(x, true)).join("") || `<li class="hint">Not enough players.</li>`}</ul></div></div>`;
}
function tmStats(T) {
  const G = {}, A = {};
  (T.results || []).forEach(r => (r.sc || []).forEach(([t, s_, a]) => { if (s_) { (G[s_] ||= {n: s_, t, v: 0}).v++; } if (a) { (A[a] ||= {n: a, t, v: 0}).v++; } }));
  const list = (o, unit) => Object.values(o).sort((a, b) => b.v - a.v || a.n.localeCompare(b.n)).slice(0, 15).map((x, i) => { const p = findP(x.n);
    return `<li><span class="tm-rk">${i + 1}</span><span class="dv-face" style="${p && p.img ? `background-image:url('${esc(p.img)}')` : ""}"></span><span class="tm-st"><b>${p ? `<a href="#/player/${encodeURIComponent(p.id)}">${esc(x.n)}</a>` : esc(x.n)}</b><small>${flagImg(x.t)} ${esc(x.t)}</small></span><em>${x.v}<small>${unit}</small></em></li>`; }).join("");
  return `<div class="tm-stats"><div class="card"><h3>👟 Golden Boot</h3><ol>${list(G, "goals") || `<li class="hint">No goals yet.</li>`}</ol></div><div class="card"><h3>🎯 Assists</h3><ol>${list(A, "assists") || `<li class="hint">No assists yet.</li>`}</ol></div></div>`;
}
V.intl = (tab) => {
  const m = tmOn(), keys = Object.keys(D.tourney || {}).filter(k => TM[k]), key = m ? m.key : (keys[0] || "wc"), T = (D.tourney || {})[key];
  const gd = D.game_date ? new Date(D.game_date + "T12:00:00") : null;
  if (!INTL_NT || INTL_NT.built !== D.built) INTL_NT = {built: D.built, list: Object.keys(D.nations || {}).filter(k => (D.nations[k].squad || []).length).map(k => { const named = ntSquad(k), [xi] = named.length ? currentXi({name: k, lineup: D.nations[k].lineup}, named) : [[]];
    return {k, r: xi.length ? xiScore(xi) : 0, n: D.nations[k].squad.length, mgr: D.nations[k].manager}; }).filter(x => x.r).sort((a, b) => b.r - a.r)};
  const tl = (D.timeline || []).filter(x => INTL_RE.test(String(x.text || "")) && !/europa league|conference league|champions league/i.test(String(x.text || "")));
  const champs = tl.filter(x => x.type === "trophy").sort((a, b) => String(b.season).localeCompare(String(a.season))), awards = tl.filter(x => x.type === "award");
  const history = `<h2 class="sec">Past winners</h2>${champs.length ? `<div class="intl-champs">${champs.map(x => `<article class="card intl-ch"><span class="intl-flag">${flagImg(x.club)}</span><div><small>${esc(x.season || "")}</small><b>${esc(String(x.text).split(" · ")[0])}</b><span>${esc(x.club || "")}${String(x.text).includes(" · ") ? " · " + esc(String(x.text).split(" · ").slice(1).join(" · ")) : ""}</span></div></article>`).join("")}</div>` : `<div class="empty card">No international tournaments recorded yet.</div>`}
    ${awards.length ? `<h2 class="sec">Tournament awards</h2><ul class="intl-aw">${awards.map(x => `<li><span>🏅</span><b>${esc(x.who || "")}</b><small>${esc(x.text)}${x.season ? " · " + esc(x.season) : ""}</small></li>`).join("")}</ul>` : ""}`;
  const ranking = `<h2 class="sec">Strongest national teams</h2><ol class="intl-nt">${INTL_NT.list.slice(0, 12).map((x, i) => `<li><a href="#/nations/${encodeURIComponent(x.k)}"><span class="intl-rk">${i + 1}</span><span class="intl-flag sm">${flagImg(x.k)}</span><b>${esc(x.k)}</b><small>${x.mgr ? esc(x.mgr) : "No manager"} · ${x.n} called up</small><em>${x.r.toFixed(1)}</em></a></li>`).join("")}</ol>`;
  if (!T) return `<header class="pl-hero"><div><h1 class="page">International</h1><p class="sub">National teams, the big tournaments and who won them.${gd ? ` In-game today: ${gd.toLocaleDateString("en-GB", {day: "numeric", month: "long", year: "numeric"})}.` : ""}</p></div></header>
    ${tmStaff(key, T)}${history}${ranking}<p class="intl-more"><a class="opt" href="#/nations">All national teams</a> <a class="opt" href="#/irank">Player rankings</a></p>`;
  TM_CUR = T;
  const A = TM[key], t_ = ["overview", "squads", "groups", "matches", "bracket", "stats", "road", "form", "tott", "history"].includes(tab) ? tab : "overview";
  const sqLeft = (T.pos || 0) === 0 ? (T.need || []).filter(n => !(T.squads || {})[n]) : [];
  const last = (T.results || []).slice(-6).reverse(), next = T.champion ? null : T.stages[T.pos];
  const byStage = {}; (T.results || []).forEach(r => { const k = r.group ? r.stage.split(" · ")[1].replace("MD", "Matchday ") : r.stage; (byStage[k] ||= []).push(r); });
  const ssaLeft = T.champion ? [] : Object.keys(T.teams).filter(n => T.teams[n].ssa && (T.ko.length ? T.ko[T.ko.length - 1].some(x => (x.a === n || x.b === n) && !("w" in x) || x.w === n) : true));
  const body = T.stage === "squads" && !["squads", "history"].includes(t_) ? tmCallWait(T) + (t_ === "overview" ? tmSquads(key, T) : "") : t_ === "squads" ? tmSquads(key, T) : t_ === "tott" ? tmTott(T) : t_ === "road" ? tmRoad(T) : t_ === "form" ? tmForm(T) : t_ === "groups" ? (T.stage === "squads" ? tmCallWait(T) : tmGroups(T) + tmTalk(T)) : t_ === "matches" ? (Object.keys(byStage).length ? `<div class="tm-mds">${Object.entries(byStage).reverse().map(([k, L]) => `<div class="card tm-md"><h3>${esc(k)}</h3>${L.map(tmMatchRow).join("")}</div>`).join("")}</div>` : `<div class="empty card">No matches played yet.</div>`)
    : t_ === "bracket" ? tmBracket(key, T) : t_ === "stats" ? istatsTour(T) + `<p class="intl-more"><a class="opt" href="#/istats">All international stats</a></p>` : t_ === "history" ? history + ranking
    : t_ === "overview" && (T.results || []).length ? tmOverview(key, T)
    : `<div class="tm-ov"><div class="card tm-md"><h3>${last.length ? "Latest results" : "Groups drawn"}</h3>${last.length ? last.map(tmMatchRow).join("") : `<p class="hint">${Object.keys(T.teams).length} nations, ${Object.values(T.teams).filter(x => x.ssa).length} of them SSA national teams. Nothing played yet.</p>`}</div>
        <div>${T.champion ? `<div class="card tm-champ">${flagImg(T.champion)}<div><small>🏆 Champions</small><b>${esc(T.champion)}</b></div></div>` : ""}${tmStats(T).replace('class="tm-stats"', 'class="tm-stats one"').replace(/<div class="card"><h3>🎯[\s\S]*$/, "</div>")}</div></div>
      ${!(T.results || []).length ? tmTalk(T) : ""}
      ${T.ko.length ? tmBracket(key, T) : `<h2 class="sec">Groups</h2>${tmGroups(T, true)}`}`;
  return `<section class="tm-hero" data-tm="${key}" style="${A.banner ? `--tb:url('${A.banner}')` : ""}">${A.logo ? `<img class="tm-logo" src="${A.logo}" alt="">` : `<span class="tm-ic">${A.ic}</span>`}
      <div><small>${esc(T.edition ? "Edition " + T.edition : "")}${m ? " · tournament mode" : ""}</small><h1>${esc(T.name)}${T.edition ? ` <span>${esc(T.edition)}</span>` : ""}</h1>
      <div class="tm-k"><span><b>${Object.keys(T.teams).length}</b><small>nations</small></span><span><b>${(T.results || []).length}</b><small>matches played</small></span><span><b>${(T.results || []).reduce((a, r) => a + r.ga + r.gb, 0)}</b><small>goals</small></span>
        ${T.champion ? `<span class="champ">${A.trophy ? `<img class="tm-cupic" src="${A.trophy}" alt="">` : ""}${flagImg(T.champion)}<span><small>Champions</small><b>${esc(T.champion)}</b></span></span>` : `<span><b>${T.stage === "squads" ? "The draw" : esc(next || "–")}</b><small>next up</small></span>`}
        ${!T.champion && T.ko && T.ko.length ? (() => { const K = tmKoSim(T), f = K && Object.entries(K.odds).sort((a, b) => b[1].win - a[1].win)[0]; return f ? `<span class="fav">${flagImg(f[0])}<span><small>Favourites</small><b>${esc(f[0])} · ${tmPct(f[1].win)}</b></span></span>` : ""; })() : ""}</div></div></section>
    <nav class="tm-tabs">${[["overview", "🏠", "Overview"], ["squads", "📋", `Squads${sqLeft.length ? ` <i class="tsq-badge">${sqLeft.length}</i>` : ""}`], ["groups", "🔢", "Groups"], ["matches", "⚽", "Matches"], ["bracket", "🏆", "Bracket"], ["stats", "📊", "Stats"], ["road", "🧗", "Toughest roads"], ["form", "📈", "Player form"], ["tott", "⭐", "TOTT & awards"], ["history", "📜", "History"]].map(([k, ic, l]) => `<a href="#/intl/${k}" class="${t_ === k ? "cur" : ""}"${t_ === k ? ' aria-current="page"' : ""}><span aria-hidden="true">${ic}</span>${l}</a>`).join("")}<a href="#/nations" class="tm-tab-out"><span aria-hidden="true">🌍</span>National teams</a></nav>
    ${(T.pos || 0) === 0 && T.stage !== "squads" ? `<button class="opt tmd-watch" type="button" data-tmdwatch="${key}">🎬 Watch the draw</button>` : ""}
    ${sqLeft.length && t_ !== "squads" ? `<a class="tsq-banner" href="#/intl/squads">⏳ The draw waits for ${sqLeft.length} tournament squad${sqLeft.length === 1 ? "" : "s"}: ${sqLeft.slice(0, 6).map(esc).join(", ")}${sqLeft.length > 6 ? "…" : ""}. ${sqLeft.some(n => canNation(n)) ? "<b>Pick yours →</b>" : ""}</a>` : ""}
    ${tmStaff(key, T)}${T.detail && T.detail.phase === "ht" && t_ !== "overview" ? tmDetailCard(key, T) : ""}${body}`;
};
function tmNextUp(T) {
  if (T.champion) return "";
  const lastKo = T.ko.length ? T.ko[T.ko.length - 1] : null;
  if (lastKo && lastKo.some(t => !("w" in t))) {
    const rn = T.rounds[T.ko.length - 1];
    return `<div class="card tmx-next"><header><h3>Next up: ${esc(rn)}</h3><small>Chance to go through</small></header>${lastKo.map(t => { const [pa, pb] = tmAdv(T, t.a, t.b);
      return `<div class="tmx-tie"><span class="tmx-n${tmNpc(t.a)}${pa >= pb ? " fav" : ""}">${flagImg(t.a)} ${esc(t.a)}</span><div class="tmx-adv"><i style="flex:${pa}"><b>${Math.round(pa * 100)}%</b></i><i style="flex:${pb}"><b>${Math.round(pb * 100)}%</b></i></div><span class="tmx-n r${tmNpc(t.b)}${pb > pa ? " fav" : ""}">${esc(t.b)} ${flagImg(t.b)}</span></div>`; }).join("")}</div>`;
  }
  if (!T.ko.length && T.md < 3) { const fx = []; Object.entries(T.groups).forEach(([L, ts]) => TM_MD[T.md].forEach(([i, j]) => fx.push([L, ts[i], ts[j]])));
    const top = fx.map(f => [...f, tmMatchOdds(T, f[1], f[2])]).sort((x, y) => Math.abs(x[3][0] - x[3][2]) - Math.abs(y[3][0] - y[3][2])).slice(0, 8);
    return `<div class="card tmx-next"><header><h3>Next up: Matchday ${T.md + 1}</h3><small>The closest games</small></header>${top.map(([L, a, b, o]) => `<div class="tmx-tie"><span class="tmx-n${tmNpc(a)}">${flagImg(a)} ${esc(a)}</span><div class="tmx-adv three"><i style="flex:${o[0]}"><b>${Math.round(o[0] * 100)}</b></i><i style="flex:${o[1]}"><b>${Math.round(o[1] * 100)}</b></i><i style="flex:${o[2]}"><b>${Math.round(o[2] * 100)}</b></i></div><span class="tmx-n r${tmNpc(b)}">${esc(b)} ${flagImg(b)}</span><small class="tmx-g">Group ${L}</small></div>`).join("")}</div>`; }
  return "";
}
function tmTitleRace(T) {
  const K = tmKoSim(T);
  if (K) { const rs = T.rounds.slice(T.ko.length), L = Object.entries(K.odds).filter(([, o]) => o.win > 0 || o[T.rounds[T.ko.length - 1]] > 0).sort((a, b) => b[1].win - a[1].win).slice(0, 10);
    const show = rs.slice(-2);
    return `<div class="card tmx-title"><header><h3>🏆 Title odds</h3><small>From 4,000 runs of the rest of the bracket</small></header><table class="tmx-tt"><thead><tr><th>Team</th>${show.map(r => `<th>${esc(r === "Final" ? "Final" : r.replace("Quarter-Final", "QF").replace("Semi-Final", "SF"))}</th>`).join("")}<th>Win</th></tr></thead><tbody>
      ${L.map(([n, o], i) => `<tr><td class="tg-n">${i === 0 ? "👑 " : ""}${flagImg(n)} <a class="${tmNpc(n).trim()}" href="#/nations/${encodeURIComponent(n)}">${esc(n)}</a></td>${show.map(r => `<td class="tg-o">${tmPct(o[r] || 0)}</td>`).join("")}<td><span class="tmx-win"><i style="width:${Math.round(o.win / L[0][1].win * 100)}%"></i><b>${tmPct(o.win)}</b></span></td></tr>`).join("")}</tbody></table></div>`; }
  const O = tmOdds(T), L = Object.entries(O.odds).sort((a, b) => b[1].q - a[1].q || b[1].w - a[1].w).slice(0, 10);
  return `<div class="card tmx-title"><header><h3>🎯 Knockout odds</h3><small>Chance of reaching the Round of 32</small></header><table class="tmx-tt"><thead><tr><th>Team</th><th>Win group</th><th>Qualify</th></tr></thead><tbody>${L.map(([n, o]) => `<tr><td class="tg-n">${flagImg(n)} ${esc(n)}</td><td class="tg-o">${tmPct(o.w)}</td><td><span class="tmx-win"><i style="width:${Math.round(o.q * 100)}%"></i><b>${tmPct(o.q)}</b></span></td></tr>`).join("")}</tbody></table></div>`;
}
function tmResultTile(r) {
  const ix = (TM_CUR.results || []).indexOf(r), w = r.w || (r.ga > r.gb ? r.a : r.gb > r.ga ? r.b : null), sc = (r.sc || []).filter(g => g[1]);
  return `<button type="button" class="tmx-res tmm-go" data-tmm="${ix}"><small>${esc(r.stage.replace(" · MD", " · Matchday "))}</small>
    <span class="tmx-rl${w === r.a ? " w" : ""}${tmNpc(r.a)}">${flagImg(r.a)} <b>${esc(r.a)}</b><em>${r.ga}</em></span><span class="tmx-rl${w === r.b ? " w" : ""}${tmNpc(r.b)}">${flagImg(r.b)} <b>${esc(r.b)}</b><em>${r.gb}</em></span>
    ${r.note ? `<i class="tmx-note">${esc(r.note.replace(/^aet$/, "after extra time").replace("pens", "on pens"))}</i>` : ""}${sc.length ? `<i class="tmx-sc">⚽ ${sc.slice(0, 4).map(g => esc(g[1].split(" ").slice(-1)[0]) + " " + g[3] + "'").join(", ")}${sc.length > 4 ? "…" : ""}</i>` : ""}</button>`;
}
const tmWho = (n, team) => /^NPC\b/i.test(String(n || "")) ? `${team ? esc(team) + "'s " : ""}${esc(String(n).replace(/^NPC\s*/i, "").replace(/\s*\(.*\)\s*$/, "") || "player")}`.replace(/'s (GK)$/, "'s keeper") : esc(n);
function tmStory(T, D_) {
  const [a, b] = [D_.a, D_.b], [ga, gb] = D_.score, ht = D_.phase === "ht", S = D_.stats || {}, goals = (D_.events || []).filter(e => e.t === "goal"), cards = (D_.events || []).filter(e => e.t === "yellow" || e.t === "red");
  const lead = ga === gb ? null : ga > gb ? a : b, trail = lead === a ? b : a, gl = e => `${tmWho(e.who, e.team)}${e.pen ? " (pen)" : ""} on ${e.min}'${e.assist ? `, set up by ${tmWho(e.assist, e.team)}` : ""}`;
  const out = [];
  if (ht) out.push(!goals.length ? `It's goalless at the break.` : lead ? `${esc(lead)} lead ${Math.max(ga, gb)}–${Math.min(ga, gb)} at half-time.` : `It's ${ga}–${gb} at half-time, all to play for.`);
  else out.push(lead ? `${esc(lead)} beat ${esc(trail)} ${Math.max(ga, gb)}–${Math.min(ga, gb)}${D_.aet ? " after extra time" : ""}.` : D_.pens ? `${ga}–${gb} after extra time, and ${esc(D_.pens[0] > D_.pens[1] ? a : b)} win it ${Math.max(...D_.pens)}–${Math.min(...D_.pens)} on penalties.` : "");
  if (goals.length) out.push(`Goals: ${goals.map(e => `${esc(e.team)}: ${gl(e)}`).join("; ")}.`);
  if (S.poss) { const pa = S.poss[0], dom = pa >= 55 ? a : pa <= 45 ? b : null; const hv = ht ? "have had" : "had"; out.push(dom ? `${esc(dom)} ${hv} most of the ball (${Math.max(pa, 100 - pa)}%), with ${S.shots[dom === a ? 0 : 1]} shots to ${S.shots[dom === a ? 1 : 0]}.` : `Possession ${ht ? "has been" : "was"} split ${pa}–${100 - pa}, with ${S.shots[0]} shots to ${S.shots[1]}.`);
    if (S.sot && S.sot[0] + S.sot[1] === 0) out.push(ht ? "Neither keeper has had a shot on target to deal with." : "Neither keeper had a shot on target to deal with."); }
  if (cards.length) out.push(`${cards.length === 1 ? "One booking" : cards.length + " cards"}: ${cards.map(e => /^NPC/i.test(e.who) ? `${tmWho(e.who, e.team)} (${e.min}'${e.t === "red" ? ", sent off" : ""})` : `${esc(e.who)} (${esc(e.team)}, ${e.min}'${e.t === "red" ? ", sent off" : ""})`).join(", ")}.`);
  const so = (D_.standouts || []).filter(x => x[1] && !/^NPC/.test(x[1]))[0];
  if (so) out.push(`${ht ? "Stand-out so far" : "Stand-out"}: ${esc(so[1])} for ${esc(so[0])}${so[2] || so[3] ? ` (${[so[2] ? so[2] + " goal" + (so[2] > 1 ? "s" : "") : "", so[3] ? so[3] + " assist" + (so[3] > 1 ? "s" : "") : ""].filter(Boolean).join(", ")})` : ""}.`);
  if (ht && lead) out.push(`${esc(trail)} need a response in the second half.`);
  return out.filter(Boolean).join(" ");
}
function tmDetailCard(key, T) {
  const D_ = T.detail; if (!D_) return ""; const th = TM[key] || {}, ht = D_.phase === "ht", S = D_.stats || {};
  const bar = (l, k, pct) => { const x = S[k]; if (!x) return ""; const t = x[0] + x[1] || 1; return `<div class="tmm-st ${x[0] > x[1] ? "h" : x[1] > x[0] ? "a" : ""}"><b>${x[0]}${pct ? "%" : ""}</b><span>${l}</span><b>${x[1]}${pct ? "%" : ""}</b><i><em style="flex:${pct ? x[0] : x[0] / t * 100}"></em><em style="flex:${pct ? x[1] : x[1] / t * 100}"></em></i></div>`; };
  const ev = (D_.events || []).filter(e => e.t !== "sub" || !ht).map(e => `<li class="${e.team === D_.a ? "h" : "a"}"><span class="tmm-min">${e.min}'</span><span class="tmm-ev">${e.t === "goal" ? `<span class="tmm-ic">⚽</span><span><b>${tmWho(e.who, e.team)}</b>${e.assist ? `<small>assist ${tmWho(e.assist, e.team)}</small>` : ""}</span>` : e.t === "sub" ? `<span class="tmm-ic">🔁</span><span><b>${tmWho(e.who, e.team)}</b><small>for ${tmWho(e.off, e.team)}</small></span>` : `<span class="tmm-ic tmm-yc${e.t === "red" ? " red" : ""}"></span><span><b>${tmWho(e.who, e.team)}</b><small>${e.t === "red" ? "red card" : "yellow card"}</small></span>`}</span></li>`).join("");
  const top = !ht && (D_.ratings || []).length ? D_.ratings.filter(r => !/^NPC/.test(r[1])).sort((x, y) => y[2] - x[2]).slice(0, 6) : [];
  return `<section class="tmd-card card${ht ? " tmd-ht" : " tmd-ft"}"><header class="tmm-hero" style="${th.banner ? `--tb:url('${th.banner}')` : ""}"><div class="tmm-top">${th.logo ? `<img src="${th.logo}" alt="">` : `<span>${th.ic || "🏆"}</span>`}<div><b>${esc(T.name)}${T.edition ? " " + esc(T.edition) : ""}</b><small>${esc(D_.stage)} · ${ht ? "⏸ Half-time" : "Full time"}</small></div></div>
      <div class="tmm-sb"><a class="tmm-t" href="#/nations/${encodeURIComponent(D_.a)}"><span class="nt-ball">${flagImg(D_.a)}</span><b>${esc(D_.a)}</b></a><div class="tmm-sc"><b>${D_.score[0]}<i>–</i>${D_.score[1]}</b><small>${ht ? "Half-time" : D_.pens ? `${D_.pens[0]}–${D_.pens[1]} on penalties` : D_.aet ? "After extra time" : "Full time"}</small></div><a class="tmm-t" href="#/nations/${encodeURIComponent(D_.b)}"><span class="nt-ball">${flagImg(D_.b)}</span><b>${esc(D_.b)}</b></a></div>
      ${ht ? `<p class="tmd-live"><span></span> The second half is coming up</p>` : D_.motm ? `<p class="tmm-ven">⭐ Player of the match: <b>${esc(D_.motm)}</b></p>` : ""}</header>
    <div class="tmm-body"><div class="tmd-story"><h4>${ht ? "📖 The story so far" : "📖 How it happened"}</h4><p>${tmStory(T, D_)}</p></div>
      <div class="tmm-grid"><div class="tmm-box"><h4>${ht ? "First-half stats" : "Match stats"}</h4>${bar("Possession", "poss", true)}${bar("Shots", "shots")}${bar("On target", "sot")}${bar("Passes", "passes")}${bar("Tackles", "tackles")}${bar("Corners", "corners")}${bar("Fouls", "fouls")}${bar("Offsides", "offsides")}${bar("Yellow cards", "yellows")}</div>
        <div class="tmm-box"><h4>Key moments</h4>${ev ? `<ul class="tmm-tl">${ev}</ul>` : `<p class="hint">Nothing yet.</p>`}
          ${top.length ? `<h4 style="margin-top:14px">Top ratings</h4><ol class="tmd-rt">${top.map(r => `<li><span>${flagImg(r[0])} ${esc(r[1])}</span><b class="tmm-rt ${r[2] >= 8 ? "r-hi" : r[2] >= 7 ? "r-good" : "r-ok"}">${(+r[2]).toFixed(1)}</b></li>`).join("")}</ol>` : ""}</div></div>
      <details class="tmd-cm"><summary>🎙️ ${ht ? "First-half commentary" : "Full commentary"} (${(D_.lines || []).length} lines)</summary><ol>${(D_.lines || []).map(l => `<li>${esc(l)}</li>`).join("")}</ol></details></div></section>`;
}
function tmOverview(key, T) {
  const last = (T.results || []).slice(-8).reverse();
  const G = {}; (T.results || []).forEach(r => (r.sc || []).forEach(([t, s_]) => { if (s_) (G[s_] ||= {n: s_, t, v: 0}).v++; }));
  const boot = Object.values(G).sort((a, b) => b.v - a.v).slice(0, 5);
  const fin = T.champion ? (T.results || []).find(r => r.stage === "Final") : null, troph = (TM[key] || {}).trophy;
  return `${T.champion ? `<section class="tmx-gala" style="${(TM[key] || {}).banner ? `--tb:url('${TM[key].banner}')` : ""}">${troph ? `<img class="tmx-trophy" src="${troph}" alt="${esc(T.name)} trophy">` : `<span class="tmx-trophy em">🏆</span>`}
      <div class="tmx-gala-t"><small>${esc(T.name)}${T.edition ? " " + esc(T.edition) : ""} · Champions</small><h2><span class="nt-ball">${flagImg(T.champion)}</span>${esc(T.champion)}</h2>
        ${fin ? `<p class="tmx-fin tmm-go" data-tmm="${(T.results || []).indexOf(fin)}" role="button" tabindex="0">Final: ${flagImg(fin.a)} ${esc(fin.a)} <b>${fin.ga}–${fin.gb}</b> ${esc(fin.b)} ${flagImg(fin.b)}${fin.note ? ` <small>(${esc(fin.note.replace("pens", "on pens").replace(/^aet$/, "after extra time"))})</small>` : ""}</p>` : ""}
        ${(() => { const run = (T.results || []).filter(r => r.a === T.champion || r.b === T.champion); return run.length ? `<p class="tmx-run">${run.map(r => { const me_ = r.a === T.champion, o = me_ ? r.b : r.a, f = me_ ? r.ga : r.gb, a = me_ ? r.gb : r.ga, res = r.w ? (r.w === T.champion ? "W" : "L") : f > a ? "W" : f < a ? "L" : "D"; return `<span class="f${res}" title="${esc(r.stage)}">${flagImg(o)} ${f}–${a}</span>`; }).join("")}</p>` : ""; })()}
        ${T.recorded && T.recorded.awards ? `<ul class="tmx-aw">${T.recorded.awards.map(([nm, who, nat, why]) => `<li><small>${esc(nm)}</small><b>${esc(who)}</b><span>${flagImg(nat)} ${esc(nat)} · ${esc(why)}</span></li>`).join("")}</ul>` : ""}</div></section>` : ""}
    ${T.detail && (T.detail.phase === "ht" || Date.now() / 1000 - (T.detail.t || 0) < 3 * 86400) ? tmDetailCard(key, T) : ""}${false ? `<div><div><b>${esc(T.champion)}</b></div>${T.recorded && T.recorded.awards ? `<ul class="tmx-aw">${T.recorded.awards.map(([nm, who, nat, why]) => `<li><small>${esc(nm)}</small><b>${esc(who)}</b><span>${flagImg(nat)} ${esc(nat)} · ${esc(why)}</span></li>`).join("")}</ul>` : ""}</div>` : ""}
    <div class="tmx-top">${tmNextUp(T) || ""}${tmTitleRace(T)}</div>
    <div class="tmx-mid"><div><h2 class="sec">Latest results</h2><div class="tmx-results">${last.map(tmResultTile).join("")}</div><p class="intl-more"><a class="opt" href="#/intl/matches">All matches</a></p></div>
      <div class="card tmx-boot"><h3>👟 Golden Boot</h3><ol>${boot.map((x, i) => { const p = findP(x.n); return `<li><span class="tmx-rk">${i + 1}</span><span class="dv-face" style="${p && p.img ? `background-image:url('${esc(p.img)}')` : ""}"></span><span class="tmx-bn"><b>${p ? `<a href="#/player/${encodeURIComponent(p.id)}">${esc(x.n)}</a>` : esc(x.n)}</b><small>${flagImg(x.t)} ${esc(x.t)}</small></span><em>${x.v}</em></li>`; }).join("")}</ol><a class="opt sm" href="#/intl/stats">All stats</a></div></div>
    ${T.ko.length ? tmBracket(key, T) : `<h2 class="sec">Groups</h2>${tmGroups(T, true)}`}`;
}
// ---- National Form (temporary): how each regen's international record moved his rating for his country
let NFQ = {q: "", only: ""};
V.ntform = () => {
  const F = D.ntform; if (!F) return `<h1 class="page">National Form</h1><div class="empty card">Nothing here yet.</div>`;
  const q = norm(NFQ.q), rows = F.rows.filter(r => (!NFQ.only || (NFQ.only === "up" ? r.d > 0 : NFQ.only === "down" ? r.d < 0 : r.d === 0)) && (!q || norm(r.n + " " + r.regen + " " + r.nation + " " + r.club).includes(q)))
    .sort((a, b) => b.d - a.d || b.o1 - a.o1);
  const up = F.rows.filter(r => r.d > 0).length, dn = F.rows.filter(r => r.d < 0).length, eq = F.rows.length - up - dn;
  return `<header class="pl-hero"><div><h1 class="page">National Form</h1><p class="sub">Every OC with a regen got a boost or a drop for his country, based on how that real player did at international level: tournament heroes go up, players who never carried their club form to the national team go down. It only changes his national team rating, never his club one.</p></div>
      <div class="pl-stats"><span><b class="up">${up}</b><small>boosted</small></span><span><b class="down">${dn}</b><small>dropped</small></span><span><b>${eq}</b><small>unchanged</small></span></div></header>
    <div class="dv-filters"><div class="seg">${[["", "Everyone"], ["up", "📈 Boosted"], ["down", "📉 Dropped"], ["eq", "➖ Unchanged"]].map(([k, l]) => `<button type="button" data-nfo="${k}" class="${NFQ.only === k ? "on" : ""}">${l}</button>`).join("")}</div><input id="nf-q" placeholder="Search a player, regen, nation or club" value="${esc(NFQ.q)}"></div>
    <div class="card nf-tbl"><table><thead><tr><th>Player</th><th>Regen of</th><th>Nation</th><th>Club OVR</th><th>For his country</th><th>Why</th></tr></thead><tbody>
    ${rows.map(r => { const p = D.players.find(x => x.id === r.id); return `<tr><td><span class="dv-face" style="${p && p.img ? `background-image:url('${esc(p.img)}')` : ""}"></span><a href="#/player/${encodeURIComponent(r.id)}">${esc(r.n)}</a><small>${esc(r.club)}</small></td><td>🧬 ${esc(r.regen)}</td><td>${esc(r.nation)}</td><td>${r.o0}</td>
      <td><b class="${r.d > 0 ? "up" : r.d < 0 ? "down" : ""}">${r.o1}</b> <i class="nf-d ${r.d > 0 ? "up" : r.d < 0 ? "down" : ""}">${r.d > 0 ? "▲" + r.d : r.d < 0 ? "▼" + -r.d : "="}</i></td><td class="nf-why">${esc(r.why)}</td></tr>`; }).join("") || `<tr><td colspan="6" class="hint">Nobody matches.</td></tr>`}</tbody></table></div>`;
};
function bindNtform() {
  document.querySelectorAll("[data-nfo]").forEach(b => b.onclick = () => { NFQ.only = b.dataset.nfo; keepY(route); });
  const q = $("#nf-q"); if (q) q.oninput = () => { clearTimeout(q._t); q._t = setTimeout(() => { NFQ.q = q.value; keepY(route); const n = $("#nf-q"); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 220); };
}
document.addEventListener("click", async e => { const b = e.target.closest && e.target.closest("#rk-up"); if (!b) return; const st = $("#rk-st");
  b.disabled = true; st.textContent = "Updating…";
  try { await api("/edit", {method: "POST", body: JSON.stringify({kind: "sim", id: "tourney", label: "Update the SSA World Ranking", changes: {_sim: {type: "tourney", op: "rankings", key: "wc"}}})}); st.textContent = "Sent. The new ranking shows in a minute or two."; simWatch(st); }
  catch (err) { st.textContent = err.message; b.disabled = false; } });
function bindIntl() {
  { const m = tmOn(), ks = Object.keys(D.tourney || {}).filter(k => TM[k]), k = m ? m.key : ks[0], T = k && (D.tourney || {})[k];
    if (T) { tmDrawCheck(k, T); const w = document.querySelector("[data-tmdwatch]"); if (w) w.onclick = () => tmDrawPlay(k, T); } }
  const st = t => { const e = $("#tm-st"); if (e) e.textContent = t; };
  const T_ = (D.tourney || {})[(tmOn() || {}).key || Object.keys(D.tourney || {}).filter(k => TM[k])[0]];
  document.querySelectorAll("[data-tsqp]").forEach(x => x.onchange = () => { const n = x.dataset.tsq, p = x.dataset.tsqp, cur = TSQ[n] || ((T_.squads || {})[n] || []).slice();
    TSQ[n] = x.checked ? [...new Set([...cur, p])] : cur.filter(y => y !== p); keepY(route); });
  document.querySelectorAll("[data-tsqbest]").forEach(b => b.onclick = () => { const n = b.dataset.tsqbest; TSQ[n] = ntSquad(n).slice(0, T_.sqmax).map(p => p.name); keepY(route); });
  document.querySelectorAll("[data-tsqgo]").forEach(b => b.onclick = async () => { const n = b.dataset.tsqgo, st = document.querySelector(`[data-tsqst="${CSS.escape(n)}"]`), key = Object.keys(D.tourney || {}).find(k => D.tourney[k] === T_);
    b.disabled = true; st.textContent = "Sending…";
    try { await api("/edit", {method: "POST", body: JSON.stringify({kind: "club", id: "nation:" + n, label: `${n} tournament squad`, changes: {_tsquad: {key, nation: n, players: TSQ[n] || []}}})});
      st.textContent = "Sent. It shows here in a minute or two."; simWatch(st); } catch (e) { st.textContent = e.message; b.disabled = false; } });
  document.querySelectorAll("[data-tmx]").forEach(x => x.onchange = () => { const n = x.dataset.tmx; TMX = x.checked ? [...TMX, n] : TMX.filter(y => y !== n); x.closest("label").classList.toggle("on", x.checked); const c = $("#tmx-n"); if (c) c.textContent = TMX.length; });
  { const q = $("#tmx-q"); if (q) q.oninput = () => { const v = q.value.trim().toLowerCase(); document.querySelectorAll("[data-tmxn]").forEach(l => l.hidden = !!v && !l.dataset.tmxn.includes(v)); }; }
  document.querySelectorAll("[data-tm]").forEach(b => b.onclick = async () => { const op = b.dataset.tm, key = $("#tm-key").value, edition = ($("#tm-ed") || {}).value || "";
    const job = op === "mode-on" ? {op: "mode", key, edition, on: true} : op === "mode-off" ? {op: "mode", key, on: false} : op === "sim" ? {op: "sim", key, to: $("#tm-to").value, on: !($("#tm-force") && $("#tm-force").checked)} : op === "exclude" ? {op, key, list: TMX} : op === "draw" ? {op, key, edition, on: !($("#tm-force") && $("#tm-force").checked)} : op === "detail_start" ? {op, key, to: $("#tm-tie").value} : {op, key, edition};
    if (op === "record" && !confirm("Put this tournament in the record books? This adds the trophy and awards to the History and updates every OC's national caps, goals and assists. It can only be done once.")) return;
    if (op === "detail_reset" && !confirm("Throw away this first half and go back to 0-0 before kick-off?")) return;
    if (op === "reset" && !confirm("Scrap this tournament? It's kept in the archive file, but it's gone from the site.")) return;
    const T0 = (D.tourney || {})[key];
    if (op === "draw" && !confirm(T0 && T0.stage === "squads" ? `Draw the ${TM[key].name} groups now?` : `Open call-ups for a new ${TM[key].name}${edition ? " " + edition : ""}? Nations with more than 15 called up pick their squads, then you draw the groups.`)) return;
    b.disabled = true; st("Sending…");
    try { await api("/edit", {method: "POST", body: JSON.stringify({kind: "sim", id: "tourney", label: `${TM[key].name}: ${op}`, changes: {_sim: {type: "tourney", ...job}}})}); st("Sent. The page updates in a minute or two."); simWatch($("#tm-st")); }
    catch (e) { st(e.message); b.disabled = false; } });
}
document.addEventListener("click", e => { const a = e.target.closest && e.target.closest("[data-tk-go]"); if (a) { TOT.kind = a.dataset.tkGo; if (a.dataset.tkc) TOT.comp = a.dataset.tkc; } });
const JUMPS = [["wc", "FIFA World Cup", "11 Jun"], ["euro", "UEFA Euro", "12 Jun"], ["copa", "Copa América", "20 Jun"], ["gold", "CONCACAF Gold Cup", "16 Jun"],
  ["nations", "Nations League Finals", "4 Jun"], ["cwc", "FIFA Club World Cup", "15 Jun"], ["afcon", "Africa Cup of Nations", "13 Jan"], ["asian", "AFC Asian Cup", "12 Jan"]];
function jumpHtml() {
  const P = D.jump_prev, gd = D.game_date ? new Date(D.game_date + "T12:00:00") : null, used = Math.round((D.prog_frac || 0) * 100);
  const row = r => `<li><b>${esc(r.name)}</b><small>${esc(r.club || "")} · ${esc(r.pos || "")}${r.age0 != null ? ` · ${r.age0}${r.age1 !== r.age0 ? "➜" + r.age1 : ""}` : ""}</small><em class="${r.ovr1 > r.ovr0 ? "up" : "down"}">${r.ovr0} ➜ ${r.ovr1}</em></li>`;
  return `<h3>Jump ahead in time</h3><p class="hint">Moves the in-game date forward to an international tournament (or any date). Players age on their birthdays and grow or decline for just that part of the year, by age, potential and development curve. The rest of the year is applied when the next season starts, so nothing counts twice. Today in-game: <b>${gd ? gd.toLocaleDateString("en-GB", {day: "numeric", month: "long", year: "numeric"}) : "not set"}</b>${used ? ` · ${used}% of this year's development already applied` : ""}.</p>
    <p class="sim-season"><select id="jump-key">${JUMPS.map(([k, n, dt]) => `<option value="${k}"${P && P.key === k && !P.md ? " selected" : ""}>${esc(n)} (${dt})</option>`).join("")}<option value="date"${P && P.md ? " selected" : ""}>A date I pick</option></select>
      <input type="date" id="jump-date"${P && P.md ? "" : " hidden"}> <button class="opt" type="button" id="jump-prev">Preview</button> <span class="status" id="jump-st"></span></p>
    ${P ? `<div class="jump-prev card"><header><div><h4>⏩ ${esc(P.name)}</h4><small>${P.days} days pass · ${Math.round(P.frac * 100)}% of a year's development · ${P.birthdays} birthdays · ${P.ups.length} improve · ${P.downs.length} decline</small></div>
        <button class="btn" type="button" id="jump-go" data-seed="${P.seed}">Confirm the jump</button></header>
      <div class="jump-cols"><div><h5>📈 Improved</h5><ul>${P.ups.slice(0, 40).map(row).join("") || `<li class="hint">Nobody, it's a short gap.</li>`}</ul></div>
        <div><h5>📉 Declined</h5><ul>${P.downs.slice(0, 40).map(row).join("") || `<li class="hint">Nobody.</li>`}</ul></div></div>
      <p class="hint">This is exactly what will happen if you confirm now. You can undo it below afterwards.</p></div>` : ""}`;
}
function advHtml() {
  const P = D.adv_prev, gd = D.game_date ? new Date(D.game_date + "T12:00:00") : null, ss = (D.meta && D.meta.season) || "";
  const row = r => `<li><b>${esc(r.name)}</b><small>${esc(r.club || "")} · ${esc(r.pos || "")}${r.age0 != null ? ` · ${r.age0}${r.age1 !== r.age0 ? "➜" + r.age1 : ""}` : ""}</small><em class="${r.ovr1 > r.ovr0 ? "up" : "down"}">${r.ovr0} ➜ ${r.ovr1}</em></li>`;
  return `<h3>📅 Start the next season</h3><p class="hint">The same as <code>/season advance</code>: the rest of this season's league games are simmed so the tables are final, the tables are archived and reset, the date moves to the new season's kickoff, players age on their birthdays and grow or decline over the summer (including how they played at the World Cup), loans end and the history book gets a new season page. Preview first; nothing changes until you confirm, and you can undo it below.${gd ? ` Today in-game: <b>${gd.toLocaleDateString("en-GB", {day: "numeric", month: "long", year: "numeric"})}</b>.` : ""}</p>
    <div class="adv-opts"><label>Kickoff <input type="date" id="adv-ko" value="${gd ? gd.getFullYear() + (gd.getMonth() >= 7 ? 1 : 0) : 2030}-08-15"></label>
      <label class="opt sm"><input type="checkbox" id="adv-tables" checked> Sim the rest of the season</label><label class="opt sm"><input type="checkbox" id="adv-reset" checked> Archive and reset the tables</label><label class="opt sm"><input type="checkbox" id="adv-book" checked> New history book page</label>
      <button class="opt" type="button" id="adv-prev">Preview</button> <span class="status" id="adv-st"></span></div>
    ${P ? `<div class="jump-prev card adv-prev"><header><div><h4>📅 ${esc(P.from_lbl)} ➜ ${esc(P.to_lbl)}</h4><small>Kickoff ${new Date(P.to + "T12:00:00").toLocaleDateString("en-GB", {day: "numeric", month: "long", year: "numeric"})} · ${P.ups.length} improve · ${P.downs.length} decline · ${P.birthdays} birthdays${P.wc ? ` · ${P.wc} World Cup form changes land` : ""}</small></div>
        <button class="btn" type="button" id="adv-go">Start season ${esc(P.to_lbl)}</button></header>
      <div class="jump-cols"><div><h5>📈 Improved</h5><ul>${P.ups.slice(0, 50).map(row).join("") || `<li class="hint">Nobody.</li>`}</ul></div><div><h5>📉 Declined</h5><ul>${P.downs.slice(0, 50).map(row).join("") || `<li class="hint">Nobody.</li>`}</ul></div></div>
      <p class="hint">This is exactly what happens to the players if you confirm now${P.sim_tables ? "; the remaining league games are simmed when you confirm" : ""}. You can undo it below afterwards.</p></div>` : ""}`;
}
function bindAdv() {
  const pv = $("#adv-prev"); if (!pv) return;
  const opts = () => ({ko: ($("#adv-ko").value || "").slice(5) || "08-15", tables: $("#adv-tables").checked, reset: $("#adv-reset").checked, book: $("#adv-book").checked});
  pv.onclick = async () => { const st = $("#adv-st"); pv.disabled = true; st.textContent = "Working out the summer…";
    try { await api("/edit", {method: "POST", body: JSON.stringify({kind: "sim", id: "season", label: "New season preview", changes: {_sim: {type: "season_preview", ...opts()}}})});
      st.textContent = "The preview shows up here in a minute or two."; simWatch(st); } catch (e) { st.textContent = e.message; pv.disabled = false; } };
  const go = $("#adv-go"); if (go) go.onclick = async () => { const P = D.adv_prev;
    if (!confirm(`Start season ${P.to_lbl}? ${P.sim_tables ? "The rest of this season is simmed, " : ""}${P.ups.length} players improve and ${P.downs.length} decline. You can undo it afterwards.`)) return;
    go.disabled = true;
    try { await api("/edit", {method: "POST", body: JSON.stringify({kind: "sim", id: "season", label: `Start season ${P.to_lbl}`, changes: {_sim: {type: "season_go", ko: P.ko, seed: P.seed, tables: P.sim_tables, reset: P.reset_tables, book: P.book}}})});
      alertBox("Sent. The new season is being set up; the page updates in a minute or two."); simWatch($("#adv-st")); } catch (e) { alertBox(e.message); go.disabled = false; } };
}
function bindJump() {
  bindAdv();
  const k = $("#jump-key"); if (!k) return; const dt = $("#jump-date");
  k.onchange = () => { dt.hidden = k.value !== "date"; };
  const md = () => { if (k.value !== "date") return ""; const v = dt.value; return v ? v.slice(5) : null; };
  $("#jump-prev").onclick = async () => { const m = md(), st = $("#jump-st"); if (m === null) { st.textContent = "Pick a date first."; return; }
    const b = $("#jump-prev"); b.disabled = true; st.textContent = "Working it out…";
    try { await api("/edit", {method: "POST", body: JSON.stringify({kind: "sim", id: "jump", label: "Time jump preview", changes: {_sim: {type: "jump_preview", key: k.value === "date" ? "date" : k.value, md: m}}})});
      st.textContent = "The preview shows up here in a minute or two."; simWatch(st); } catch (e) { st.textContent = e.message; b.disabled = false; } };
  const go = $("#jump-go"); if (go) go.onclick = async () => { const P = D.jump_prev;
    if (!confirm(`Jump to ${P.name}? ${P.ups.length} players improve and ${P.downs.length} decline. You can undo it afterwards.`)) return;
    go.disabled = true;
    try { await api("/edit", {method: "POST", body: JSON.stringify({kind: "sim", id: "jump", label: ("Jump to " + P.name).slice(0, 110), changes: {_sim: {type: "jump", key: P.key, md: P.md || "", seed: P.seed}}})});
      alertBox("Sent. The jump is being applied; the page updates in a minute or two."); simWatch($("#jump-st")); } catch (e) { alertBox(e.message); go.disabled = false; } };
}
async function simWatch(st) {   // keep checking for the new matches, then refresh the page
  SIMWAIT = Date.now(); const h0 = D.hash;
  for (let i = 0; i < 24; i++) {
    await new Promise(r => setTimeout(r, 10000));
    try { const d = await fetch("data.json?x=" + Date.now(), {cache: "no-store"}).then(r => r.json()); if (d.hash !== h0) { D = d; idx(); SIMWAIT = 0; if (/^#\/(sim|cups|ballon|intl|dev|addnation)/.test(location.hash) && !/^#\/sim\/./.test(location.hash) && !document.querySelector("#ut-modal:not([hidden])")) route(); alertBox("New results are in."); return; } } catch (e) {}
  }
  SIMWAIT = 0; if (st && document.body.contains(st)) st.textContent = "Still waiting. Is Kairo online? Check your edits in Settings.";
}
function bindSim() {
  document.querySelectorAll("[data-fx]").forEach(el => el.onchange = () => { SIMF[+el.dataset.fx][el.dataset.k] = el.value; });
  document.querySelectorAll("[data-fxdel]").forEach(b => b.onclick = () => keepY(() => { SIMF.splice(+b.dataset.fxdel, 1); route(); }));
  const add = $("#sim-add"); if (add) add.onclick = () => { if (SIMF.length < 12) SIMF.push({home: "", away: "", comp: "", stage: ""}); keepY(route); };
  document.querySelectorAll("[data-simround]").forEach(b => b.onclick = () => {
    const cl = D.clubs.filter(c => c.league === b.dataset.simround).map(c => c.name).sort(() => Math.random() - .5), out = [];
    for (let i = 0; i + 1 < cl.length && out.length < 12; i += 2) out.push({home: cl[i], away: cl[i + 1], comp: b.dataset.simround, stage: ""});
    SIMF = out.length ? out : SIMF; route(); });
  const go = $("#sim-go"); if (go) go.onclick = async () => {
    const fixtures = SIMF.filter(f => f.home && f.away && f.home !== f.away), st = $("#sim-st");
    if (!fixtures.length) { st.textContent = "Pick two different teams first."; return; }
    go.disabled = true; st.textContent = "Sending…";
    try { await api("/edit", {method: "POST", body: JSON.stringify({kind: "sim", id: "match", label: fixtures.map(f => `${f.home} v ${f.away}`).join(", ").slice(0, 110), changes: {_sim: {type: "match", fixtures}}})});
      st.textContent = "Kairo is playing it. It shows up here in a minute or two…"; SIMF = null; simWatch(st); } catch (e) { st.textContent = e.message; go.disabled = false; } };
  const hl = $("#hold-lg"); if (hl) { hl.onchange = () => keepY(() => { SIMH = {lg: hl.value, pairs: [["", ""]]}; route(); });
    document.querySelectorAll("[data-hold]").forEach(el => el.onchange = () => keepY(() => { SIMH.lg = hl.value; SIMH.pairs[+el.dataset.hold][+el.dataset.hk] = el.value; route(); }));
    document.querySelectorAll("[data-holddel]").forEach(b => b.onclick = () => keepY(() => { SIMH.pairs.splice(+b.dataset.holddel, 1); route(); }));
    $("#hold-add").onclick = () => keepY(() => { SIMH.lg = hl.value; SIMH.pairs.push(["", ""]); route(); });
    $("#sim-hold").onclick = async () => { const L = hl.value, st = $("#sim-st"), b = $("#sim-hold"), P = SIMH.pairs.filter(([h, a]) => h || a);
      if (!P.length || P.some(([h, a]) => !h || !a || h === a)) { alertBox("Pick both clubs for every match you want to keep."); return; }
      const all = P.flat(); if (new Set(all).size !== all.length) { alertBox("A club can only be in one held match."); return; }
      const gw1 = Math.max(0, ...((D.tables[L] || []).map(r => r.P || 0))) + 1;
      if (gw1 > 38) { alertBox("That league's season is already finished."); return; }
      const list = P.map(([h, a]) => `${h} v ${a}`).join(", ");
      if (!confirm(`Sim gameweek ${gw1} of the ${L} except ${list}? Everyone else plays; those clubs stay a game behind until you play their matches.`)) return;
      b.disabled = true;
      try { await api("/edit", {method: "POST", body: JSON.stringify({kind: "sim", id: "season", label: `${L} GW${gw1} except ${P.length} match${P.length > 1 ? "es" : ""}`.slice(0, 110), changes: {_sim: {type: "season", gw: gw1, league: L, hold: all}}})});
        SIMF = P.map(([h, a]) => ({home: h, away: a, comp: L, stage: `Matchday ${gw1}`})); SIMH = {lg: L, pairs: [["", ""]]};
        alertBox(`Sent. Every other ${L} game is being simmed. ${list} ${P.length > 1 ? "are" : "is"} waiting in Play matches: set the line-ups and press Play when you're ready.`); route(); simWatch($("#sim-st")); }
      catch (e) { alertBox(e.message); b.disabled = false; } }; }
  bindJump();
  const un = $("#sim-undo"); if (un) un.onclick = async () => {
    if (!confirm(`Undo "${D.sim_undo[0].label}"? The tables, player stats, Results, the date and ages go back to how they were before it.`)) return;
    un.disabled = true;
    try { await api("/edit", {method: "POST", body: JSON.stringify({kind: "sim", id: "undo", label: ("Undo: " + D.sim_undo[0].label).slice(0, 110), changes: {_sim: {type: "undo", id: un.dataset.id}}})});
      alertBox("Sent. The sim is being undone; the page updates in a minute or two."); simWatch($("#sim-st")); } catch (e) { alertBox(e.message); un.disabled = false; } };
  const hd = $("#held-lg"); if (hd) { hd.onchange = () => keepY(() => { HELD = {lg: hd.value, pairs: null, off: []}; route(); });
    document.querySelectorAll("[data-held]").forEach(el => el.onchange = () => keepY(() => { HELD.pairs[+el.dataset.held][+el.dataset.hk] = el.value; route(); }));
    document.querySelectorAll("[data-helddel]").forEach(b => b.onclick = () => keepY(() => { HELD.pairs.splice(+b.dataset.helddel, 1); route(); }));
    document.querySelectorAll("[data-heldchk]").forEach(el => el.onchange = () => keepY(() => { const i = +el.dataset.heldchk; HELD.off = el.checked ? HELD.off.filter(x => x !== i) : [...HELD.off, i]; route(); }));
    const ha = $("#held-add"); if (ha) ha.onclick = () => keepY(() => { HELD.pairs.push(["", ""]); route(); });
    $("#held-go").onclick = async () => { const L = hd.value, b = $("#held-go"), SV = heldSaved(L);
      const P = SV.length ? SV.filter((x, i) => !HELD.off.includes(i)).map(x => [x[0], x[1]]) : HELD.pairs.filter(([h, a]) => h || a);
      if (!P.length || P.some(([h, a]) => !h || !a || h === a)) { alertBox(SV.length ? "Tick at least one match." : "Pick both clubs for every match."); return; }
      const list = P.map(([h, a]) => `${h} v ${a}`).join(", ");
      if (!confirm(`Sim ${list} in the ${L}? The table, player stats and Results update like a normal sim.`)) return;
      b.disabled = true;
      try { await api("/edit", {method: "POST", body: JSON.stringify({kind: "sim", id: "held", label: `${L}: ${list}`.slice(0, 110), changes: {_sim: {type: "held", league: L, pairs: P}}})});
        SIMF = (SIMF || []).filter(f => !P.some(([h, a]) => f.home === h && f.away === a)); if (!SIMF.length) SIMF = null; HELD = {lg: L, pairs: null, off: []};
        alertBox(`Sent. ${list} ${P.length > 1 ? "are" : "is"} being simmed.`); keepY(route); simWatch($("#sim-st")); }
      catch (e) { alertBox(e.message); b.disabled = false; } }; }
  const ss = $("#sim-season"); if (ss) ss.onclick = async () => {
    const gw = +$("#sim-gw").value, lg = $("#sim-lg").value, st = $("#sim-st");
    if (!(gw >= 1 && gw <= 38)) { alertBox("Pick a gameweek from 1 to 38."); return; }
    if (!confirm(`Sim ${lg || "every league"} to gameweek ${gw}? This moves the tables, the date and birthdays, like /season sim.`)) return;
    ss.disabled = true;
    try { await api("/edit", {method: "POST", body: JSON.stringify({kind: "sim", id: "season", label: `Season to GW${gw}${lg ? " (" + lg + ")" : ""}`, changes: {_sim: {type: "season", gw, league: lg}}})});
      alertBox("Sent. The tables update in a minute or two."); simWatch(st); } catch (e) { alertBox(e.message); ss.disabled = false; } };
}

/* ---------------- Cups & Europe: UCL, UEL, UECL, Super Cup and the domestic cups, played by the real engine ---------------- */
let CUPK = "", CUPEDIT = false;
const CUP_ICON = {ucl: "⭐", uel: "🟠", uecl: "🟢", super: "🏆"};
function cupTable(c, L) {
  const rows = Object.fromEntries(c.groups[L].map(t => [t, {t, P: 0, W: 0, D: 0, L: 0, GF: 0, GA: 0}]));
  for (const f of c.fixtures) { if (f.group !== L || !f.score) continue;
    for (const [t, gf, ga] of [[f.home, f.score[0], f.score[1]], [f.away, f.score[1], f.score[0]]]) { const x = rows[t]; if (!x) continue; x.P++; x.GF += gf; x.GA += ga; x[gf > ga ? "W" : gf === ga ? "D" : "L"]++; } }
  return Object.values(rows).sort((a, b) => (3 * b.W + b.D) - (3 * a.W + a.D) || (b.GF - b.GA) - (a.GF - a.GA) || b.GF - a.GF);
}
V.cups = (k) => {
  const d = D.cups || {}, cs = d.comps || {}, keys = [...["ucl", "uel", "uecl", "super"].filter(x => cs[x]), ...Object.keys(cs).filter(x => !["ucl", "uel", "uecl", "super"].includes(x))];
  const staff = isStaff(me());
  if (k) CUPK = decodeURIComponent(k); if (!cs[CUPK]) CUPK = keys[0] || "";
  const c = cs[CUPK];
  const ctrl = staff ? `<div class="card sim-staff"><h3>Run the competitions</h3><p class="hint">Every match is played by Kairo's real engine, with full replays, ratings and form, like /match. Knockout games go to extra time and penalties.</p>
    <p class="sim-btns">${keys.length ? `<button class="btn" data-cupop="play" data-cupk="all">▶ Play the next round of every competition</button>${c && !c.champion ? `<button class="btn" data-cupop="play" data-cupk="${esc(CUPK)}">▶ Next round: ${esc(c.name)}</button>` : ""}` : ""}
      <button class="opt" data-cupop="draw" data-cupk="${keys.length && keys.some(x => !cs[x].champion) ? "force" : ""}">${keys.length ? "Redraw from scratch" : "Draw this season's competitions"}</button>
      ${c ? `<button class="opt${CUPEDIT ? " on" : ""}" id="cup-edit">✏️ ${CUPEDIT ? "Close editing" : `Edit ${esc(c.name)}`}</button>` : ""}</p>
    <p class="hint" id="cup-st">${SIMWAIT ? "Kairo is playing the games. Results show up here in a minute or two…" : ""}</p></div>` : "";
  if (!c) return `<h1 class="page">Cups & Europe</h1><p class="lead">The Champions League, Europa League, Conference League, Super Cup and every domestic cup.</p>${ctrl}<div class="empty">No competitions drawn yet${staff ? "" : ". Staff start them from this page"}.</div>`;
  const tottLink = ["ucl", "uel", "uecl"].includes(CUPK) ? `<a class="btn cup-tott" href="#/tots" data-tk-go="tott" data-tkc="${esc(CUPK)}">⭐ Team of the Tournament</a>` : "";
  const aggOf = f => { if (f.leg !== 2 || !f.score) return null; const l1 = c.fixtures.find(x => x.stage === f.stage && x.tie === f.tie && x.leg === 1); return l1 && l1.score ? [f.score[0] + l1.score[1], f.score[1] + l1.score[0]] : null; };
  const fxRow = f => { const ag = aggOf(f), note = [f.leg ? `${f.leg === 1 ? "1st" : "2nd"} leg` : "", ag ? `agg ${ag[0]}–${ag[1]}` : "", f.pens ? `${f.pens[0]}–${f.pens[1]} pens` : f.aet ? "aet" : ""].filter(Boolean).join(" · ");
    return `<a class="cup-fx${f.mid ? "" : " nolink"}${f.leg === 1 ? " leg1" : ""}" ${f.mid ? `href="#/sim/${esc(f.mid)}"` : ""}><span class="h">${esc(f.home)}</span><b>${f.score ? `${f.score[0]}–${f.score[1]}` : "v"}</b><span class="a">${esc(f.away)}</span>${note ? `<small>${note}</small>` : ""}${f.mid ? `<i>▶</i>` : ""}</a>`; };
  const stages = [...new Set(c.fixtures.map(f => f.stage))];
  const groups = c.groups ? `<h2 class="sec">League phase</h2><div class="cup-groups">${Object.keys(c.groups).map(L => `<div class="card"><h3>Group ${L}</h3><table class="tbl cup-tbl"><tr><th></th><th>Team</th><th>P</th><th>W</th><th>D</th><th>L</th><th>GD</th><th>Pts</th></tr>
    ${cupTable(c, L).map((r, i) => `<tr class="${i < 2 ? "q" : i === 2 && ["ucl", "uel"].includes(CUPK) ? "drop" : ""}"><td>${i + 1}</td><td>${cLink(r.t)}</td><td>${r.P}</td><td>${r.W}</td><td>${r.D}</td><td>${r.L}</td><td>${r.GF - r.GA}</td><td><b>${3 * r.W + r.D}</b></td></tr>`).join("")}</table></div>`).join("")}</div><p class="hint">The top two of each group go through.${CUPK === "ucl" ? " Third place drops into the Europa League knockout play-off." : CUPK === "uel" ? " Third place drops into the Conference League knockout play-off. Runners-up play the teams dropping down from the Champions League in a knockout play-off; group winners go straight to the quarter-finals." : CUPK === "uecl" ? " Runners-up play the teams dropping down from the Europa League in a knockout play-off; group winners go straight to the quarter-finals." : ""}</p>` : "";
  const koStages = stages.filter(s => !s.startsWith("League Phase"));
  // rounds that aren't drawn yet: who's already waiting there (group winners after a play-off), and the winners still to come
  const NEXT = {"Knockout Play-off": "Quarter-Final", "Quarter-Final": "Semi-Final", "Semi-Final": "Final"};
  const ties = st => { const fs = c.fixtures.filter(f => f.stage === st); return fs.some(f => f.leg) ? fs.filter(f => f.leg === 1) : fs; };
  const ghost = [];
  if (!c.champion && koStages.length) {
    let st = koStages[koStages.length - 1], prev = ties(st).length;
    while (NEXT[st] && !stages.includes(NEXT[st])) {
      const nx = NEXT[st], wait = st === "Knockout Play-off" ? (c.po_winners_of || []) : [];
      const rows = wait.length ? wait.map((t, i) => `<div class="cup-fx ghost"><span class="h">${esc(t)}</span><b>v</b><span class="a">Play-off winner</span><small>waiting${nx !== "Final" && c.kind === "euro" ? " · two legs" : ""}</small></div>`)
        : Array.from({length: Math.max(1, Math.floor(prev / 2))}, (_, i) => `<div class="cup-fx ghost"><span class="h">Winner ${st === "Quarter-Final" ? "QF" : st === "Semi-Final" ? "SF" : "tie"} ${2 * i + 1}</span><b>v</b><span class="a">Winner ${st === "Quarter-Final" ? "QF" : st === "Semi-Final" ? "SF" : "tie"} ${2 * i + 2}</span></div>`);
      ghost.push(`<div class="cup-col"><h4>${esc(nx)}</h4>${rows.join("")}</div>`);
      prev = wait.length || Math.max(1, Math.floor(prev / 2)); st = nx;
    }
  }
  // one card per tie: both legs side by side, the aggregate, and the team that went through highlighted
  const tieCards = st => { const fs = c.fixtures.filter(f => f.stage === st), groups = [];
    fs.forEach(f => { const key = [f.home, f.away].sort().join("|") + (f.tie != null ? "#" + f.tie : ""); let g = groups.find(x => x.key === key); if (!g) groups.push(g = {key, legs: []}); g.legs.push(f); });
    return groups.map(g => { const L = g.legs.sort((a, b) => (a.leg || 1) - (b.leg || 1)), A = L[0].home, B = L[0].away, two = L.length > 1 || L[0].leg;
      const goals = (f, t) => f.score ? (f.home === t ? f.score[0] : f.score[1]) : null, played = L.filter(f => f.score);
      const agg = t => played.reduce((x, f) => x + goals(f, t), 0), last = L[L.length - 1], done = played.length === L.length && (L.length > 1 || !L[0].leg || L[0].leg === 2);
      let win = null; if (done) { const a = agg(A), b = agg(B); win = a > b ? A : b > a ? B : last.pens ? (last.pens[0] > last.pens[1] ? last.home : last.away) : null; }
      const cell = (f, t) => f && f.score ? (f.mid ? `<a href="#/match/${encodeURIComponent(f.mid)}" title="${esc(f.home)} ${f.score[0]}–${f.score[1]} ${esc(f.away)}">${goals(f, t)}</a>` : goals(f, t)) : "–";
      const row = t => `<div class="kt-r${win === t ? " win" : win ? " out" : ""}${c.champion && t === c.champion ? " champ" : ""}">${crest(t)}<span class="kt-n" title="${esc(t)}">${cLink(t)}</span>${two ? L.map(f => `<span class="kt-s">${cell(f, t)}</span>`).join("") + (L.length < 2 ? `<span class="kt-s">–</span>` : "") : ""}<b class="kt-agg">${played.length ? (two ? agg(t) : cell(L[0], t)) : "–"}</b></div>`;
      const note = [last.pens ? `${last.pens[0]}–${last.pens[1]} on pens` : last.aet ? "after extra time" : "", !done && played.length ? "2nd leg to play" : !played.length ? "to play" : ""].filter(Boolean).join(" · ");
      const crowned = st === "Final" && c.champion && win === c.champion;
      return `<div class="kt${done ? "" : " open"}${crowned ? " kt-crowned" : ""}">${crowned ? `<span class="kt-cup">🏆</span>` : ""}${two ? `<div class="kt-h"><span></span><span>1st</span><span>2nd</span><span>Agg</span></div>` : ""}${row(A)}${row(B)}${note ? `<small class="kt-note">${note}</small>` : ""}</div>`; }).join(""); };
  const champCol = !!c.champion && koStages.length + ghost.length <= 3;   // room for a Champions column; otherwise the banner goes in the header
  const champ = c.champion ? `<div class="kt-champ">${crest(c.champion)}<small>🏆 Champions</small><b>${cLink(c.champion)}</b></div>` : "";
  const bracket = koStages.length ? `<section class="kt-wrap" data-th="${esc(CUPK)}"><div class="kt-top"><span class="kt-logo">${cupIcon(CUPK)}</span><div><small>${esc(c.name)}</small><h2>Knockouts</h2></div>${c.champion && !champCol ? `<div class="kt-winner">${crest(c.champion)}<div><small>🏆 Champions</small><b>${cLink(c.champion)}</b></div></div>` : ""}</div>
    <div class="cup-bracket kt-bracket">${koStages.map(st => `<div class="cup-col${st === "Final" ? " kt-final" : ""}"><h4>${esc(st)}</h4><div class="kt-col">${tieCards(st)}</div></div>`).join("")}${ghost.join("").replace('<div class="cup-col"><h4>Final</h4>', '<div class="cup-col kt-final"><h4>Final</h4>')}${champCol ? `<div class="cup-col"><h4>Champions</h4><div class="kt-col">${champ}</div></div>` : ""}</div></section>` : "";
  const mdStages = stages.filter(s => s.startsWith("League Phase"));
  const mds = mdStages.length ? `<h2 class="sec">League phase results</h2><div class="cup-mds">${mdStages.map(st => `<div class="card"><h4>${esc(st.replace("League Phase MD", "Matchday "))}</h4>${c.fixtures.filter(f => f.stage === st).map(fxRow).join("")}</div>`).join("")}</div>` : "";
  return `<h1 class="page">Cups & Europe</h1><p class="lead">${esc(d.season || "")} · every match is played by Kairo's match engine. Click a result to watch it.${d.seeded ? ` European places and seeding come from the ${esc(d.seeded)} final tables.` : ""}</p>
    <div class="chips ut-pcats">${keys.map(x => `<a class="opt${x === CUPK ? " on" : ""}" href="#/cups/${encodeURIComponent(x)}">${cupIcon(x)} ${esc(cs[x].name)}${cs[x].champion ? " ✓" : ""}</a>`).join("")}</div>
    ${ctrl}
    <section class="cup-hero" style="--tc:${c.champion ? clubColor(c.champion) : "#2a3f9e"}"><span class="cup-hero-logo">${cupIcon(CUPK)}</span><div><small>${esc(d.season || "")} · ${c.kind === "euro" ? "European competition" : c.kind === "super" ? "Super Cup" : "Domestic cup"}</small><h2>${esc(c.name)}</h2>
      <div class="cup-hero-k"><span><b>${c.teams.length}</b><small>teams</small></span><span><b>${c.fixtures.filter(f => f.score).length}</b><small>games played</small></span><span><b>${c.fixtures.filter(f => !f.score).length}</b><small>to play</small></span>${tottLink}
      ${c.champion ? `<span class="champ">${crest(c.champion)}<span><small>Champions</small><b>${cLink(c.champion)}</b></span></span>` : `<span><b>${esc((c.fixtures.find(f => !f.score) || {}).stage || "–")}</b><small>next up</small></span>`}</div></div></section>
    ${staff && CUPEDIT ? cupEditor(c) : cupStats(c) + bracket + groups + mds}`;
};
// player stats for one competition, from its played matches (each fixture links to its match replay)
function cupStats(c) {
  const byId = Object.fromEntries((D.matches || []).map(m => [m.id, m])), P = {};
  let games = 0, goals = 0;
  for (const f of c.fixtures) {
    const m = f.mid && byId[f.mid]; if (!m) continue; games++; goals += (f.score || [0, 0])[0] + (f.score || [0, 0])[1];
    for (const [name, side, r, g, a] of m.rt || []) {
      const x = P[name] ||= {name, club: side === "home" ? m.home : m.away, apps: 0, g: 0, a: 0, rs: 0, motm: 0};
      x.apps++; x.g += g || 0; x.a += a || 0; x.rs += r || 0; if (m.motm === name) x.motm++;
    }
  }
  const L = Object.values(P); if (!L.length) return "";
  const pl = n => { const p = D.players.find(x => x.name === n); return p ? `<a href="#/player/${encodeURIComponent(p.id)}">${esc(n)}</a>` : esc(n); };
  const board = (title, list, val) => `<div class="lgb"><h4>${title}</h4>${list.slice(0, 6).map((x, i) => { const p = D.players.find(q => q.name === x.name); return `<a class="lgb-r" href="${p ? `#/player/${encodeURIComponent(p.id)}` : "#/cups"}"><span class="lgb-n">${i + 1}</span>${crest(x.club)}<span class="lgb-t"><b>${esc(x.name)}</b><small>${esc(x.club)}</small></span><em>${val(x)}</em></a>`; }).join("") || `<p class="hint">None yet</p>`}</div>`;
  const top = (f, n = 8) => L.filter(f[0]).sort(f[1]).slice(0, n);
  return `<h2 class="sec">Stats</h2><p class="hint">${games} game${games === 1 ? "" : "s"} played · ${goals} goals · ${games ? (goals / games).toFixed(2) : 0} a game</p><div class="lg-boards">
    ${board("Top scorers", top([x => x.g > 0, (a, b) => b.g - a.g || a.apps - b.apps]), x => x.g)}
    ${board("Most assists", top([x => x.a > 0, (a, b) => b.a - a.a || a.apps - b.apps]), x => x.a)}
    ${board("Goal involvements", top([x => x.g + x.a > 0, (a, b) => (b.g + b.a) - (a.g + a.a)]), x => x.g + x.a)}
    ${board("Best average rating", top([x => x.apps >= Math.max(1, Math.ceil(games / Math.max(1, c.teams.length / 2) / 2)), (a, b) => b.rs / b.apps - a.rs / a.apps]), x => (x.rs / x.apps).toFixed(2))}
    ${board("Player of the match awards", top([x => x.motm > 0, (a, b) => b.motm - a.motm]), x => x.motm)}</div>`;
}
function cupEditor(c) {
  const names = D.clubs.map(x => x.name).sort((a, b) => a.localeCompare(b));
  const sel = (v, attr) => `<select ${attr}>${names.map(n => `<option${n === v ? " selected" : ""}>${esc(n)}</option>`).join("")}</select>`;
  const ko = f => !!(f.ko || c.kind === "cup" || c.kind === "super");
  const stages = [...new Set(c.fixtures.map(f => f.stage))];
  return `<div class="card cup-edit"><h3>Edit ${esc(c.name)}</h3>
    <p class="hint">Change any club or result, then save. Kairo applies it within a minute or two.
    ${c.groups ? "Swapping a club in a group moves his slot: games not played yet switch to the new club, results already played stay. " : ""}
    Leave both score boxes empty to mark a game as not played. Changing a result redraws any later round that hasn't been played yet. Knockout draws need a penalty score.</p>
    ${c.groups ? `<h4>Groups</h4><div class="cup-eg">${Object.keys(c.groups).map(L => `<div><b>Group ${L}</b>${c.groups[L].map((t, i) => sel(t, `data-eg="${L}" data-ei="${i}"`)).join("")}</div>`).join("")}</div>` : ""}
    ${stages.map(st => `<h4>${esc(st.replace("League Phase MD", "Matchday "))}</h4>${c.fixtures.map((f, i) => f.stage !== st ? "" : `<div class="cup-ef" data-fi="${i}">
      ${sel(f.home, `data-side="home"`)}<input type="number" min="0" max="20" data-sc="0" value="${f.score ? f.score[0] : ""}" placeholder="–"><span>:</span><input type="number" min="0" max="20" data-sc="1" value="${f.score ? f.score[1] : ""}" placeholder="–">${sel(f.away, `data-side="away"`)}
      ${ko(f) ? `<small>pens</small><input type="number" min="0" max="30" data-pn="0" value="${f.pens ? f.pens[0] : ""}"><span>:</span><input type="number" min="0" max="30" data-pn="1" value="${f.pens ? f.pens[1] : ""}">` : ""}</div>`).join("")}`).join("")}
    <p class="sim-btns"><button class="btn" id="cup-save">Save changes</button> <button class="opt" id="cup-cancel">Cancel</button> <span class="hint" id="cup-est"></span></p></div>`;
}
function bindCupsPage() {
  if ($("#cup-edit")) $("#cup-edit").onclick = () => { CUPEDIT = !CUPEDIT; route(); };
  if ($("#cup-cancel")) $("#cup-cancel").onclick = () => { CUPEDIT = false; route(); };
  if ($("#cup-save")) $("#cup-save").onclick = async () => {
    const c = D.cups.comps[CUPK], st = $("#cup-est"), ed = {};
    try {
      if (c.groups) {
        const g = {}; document.querySelectorAll("[data-eg]").forEach(x => { (g[x.dataset.eg] ||= [])[+x.dataset.ei] = x.value; });
        const all = Object.values(g).flat(); if (new Set(all).size !== all.length) throw new Error("A club is in two groups.");
        if (Object.keys(g).some(L => g[L].join("|") !== c.groups[L].join("|"))) ed.groups = g;
      }
      const fx = [];
      document.querySelectorAll("[data-fi]").forEach(row => {
        const i = +row.dataset.fi, f = c.fixtures[i], v = q => row.querySelector(q), x = {i};
        const h = v('[data-side="home"]').value, a = v('[data-side="away"]').value;
        if (h === a) throw new Error(`${h} can't play himself.`);
        if (h !== f.home) x.home = h; if (a !== f.away) x.away = a;
        const s0 = v('[data-sc="0"]').value, s1 = v('[data-sc="1"]').value;
        if ((s0 === "") !== (s1 === "")) throw new Error(`Fill in both scores for ${h} v ${a}, or leave both empty.`);
        const sc = s0 === "" ? null : [+s0, +s1], p0 = v('[data-pn="0"]'), p1 = v('[data-pn="1"]');
        const pn = p0 && p0.value !== "" && p1.value !== "" ? [+p0.value, +p1.value] : null;
        if (JSON.stringify(sc) !== JSON.stringify(f.score || null) || (sc && JSON.stringify(pn) !== JSON.stringify(f.pens || null))) { x.score = sc; if (pn) x.pens = pn; }
        if (Object.keys(x).length > 1) fx.push(x);
      });
      if (fx.length) ed.fixtures = fx;
      if (!ed.groups && !ed.fixtures) throw new Error("Nothing changed.");
      $("#cup-save").disabled = true; st.textContent = "Sending…";
      await api("/edit", {method: "POST", body: JSON.stringify({kind: "sim", id: "cups", label: `Edit ${c.name}`, changes: {_sim: {type: "cups", op: "edit", comp: CUPK, edit: ed}}})});
      CUPEDIT = false; SIMWAIT = Date.now(); route(); const s2 = $("#cup-st"); if (s2) { s2.textContent = "Saved. Kairo applies it in a minute or two…"; simWatch(s2); }
    } catch (e) { st.textContent = e.message; $("#cup-save").disabled = false; }
  };
  document.querySelectorAll("[data-cupop]").forEach(b => b.onclick = async () => {
    const op = b.dataset.cupop, ck = b.dataset.cupk, st = $("#cup-st");
    if (op === "draw" && ck === "force" && !confirm("Redraw every competition from scratch? Results so far in this season's cups are thrown away.")) return;
    b.disabled = true; st.textContent = "Sending…";
    try { await api("/edit", {method: "POST", body: JSON.stringify({kind: "sim", id: "cups", label: op === "draw" ? "Draw the competitions" : `Play: ${ck === "all" ? "every competition" : (D.cups.comps[ck] || {}).name}`, changes: {_sim: {type: "cups", op, comp: ck}}})});
      st.textContent = "Kairo is playing the games. Results show up here in a minute or two…"; simWatch(st); } catch (e) { st.textContent = e.message; b.disabled = false; } });
}

/* ---------------- Head to Head: two players, two clubs or two national teams side by side, plus a combined XI ---------------- */
let H2H = {mode: "players", a: "", b: ""};
const H2H_SHAPE = ["GK", "RB", "CB", "CB", "LB", "CM", "CM", "CM", "RW", "ST", "LW"];
function h2hSquad(mode, name) {
  if (mode === "clubs") return D.players.filter(p => !p.retired && norm(p.club) === norm(name));
  const nt = (D.nations || {})[name];
  if (nt && (nt.squad || []).length) { const set = new Set(nt.squad.map(x => norm(x.name))); const L = D.players.filter(p => set.has(norm(p.name))).map(ntView); if (L.length >= 5) return L; }
  return D.players.filter(p => !p.retired && (p.nation || "").split(/\s*[\/,&]\s*/).some(n => norm(n) === norm(name))).map(ntView);
}
function bestXI(pool) {      // best overall: try every player in every slot, take the strongest fits first, nobody twice
  const fit = (p, pos) => { if ((pos === "GK") !== (p.pos === "GK")) return -1; const r = fitJ(p, pos)[0]; return r != null ? r : p.ovr - 25; };
  const cand = [];
  pool.forEach(p => H2H_SHAPE.forEach((pos, i) => { const r = fit(p, pos); if (r >= 0) cand.push([r, p, i]); }));
  cand.sort((a, b) => b[0] - a[0]);
  const used = new Set(), xi = new Array(H2H_SHAPE.length).fill(null);
  for (const [r, p, i] of cand) { if (xi[i] || used.has(p.id)) continue; xi[i] = [p, r]; used.add(p.id); }
  return xi;
}
function xiPitch(xi, sideOf) {
  const band = s => s === "GK" ? 0 : /B$/.test(s) ? 1 : /CDM/.test(s) ? 2 : /CM|RM|LM/.test(s) ? 3 : /CAM/.test(s) ? 4 : /W$/.test(s) ? 5 : 6;
  const ys = {0: 90, 1: 72, 2: 60, 3: 50, 4: 36, 5: 22, 6: 12}, rows = {};
  H2H_SHAPE.forEach((pos, i) => (rows[band(pos)] ||= []).push([pos, xi[i]]));
  let out = "";
  for (const [b, arr] of Object.entries(rows)) { const side = s => /^L/.test(s) ? 0 : /^R/.test(s) ? 2 : 1; arr.sort((x, y) => side(x[0]) - side(y[0]));
    arr.forEach(([pos, e], k) => { const p = e && e[0]; out += `<div class="dot h2h-dot ${p ? "s" + sideOf(p) : ""}" style="left:${(k + 1) / (arr.length + 1) * 100}%;top:${ys[b]}%"><b>${esc(pos)} ${p ? Math.round(e[1]) : ""}</b>${p ? pLink(p.name) : "—"}</div>`; }); }
  return `<div class="pitch">${out}</div>`;
}
function radar2(A, B, keys) {
  const n = keys.length, R = 84, cx = 120, cy = 124, pt = (i, v) => { const a = -Math.PI / 2 + i * 2 * Math.PI / n; return [cx + Math.cos(a) * R * v / 99, cy + Math.sin(a) * R * v / 99]; };
  const ring = f => keys.map((_, i) => pt(i, 99 * f).join(",")).join(" "), poly = X => keys.map(([k], i) => pt(i, Math.max(5, X[k] || 0)).join(",")).join(" ");
  return `<svg viewBox="0 0 240 250" class="radar">${[.25, .5, .75, 1].map(f => `<polygon points="${ring(f)}" class="rg"/>`).join("")}<polygon points="${poly(A)}" class="rpa"/><polygon points="${poly(B)}" class="rpb"/>
    ${keys.map(([k, l], i) => { const [x, y] = pt(i, 120); return `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="middle" class="rl">${l}</text>`; }).join("")}</svg>`;
}
function h2hRow(label, a, b, opt = {}) {    // higher wins unless lower:true; shows a bar for each side
  const na = +a, nb = +b, num = !isNaN(na) && !isNaN(nb) && a !== "" && b !== "" && a != null && b != null;
  const win = num && na !== nb ? ((opt.lower ? na < nb : na > nb) ? "a" : "b") : "";
  const fmt = v => v == null || v === "" ? "–" : opt.fmt ? opt.fmt(v) : v;
  const w = v => num && opt.bar ? Math.max(3, Math.min(100, (+v / (opt.max || Math.max(na, nb, 1))) * 100)) : 0;
  return `<div class="h2h-row"><span class="va ${win === "a" ? "win" : ""}">${fmt(a)}</span>${opt.bar ? `<i class="ba"><i style="width:${w(a)}%"></i></i>` : "<i></i>"}<small>${label}</small>${opt.bar ? `<i class="bb"><i style="width:${w(b)}%"></i></i>` : "<i></i>"}<span class="vb ${win === "b" ? "win" : ""}">${fmt(b)}</span></div>`;
}
function h2hMeet(a, b) {
  const ms = (D.matches || []).filter(m => (norm(m.home) === norm(a) && norm(m.away) === norm(b)) || (norm(m.home) === norm(b) && norm(m.away) === norm(a))).sort((x, y) => (y.t || 0) - (x.t || 0));
  let wa = 0, wb = 0, dr = 0, ga = 0, gb = 0;
  ms.forEach(m => { const ah = norm(m.home) === norm(a), sa = ah ? m.score.home : m.score.away, sb = ah ? m.score.away : m.score.home; ga += sa; gb += sb; sa > sb ? wa++ : sa < sb ? wb++ : dr++; });
  return `<div class="card"><h3>Meetings</h3>${ms.length ? `<p class="h2h-rec"><b>${wa}</b> ${esc(a)} wins · <b>${dr}</b> draws · <b>${wb}</b> ${esc(b)} wins <small class="mute">(${ga}–${gb} on goals)</small></p>
    ${ms.slice(0, 10).map(m => `<p class="h2h-m"><small class="mute">${m.t ? new Date(m.t * 1000).toLocaleDateString("en-GB", {day: "numeric", month: "short"}) : ""} · ${esc(m.comp || "")}</small><br>${esc(m.home)} <b>${m.score.home}–${m.score.away}</b> ${esc(m.away)} ${m.id && (m.plays || []).length ? `<a href="#/sim/${esc(m.id)}">▶</a>` : ""}</p>`).join("")}` : `<p class="hint">They haven't met in any game on record.</p>`}</div>`;
}

// ---- 100 encounters: a quick Poisson match model from both best XIs (attack vs defence, midfield control, keeper)
function h2hSim(xa, xb, venue, seed) {
  let x = seed >>> 0 || 1; const rnd = () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return ((x >>> 0) % 1e9) / 1e9; };
  const line = (xi, f) => { const L = xi.map((e, i) => e && f(H2H_SHAPE[i]) ? e[1] : null).filter(v => v != null); return L.length ? L.reduce((a, b) => a + b, 0) / L.length : 70; };
  const T = xi => ({att: line(xi, p => /ST|W$|CF/.test(p)), mid: line(xi, p => /CM|CDM|CAM/.test(p)), def: line(xi, p => /B$/.test(p)), gk: line(xi, p => p === "GK")});
  const A = T(xa), B = T(xb), adv = venue === "a" ? 1.12 : venue === "b" ? .89 : 1;
  const lam = (o, d, k) => Math.max(.2, 1.35 * Math.pow((o.att * .65 + o.mid * .35) / (d.def * .6 + d.mid * .25 + d.gk * .15), 6) * k);
  const la = lam(A, B, adv), lb = lam(B, A, 1 / adv);
  const pois = l => { let k = 0, p = Math.exp(-l), s = p, u = rnd(); while (u > s && k < 9) { k++; p *= l / k; s += p; } return k; };
  const shooters = xi => xi.filter(Boolean).map(([p, r], i) => [p, (/ST|CF/.test(H2H_SHAPE[i]) ? 5 : /W$/.test(H2H_SHAPE[i]) ? 3 : /CAM/.test(H2H_SHAPE[i]) ? 2.2 : /CM/.test(H2H_SHAPE[i]) ? 1.2 : /CDM|B$/.test(H2H_SHAPE[i]) ? .35 : .01) * Math.pow(((p.attrs || {}).shooting || r) / 70, 2)]);
  const pickW = L => { const t = L.reduce((a, b) => a + b[1], 0); let u = rnd() * t; for (const [p, w] of L) { u -= w; if (u <= 0) return p; } return L[0][0]; };
  const sa = shooters(xa), sb = shooters(xb), res = [], goalsA = {}, goalsB = {};
  for (let i = 0; i < 100; i++) { const g = [pois(la), pois(lb)]; res.push(g);
    for (let k = 0; k < g[0]; k++) { const p = pickW(sa); goalsA[p.name] = (goalsA[p.name] || 0) + 1; }
    for (let k = 0; k < g[1]; k++) { const p = pickW(sb); goalsB[p.name] = (goalsB[p.name] || 0) + 1; } }
  return {res, la, lb, A, B, goalsA, goalsB};
}
function h2hSimHtml(nA, nB, xa, xb) {
  const S = h2hSim(xa, xb, H2H.venue || "n", H2H.seed || 7), R = S.res;
  const w = R.filter(g => g[0] > g[1]).length, d = R.filter(g => g[0] === g[1]).length, l = 100 - w - d;
  const ga = R.reduce((t, g) => t + g[0], 0), gb = R.reduce((t, g) => t + g[1], 0);
  const lines = {}; R.forEach(g => { const k = `${g[0]}–${g[1]}`; lines[k] = (lines[k] || 0) + 1; });
  const common = Object.entries(lines).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const big = (f) => R.filter(f).sort((a, b) => Math.abs(b[0] - b[1]) - Math.abs(a[0] - a[1]) || (b[0] + b[1]) - (a[0] + a[1]))[0];
  const bA = big(g => g[0] > g[1]), bB = big(g => g[1] > g[0]);
  const gd = {}; R.forEach(g => { const k = Math.max(-5, Math.min(5, g[0] - g[1])); gd[k] = (gd[k] || 0) + 1; });
  const mx = Math.max(...Object.values(gd), 1);
  const hist = `<svg viewBox="0 0 330 120" class="h2h-hist" role="img" aria-label="Goal difference across 100 games">${Array.from({length: 11}, (_, i) => i - 5).map((k, i) => { const v = gd[k] || 0, h = v / mx * 86; return `<rect x="${8 + i * 29}" y="${96 - h}" width="22" height="${h}" rx="3" class="${k > 0 ? "ha" : k < 0 ? "hb" : "hd"}"><title>${v} games</title></rect><text x="${19 + i * 29}" y="112" text-anchor="middle">${k > 0 ? "+" + k : k}${Math.abs(k) === 5 ? "+" : ""}</text>${v ? `<text x="${19 + i * 29}" y="${92 - h}" text-anchor="middle" class="hv">${v}</text>` : ""}`; }).join("")}</svg>`;
  const top = (o) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const fav = w > l ? nA : l > w ? nB : "";
  const pct = (n) => `${n}%`, cs = (i) => R.filter(g => g[1 - i] === 0).length;
  return `<div class="card h2h-sim"><div class="h2h-sim-h"><h3>🎲 100 encounters</h3><div class="chips">${[["a", `At ${nA}`], ["n", "Neutral"], ["b", `At ${nB}`]].map(([k, t]) => `<button class="opt sm${(H2H.venue || "n") === k ? " on" : ""}" data-h2hv="${k}">${esc(t)}</button>`).join("")}<button class="opt sm" id="h2h-rerun">↻ Play them again</button></div></div>
    <p class="h2h-verdict">${fav ? `<b>${esc(fav)}</b> win ${Math.max(w, l)} of 100${Math.max(w, l) >= 60 ? ": clear favourites" : Math.max(w, l) >= 45 ? ": slight favourites" : ": too close to call"}` : "Dead even"}</p>
    <div class="h2h-bar"><i class="a" style="width:${w}%">${w >= 8 ? `${w}` : ""}</i><i class="d" style="width:${d}%">${d >= 8 ? `${d}` : ""}</i><i class="b" style="width:${l}%">${l >= 8 ? `${l}` : ""}</i></div>
    <div class="h2h-bar-l"><span>${esc(nA)} wins</span><span>Draws</span><span>${esc(nB)} wins</span></div>
    <div class="h2h-sim-grid">
      <div class="pf-tile"><small>Average score</small><b>${(ga / 100).toFixed(1)} – ${(gb / 100).toFixed(1)}</b><span>expected ${S.la.toFixed(2)} v ${S.lb.toFixed(2)} goals</span></div>
      <div class="pf-tile"><small>Goals in 100 games</small><b>${ga} – ${gb}</b><span>${((ga + gb) / 100).toFixed(2)} a game</span></div>
      <div class="pf-tile"><small>Both teams score</small><b>${pct(R.filter(g => g[0] && g[1]).length)}</b><span>over 2.5 goals: ${pct(R.filter(g => g[0] + g[1] > 2).length)}</span></div>
      <div class="pf-tile"><small>Clean sheets</small><b>${cs(0)} – ${cs(1)}</b><span>${esc(nA)} – ${esc(nB)}</span></div>
      <div class="pf-tile"><small>Biggest wins</small><b>${bA ? `${bA[0]}–${bA[1]}` : "–"} · ${bB ? `${bB[0]}–${bB[1]}` : "–"}</b><span>${esc(nA)} · ${esc(nB)}</span></div>
      <div class="pf-tile"><small>Strength</small><b>${S.A.att.toFixed(0)}/${S.A.mid.toFixed(0)}/${S.A.def.toFixed(0)}</b><span>vs ${S.B.att.toFixed(0)}/${S.B.mid.toFixed(0)}/${S.B.def.toFixed(0)} · attack / midfield / defence</span></div></div>
    <div class="grid g2"><div><h4>Goal difference <small class="mute">${esc(nA)}'s side, across 100 games</small></h4>${hist}</div>
      <div><h4>Most common scores</h4><div class="h2h-scores">${common.map(([k, n]) => { const [x, y] = k.split("–").map(Number); return `<span class="${x > y ? "a" : x < y ? "b" : "d"}"><b>${k}</b><small>${n}×</small></span>`; }).join("")}</div>
        <h4 style="margin-top:14px">Top scorers in the 100 games</h4><div class="h2h-scor"><div>${top(S.goalsA).map(([n, g]) => `<p><span class="ka">●</span> ${pLink(n)} <b>${g}</b></p>`).join("") || "<p class=hint>Nobody</p>"}</div><div>${top(S.goalsB).map(([n, g]) => `<p><span class="kb">●</span> ${pLink(n)} <b>${g}</b></p>`).join("") || "<p class=hint>Nobody</p>"}</div></div></div></div>
    <p class="hint">A quick model from both best XIs (attack v defence, midfield, keeper)${(H2H.venue || "n") !== "n" ? ", with home advantage" : ""}. It isn't Kairo's full match engine, so a real match can go either way.</p></div>`;
}
document.addEventListener("click", e => { const v = e.target.closest && e.target.closest("[data-h2hv]"); if (v) { H2H.venue = v.dataset.h2hv; route(); } if (e.target && e.target.id === "h2h-rerun") { H2H.seed = (Math.random() * 1e9) | 0; route(); } });
V.h2h = () => {
  const M = H2H.mode, list = M === "players" ? D.players.map(p => p.name) : M === "clubs" ? D.clubs.map(c => c.name) : [...new Set([...Object.keys(D.nations || {}), ...D.players.flatMap(p => (p.nation || "").split(/\s*[\/,&]\s*/))].filter(Boolean))].sort();
  const pick = (k, ph) => `<input list="h2h-list" id="h2h-${k}" value="${esc(H2H[k])}" placeholder="${ph}">`;
  let body = "";
  if (M === "players") {
    const pa = D.players.find(p => norm(p.name) === norm(H2H.a)), pb = D.players.find(p => norm(p.name) === norm(H2H.b));
    if (pa && pb) {
      const gk = pa.pos === "GK" && pb.pos === "GK", keys = gk ? [["diving", "DIV"], ["handling", "HAN"], ["kicking", "KIC"], ["reflexes", "REF"], ["speed", "SPD"], ["positioning", "POS"]] : [["pace", "PAC"], ["shooting", "SHO"], ["passing", "PAS"], ["dribbling", "DRI"], ["defending", "DEF"], ["physical", "PHY"]];
      const season = Object.keys(D.stats || {}).slice(-1)[0], st = p => (D.stats[season] || []).find(r => norm(r.name) === norm(p.name)) || {};
      const sim = p => { const L = pMatches(p); return {n: L.length, r: L.length ? L.reduce((t, x) => t + x.r, 0) / L.length : null, g: L.reduce((t, x) => t + x.g, 0), a: L.reduce((t, x) => t + x.a, 0), motm: L.filter(x => x.motm).length}; };
      const sa = st(pa), sb = st(pb), ma = sim(pa), mb = sim(pb), tro = p => cwSum(D.cabinet.filter(e => (e.players || []).some(n => norm(n) === norm(p.name))));
      const subs = Object.keys(SUB_INFO).filter(k => (pa.sub || {})[k] != null || (pb.sub || {})[k] != null);
      let wa = 0, wb = 0; keys.forEach(([k]) => { const x = (pa.attrs || {})[k] || 0, y = (pb.attrs || {})[k] || 0; if (x > y) wa++; else if (y > x) wb++; });
      const areas = gk ? [["Shot stopping", ["diving", "reflexes"]], ["Handling", ["handling", "positioning"]], ["Distribution", ["kicking", "speed"]]] : [["Attacking", ["shooting", "dribbling", "pace"]], ["Creating", ["passing", "dribbling"]], ["Defending", ["defending", "physical"]]];
      const sc = (p, ks) => ks.reduce((t, k) => t + ((p.attrs || {})[k] || 50), 0) / ks.length;
      const tot = p => (p.ovr || 70) * 2 + keys.reduce((t, [k]) => t + ((p.attrs || {})[k] || 50), 0) / keys.length + (st(p).rating || 6.8) * 4 + (sim(p).r || 6.8) * 2;
      const ta = tot(pa), tb = tot(pb), share = Math.round(100 * Math.pow(ta, 8) / (Math.pow(ta, 8) + Math.pow(tb, 8)));
      const verdict = `<div class="card h2h-sim"><h3>🎲 Who comes out on top?</h3><p class="h2h-verdict"><b>${esc(share >= 50 ? pa.name : pb.name)}</b> edges ${Math.max(share, 100 - share)} of 100 head-to-heads${Math.abs(share - 50) < 6 ? ": almost nothing between them" : Math.abs(share - 50) > 20 ? ": a clear winner" : ""}</p>
        <div class="h2h-bar"><i class="a" style="width:${share}%">${share}</i><i class="b" style="width:${100 - share}%">${100 - share}</i></div><div class="h2h-bar-l"><span>${esc(pa.name)}</span><span></span><span>${esc(pb.name)}</span></div>
        <div class="h2h-sim-grid">${areas.map(([l, ks]) => { const x = sc(pa, ks), y = sc(pb, ks); return `<div class="pf-tile"><small>${l}</small><b class="${x > y ? "ka" : y > x ? "kb" : ""}">${x > y ? esc(pa.name.split(" ").slice(-1)[0]) : y > x ? esc(pb.name.split(" ").slice(-1)[0]) : "Even"}</b><span>${x.toFixed(0)} v ${y.toFixed(0)}</span></div>`; }).join("")}
          <div class="pf-tile"><small>Big-game form</small><b>${(sim(pa).r || 0) > (sim(pb).r || 0) ? esc(pa.name.split(" ").slice(-1)[0]) : esc(pb.name.split(" ").slice(-1)[0])}</b><span>${sim(pa).r ? sim(pa).r.toFixed(2) : "–"} v ${sim(pb).r ? sim(pb).r.toFixed(2) : "–"} avg in simmed games</span></div></div>
        <p class="hint">Based on rating, attributes, this season and simmed-match ratings.</p></div>`;
      body = `<div class="h2h-heads"><div>${sticker(pa)}</div><div class="h2h-vs"><b>${wa}</b><span>stats won</span><b>${wb}</b></div><div>${sticker(pb)}</div></div>
        ${verdict}
        <div class="grid g2" style="margin-top:16px"><div class="card"><h3>Overview</h3>
          ${h2hRow("Rating", pa.ovr, pb.ovr, {bar: 1, max: 99})}${h2hRow("Potential", pa.pot, pb.pot, {bar: 1, max: 99})}${h2hRow("Age", pa.age, pb.age, {lower: 1})}${h2hRow("Value", pa.value, pb.value, {fmt: money, bar: 1})}
          ${h2hRow("Position", esc(pa.pos), esc(pb.pos))}${h2hRow("Club", cLink(pa.club), cLink(pb.club))}${h2hRow("Foot", esc(pa.foot || ""), esc(pb.foot || ""))}${h2hRow("Height", esc(pa.height || ""), esc(pb.height || ""))}
          ${h2hRow("Condition", pa.hp ? pa.hp.c : null, pb.hp ? pb.hp.c : null, {fmt: v => v + "%"})}${h2hRow("Honours", tro(pa), tro(pb))}</div>
          <div class="card"><h3>Attributes <small class="mute"><span class="ka">■</span> ${esc(pa.name)} · <span class="kb">■</span> ${esc(pb.name)}</small></h3>${radar2(pa.attrs || {}, pb.attrs || {}, keys)}
          ${keys.map(([k, l]) => h2hRow(l, (pa.attrs || {})[k], (pb.attrs || {})[k], {bar: 1, max: 99})).join("")}</div></div>
        <div class="grid g2" style="margin-top:16px"><div class="card"><h3>This season <small class="mute">${esc(season || "")}</small></h3>
          ${h2hRow("League apps", sa.apps, sb.apps, {bar: 1})}${h2hRow("Goals", sa.goals, sb.goals, {bar: 1})}${h2hRow("Assists", sa.assists, sb.assists, {bar: 1})}${h2hRow("Goals + assists per game", sa.apps ? ((sa.goals + sa.assists) / sa.apps).toFixed(2) : null, sb.apps ? ((sb.goals + sb.assists) / sb.apps).toFixed(2) : null, {bar: 1})}${h2hRow("Average rating", sa.rating ? (+sa.rating).toFixed(2) : null, sb.rating ? (+sb.rating).toFixed(2) : null, {bar: 1, max: 10})}
          <h3 style="margin-top:14px">Simmed matches</h3>${h2hRow("Games", ma.n, mb.n)}${h2hRow("Goals", ma.g, mb.g, {bar: 1})}${h2hRow("Assists", ma.a, mb.a, {bar: 1})}${h2hRow("Average rating", ma.r != null ? ma.r.toFixed(2) : null, mb.r != null ? mb.r.toFixed(2) : null, {bar: 1, max: 10})}${h2hRow("Player of the match", ma.motm, mb.motm, {bar: 1})}</div>
          <div class="card"><h3>Detailed stats</h3>${subs.length ? subs.map(k => h2hRow(esc(SUB_INFO[k][0]), (pa.sub || {})[k], (pb.sub || {})[k], {bar: 1, max: 99})).join("") : `<p class="hint">Neither has detailed stats set.</p>`}</div></div>
        ${norm(pa.club) !== norm(pb.club) ? `<div style="margin-top:16px">${h2hMeet(pa.club, pb.club)}</div>` : ""}`;
    }
  } else {
    const A = H2H.a, B = H2H.b, ok = x => M === "clubs" ? D.clubs.some(c => norm(c.name) === norm(x)) : h2hSquad("nations", x).length > 0;
    if (ok(A) && ok(B)) {
      const qa = h2hSquad(M, A), qb = h2hSquad(M, B), xa = bestXI(qa), xb = bestXI(qb);
      const avg = xi => { const L = xi.filter(Boolean); return L.length ? L.reduce((t, e) => t + e[1], 0) / L.length : 0; };
      const val = q => q.reduce((t, p) => t + (p.value || 0), 0), top = q => q.slice().sort((x, y) => y.ovr - x.ovr)[0];
      const ca = D.clubs.find(c => norm(c.name) === norm(A)) || {}, cb = D.clubs.find(c => norm(c.name) === norm(B)) || {};
      const tr = x => { const t = (D.tables[(M === "clubs" ? (D.clubs.find(c => norm(c.name) === norm(x)) || {}).league : "")] || []).slice().sort((p, q) => q.PTS - p.PTS || q.GD - p.GD); const i = t.findIndex(r => norm(r.team) === norm(x)); return i >= 0 ? {pos: i + 1, ...t[i]} : {}; };
      const ta = tr(A), tb = tr(B), fm = x => clubMatches(x).slice(0, 5), pts = L => L.reduce((t, r) => t + (r.res === "W" ? 3 : r.res === "D" ? 1 : 0), 0), fa = fm(A), fb = fm(B);
      const comb = bestXI(qa.concat(qb)), nA = comb.filter(e => e && qa.includes(e[0])).length;
      const curLu = x => { const q = M === "clubs" ? h2hSquad(M, x) : (ntSquad(x).length ? ntSquad(x) : h2hSquad(M, x)), c = M === "clubs" ? (D.clubs.find(k => norm(k.name) === norm(x)) || {name: x}) : {name: x, lineup: ((D.nations || {})[x] || {}).lineup};
        const [xi, f, src] = q.length ? currentXi(c, q) : [[], "", "best"], shape = xi.map(e => e[0]), ps = xi.map(e => e[1] ? e[1][0] : null);
        return {f: f || "–", src, shape, ps, r: shape.length ? luRating(shape, ps) : 0}; };
      const la = curLu(A), lb = curLu(B), fLbl = L => esc(L.f) + (L.src === "saved" ? "" : ` <small class="mute">(no lineup saved)</small>`);
      const luCard = (n, L) => `<div class="card"><h3><span>Current lineup: ${esc(n)}</span><span class="mono">${esc(L.f)} · ${L.r.toFixed(1)}</span></h3>${L.shape.length ? pitchView(L.shape, L.ps, false) : `<p class="hint">No squad to show.</p>`}${L.src === "saved" ? "" : `<p class="hint">No lineup saved yet, so this is the strongest shape for the squad.</p>`}</div>`;
      body = `<div class="h2h-heads"><div class="h2h-team">${M === "clubs" ? crest(A) : natHtml(A, "flag", 1)}<h2>${M === "clubs" ? cLink(A) : esc(A)}</h2></div><div class="h2h-vs"><b>${avg(xa).toFixed(1)}</b><span>best XI rating</span><b>${avg(xb).toFixed(1)}</b></div><div class="h2h-team">${M === "clubs" ? crest(B) : natHtml(B, "flag", 1)}<h2>${M === "clubs" ? cLink(B) : esc(B)}</h2></div></div>
        <div class="grid g2"><div class="card"><h3>Overview</h3>
          ${M === "clubs" ? h2hRow("League position", ta.pos, tb.pos, {lower: 1}) + h2hRow("Points", ta.PTS, tb.PTS, {bar: 1}) + h2hRow("Goal difference", ta.GD, tb.GD) + h2hRow("Goals scored", ta.GF, tb.GF, {bar: 1}) + h2hRow("Goals conceded", ta.GA, tb.GA, {lower: 1}) : ""}
          ${h2hRow("Formation", fLbl(la), fLbl(lb))}${h2hRow("Lineup rating", la.r ? la.r.toFixed(1) : null, lb.r ? lb.r.toFixed(1) : null, {bar: 1, max: 99})}${h2hRow("Form (last 5)", fa.length ? `${pts(fa)} pts` : null, fb.length ? `${pts(fb)} pts` : null)}${h2hRow("Squad size", qa.length, qb.length)}${h2hRow("Average rating", (qa.reduce((t, p) => t + p.ovr, 0) / (qa.length || 1)).toFixed(1), (qb.reduce((t, p) => t + p.ovr, 0) / (qb.length || 1)).toFixed(1), {bar: 1, max: 99})}
          ${h2hRow("Best XI rating", avg(xa).toFixed(1), avg(xb).toFixed(1), {bar: 1, max: 99})}${h2hRow("Squad value", val(qa), val(qb), {fmt: money, bar: 1})}${M === "clubs" ? h2hRow("Budget", ca.budget, cb.budget, {fmt: money}) + h2hRow("Trophies", cwSum(D.cabinet.filter(e => norm(e.club) === norm(A))), cwSum(D.cabinet.filter(e => norm(e.club) === norm(B)))) : ""}
          ${h2hRow("Best player", top(qa) ? pLink(top(qa).name) + ` ${top(qa).ovr}` : "", top(qb) ? pLink(top(qb).name) + ` ${top(qb).ovr}` : "")}
          ${h2hRow("Unavailable", qa.filter(p => p.hp && p.hp.s === "out").length, qb.filter(p => p.hp && p.hp.s === "out").length, {lower: 1})}</div>
          ${h2hMeet(A, B)}</div>
        <div style="margin-top:16px">${h2hSimHtml(A, B, xa, xb)}</div>
        <div class="grid g2" style="margin-top:16px">${luCard(A, la)}${luCard(B, lb)}</div>
        <div class="grid g2" style="margin-top:16px"><div class="card"><h3>Best XI: ${esc(A)} <small class="mute">4-3-3 · ${avg(xa).toFixed(1)}</small></h3>${xiPitch(xa, () => "a")}</div><div class="card"><h3>Best XI: ${esc(B)} <small class="mute">4-3-3 · ${avg(xb).toFixed(1)}</small></h3>${xiPitch(xb, () => "b")}</div></div>
        <div class="card" style="margin-top:16px"><h3>Combined XI <small class="mute">the best of both · ${avg(comb).toFixed(1)} · <span class="ka">■</span> ${nA} from ${esc(A)}, <span class="kb">■</span> ${11 - nA} from ${esc(B)}</small></h3>${xiPitch(comb, p => qa.includes(p) ? "a" : "b")}</div>`;
    }
  }
  return `<h1 class="page">Head to Head</h1><p class="lead">Put two players, clubs or national teams side by side. For clubs and nations you also get their current formations and lineups, both best XIs and a combined XI of the best of both.</p>
    <div class="chips">${[["players", "Players"], ["clubs", "Clubs"], ["nations", "National teams"]].map(([k, l]) => `<button class="opt${M === k ? " on" : ""}" data-h2hm="${k}">${l}</button>`).join("")}</div>
    <div class="card h2h-pick">${pick("a", M === "players" ? "First player" : M === "clubs" ? "First club" : "First nation")}<b>vs</b>${pick("b", M === "players" ? "Second player" : M === "clubs" ? "Second club" : "Second nation")}<button class="opt" id="h2h-swap">⇄</button></div>
    <datalist id="h2h-list">${list.map(n => `<option value="${esc(n)}">`).join("")}</datalist>
    ${body || `<div class="empty">Pick two ${M === "players" ? "players" : M === "clubs" ? "clubs" : "national teams"} to compare.</div>`}`;
};
document.addEventListener("click", e => { const b = e.target.closest && e.target.closest("[data-h2hm]"); if (b) { H2H = {mode: b.dataset.h2hm, a: "", b: ""}; route(); } if (e.target && e.target.id === "h2h-swap") { [H2H.a, H2H.b] = [H2H.b, H2H.a]; route(); } });
document.addEventListener("change", e => { if (e.target && /^h2h-[ab]$/.test(e.target.id)) { H2H[e.target.id.slice(4)] = e.target.value; route(); } });
/* ---------------- Update Log: every update, newest first (updates.json) ---------------- */
let UPD = null;
V.updates = () => {
  if (!UPD) { fetch("updates.json", {cache: "no-cache"}).then(r => r.json()).then(u => { UPD = u; route(); }).catch(() => { UPD = []; route(); }); return `<p class="hint">Loading…</p>`; }
  const tag = {new: "New", improved: "Better", fixed: "Fixed"};
  return `<h1 class="page">Update Log</h1><p class="lead">Everything that's changed on the site, newest first. Versions read big.small.fix: the first number goes up for a new tab or a whole new system, the middle one for new features, and the last one for fixes.</p>
    <div class="upd">${UPD.slice().reverse().map((u, i) => `<article class="card upd-v${i === 0 ? " latest" : ""}"><header><span class="upd-num">V.${esc(u.v)}</span><h2>${esc(u.title)}</h2>${i === 0 ? `<span class="upd-now">Latest</span>` : ""}</header>
      <ul>${u.items.map(([t, x]) => `<li><span class="upd-tag t-${esc(t)}">${tag[t] || esc(t)}</span>${esc(x)}</li>`).join("")}</ul>
      ${isStaff(me()) && D.api ? `<div class="upd-post"><button type="button" class="btn ghostbtn" data-updpost="${esc(u.v)}">📣 Post in Discord</button><div class="upd-compose" hidden></div></div>` : ""}</article>`).join("")}</div>`;
};
// a ready-to-post Discord message for an Update Log entry: what's new, explained, with the pings
function updDraft(u) {
  const grp = {new: [], improved: [], fixed: []}; u.items.forEach(([t, x]) => (grp[t === "fix" || t === "fixed" ? "fixed" : t === "new" ? "new" : "improved"]).push(x));
  const n = u.items.length, lead = grp.new[0] || u.items[0][1];
  return [`# 📣 SSA Archive update · V.${u.v}`, `## ${u.title}`,
    `Quick rundown of what just went live on the site${n > 1 ? ` (${n} changes)` : ""}. The headline: ${lead.charAt(0).toLowerCase() + lead.slice(1).replace(/\.$/, "")}.`,
    grp.new.length ? `**🆕 What's new**\n${grp.new.map(x => `- ${x}`).join("\n")}` : "",
    grp.improved.length ? `**✨ Better**\n${grp.improved.map(x => `- ${x}`).join("\n")}` : "",
    grp.fixed.length ? `**🔧 Fixed**\n${grp.fixed.map(x => `- ${x}`).join("\n")}` : "",
    `Everything's in the Update Log on the site. Shout if anything looks off.`,
    `<@333560511885213697> <@433756483101130752> <@701138485666512966>`].filter(Boolean).join("\n\n");
}
document.addEventListener("click", async e => {
  const b = e.target.closest("[data-updpost]"); if (!b) return;
  const u = (UPD || []).find(x => x.v === b.dataset.updpost), box = b.parentElement.querySelector(".upd-compose"); if (!u || !box) return;
  if (!box.hidden) { box.hidden = true; return; }
  box.hidden = false;
  box.innerHTML = `<p class="hint">Goes to <b>#ssa-updates</b> and pings sooin, izzy and mob. Edit anything before posting.</p><textarea rows="14" maxlength="6000">${esc(updDraft(u))}</textarea>
    <p><button type="button" class="btn" data-updgo>Post in Discord</button> <span class="status hint" role="status"></span></p>`;
  box.querySelector("[data-updgo]").onclick = async () => { const st = box.querySelector(".status"), go = box.querySelector("[data-updgo]");
    if (!confirm("Post this in #ssa-updates now?")) return; go.disabled = true; st.textContent = "Sending…";
    try { await api("/edit", {method: "POST", body: JSON.stringify({kind: "club", id: "announce", label: `Post V.${u.v} in Discord`, changes: {_announce: {text: box.querySelector("textarea").value}}})});
      st.textContent = "Sent. Kairo posts it within a minute or two while the bot is online."; }
    catch (err) { st.textContent = err.message; go.disabled = false; } };
});

/* ---------------- mini-games: penalties, higher or lower, guess the player (all decided by the Worker) ---------------- */
const MG_INFO = {
  pens: ["Penalty shootout", "Your five best finishers against a keeper about as good as your squad. Pick a corner for each kick.", "120 per goal, +400 for 5 of 5"],
  hl: ["Higher or lower", "Is the next card rated higher or lower? Keep the streak going, or cash out. A wrong guess halves your winnings.", "The longer the streak, the more it pays"],
  guess: ["Guess the player", "Five rounds: you see a card's rating, position, country and league. Pick who it is.", "100 per right answer, +300 for 5 of 5"],
};
function utMgList() {
  const n = UT.st.mgPlays || {};
  return `<p class="hint">Quick games with SSA cards for extra coins. Each game pays for 10 plays a day. After that you can still play for fun.</p>
    <div class="ut-mgs">${Object.entries(MG_INFO).map(([k, [t, d, pay]]) => `<div class="card ut-mgcard mg-${k}"><div class="mg-art">${k === "pens" ? "⚽" : k === "hl" ? "↕" : "?"}</div><div><b>${t}</b><p>${d}</p><small>${pay} · ${Math.max(0, 10 - (n[k] || 0))} paid plays left today</small></div><button class="btn" data-mg="${k}">Play</button></div>`).join("")}</div>`;
}
async function mgStart(game) { try { const r = await utAct({action: "mg_start", game}); mgShow(r.mg); } catch (e) { alertBox(e.message); } }
async function mgMove(choice) { document.querySelectorAll("#ut-modal [data-mv]").forEach(b => b.disabled = true);
  try { const r = await utAct({action: "mg_move", choice}); mgShow(r.mg, true); } catch (e) { alertBox(e.message); } }
function mgShow(v, moved) {
  const M = $("#ut-modal"); M.hidden = false; if (!v) return;
  const C = id => UT.pool.byId[id], last = (v.log || [])[v.log.length - 1];
  let body = "";
  if (v.game === "pens") {
    const sh = C(v.shooters[Math.min(v.step, 4)]), gk = C(v.keeper), dots = [0, 1, 2, 3, 4].map(i => { const l = v.log[i]; return `<i class="${l ? l.r : ""}">${l ? (l.r === "goal" ? "✓" : "✕") : i + 1}</i>`; }).join("");
    if (moved && last) { last.r === "goal" ? SFX.cheer(0, 1.6) : last.r === "save" ? (SFX.ooh(), SFX.thump(0, .5)) : SFX.ooh(); }
    body = `<div class="mg-pens"><div class="mg-dots">${dots}</div>
      <div class="mg-goal"><div class="mg-net"></div>${[0, 1, 2].map(i => `<span class="mg-zone${last && moved ? (last.dir === i ? " aim" : "") + (last.dive === i ? " dive" : "") : ""}"></span>`).join("")}
        ${last && moved ? `<b class="mg-res r-${last.r}">${last.r === "goal" ? "GOAL!" : last.r === "save" ? "Saved!" : "Missed!"}</b>` : ""}</div>
      <div class="mg-vs">${v.done ? "" : `<div>${utCard(sh, {w: 110})}<small>Shooting: ${esc(sh[2])}</small></div><b>vs</b>`}<div>${utCard(gk, {w: 110})}<small>In goal</small></div></div>
      ${v.done ? "" : `<div class="mg-btns"><button class="btn" data-mv="0">← Left</button><button class="btn" data-mv="1">Middle</button><button class="btn" data-mv="2">Right →</button></div>`}</div>`;
  } else if (v.game === "hl") {
    const cur = C(v.shown[v.shown.length - 1]), prev = v.shown.length > 1 ? C(v.shown[v.shown.length - 2]) : null;
    if (moved && last) last.ok ? SFX.coin() : SFX.ooh();
    body = `<div class="mg-hl"><p class="mg-streak">Streak: <b>${v.score}</b></p>
      <div class="mg-vs">${prev && moved ? `<div class="dim">${utCard(prev, {w: 120})}</div><b>${last && last.ok ? "✓" : "✕"}</b>` : ""}<div>${utCard(cur, {w: 150})}</div>
        ${v.done && v.next ? `<b>✕</b><div>${utCard(C(v.next), {w: 120})}<small>This came next</small></div>` : v.done ? "" : `<b>?</b><div class="mg-back">?</div>`}</div>
      ${v.done ? "" : `<div class="mg-btns"><button class="btn" data-mv="higher">▲ Higher</button><button class="btn" data-mv="lower">▼ Lower</button>${v.score ? `<button class="opt" data-mv="stop">Cash out</button>` : ""}</div>`}</div>`;
  } else if (v.game === "guess") {
    if (moved && last) last.ok ? SFX.coin() : SFX.ooh();
    const prevAns = moved && v.answers.length ? C(v.answers[v.answers.length - 1]) : null;
    body = `<div class="mg-guess"><p class="mg-streak">Round ${Math.min(v.step + 1, 5)} of 5 · <b>${v.score}</b> right</p>
      ${prevAns ? `<p class="mg-last ${last.ok ? "ok" : "no"}">${last.ok ? "Right!" : "Not quite."} That was <b>${esc(prevAns[2])}</b>.</p>` : ""}
      ${v.round ? `<div class="mg-mystery"><b>${v.round.ovr}</b><i>${esc(v.round.pos)}</i>${v.round.nation ? flagImg(v.round.nation) : ""}<small>${esc(v.round.league || "No league")}</small><span>?</span></div>
        <div class="mg-opts">${v.round.opts.map((o, i) => `<button class="opt" data-mv="${i}">${esc(o)}</button>`).join("")}</div>` : ""}</div>`;
  }
  const t = MG_INFO[v.game][0];
  M.innerHTML = `<div class="ut-match mg-modal"><div class="mg-head"><b>${esc(t)}</b><button class="opt" id="mg-close">Close</button></div>${body}
    ${v.done ? `<div class="um-ft ${v.won ? "win" : "draw"}"><div><small>Game over</small><b>${v.game === "pens" ? `${v.score} of 5 scored` : v.game === "hl" ? `Streak of ${v.score}` : `${v.score} of 5 right`}</b></div><span>${v.paid ? `<span class="coin"></span> +${coins(v.won)}` : "No coins: 10 paid plays used today"}</span></div>
      <div class="um-btns"><button class="btn" data-mgagain="${v.game}">Play again</button></div>` : ""}</div>`;
  if (v.done && v.won) SFX.coin();
  M.querySelectorAll("[data-mv]").forEach(b => b.onclick = () => { SFX.click(); mgMove(isNaN(+b.dataset.mv) ? b.dataset.mv : +b.dataset.mv); });
  const again = M.querySelector("[data-mgagain]"); if (again) again.onclick = () => mgStart(again.dataset.mgagain);
  $("#mg-close").onclick = () => { M.hidden = true; M.innerHTML = ""; utRender(); };
}

/* ---------------- duels: manager v manager with tactics and a coin stake ---------------- */
const DUEL_TAC = {ment: [["defensive", "Defensive"], ["balanced", "Balanced"], ["attacking", "Attacking"], ["allout", "All-out attack"]],
  press: [["low", "Sit deep"], ["mid", "Mid block"], ["high", "High press"]], style: [["mixed", "Mixed"], ["possession", "Possession"], ["counter", "Counter-attack"], ["direct", "Direct"]]};
const tacSel = (pre, t = {}) => Object.entries(DUEL_TAC).map(([k, opts]) => `<label>${{ment: "Mentality", press: "Pressing", style: "Style"}[k]}<select id="${pre}-${k}">${opts.map(([v, l]) => `<option value="${v}"${(t[k] || {ment: "balanced", press: "mid", style: "mixed"}[k]) === v ? " selected" : ""}>${l}</option>`).join("")}</select></label>`).join("");
const tacRead = pre => Object.fromEntries(Object.keys(DUEL_TAC).map(k => [k, ($("#" + pre + "-" + k) || {}).value]));
const tacTxt = t => t ? [DUEL_TAC.ment.find(x => x[0] === t.ment), DUEL_TAC.press.find(x => x[0] === t.press), DUEL_TAC.style.find(x => x[0] === t.style)].map(x => x ? x[1] : "").filter(Boolean).join(" · ") : "";
function utDuels() {
  const me_ = me(), D_ = UT.duels;
  if (!D_) { setTimeout(async () => { try { const r = await utAct({action: "duels"}); UT.duels = r.duels; if (!UT.social) { const s2 = await api("/ut", {method: "POST", body: JSON.stringify({action: "social"})}); UT.social = s2.managers; } utRender(); } catch (e) { UT.duels = []; utRender(); } }, 0); return `<p class="hint">Loading duels…</p>`; }
  const others = (UT.social || []).filter(m => !m.me && m.squad), rec = UT.st.duelRec || {W: 0, D: 0, L: 0}, uid = me_ && me_.id;
  const incoming = D_.filter(d => d.status === "pending" && d.to === uid), outgoing = D_.filter(d => d.status === "pending" && d.from === uid), past = D_.filter(d => d.status !== "pending");
  const who = d => d.from === uid ? d.toName : d.fromName;
  const resTxt = d => { if (d.status !== "done") return {declined: "Declined", cancelled: "Cancelled", expired: "Expired", void: "Called off"}[d.status] || d.status;
    const mine = d.from === uid ? 0 : 1; return d.res === -1 ? "Draw" : d.res === mine ? "Won" : "Lost"; };
  return `<p class="hint">Challenge another manager. You both pick tactics in secret, the stake goes in the pot and the winner takes it all, plus 2,000. A draw gives both stakes back plus 500 each. Your duel record: ${rec.W}W ${rec.D}D ${rec.L}L.</p>
    <div class="grid g2"><div class="card duel-new"><h3>New challenge</h3>
      ${others.length ? `<label>Opponent<select id="duel-to">${others.map(m => `<option value="${esc(m.id)}"${UT.duelTo === m.id ? " selected" : ""}>${esc(m.name)} · rated ${m.rating}</option>`).join("")}</select></label>
      <label>Stake (coins, you have ${coins(UT.st.coins)})<input type="number" id="duel-stake" min="0" max="${UT.st.coins}" step="100" value="${Math.min(1000, UT.st.coins)}"></label>
      <div class="duel-tac">${tacSel("dt")}</div><p><button class="btn" id="duel-send">⚔️ Send challenge</button></p>` : `<p class="hint">Nobody else has saved a full squad yet.</p>`}
      <p class="hint">Tactics matter: attacking beats defensive sides but leaves gaps, counter-attacks punish attacking teams, a high press disrupts possession but tires late, possession unlocks deep defences.</p></div>
    <div class="card"><h3>Waiting for you</h3>${incoming.map(d => `<div class="duel-row"><div><b>${esc(d.fromName)}</b> challenged you<small>${d.stake ? `Stake ${coins(d.stake)} each` : "No stake"} · ${new Date(d.t).toLocaleString("en-GB", {day: "numeric", month: "short", hour: "2-digit", minute: "2-digit"})}</small></div>
      <div class="duel-tac">${tacSel("da-" + d.id)}</div><p><button class="btn" data-duelyes="${esc(d.id)}">Accept${d.stake ? ` (${coins(d.stake)})` : ""}</button> <button class="opt" data-duelno="${esc(d.id)}">Decline</button></p></div>`).join("") || `<p class="hint">No challenges right now.</p>`}
      ${outgoing.length ? `<h3>You sent</h3>${outgoing.map(d => `<div class="duel-row"><div><b>${esc(d.toName)}</b><small>${d.stake ? `Stake ${coins(d.stake)}` : "No stake"} · ${esc(tacTxt(d.tacA))}</small></div><button class="opt" data-duelcancel="${esc(d.id)}">Cancel</button></div>`).join("")}` : ""}</div></div>
    <div class="card"><h3>Past duels</h3>${past.map(d => `<div class="duel-row"><div><b>${resTxt(d)}</b> vs ${esc(who(d))}${d.score ? ` · ${d.from === uid ? d.score[0] + "–" + d.score[1] : d.score[1] + "–" + d.score[0]}` : ""}<small>${d.stake ? `Stake ${coins(d.stake)}` : "No stake"}${d.tacA && d.tacB ? ` · you: ${esc(tacTxt(d.from === uid ? d.tacA : d.tacB))} · them: ${esc(tacTxt(d.from === uid ? d.tacB : d.tacA))}` : ""}</small></div>${d.match ? `<button class="opt" data-duelwatch="${esc(d.id)}">▶ Watch</button>` : ""}</div>`).join("") || `<p class="hint">No duels yet.</p>`}</div>`;
}
function duelWatch(d) {
  duelMark([d.id]);
  const uid = (me() || {}).id, mine = d.from === uid ? 0 : 1;
  const m = mine === 0 ? d.match : {...d.match, home: d.match.away, away: d.match.home, score: [d.match.score[1], d.match.score[0]], stats: [d.match.stats[1], d.match.stats[0]], events: d.match.events.map(e => ({...e, s: 1 - e.s}))};
  const res = d.res === -1 ? "D" : d.res === mine ? "W" : "L", pot = d.stake * 2;
  utMatch({match: m, result: res, paid: true, coins: res === "W" ? pot + 2000 : res === "D" ? d.stake + 500 : 300});
}
// the challenger gets pulled into the match too: while he's on Ultimate Team, check his sent duels and play any that were just accepted
const DUEL_SEEN_K = "ssa-duel-seen";
function duelSeen() { try { return JSON.parse(localStorage.getItem(DUEL_SEEN_K) || "null"); } catch (e) { return null; } }
function duelMark(ids) { try { localStorage.setItem(DUEL_SEEN_K, JSON.stringify([...new Set([...(duelSeen() || []), ...ids])].slice(-300))); } catch (e) {} }
let DUELPOLL = 0;
async function duelPoll() {
  const u = me(), modal = $("#ut-modal");
  if (!u || !location.hash.startsWith("#/ut") || !modal || !modal.hidden || !UT.st) return;
  let r; try { r = await api("/ut", {method: "POST", body: JSON.stringify({action: "duels"})}); } catch (e) { return; }
  const list = r.duels || [], mine = list.filter(d => d.from === u.id && d.status === "done" && d.match);
  let seen = duelSeen();
  if (!seen) { duelMark(mine.filter(d => Date.now() - (d.done || d.t) > 2 * 3600e3).map(d => d.id)); seen = duelSeen() || []; }   // first time on this device: skip old ones
  const fresh = mine.filter(d => !seen.includes(d.id)).sort((a, b) => (a.done || 0) - (b.done || 0));
  const gone = list.filter(d => d.from === u.id && ["declined", "expired", "void"].includes(d.status) && !seen.includes(d.id));
  UT.duels = list;
  const inc = list.filter(d => d.to === u.id && d.status === "pending" && !seen.includes("in:" + d.id));
  if (inc.length) { duelMark(inc.map(d => "in:" + d.id)); alertBox(`⚔️ ${inc.map(d => d.fromName).join(", ")} challenged you to a duel${inc.length > 1 ? "s" : ""}. Answer under Duels.`); }
  if (gone.length) { duelMark(gone.map(d => d.id)); alertBox(gone.map(d => `${d.toName} ${d.status === "declined" ? "declined" : d.status === "expired" ? "didn't answer" : "couldn't play"} your challenge${d.stake ? `. Your ${coins(d.stake)} stake is back` : ""}.`).join(" ")); }
  if (!fresh.length) { if (UT.tab === "duels" && $("#ut-modal").hidden) utRender(); return; }
  const d = fresh[0]; duelMark([d.id]);
  if (r.state) { UT.st = r.state; utApplyOvr(); }
  alertBox(`⚔️ ${d.toName} accepted your challenge. Kick-off!`);
  duelWatch(d);
}
function duelPollStart() { if (DUELPOLL) return; DUELPOLL = setInterval(duelPoll, 20000); setTimeout(duelPoll, 1500); }
function bindDuels() {
  const sd = $("#duel-send"); if (sd) sd.onclick = async () => { sd.disabled = true;
    try { const r = await utAct({action: "duel_send", to: $("#duel-to").value, stake: +$("#duel-stake").value || 0, tac: tacRead("dt")}); UT.duels = r.duels; alertBox("Challenge sent."); utRender(); } catch (e) { alertBox(e.message); sd.disabled = false; } };
  document.querySelectorAll("[data-duelyes]").forEach(b => b.onclick = async () => { b.disabled = true;
    try { const r = await utAct({action: "duel_answer", id: b.dataset.duelyes, accept: true, tac: tacRead("da-" + b.dataset.duelyes)}); UT.duels = r.duels; duelWatch(r.duel); } catch (e) { alertBox(e.message); b.disabled = false; } });
  document.querySelectorAll("[data-duelno]").forEach(b => b.onclick = async () => { try { const r = await utAct({action: "duel_answer", id: b.dataset.duelno, accept: false}); UT.duels = r.duels; utRender(); } catch (e) { alertBox(e.message); } });
  document.querySelectorAll("[data-duelcancel]").forEach(b => b.onclick = async () => { try { const r = await utAct({action: "duel_cancel", id: b.dataset.duelcancel}); UT.duels = r.duels; utRender(); } catch (e) { alertBox(e.message); } });
  document.querySelectorAll("[data-duelwatch]").forEach(b => b.onclick = () => { const d = (UT.duels || []).find(x => x.id === b.dataset.duelwatch); if (d) duelWatch(d); });
  document.querySelectorAll("[data-duelwith]").forEach(b => b.onclick = () => { UT.duelTo = b.dataset.duelwith; UT.tab = "duels"; UT.duels = null; utRender(); });
}


/* ---------------- Squad Building Challenges: hand in cards that meet the rules for packs, coins or a player ---------------- */
function utSqRating(cs) { if (!cs.length) return 0; const avg = cs.reduce((t, c) => t + c[3], 0) / cs.length, ex = cs.reduce((t, c) => t + Math.max(0, c[3] - avg), 0); return Math.min(99, Math.floor(avg + ex / cs.length)); }
function utSbcRules(sb, cs) {
  // [text, met?] for every rule, same maths as the Worker
  const r = sb.r, out = [], cnt = f => cs.filter(f).length, by = i => { const m = {}; cs.forEach(c => { if (c[i]) m[c[i]] = (m[c[i]] || 0) + 1; }); return m; }, rt = utSqRating(cs);
  out.push([`${r.n} cards`, cs.length === r.n]);
  if (r.rating) out.push([`Squad rating ${r.rating} or more (now ${rt})`, rt >= r.rating]);
  if (r.special) out.push([`${r.special} special card${r.special > 1 ? "s" : ""}`, cnt(c => c[9] === "special") >= r.special]);
  if (r.rare) out.push([`${r.rare} rare cards`, cnt(c => c[10] || c[9] === "special") >= r.rare]);
  if (r.maxOvr) out.push([`Every card rated ${r.maxOvr} or lower`, cs.length > 0 && cs.every(c => c[3] <= r.maxOvr)]);
  for (const [t, n] of Object.entries(r.tier || {})) out.push([`${n} ${t} cards`, cnt(c => c[9] === t) >= n]);
  for (const [v, n] of Object.entries(r.ver || {})) out.push([`${n} ${(UT.pool.versions[v] || [v])[0]} cards`, cnt(c => c[8] === v) >= n]);
  if (r.leagues) out.push([`${r.leagues.n} leagues with at least ${r.leagues.each} each`, Object.values(by(7)).filter(n => n >= r.leagues.each).length >= r.leagues.n]);
  if (r.nations) out.push([`${r.nations} different nations (now ${Object.keys(by(6)).length})`, Object.keys(by(6)).length >= r.nations]);
  if (r.sameClub) out.push([`${r.sameClub} from the same club`, Math.max(0, ...Object.entries(by(5)).filter(([k]) => k !== "Free Agent").map(([, n]) => n)) >= r.sameClub]);
  if (r.sameLeague) out.push([`${r.sameLeague} from the same league`, Math.max(0, ...Object.values(by(7))) >= r.sameLeague]);
  if (r.nat) out.push([`${r.nat.n} from ${r.nat.list.join(" or ")}`, cnt(c => r.nat.list.includes(c[6])) >= r.nat.n]);
  out.push(["No player twice", new Set(cs.map(c => c[1])).size === cs.length]);
  if (r.notPid) out.push(["Not the reward player himself", !cs.some(c => c[1] === r.notPid)]);
  return out;
}
function utSbcAvail() {   // cards you can hand in: owned, minus the one copy in your saved squad, never the G.O.A.T
  const inSq = new Set((UT.st.squad && UT.st.squad.slots || []).filter(Boolean)), out = [];
  for (const [id, n] of Object.entries(UT.st.col || {})) { const c = utC(id); if (!c || c[8] === "goat") continue; const k = n - (inSq.has(id) ? 1 : 0); for (let i = 0; i < k; i++) out.push(c); }
  return out;
}
function utSbcAuto(sb) {
  const r = sb.r, all = utSbcAvail().filter(c => c[1] !== r.notPid).sort((a, b) => utVal(a) - utVal(b) || a[3] - b[3]);
  const take = (list, n, used) => { const out = []; for (const c of list) { if (out.length >= n) break; if (used.has(c[1])) continue; used.add(c[1]); out.push(c); } return out; };
  const ok = cs => utSbcRules(sb, cs).every(x => x[1]);
  if (r.tier || r.ver || r.maxOvr) { const used = new Set(); const f = c => (!r.tier || r.tier[c[9]]) && (!r.ver || r.ver[c[8]]) && (!r.maxOvr || c[3] <= r.maxOvr) && (!r.special || c[9] === "special");
    const cs = take(all.filter(f), r.n, used); return ok(cs) ? cs : null; }
  for (let t = Math.max(40, (r.rating || 60) - 8); t <= 99; t++) {
    const used = new Set(), cs = [];
    if (r.special) cs.push(...take(all.filter(c => c[9] === "special").sort((a, b) => a[3] - b[3]), r.special, used));
    if (r.rare) cs.push(...take(all.filter(c => (c[10] || c[9] === "special") && c[3] >= t - 4).sort((a, b) => a[3] - b[3]), Math.max(0, r.rare - cs.filter(c => c[10] || c[9] === "special").length), used));
    if (r.nat) cs.push(...take(all.filter(c => r.nat.list.includes(c[6]) && c[3] >= t - 4).sort((a, b) => a[3] - b[3]), r.nat.n, used));
    cs.push(...take(all.filter(c => c[3] >= t).sort((a, b) => a[3] - b[3] || utVal(a) - utVal(b)), r.n - cs.length, used));
    if (cs.length === r.n && ok(cs)) return cs;
    if (cs.length < r.n) break;
  }
  return null;
}
function utSbc() {
  if (!UT.sbcs) { setTimeout(async () => { try { const r = await utAct({action: "sbc_list"}); UT.sbcs = r.sbcs; utRender(); } catch (e) { UT.sbcs = []; alertBox(e.message); utRender(); } }, 0); return `<p class="hint">Loading challenges…</p>`; }
  const sb = UT.sbcSel && UT.sbcs.find(x => x.k === UT.sbcSel);
  if (sb) return utSbcBuild(sb);
  const cats = ["Players", "Upgrades", "Challenges"].filter(c => UT.sbcs.some(x => x.cat === c)); if (!cats.includes(UT.sbcCat)) UT.sbcCat = cats[0];
  const reward = x => x.reward.card ? `${utCard(UT.pool.byId[x.reward.card], {w: 104})}` : x.reward.pack ? (() => { const p = utPacks().find(q => q.k === x.reward.pack); return p ? pkArt(p, (x.reward.n > 1 ? x.reward.n + "×" : "") + (p.pick ? `${p.pick}/${p.n}` : p.n)) : ""; })() : "";
  return `<p class="hint">Squad Building Challenges: build a squad that meets the rules and hand it in. <b>The cards are used up</b>, and you get the reward. Upgrades can be done again and again; Challenges once; Player SBCs change every week.</p>
    <div class="chips ut-pcats">${cats.map(c => `<button class="opt${c === UT.sbcCat ? " on" : ""}" data-sbccat="${c}">${{Players: "⭐ Player SBCs", Upgrades: "🔁 Upgrades", Challenges: "🧩 Challenges"}[c]} <small>${UT.sbcs.filter(x => x.cat === c && x.left).length}</small></button>`).join("")}</div>
    <div class="sbc-grid">${UT.sbcs.filter(x => x.cat === UT.sbcCat).map(x => `<button class="card sbc-tile${x.left ? "" : " done"}" data-sbc="${esc(x.k)}"><div class="sbc-rw">${reward(x)}</div><div><b>${esc(x.name)}</b><p>${esc(x.desc)}</p>
      <small>${x.left ? (x.max > 1 ? `Done ${x.done} of ${x.max}` : "Not done yet") : "✓ Completed"} · Reward: ${esc(x.reward.card ? "this player" : (x.reward.n > 1 ? x.reward.n + "× " : "") + utPackName(x.reward.pack))}</small></div></button>`).join("")}</div>`;
}
function utSbcBuild(sb) {
  const cs = (UT.sbcPick || []).map(i => UT.sbcAvail[i]).filter(Boolean), rules = utSbcRules(sb, cs), done = rules.every(x => x[1]);
  const pickSet = new Set(UT.sbcPick || []), q = norm(UT.sbcQ || "");
  const avail = (UT.sbcAvail || []).map((c, i) => [c, i]).filter(([c, i]) => !pickSet.has(i) && (!q || norm(c[2]).includes(q) || norm(c[5]).includes(q) || norm(c[6]).includes(q) || norm(c[7]).includes(q))).sort((a, b) => b[0][3] - a[0][3]).slice(0, 120);
  return `<p><button class="opt" id="sbc-back">← All challenges</button></p>
    <div class="card sbc-head"><div><h2>${esc(sb.name)}</h2><p>${esc(sb.desc)}</p><p class="hint">Reward: <b>${esc(sb.reward.card ? UT.pool.byId[sb.reward.card][2] : (sb.reward.n > 1 ? sb.reward.n + "× " : "") + utPackName(sb.reward.pack))}</b>${sb.max > 1 ? ` · done ${sb.done} of ${sb.max}` : ""}</p></div>${sb.reward.card ? utCard(UT.pool.byId[sb.reward.card], {w: 130}) : ""}</div>
    <div class="sbc-work"><div class="card"><h3>Your squad <small>${cs.length}/${sb.r.n} · rating ${utSqRating(cs)}</small></h3>
      <div class="sbc-slots">${Array.from({length: sb.r.n}, (_, i) => { const idx = (UT.sbcPick || [])[i], c = idx != null ? UT.sbcAvail[idx] : null; return c ? `<div class="sbc-slot full" data-sbcout="${i}">${utCard(c, {w: 92})}</div>` : `<div class="sbc-slot">+</div>`; }).join("")}</div>
      <ul class="sbc-rules">${rules.map(([t, ok]) => `<li class="${ok ? "ok" : ""}">${ok ? "✓" : "○"} ${esc(t)}</li>`).join("")}</ul>
      <p class="sim-btns"><button class="btn" id="sbc-submit" ${done && sb.left ? "" : "disabled"}>Hand in ${cs.length} cards</button> <button class="opt" id="sbc-auto">Auto-fill cheapest</button> <button class="opt" id="sbc-clear">Clear</button></p>
      <p class="hint">Cards in your saved squad stay safe: only spare copies can be handed in.</p></div>
    <div class="card"><h3>Your cards</h3><input id="sbc-q" placeholder="Search name, club, nation or league" value="${esc(UT.sbcQ || "")}">
      <div class="ut-grid sbc-avail">${avail.map(([c, i]) => `<div class="ut-cell" data-sbcin="${i}" role="button">${utCard(c, {w: 100})}</div>`).join("") || `<p class="hint">No spare cards. Open some packs first.</p>`}</div></div></div>`;
}
function bindSbc() {
  document.querySelectorAll("[data-sbccat]").forEach(b => b.onclick = () => { UT.sbcCat = b.dataset.sbccat; utRender(); });
  document.querySelectorAll("[data-sbc]").forEach(b => b.onclick = () => { UT.sbcSel = b.dataset.sbc; UT.sbcPick = []; UT.sbcAvail = utSbcAvail(); UT.sbcQ = ""; utRender(); scrollTo(0, 0); });
  const sb = UT.sbcSel && (UT.sbcs || []).find(x => x.k === UT.sbcSel); if (!sb) return;
  if ($("#sbc-back")) $("#sbc-back").onclick = () => { UT.sbcSel = null; utRender(); };
  document.querySelectorAll("[data-sbcin]").forEach(b => b.onclick = () => { if ((UT.sbcPick || []).length >= sb.r.n) return alertBox(`This challenge takes ${sb.r.n} cards.`); UT.sbcPick.push(+b.dataset.sbcin); SFX.click && SFX.click(); utRender(); });
  document.querySelectorAll("[data-sbcout]").forEach(b => b.onclick = () => { UT.sbcPick.splice(+b.dataset.sbcout, 1); utRender(); });
  if ($("#sbc-q")) $("#sbc-q").oninput = e => { UT.sbcQ = e.target.value; const y = scrollY; utRender(); const n = $("#sbc-q"); n.focus(); n.setSelectionRange(n.value.length, n.value.length); scrollTo(0, y); };
  if ($("#sbc-clear")) $("#sbc-clear").onclick = () => { UT.sbcPick = []; utRender(); };
  if ($("#sbc-auto")) $("#sbc-auto").onclick = () => { UT.sbcAvail = utSbcAvail(); const cs = utSbcAuto(sb); if (!cs) return alertBox("Couldn't fill this one from your spare cards. Pick by hand, or open more packs.");
    const used = new Set(); UT.sbcPick = cs.map(c => { const i = UT.sbcAvail.findIndex((x, j) => x === c && !used.has(j)); used.add(i); return i; }); utRender(); };
  if ($("#sbc-submit")) $("#sbc-submit").onclick = async () => {
    const cs = UT.sbcPick.map(i => UT.sbcAvail[i]);
    if (!confirm(`Hand in these ${cs.length} cards? They're gone for good.`)) return;
    $("#sbc-submit").disabled = true;
    try { const r = await utAct({action: "sbc_submit", k: sb.k, ids: cs.map(c => c[0])}); UT.sbcs = r.sbcs; UT.sbcPick = []; UT.sbcAvail = utSbcAvail(); SFX.coin && SFX.coin();
      if (r.card) { UT.sbcSel = null; utOpenAnim([r.card], `SBC: ${sb.name}`, 0); } else { alertBox(`✅ ${sb.name} done: ${r.got}${sb.reward.pack ? ". It's waiting in Your packs in the Store." : ""}`); UT.sbcSel = null; utRender(); } }
    catch (e) { alertBox(e.message); $("#sbc-submit").disabled = false; } };
}

/* ---------------- Trade up (CS2 style): ten cards of one tier for one card of the next ---------------- */
const TU_N = 10, TU_TIERS = ["Bronze", "Silver", "Gold", "Rare gold", "Uncommon special", "Rare special", "Very rare special", "Epic special", "Legendary special", "Mythic special", "G.O.A.T"];
const TU_COL = ["#b0763f", "#aab4c3", "#e8c25a", "#f2b52e", "#5ab0f0", "#4b69ff", "#8847ff", "#d32ce6", "#eb4b4b", "#ffd700", "#ffffff"];
function tuTier(c) {
  if (!c || c[8] === "goat") return -1;
  if (c[9] !== "special") return c[9] === "bronze" ? 0 : c[9] === "silver" ? 1 : c[10] ? 3 : 2;
  const r = (UT.st.rarity || {})[c[8]] ?? .5;
  return r >= .8 ? 4 : r >= .4 ? 5 : r >= .2 ? 6 : r >= .05 ? 7 : r >= .01 ? 8 : 9;
}
function tuOdds(ins) {    // what the contract can give: league chances (one ticket per input card) and the likely rating
  const t = tuTier(ins[0]) + 1, next = t === 10 ? UT.pool.cards.filter(c => c[8] === "goat" && c[12] !== 0) : UT.pool.cards.filter(c => c[12] !== 0 && tuTier(c) === t);
  if (t === 10) return {t, next, fl: 1, out: [{lg: "A G.O.A.T nobody owns yet", p: 1, tg: Math.max(0, ...next.map(c => c[3])), top: next.slice(0, 6).map(c => [c, 1 / Math.max(1, next.length)])}]};
  const tick = {}; ins.forEach(c => { if (c[7] && next.some(n => n[7] === c[7])) tick[c[7]] = (tick[c[7]] || 0) + 1; });
  const n = Object.values(tick).reduce((a, b) => a + b, 0);
  const tierIn = UT.pool.cards.filter(c => tuTier(c) === t - 1).map(c => c[3]), lo = Math.min(...tierIn), hi = Math.max(...tierIn);
  const fl = hi > lo ? (ins.reduce((a, c) => a + c[3], 0) / ins.length - lo) / (hi - lo) : .5;
  const out = (n ? Object.entries(tick) : [["Any league", 1]]).map(([lg, k]) => { const cands = n ? next.filter(c => c[7] === lg) : next;
    const olo = Math.min(...cands.map(c => c[3])), ohi = Math.max(...cands.map(c => c[3])), tg = olo + fl * (ohi - olo);
    const w = cands.map(c => [c, Math.exp(-Math.pow((c[3] - tg) / 3.2, 2)) + .02]), tw = w.reduce((a, x) => a + x[1], 0);
    return {lg, p: n ? k / n : 1, tg: Math.round(tg), top: w.sort((a, b) => b[1] - a[1]).slice(0, 6).map(([c, x]) => [c, x / tw * (n ? k / n : 1)])}; });
  return {t, next, fl, out};
}
function utTu() {
  const avail = utSbcAvail(), byT = {}; avail.forEach((c, i) => { const t = tuTier(c); if (t >= 0) (byT[t] ||= []).push(i); });
  if (UT.tuT == null || !byT[UT.tuT]) UT.tuT = +Object.keys(byT).sort((a, b) => byT[b].length - byT[a].length)[0] || 0;
  UT.tuAvail = avail; UT.tuPick ||= []; UT.tuPick = UT.tuPick.filter(i => avail[i] && tuTier(avail[i]) === UT.tuT);
  const ins = UT.tuPick.map(i => avail[i]), od = ins.length ? tuOdds(ins) : null, full = ins.length === TU_N && UT.tuT < 10;
  const picked = new Set(UT.tuPick), list = (byT[UT.tuT] || []).filter(i => !picked.has(i)).map(i => [avail[i], i]).sort((a, b) => a[0][3] - b[0][3]);
  return `<p class="hint">Trade-up contract, like CS2: put in <b>ten cards of the same tier</b> and get <b>one card from the next tier up</b>. Ten Mythic specials get you a G.O.A.T that nobody owns yet. Every card you put in is a ticket for its league, and the higher their ratings sit in their tier, the higher the card you get sits in the next. The ten cards are used up. Cards in your saved squad are safe.</p>
    <div class="tu-tiers">${TU_TIERS.map((n, t) => `<button class="tu-tier${t === UT.tuT ? " on" : ""}" style="--tc:${TU_COL[t]}" data-tut="${t}" ${byT[t] ? "" : "disabled"}><b>${n}</b><small>${t === 10 ? "1 of 1 · the top" : `${(byT[t] || []).length} spare → ${TU_TIERS[t + 1]}`}</small></button>`).join("")}</div>
    <div class="tu-work"><div class="card tu-contract" style="--tc:${TU_COL[UT.tuT]};--tc2:${TU_COL[Math.min(10, UT.tuT + 1)]}">
      <h3>Contract <small>${ins.length}/${TU_N} · ${TU_TIERS[UT.tuT]} → ${UT.tuT < 10 ? TU_TIERS[UT.tuT + 1] : "—"}</small></h3>
      <div class="tu-slots">${Array.from({length: TU_N}, (_, i) => { const c = ins[i]; return c ? `<div class="tu-slot full" data-tuout="${i}">${utCard(c, {w: 84})}</div>` : `<div class="tu-slot"></div>`; }).join("")}</div>
      ${od ? `<div class="tu-odds"><h4>Possible outcomes <small>quality ${Math.round(od.fl * 100)}% of the way up the tier</small></h4>
        ${od.out.sort((a, b) => b.p - a.p).map(o => `<div class="tu-lg"><div><b>${esc(o.lg)}</b><span>${Math.round(o.p * 100)}%</span><small>around ${o.tg}</small></div><div class="tu-top">${o.top.map(([c, p]) => `<span title="${esc(c[2])} ${c[3]} · ${(p * 100).toFixed(1)}%">${utCard(c, {w: 62})}<i>${(p * 100).toFixed(p < .1 ? 1 : 0)}%</i></span>`).join("")}</div></div>`).join("")}</div>` : `<p class="hint">Pick cards from the right to start a contract.</p>`}
      <p class="sim-btns"><button class="btn tu-sign" id="tu-sign" ${full ? "" : "disabled"}>✍ Sign contract</button> <button class="opt" id="tu-fill">Fill with cheapest</button> <button class="opt" id="tu-clear">Clear</button></p></div>
    <div class="card"><h3>Your spare ${TU_TIERS[UT.tuT]} cards <small>${list.length}</small></h3><div class="ut-grid tu-avail">${list.map(([c, i]) => `<div class="ut-cell" data-tuin="${i}" role="button">${utCard(c, {w: 92})}</div>`).join("") || `<p class="hint">No spare cards in this tier.</p>`}</div></div></div>`;
}
function tuReel(ids, win, done) {
  const m = $("#ut-modal"), W = 130, cards = ids.map(id => UT.pool.byId[id]).filter(Boolean);
  m.hidden = false;
  m.innerHTML = `<div class="tu-reel-wrap"><div class="tu-reel-mark"></div><div class="tu-reel"><div class="tu-strip">${cards.map(c => `<div class="tu-ri" style="--tc:${TU_COL[Math.max(0, tuTier(c))]}">${utCard(c, {w: W - 14})}</div>`).join("")}</div></div><p class="tu-reel-t">Signing the contract…</p></div>`;
  const strip = m.querySelector(".tu-strip"), box = m.querySelector(".tu-reel"), wi = ids.indexOf(win);
  const x = wi * W - box.clientWidth / 2 + W / 2 + (Math.random() * 60 - 30);
  SFX.pack && SFX.pack(8);
  let k = 0; const tick = setInterval(() => { SFX.click && SFX.click(); if (++k > 22) clearInterval(tick); }, 140);
  requestAnimationFrame(() => { strip.style.transition = "transform 5.2s cubic-bezier(.08,.6,.12,1)"; strip.style.transform = `translateX(${-x}px)`; });
  setTimeout(() => { clearInterval(tick); done(); }, 5600);
}
function bindTu() {
  document.querySelectorAll("[data-tut]").forEach(b => b.onclick = () => { UT.tuT = +b.dataset.tut; UT.tuPick = []; utRender(); });
  document.querySelectorAll("[data-tuin]").forEach(b => b.onclick = () => { if (UT.tuPick.length >= TU_N) return alertBox("A contract takes ten cards."); UT.tuPick.push(+b.dataset.tuin); utRender(); });
  document.querySelectorAll("[data-tuout]").forEach(b => b.onclick = () => { UT.tuPick.splice(+b.dataset.tuout, 1); utRender(); });
  if ($("#tu-clear")) $("#tu-clear").onclick = () => { UT.tuPick = []; utRender(); };
  if ($("#tu-fill")) $("#tu-fill").onclick = () => { const have = new Set(UT.tuPick); const rest = UT.tuAvail.map((c, i) => [c, i]).filter(([c, i]) => !have.has(i) && tuTier(c) === UT.tuT).sort((a, b) => utVal(a[0]) - utVal(b[0]) || a[0][3] - b[0][3]);
    UT.tuPick = UT.tuPick.concat(rest.slice(0, TU_N - UT.tuPick.length).map(x => x[1])); utRender(); };
  if ($("#tu-sign")) $("#tu-sign").onclick = async () => {
    const ins = UT.tuPick.map(i => UT.tuAvail[i]);
    if (!confirm(`Sign the contract? These ${ins.length} cards are used up.`)) return;
    $("#tu-sign").disabled = true;
    try { const r = await utAct({action: "tradeup", ids: ins.map(c => c[0])}); UT.tuPick = [];
      tuReel(r.reel, r.card, () => { const c = UT.pool.byId[r.card]; $("#ut-modal").hidden = true; utOpenAnim([r.card], `Trade-up: ${TU_TIERS[Math.max(0, tuTier(c))]}${r.from ? " · " + r.from : ""}`, 0); }); }
    catch (e) { alertBox(e.message); $("#tu-sign").disabled = false; } };
}
/* ---------------- Ultimate Team admin (sooin): edit, remove, gift cards and change drop rates ---------------- */
let UTA = {q: "", ver: "", sel: null, adm: null};
const ADM_TABS = [["overview", "Overview", "📊"], ["mgr", "Managers", "🧑‍💼"], ["help", "Win help", "🍀"], ["rates", "Drop rates", "🎲"], ["eco", "Economy", "💰"], ["cards", "Cards", "🃏"], ["log", "Log", "📜"]];
const admPct = x => x >= .1 ? (x * 100).toFixed(1) + "%" : x >= .001 ? (x * 100).toFixed(2) + "%" : x > 0 ? (x * 100).toPrecision(2) + "%" : "0%";
const admOneIn = x => x > 0 ? "1 in " + coins(Math.max(1, Math.round(1 / x))) : "never";
function utAdmin() {
  UTA.sub ||= "overview";
  if (!UTA.adm) { setTimeout(async () => { try { const r = await utAct({action: "adm_state"}); UTA.adm = r.adm; if (!UT.social) { const s2 = await api("/ut", {method: "POST", body: JSON.stringify({action: "social"})}); UT.social = s2.managers; } utRender(); } catch (e) { alertBox(e.message); } }, 0); return `<div class="utx-loading"><div class="utx-spin"></div><p>Opening the admin panel…</p></div>`; }
  const nav = `<nav class="adm-nav">${ADM_TABS.map(([k, l, i]) => `<a href="#" data-admsub="${k}" class="${UTA.sub === k ? "on" : ""}"><span>${i}</span>${l}</a>`).join("")}</nav>`;
  const body = {overview: admOverview, mgr: admManagers, help: admHelp, rates: admRates, eco: admEco, cards: utAdmCards, log: admLog}[UTA.sub] || admOverview;
  return `<div class="adm-shell"><div class="adm-head"><div><small>Staff only</small><h2>Admin</h2></div><p class="hint">Only you see this. Changes apply straight away for everyone and are written to the Log.</p></div>${nav}<div class="adm-body">${body()}</div></div>`;
}
function admOverview() {
  const M = UT.social || [], A = UTA.adm, tot = M.reduce((t, m) => t + (m.coins || 0), 0), C = A.cfg || {}, B = Object.entries(A.boost || {}).filter(([, b]) => b.pct);
  const knobs = [["Special chance", C.specialX ?? 1, "×"], ["Jackpot chance", C.jackX ?? 1, "×"], ["G.O.A.T odds", C.goatX ?? 1, "×"], ["Coin rewards", C.coinX ?? 1, "×"], ["XP", C.xpX ?? 1, "×"], ["Store sale", C.sale || 0, "%"]];
  return `<div class="adm-kpis"><div><small>Managers</small><b>${M.length}</b></div><div><small>Coins in circulation</small><b>${coins(tot)}</b></div><div><small>Reborn</small><b>${M.filter(m => m.prestige).length}</b></div>
      <div><small>Edited cards</small><b>${Object.keys(A.cards || {}).length}</b></div><div><small>Changed drop rates</small><b>${Object.keys(A.types || {}).length}</b></div><div><small>Managers with win help</small><b>${B.length}</b></div></div>
    <div class="grid g2"><div class="card"><h3>Live settings</h3><div class="adm-knobs">${knobs.map(([l, v, u]) => `<div class="${(u === "%" ? v !== 0 : v !== 1) ? "chg" : ""}"><small>${l}</small><b>${u === "×" ? "×" + v : v + "%"}</b></div>`).join("")}</div>
      ${C.event ? `<p class="adm-ev">📣 ${esc(C.event)}</p>` : ""}<p><a href="#" class="opt sm" data-admsub="eco">Change settings</a> <a href="#" class="opt sm" data-admsub="rates">Drop rates</a></p></div>
      <div class="card"><h3>Win help running</h3>${B.length ? B.map(([id, b]) => `<div class="rb-row"><div><b>${esc(b.name || (M.find(m => m.id === id) || {}).name || id)}</b><small>${b.pct > 0 ? "+" : ""}${b.pct}% · ${b.scope === "all" ? "battles and cups" : b.scope}${b.left ? ` · ${b.left} games left` : ""}${b.until ? ` · until ${date(b.until / 1000)}` : ""}</small></div><a href="#" class="opt sm" data-admsub="help">Edit</a></div>`).join("") : `<p class="hint">Nobody has win help right now.</p>`}</div></div>
    <div class="card"><h3>Managers</h3><div class="scroll"><table class="tbl"><thead><tr><th>Manager</th><th>Level</th><th>Rebirth</th><th>Coins</th><th>Cards</th><th>Record</th><th></th></tr></thead><tbody>
      ${M.slice().sort((a, b) => (b.lvl || 0) - (a.lvl || 0) || b.coins - a.coins).map(m => `<tr><td>${m.club ? utBadge(m.club, 22) + " " : ""}<b>${esc(m.name)}</b></td><td>${m.lvl || "?"}</td><td>${m.prestige ? "✦ " + m.prestige : ""}</td><td>${coins(m.coins || 0)}</td><td>${coins(m.cards || m.owned || 0)}</td><td>${m.rec ? `${m.rec.W}-${m.rec.D}-${m.rec.L}` : ""}</td><td><a href="#" class="opt sm" data-admopen="${esc(m.id)}">Open</a></td></tr>`).join("")}</tbody></table></div></div>`;
}
function admManagers() {
  const M = UT.social || [], g = UTA.mgr, pk = utPacks();
  const pick = `<div class="adm-row2"><select id="adm-who"><option value="">Pick a manager…</option>${M.map(m => `<option value="${esc(m.id)}"${UTA.who === m.id ? " selected" : ""}>${esc(m.name)}</option>`).join("")}</select></div>`;
  if (!UTA.who) return `<div class="card">${pick}<p class="hint">Pick someone to see their club and change anything about it.</p></div>`;
  if (!g || g.id !== UTA.who) { setTimeout(async () => { try { const r = await utAct({action: "adm_mgr_get", to: UTA.who}); UTA.mgr = r.mgr; utRender(); } catch (e) { alertBox(e.message); UTA.who = ""; utRender(); } }, 0); return `<div class="card">${pick}<p class="hint">Loading…</p></div>`; }
  const b = (UTA.adm.boost || {})[g.id] || {}, cups = UT.st.cups || [];
  return `<div class="card adm-mgr">${pick}<div class="adm-mgr-h">${g.club ? utBadge(g.club, 64) : ""}<div><h2>${esc((g.club && g.club.name) || g.name)}</h2><p>${esc(g.name)} · level ${g.lvl}${g.prestige ? ` · ✦ Rebirth ${g.prestige}` : ""}${g.canPrestige ? " · can be reborn" : ""}${g.cup ? ` · playing ${esc((cups.find(c => c.k === g.cup) || {}).name || g.cup)}` : ""}</p></div></div>
      <div class="adm-kpis"><div><small>Coins</small><b>${coins(g.coins)}</b></div><div><small>Cards</small><b>${coins(g.cards)}</b><small>${g.unique} different</small></div><div><small>Squad</small><b>${g.rating || "–"}</b><small>chem ${g.chem || "–"}</small></div>
        <div><small>Record</small><b>${g.rec.W || 0}-${g.rec.D || 0}-${g.rec.L || 0}</b></div><div><small>Packs opened</small><b>${coins(g.opened)}</b></div><div><small>Battle Rank pts</small><b>${coins(g.br)}</b></div></div>
      <div class="adm-top">${g.top.map(id => UT.pool.byId[id]).filter(Boolean).map(c => utCard(c, {w: 74})).join("")}</div>
      <p class="hint">Trophies: ${Object.entries(g.cupWon).filter(([, n]) => n > 0).map(([k, n]) => `${esc((cups.find(c => c.k === k) || {}).name || k)} ×${n}`).join(", ") || "none"}. Unopened packs: ${Object.entries(g.packs).map(([k, n]) => `${n}× ${esc(utPackName(k))}`).join(", ") || "none"}.</p></div>
    <div class="grid g2 adm-forms">
      <div class="card"><h3>Coins</h3><div class="adm-row2"><input type="number" id="am-add" step="1000" placeholder="Add (or −remove)"><button class="btn" data-amset="add">Give</button></div>
        <div class="adm-row2"><input type="number" id="am-coins" min="0" step="1000" value="${g.coins}"><button class="opt" data-amset="coins">Set exactly</button></div>
        <input id="am-note" maxlength="100" placeholder="Message they see (optional)"></div>
      <div class="card"><h3>Level and Rebirth</h3><div class="adm-row2"><label>Level<input type="number" id="am-lvl" min="1" max="50" value="${g.lvl}"></label><button class="opt" data-amset="level">Set level</button></div>
        <div class="adm-row2"><label>Rebirth<input type="number" id="am-reb" min="0" max="10" value="${g.prestige}"></label><button class="opt" data-amset="prestige">Set rebirth</button></div>
        <label class="chk"><input type="checkbox" id="am-canreb"${g.canPrestige ? " checked" : ""}> Can be reborn now</label> <button class="opt sm" data-amset="canPrestige">Save</button></div>
      <div class="card"><h3>Give a pack</h3><div class="adm-row2"><select id="am-pack">${pk.map(p => `<option value="${esc(p.k)}">${esc(p.name)}${p.cat ? ` · ${esc(p.cat)}` : ""}</option>`).join("")}</select><input type="number" id="am-packn" min="1" max="50" value="1"><button class="btn" data-amset="pack">Give</button></div></div>
      <div class="card"><h3>Give a card</h3><div class="adm-row2"><input id="am-card" list="am-cards" placeholder="Name and type, e.g. Kai · Team of the Week"><input type="number" id="am-cardn" min="1" max="20" value="1"><button class="btn" data-amset="card">Give</button></div>
        <datalist id="am-cards">${UT.pool.cards.slice().sort((a, b) => b[3] - a[3]).slice(0, 1500).map(c => `<option value="${esc(c[2] + " · " + ((UT.pool.versions[c[8]] || [c[8]])[0]) + " · " + c[3])}">`).join("")}</datalist></div>
      <div class="card"><h3>Tournaments and timers</h3><div class="adm-row2"><select id="am-cup">${cups.map(c => `<option value="${esc(c.k)}">${esc(c.name)}</option>`).join("")}</select><button class="opt" data-amset="cupWin">Count as won</button></div>
        <p><button class="opt sm" data-amset="cupClear">Clear all cup wins</button> <button class="opt sm" data-amset="endCup">End current cup</button> <button class="opt sm" data-amset="resetDaily">Reset daily timers</button></p></div>
      <div class="card"><h3>Win help</h3><p class="hint">${b.pct ? `Now: ${b.pct > 0 ? "+" : ""}${b.pct}%${b.left ? `, ${b.left} games left` : ""}.` : "None right now."}</p><p><a href="#" class="opt sm" data-admsub="help">Set win help</a></p></div></div>`;
}
function admHelp() {
  const M = UT.social || [], B = UTA.adm.boost || {};
  return `<div class="card"><h3>Win help</h3><p class="hint">Helps a manager win (or makes it harder). <b>+30%</b> means 30% of the games they would have drawn or lost get replayed until they win; <b>−30%</b> means 30% of their wins get replayed until they don't. Results still look like normal games. Pick where it applies and, if you want, how many games or days it lasts.</p>
    <div class="adm-help">${M.map(m => { const b = B[m.id] || {}, v = b.pct || 0;
      return `<div class="adm-hrow${v ? " on" : ""}" data-hid="${esc(m.id)}" data-hname="${esc(m.name)}"><div class="adm-hn">${m.club ? utBadge(m.club, 26) : ""}<b>${esc(m.name)}</b><small>level ${m.lvl || "?"}${m.rec ? ` · ${m.rec.W}-${m.rec.D}-${m.rec.L}` : ""}</small></div>
        <label class="adm-hs"><input type="range" min="-100" max="100" step="5" value="${v}" data-hpct><output>${v > 0 ? "+" : ""}${v}%</output></label>
        <select data-hscope><option value="all"${b.scope === "all" || !b.scope ? " selected" : ""}>Battles and cups</option><option value="battles"${b.scope === "battles" ? " selected" : ""}>Squad battles</option><option value="cups"${b.scope === "cups" ? " selected" : ""}>Tournaments</option></select>
        <input type="number" min="0" max="1000" placeholder="Games (all)" value="${b.left || ""}" data-hleft title="How many games it lasts. Empty = until you turn it off">
        <input type="number" min="0" max="365" placeholder="Days (no end)" value="" data-hdays title="${b.until ? "Ends " + date(b.until / 1000) : "How many days it lasts"}">
        <button class="btn sm" data-hsave>Save</button></div>`; }).join("")}</div></div>`;
}
function admRates() {
  const R = UTA.rates, C = UTA.adm.cfg || {};
  if (!R) { setTimeout(async () => { try { const r = await utAct({action: "adm_rates"}); UTA.rates = r.rates; UTA.adm = r.adm; utRender(); } catch (e) { alertBox(e.message); } }, 0); return `<p class="hint">Working out the drop rates…</p>`; }
  const V = UT.pool.versions, rows = Object.entries(R).sort((a, b) => b[1].share - a[1].share);
  return `<div class="card"><h3>How often packs draw specials</h3><div class="adm-knobs edit">
      <label><small>Special chance</small><input type="number" step="0.05" min="0" max="20" id="ar-specialX" value="${C.specialX ?? 1}"><em>× how often a card in a pack is a special</em></label>
      <label><small>Jackpot chance</small><input type="number" step="0.1" min="0" max="50" id="ar-jackX" value="${C.jackX ?? 1}"><em>× the luck meter's jackpot chance</em></label>
      <label><small>G.O.A.T odds</small><input type="number" step="1" min="0" max="1000000" id="ar-goatX" value="${C.goatX ?? 1}"><em>× normal (1 in ${coins(Math.round(1 / (UTA.goatOdds || 5e-10)))} per card)</em></label></div>
      <p><button class="btn" id="ar-save">Save</button></p></div>
    <div class="card"><h3>Card types</h3><p class="hint">The share is how often a type comes up when a pack draws a special card. Set it as a percentage, as "1 in N", or as a multiplier. Everything else rebalances around it.</p>
    <div class="scroll"><table class="tbl adm-rates"><thead><tr><th>Type</th><th>Cards</th><th>Share now</th><th>About</th><th>Multiplier</th><th>Set to</th><th></th></tr></thead><tbody>
      ${rows.map(([v, r]) => `<tr data-rv="${esc(v)}" class="${r.mult !== 1 ? "chg" : ""}"><td><b>${esc((V[v] || [v])[0])}</b></td><td>${r.cards}</td><td>${admPct(r.share)}</td><td>${admOneIn(r.share)}</td><td>×${+(+r.mult).toPrecision(3)}</td>
        <td><div class="adm-rset"><select data-rmode><option value="pct">%</option><option value="one">1 in</option><option value="mult">×</option></select><input type="number" step="any" min="0" data-rval placeholder="${(r.share * 100).toPrecision(3)}"></div></td>
        <td><button class="btn sm" data-rset>Set</button>${r.mult !== 1 ? ` <button class="opt sm" data-rreset>Normal</button>` : ""} <button class="opt sm" data-roff>Off</button></td></tr>`).join("")}</tbody></table></div></div>`;
}
function admEco() {
  const C = UTA.adm.cfg || {};
  return `<div class="card"><h3>Economy</h3><div class="adm-knobs edit">
      <label><small>Coin rewards</small><input type="number" step="0.1" min="0" max="20" id="ae-coinX" value="${C.coinX ?? 1}"><em>× coins from squad battles and tournaments</em></label>
      <label><small>XP</small><input type="number" step="0.1" min="0" max="20" id="ae-xpX" value="${C.xpX ?? 1}"><em>× all XP (on top of Rebirth bonuses)</em></label>
      <label><small>Store sale</small><input type="number" step="5" min="0" max="90" id="ae-sale" value="${C.sale || 0}"><em>% off every pack in the store</em></label></div>
    <label class="fld">Event banner<input id="ae-event" maxlength="140" value="${esc(C.event || "")}" placeholder="e.g. Double XP weekend! Shows at the top of Ultimate Team for everyone"></label>
    <p><button class="btn" id="ae-save">Save</button> <button class="opt" id="ae-reset">Back to normal</button></p>
    <p class="hint">Quick events: <button class="opt sm" data-aeq="xp2">Double XP</button> <button class="opt sm" data-aeq="coin2">Double coins</button> <button class="opt sm" data-aeq="sale25">25% off packs</button> <button class="opt sm" data-aeq="promo">Promo frenzy (×2 specials)</button></p></div>`;
}
function admLog() {
  if (!UTA.log) { setTimeout(async () => { try { UTA.log = (await api("/admin/log")).items.filter(x => x.cat === "Ultimate Team"); } catch (e) { UTA.log = []; } utRender(); }, 0); return `<p class="hint">Loading the log…</p>`; }
  const q = (UTA.lq || "").toLowerCase(), rows = UTA.log.filter(x => !q || (x.who + " " + x.text).toLowerCase().includes(q));
  return `<div class="card"><div class="adm-row2"><input id="al-q" type="search" placeholder="Search the Ultimate Team log" value="${esc(UTA.lq || "")}"><button class="opt" id="al-re">⟳ Reload</button></div>
    <div class="adm-list">${rows.slice(0, 300).map(x => `<div class="adm-row"><time>${new Date(x.t).toLocaleString("en-GB", {day: "numeric", month: "short", hour: "2-digit", minute: "2-digit"})}</time><b>${esc(x.who)}</b><span>${esc(x.text)}</span></div>`).join("") || `<p class="hint">Nothing yet.</p>`}</div></div>`;
}
function utAdmCards() {
  if (!UTA.adm) { setTimeout(async () => { try { const r = await utAct({action: "adm_state"}); UTA.adm = r.adm; if (!UT.social) { const s2 = await api("/ut", {method: "POST", body: JSON.stringify({action: "social"})}); UT.social = s2.managers; } utRender(); } catch (e) { alertBox(e.message); } }, 0); return `<p class="hint">Loading admin…</p>`; }
  const q = UTA.q.toLowerCase(), A = UTA.adm;
  const hits = !q && !UTA.ver ? [] : UT.pool.cards.filter(c => (!q || c[2].toLowerCase().includes(q)) && (!UTA.ver || c[8] === UTA.ver)).sort((a, b) => b[3] - a[3]).slice(0, 60);
  const c = UTA.sel && UT.pool.byId[UTA.sel], o = c ? A.cards[c[0]] || {} : {}, mgrs = UT.social || [];
  const edited = Object.keys(A.cards).map(id => UT.pool.byId[id]).filter(Boolean);
  return `<div class="grid g2"><div class="card adm-find"><h3>Find a card</h3>
      <div class="adm-row2"><input id="uta-q" type="search" placeholder="Player name" value="${esc(UTA.q)}"><select id="uta-ver"><option value="">Every type</option>${Object.entries(UT.pool.versions).map(([k, v]) => `<option value="${k}"${UTA.ver === k ? " selected" : ""}>${esc(v[0])}</option>`).join("")}</select></div>
      <div class="adm-hits">${hits.map(h => `<button class="adm-hit${UTA.sel === h[0] ? " on" : ""}" data-utasel="${esc(h[0])}">${utCard(h, {w: 84})}</button>`).join("") || `<p class="hint">Search a name or pick a type.</p>`}</div></div>
    <div class="card adm-edit">${c ? `<h3>${esc(c[2])} · ${esc((UT.pool.versions[c[8]] || [c[8]])[0])}</h3>
      <div class="adm-editrow"><div>${utCard(c, {w: 150})}${o.d ? `<p class="adm-gone">Removed from packs</p>` : ""}</div><div class="adm-fields">
        <label>Rating<input type="number" id="uta-ovr" min="40" max="105" value="${c[3]}"></label>
        <label>Position<select id="uta-pos">${UT_POSLIST.map(x => `<option${x === c[4] ? " selected" : ""}>${x}</option>`).join("")}</select></label>
        <label>Drop rate<select id="uta-boost">${[0, .25, .5, 1, 2, 3, 5, 10, 25, 50].map(x => `<option value="${x}"${(o.b ?? 1) === x ? " selected" : ""}>${x === 0 ? "Never drops" : x === 1 ? "Normal" : "×" + x}</option>`).join("")}</select></label>
        <label class="chk"><input type="checkbox" id="uta-pack"${c[12] !== 0 ? " checked" : ""}> In packs</label>
        <p><button class="btn" id="uta-save">Save</button> ${A.cards[c[0]] ? `<button class="opt" id="uta-reset">Undo all edits</button>` : ""}</p></div></div>
      <h3>Gift it</h3><div class="adm-row2"><select id="uta-to">${mgrs.map(m => `<option value="${esc(m.id)}">${esc(m.name)}</option>`).join("")}</select><input type="number" id="uta-n" min="1" max="20" value="1"><button class="btn" id="uta-gift">Gift</button></div>
      <h3>Delete</h3><p><button class="opt" id="uta-delpk">Remove from packs</button> <button class="opt ut-reset1" id="uta-delall">Delete everywhere</button></p>
      <p class="hint">Remove from packs keeps every copy people own. Delete everywhere also takes it out of every club and squad.</p>` : `<p class="hint">Pick a card on the left to edit, gift or delete it.</p>`}</div></div>
    <div class="grid g2"><div class="card"><h3>Drop rates by card type</h3><p class="hint">Multiplies how often a type turns up when packs draw a special card. ×1 is normal, 0 turns it off.</p>
      <div class="adm-types">${Object.entries(UT.pool.versions).filter(([k]) => k !== "base" && k !== "goat").map(([k, v]) => `<label><span>${esc(v[0])}</span><select data-utatype="${k}">${[0, .25, .5, 1, 2, 3, 5, 10].map(x => `<option value="${x}"${(A.types[k] ?? 1) === x ? " selected" : ""}>${x === 1 ? "Normal" : x === 0 ? "Off" : "×" + x}</option>`).join("")}</select></label>`).join("")}</div></div>
    <div class="card"><h3>Gift coins</h3><div class="adm-row2"><select id="uta-cto">${mgrs.map(m => `<option value="${esc(m.id)}">${esc(m.name)} · ${coins(m.coins)}</option>`).join("")}</select><input type="number" id="uta-coins" min="0" step="1000" value="10000"><button class="btn" id="uta-cgift">Gift</button></div>
      <h3>Edited cards</h3>${edited.map(e => `<button class="opt sm" data-utasel="${esc(e[0])}">${esc(e[2])} · ${esc((UT.pool.versions[e[8]] || [e[8]])[0])}${A.cards[e[0]].d ? " (removed)" : ""}</button>`).join(" ") || `<p class="hint">None yet.</p>`}</div></div>`;
}
function bindUtAdmin() {
  document.querySelectorAll("[data-admsub]").forEach(b => b.onclick = e => { e.preventDefault(); UTA.sub = b.dataset.admsub; if (UTA.sub === "rates") UTA.rates = null; if (UTA.sub === "log") UTA.log = null; utRender(); });
  document.querySelectorAll("[data-admopen]").forEach(b => b.onclick = e => { e.preventDefault(); UTA.sub = "mgr"; UTA.who = b.dataset.admopen; UTA.mgr = null; utRender(); });
  const aact = async (body, msg) => { try { const r = await utAct(body); if (r.adm) UTA.adm = r.adm; if (r.mgr) UTA.mgr = r.mgr; if (r.rates) UTA.rates = r.rates; if (msg) alertBox(msg); utRender(); } catch (e) { alertBox(e.message); } };
  const who = $("#adm-who"); if (who) who.onchange = () => { UTA.who = who.value; UTA.mgr = null; utRender(); };
  document.querySelectorAll("[data-amset]").forEach(b => b.onclick = () => { const k = b.dataset.amset, S = {note: ($("#am-note") || {}).value || ""};
    if (k === "add") S.addCoins = +$("#am-add").value || 0; if (k === "coins") S.coins = +$("#am-coins").value; if (k === "level") S.level = +$("#am-lvl").value; if (k === "prestige") S.prestige = +$("#am-reb").value;
    if (k === "canPrestige") S.canPrestige = $("#am-canreb").checked; if (k === "pack") { S.pack = $("#am-pack").value; S.packN = +$("#am-packn").value || 1; }
    if (k === "card") { const t = $("#am-card").value.split(" · "), c = UT.pool.cards.find(c => c[2] === t[0] && (UT.pool.versions[c[8]] || [c[8]])[0] === t[1] && (!t[2] || c[3] === +t[2])) || UT.pool.cards.find(c => c[2].toLowerCase() === (t[0] || "").toLowerCase());
      if (!c) { alertBox("Pick a card from the list."); return; } S.card = c[0]; S.cardN = +$("#am-cardn").value || 1; }
    if (k === "cupWin") S.cupWin = $("#am-cup").value; if (k === "cupClear") { if (!confirm("Clear every cup win for this manager?")) return; S.cupClear = 1; } if (k === "endCup") S.endCup = 1; if (k === "resetDaily") S.resetDaily = 1;
    aact({action: "adm_mgr_set", to: UTA.who, set: S}, "Done."); });
  document.querySelectorAll(".adm-hrow").forEach(row => { const r = row.querySelector("[data-hpct]"), o = row.querySelector("output");
    r.oninput = () => { o.textContent = (+r.value > 0 ? "+" : "") + r.value + "%"; };
    row.querySelector("[data-hsave]").onclick = () => aact({action: "adm_boost", to: row.dataset.hid, name: row.dataset.hname, pct: +r.value, scope: row.querySelector("[data-hscope]").value, left: +row.querySelector("[data-hleft]").value || 0, days: +row.querySelector("[data-hdays]").value || 0}, +r.value ? `Win help for ${row.dataset.hname}: ${+r.value > 0 ? "+" : ""}${r.value}%.` : `Win help for ${row.dataset.hname} turned off.`); });
  const ars = $("#ar-save"); if (ars) ars.onclick = () => aact({action: "adm_cfg", cfg: {specialX: +$("#ar-specialX").value, jackX: +$("#ar-jackX").value, goatX: +$("#ar-goatX").value}}, "Saved.").then(() => { UTA.rates = null; utRender(); });
  document.querySelectorAll("[data-rv]").forEach(tr => { const v = tr.dataset.rv, R = (UTA.rates || {})[v] || {};
    tr.querySelector("[data-rset]").onclick = () => { const mode = tr.querySelector("[data-rmode]").value, x = +tr.querySelector("[data-rval]").value; if (!(x >= 0)) { alertBox("Enter a number."); return; }
      if (mode === "mult") aact({action: "adm_type", ver: v, mult: x}, "Saved.").then(() => { UTA.rates = null; utRender(); });
      else { const share = mode === "pct" ? x / 100 : x > 0 ? 1 / x : 0; if (share >= .95) { alertBox("That's too high: keep it under 95%."); return; } aact({action: "adm_rate_set", ver: v, share}, `${(UT.pool.versions[v] || [v])[0]} is now ${admPct(share)} of special pulls (${admOneIn(share)}).`); } };
    const rr = tr.querySelector("[data-rreset]"); if (rr) rr.onclick = () => aact({action: "adm_type", ver: v, mult: 1}, "Back to normal.").then(() => { UTA.rates = null; utRender(); });
    tr.querySelector("[data-roff]").onclick = () => aact({action: "adm_type", ver: v, mult: 0}, "Switched off in packs.").then(() => { UTA.rates = null; utRender(); }); });
  const aes = $("#ae-save"); if (aes) aes.onclick = () => aact({action: "adm_cfg", cfg: {coinX: +$("#ae-coinX").value, xpX: +$("#ae-xpX").value, sale: +$("#ae-sale").value, event: $("#ae-event").value}}, "Saved.");
  const aer = $("#ae-reset"); if (aer) aer.onclick = () => aact({action: "adm_cfg", cfg: {coinX: 1, xpX: 1, sale: 0, event: "", specialX: 1, jackX: 1, goatX: 1}}, "Everything is back to normal.");
  document.querySelectorAll("[data-aeq]").forEach(b => b.onclick = () => { const q = {xp2: {xpX: 2, event: "Double XP is on!"}, coin2: {coinX: 2, event: "Double coins from battles and tournaments!"}, sale25: {sale: 25, event: "25% off every pack in the store!"}, promo: {specialX: 2, event: "Promo frenzy: twice as many specials in packs!"}}[b.dataset.aeq]; aact({action: "adm_cfg", cfg: q}, "Event started."); });
  const alq = $("#al-q"); if (alq) { alq.onchange = () => { UTA.lq = alq.value; utRender(); }; $("#al-re").onclick = () => { UTA.log = null; utRender(); }; }
  const q = $("#uta-q"); if (!q) return;
  q.onchange = () => { UTA.q = q.value; utRender(); }; $("#uta-ver").onchange = e => { UTA.ver = e.target.value; utRender(); };
  document.querySelectorAll("[data-utasel]").forEach(b => b.onclick = () => { UTA.sel = b.dataset.utasel; utRender(); });
  const act = async (body, msg) => { try { const r = await utAct(body); if (r.adm) UTA.adm = r.adm; alertBox(msg + (r.removed ? ` (${r.removed} owned copies removed)` : "")); utRender(); } catch (e) { alertBox(e.message); } };
  const sv = $("#uta-save"); if (sv) sv.onclick = () => act({action: "adm_card", id: UTA.sel, ovr: +$("#uta-ovr").value, pos: $("#uta-pos").value, boost: +$("#uta-boost").value, packable: $("#uta-pack").checked, undelete: $("#uta-pack").checked}, "Saved.");
  const rs = $("#uta-reset"); if (rs) rs.onclick = () => act({action: "adm_card", id: UTA.sel, reset: true}, "Edits undone.");
  const dp = $("#uta-delpk"); if (dp) dp.onclick = () => act({action: "adm_card", id: UTA.sel, del: "packs"}, "Removed from packs.");
  const da = $("#uta-delall"); if (da) da.onclick = () => { if (confirm("Delete this card from every club and squad? This can't be undone.")) act({action: "adm_card", id: UTA.sel, del: "everywhere"}, "Deleted everywhere."); };
  const gf = $("#uta-gift"); if (gf) gf.onclick = () => act({action: "adm_gift", to: $("#uta-to").value, card: UTA.sel, n: +$("#uta-n").value || 1}, "Gifted.");
  const cg = $("#uta-cgift"); if (cg) cg.onclick = () => act({action: "adm_gift", to: $("#uta-cto").value, coins: +$("#uta-coins").value || 0}, "Coins sent.");
  document.querySelectorAll("[data-utatype]").forEach(sel => sel.onchange = () => act({action: "adm_type", ver: sel.dataset.utatype, mult: +sel.value}, "Drop rate saved."));
}

/* ---------------- Ultimate Team tournaments: knockout cups against the AI ---------------- */
const UT_RNAMES = ["Round of 16", "Quarter-final", "Semi-final", "Final"];
function utCups() {
  const cups = UT.st.cups || [], c = UT.st.cup, cur = c && cups.find(x => x.k === c.k), plays = UT.st.cupPlays || {};
  const active = c && !c.over ? `<div class="card cup-live"><h3><span>🏆 ${esc(cur.name)}</span><span class="mono">${UT_RNAMES[c.round]}</span></h3>
      <div class="cup-path">${UT_RNAMES.map((r, i) => { const res = c.res[i]; return `<div class="cup-step${i === c.round ? " now" : res ? (res.won ? " won" : " lost") : ""}"><small>${r}</small><b>${res ? esc(res.opp) : i === c.round ? "Next up" : "?"}</b>${res ? `<em>${res.score[0]}–${res.score[1]}${res.pens ? ` (${res.pens[0]}–${res.pens[1]} pens)` : ""}</em>` : ""}</div>`; }).join("")}</div>
      <p><button class="btn" id="cup-play">▶ Play the ${UT_RNAMES[c.round]}</button> <button class="opt" id="cup-quit">Give up</button></p>
      <p class="hint">Go out now and you take ${coins(cur.prize[c.round])} coins. Win the final for ${coins(cur.win)}${cur.pack ? ` and a ${esc(utPackName(cur.pack))}` : ""}.</p></div>` : "";
  const last = c && c.over ? `<p class="hint">Last tournament: ${esc((cur || {}).name || "")} · ${c.champion ? "🏆 Champions!" : `out in the ${UT_RNAMES[Math.max(0, c.res.length - 1)]}`} · +${coins(c.prize || 0)}</p>` : "";
  const fc = cups.find(x => x.k === UT.st.featCup), won = UT.st.cupWon || {}, FW = UT.st.firstWin || {};
  return `<div class="card mode-card mode-cup"><div class="mode-h"><div><small>Tournaments</small><h3>${fc ? `Featured this week: ${esc(fc.name)}` : "Knockout cups"}</h3><p>${fc ? "Prize money ×1.5 and +400 bonus XP for the winner, until Monday." : ""}</p></div>
      <div class="mode-x2"><b>${UT.st.cupsWon || 0}</b><small>trophies won</small></div></div>
    <p class="hint">Four knockout rounds, each opponent stronger than the last, penalties if it's level. You pay to enter but the prizes are far bigger than battles, and you keep the money for every round you reach. Cup games count double for Evolutions, and the first time you win each cup you get a one-off pack.</p></div>
    ${active}${last}
    <div class="ut-cups">${cups.filter(x => !x.reb || (UT.st.prestige || 0) >= x.reb || UT.st.admin || true).map(x => { const needs = [].concat(x.need || []).filter(n => !((UT.st.cupWon || {})[n] > 0)), lvLock = (x.lvl || 1) > utLv().lvl, rbLock = x.reb && (UT.st.prestige || 0) < x.reb, lock = needs.length > 0 || lvLock || rbLock, top = typeof x.opp[3] === "string" ? Math.max(...Object.values(x.at || {[x.opp[3]]: x.goatAt || 100})) : x.opp[3], low = typeof x.opp[0] === "string" ? (x.at || {})[x.opp[0]] || 100 : x.opp[0];
      return `<div class="card ut-cup cup-${x.k}${["pantheon", "olympus", "eternity", "final", "afterlife", "valhalla", "elysium"].includes(x.k) ? " cup-boss" : ""}${lock ? " locked" : ""}"><div class="cup-art">${{pantheon: "🏛️", olympus: "⚡", eternity: "♾️", cwc: "🌍", final: "🌌", afterlife: "✦", valhalla: "🛡️", elysium: "🌅"}[x.k] || "🏆"}<small>${esc(x.name)}</small></div>
      ${UT.st.featCup === x.k ? `<span class="cup-tag feat">⭐ Featured ×1.5</span>` : ""}${FW[x.k] && !(won[x.k] > 0) ? `<span class="cup-tag first">First win: +${esc(utPackName(FW[x.k].pack))}</span>` : won[x.k] > 0 ? `<span class="cup-tag done">🏆 Won ×${won[x.k]}</span>` : ""}
      <p>${esc(x.desc)}</p><small>Opponents rated ${low} to ${top}${x.minRating ? ` · your squad must be ${x.minRating}+` : ""} · winner ${coins(x.win)}${x.pack ? ` + ${esc(utPackName(x.pack))}` : ""} · final ${coins(x.prize[3])}</small>
      ${rbLock ? `<p class="cup-lock">✦ Rebirth only</p>` : ""}${lvLock ? `<p class="cup-lock">🔒 Club level ${x.lvl}</p>` : ""}${needs.length ? `<p class="cup-lock">🔒 Win ${needs.map(n => esc((cups.find(y => y.k === n) || {}).name || n)).join(", ")} to unlock</p>` : ""}
      <button class="btn" data-cup="${x.k}" ${(c && !c.over) || lock ? "disabled" : ""}>${x.fee ? `Enter · <span class="coin"></span> ${coins(x.fee)}` : `Enter free${x.daily ? ` (${Math.max(0, x.daily - (plays[x.k] || 0))} left today)` : ""}`}</button></div>`; }).join("")}</div>`;
}
function bindCups() {
  document.querySelectorAll("[data-cup]").forEach(b => b.onclick = async () => { b.disabled = true; try { await utAct({action: "cup_enter", cup: b.dataset.cup}); SFX.whistle(0, .4); utRender(); } catch (e) { alertBox(e.message); b.disabled = false; } });
  const pl = $("#cup-play"); if (pl) pl.onclick = async () => { pl.disabled = true; try { const r = await utAct({action: "cup_play"}); utMatch({...r, paid: r.cupOver}); if (r.champion) setTimeout(() => { SFX.fanfare(); alertBox("🏆 Champions!"); }, 400); } catch (e) { alertBox(e.message); pl.disabled = false; } };
  const q = $("#cup-quit"); if (q) q.onclick = async () => { if (!confirm("Give up this tournament? You won't get anything.")) return; await utAct({action: "cup_quit"}); utRender(); };
}
/* ---------------- Users: everyone in the RP with their OCs, clubs and national teams ---------------- */
const ADMIN_ID = "333560511885213697";
const isAdmin = () => { const u = me(); return !!u && u.id === ADMIN_ID; };
function usersIndex() {
  const ix = {};
  const get = id => ix[id] ||= {id, name: (D.users || {})[id] ? D.users[id].name : "", avatar: (D.users || {})[id] ? D.users[id].avatar : "", ocs: [], clubs: [], nations: []};
  D.players.forEach(p => { if (p.o) get(p.o).ocs.push(p); });
  D.clubs.forEach(c => { if (c.m) get(c.m).clubs.push(c); });
  Object.entries(D.nations || {}).forEach(([n, v]) => { if (v.m) get(v.m).nations.push(n); });
  return Object.values(ix).filter(u => u.name || u.ocs.length || u.clubs.length).sort((a, b) => b.ocs.length - a.ocs.length || (a.name || "~").localeCompare(b.name || "~"));
}
const uAvatar = (u, sz = 56) => u.avatar ? `<img class="u-av" src="${esc(u.avatar)}" alt="" width="${sz}" height="${sz}" loading="lazy">` : `<span class="u-av u-av-i" style="width:${sz}px;height:${sz}px">${esc((u.name || "?")[0].toUpperCase())}</span>`;
V.users = () => {
  const list = usersIndex(), q = (USERQ || "").toLowerCase();
  const shown = list.filter(u => !q || (u.name || "").toLowerCase().includes(q) || u.ocs.some(p => p.name.toLowerCase().includes(q)) || u.clubs.some(c => c.name.toLowerCase().includes(q)));
  return `<h1 class="page">Users</h1><p class="lead">Everyone in the RP: their OCs, the clubs they run and their national teams.</p>
    <input class="selbig" id="userq" type="search" placeholder="Search a name, OC or club" value="${esc(USERQ || "")}">
    <div class="u-grid">${shown.map(u => `<a class="card u-card" href="#/user/${encodeURIComponent(u.id)}">${uAvatar(u)}<div><b>${esc(u.name || "Unknown member")}</b>
      <small>${u.ocs.length} OC${u.ocs.length === 1 ? "" : "s"}${u.clubs.length ? ` · runs ${u.clubs.map(c => esc(c.name)).join(", ")}` : ""}${u.nations.length ? ` · ${u.nations.map(esc).join(", ")}` : ""}</small>
      <span class="u-mini">${u.ocs.slice().sort((a, b) => b.ovr - a.ovr).slice(0, 4).map(p => `<i>${esc(p.name.split(" ").pop())} <em>${p.ovr}</em></i>`).join("")}</span></div></a>`).join("") || `<div class="empty">Nobody matches that.</div>`}</div>`;
};
let USERQ = "";
V.user = (id) => {
  id = decodeURIComponent(id || ""); const u = usersIndex().find(x => x.id === id);
  if (!u) return `<div class="empty">That user isn't in the archive. <a href="#/users">All users</a></div>`;
  const val = u.ocs.reduce((t, p) => t + (p.value || 0), 0);
  setTimeout(() => userUt(u.id), 0);
  return `<p><a href="#/users">← All users</a></p>
    <section class="card u-head">${uAvatar(u, 84)}<div><h1>${esc(u.name || "Unknown member")}</h1>
      <p>${u.ocs.length} OC${u.ocs.length === 1 ? "" : "s"}${u.ocs.length ? ` · best ${Math.max(...u.ocs.map(p => p.ovr))} · worth ${money(val)}` : ""}</p></div></section>
    ${u.clubs.length || u.nations.length ? `<h2 class="sec">Runs</h2><div class="u-runs">${u.clubs.map(c => `<a class="card u-run" href="#/club/${encodeURIComponent(c.id)}">${crest(c.name)}<b>${esc(c.name)}</b><small>${esc(c.league || "")}</small></a>`).join("")}${u.nations.map(n => `<a class="card u-run" href="#/nations/${encodeURIComponent(n)}">${flagImg(n)}<b>${esc(n)}</b><small>National team</small></a>`).join("")}</div>` : ""}
    <h2 class="sec">OCs</h2>${u.ocs.length ? `<div class="album">${u.ocs.slice().sort((a, b) => b.ovr - a.ovr).map(sticker).join("")}</div>` : `<p class="hint">No OCs registered to them.</p>`}
    <h2 class="sec">Ultimate Team</h2><div id="u-ut"><p class="hint">${me() ? "Loading…" : "Log in to see Ultimate Team clubs."}</p></div>`;
};
async function userUt(id) {
  const box = $("#u-ut"); if (!box || !me() || !D.api) return;
  try { await utLoad(); const r = await api("/ut", {method: "POST", body: JSON.stringify({action: "social"})}); const m = r.managers.find(x => x.id === id);
    box.innerHTML = m ? utManagerCard(m, true) : `<p class="hint">They haven't started Ultimate Team yet.</p>`; bindUtSocial(); }
  catch (e) { box.innerHTML = `<p class="hint">${esc(e.message)}</p>`; }
}
/* ---------------- Ultimate Team: Managers (see everyone's club) ---------------- */
function utMiniPitch(sq) {
  const shape = utShape(sq); if (!shape) return "";
  const xy = slotXY(shape);
  return `<div class="ut-minipitch">${sq.slots.map((id, i) => { const c = UT.pool.byId[id]; return c ? `<span style="left:${xy[i][0]}%;top:${xy[i][1]}%">${utCard(c, {w: 58})}</span>` : ""; }).join("")}</div>`;
}
function utManagerCard(m, open) {
  const rec = m.rec || {}, best = (m.best || []).map(id => UT.pool.byId[id]).filter(Boolean);
  return `<div class="card ut-mgr${m.me ? " me" : ""}"><div class="ut-mgr-top"><b>${m.club ? utBadge(m.club, 30) + " " : ""}${m.lvl ? `<span class="ut-lvl" title="Club level ${m.lvl}">${m.lvl}</span> ` : ""}${m.club && m.club.name ? `${esc(m.club.name)} · ` : ""}${m.prestige ? `<span class="ut-prestige" title="Rebirth ${m.prestige}">✦ ${m.prestige}</span> ` : ""}${esc(m.name)}${m.me ? " (you)" : ""}${m.completed ? ` <span class="ut-done" title="Completed SSA Ultimate Team">🌌</span>` : ""}</b>
      <span class="ut-mgr-stats"><span><span class="coin"></span> ${coins(m.coins)}</span><span>${m.cards} cards</span><span>${m.specials} special</span>${m.rating ? `<span>Rated ${m.rating} · chem ${m.chem}</span>` : ""}<span>${rec.W || 0}W ${rec.D || 0}D ${rec.L || 0}L</span>${(m.goats || []).length ? `<span class="ut-goatbadge">♛ ${m.goats.length} G.O.A.T</span>` : ""}</span></div>
    ${open && m.squad ? utMiniPitch(m.squad) : `<div class="ut-mgr-best">${best.map(c => utCard(c, {w: 74})).join("") || `<p class="hint">No cards yet.</p>`}</div>`}
    <div class="ut-mgr-btns">${!open ? `<button class="opt" data-mgr="${esc(m.id)}">${m.squad ? "See squad" : "See cards"}</button>` : ""}${!m.me && m.squad && D.api && location.hash.startsWith("#/ut") ? `<button class="opt" data-duelwith="${esc(m.id)}">⚔️ Duel</button>` : ""}${!m.me && m.squad && D.api && location.hash.startsWith("#/ut") ? `<button class="btn" data-battle="user:${esc(m.id)}">Play their squad</button>` : ""}<a class="opt" href="#/user/${encodeURIComponent(m.id)}">Profile</a>${isAdmin() ? `<button class="opt ut-reset1" data-utreset="${esc(m.id)}" data-utname="${esc(m.name)}">Reset account</button>` : ""}</div></div>`;
}
function utSocial() {
  if (!UT.social) { setTimeout(async () => { try { const r = await api("/ut", {method: "POST", body: JSON.stringify({action: "social"})}); UT.social = r.managers; utRender(); } catch (e) { UT.social = []; } }, 0); return `<p class="hint">Loading managers…</p>`; }
  return `<p class="hint">Every Ultimate Team club on the site, best squads first.</p><div class="ut-mgrs">${UT.social.map(m => utManagerCard(m, UT.mgrOpen === m.id)).join("") || `<div class="empty">Nobody has started yet.</div>`}</div>`;
}
function bindUtSocial() {
  document.querySelectorAll("[data-utreset]").forEach(b => b.onclick = async () => {
    if (!confirm(`Reset ${b.dataset.utname}'s Ultimate Team account? Their coins, cards, squad and packs are wiped for good. They start over with 1,000 coins and a Starter pack.`)) return;
    b.disabled = true; b.textContent = "Resetting…";
    try { const r = await api("/ut", {method: "POST", body: JSON.stringify({action: "admin_reset", target: b.dataset.utreset})}); if (r.state) UT.st = r.state; if (r.self) UT.st = null;
      UT.social = null; alertBox(`${b.dataset.utname}'s account was reset.`); if (r.self) await utLoad(true); if (location.hash.startsWith("#/ut")) utRender(); else route(); }
    catch (e) { alertBox(e.message); b.disabled = false; b.textContent = "Reset account"; } });
  document.querySelectorAll("[data-mgr]").forEach(b => b.onclick = () => { UT.mgrOpen = UT.mgrOpen === b.dataset.mgr ? null : b.dataset.mgr; utRender(); });
}
/* ---------------- managers: every manager is a character with a page (overview, record, trophies) ---------------- */
const lev = (a, b) => { a = norm(a); b = norm(b); if (a === b) return 0; const d = Array.from({length: b.length + 1}, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { let p = d[0]; d[0] = i; for (let j = 1; j <= b.length; j++) { const t = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, p + (a[i - 1] === b[j - 1] ? 0 : 1)); p = t; } } return d[b.length]; };
const sameMgr = (a, b) => !!a && !!b && (norm(a) === norm(b) || lev(a, b) <= Math.max(2, Math.floor(Math.min(norm(a).length, norm(b).length) / 5)));
let MGRS = null;
function managersAll() {
  if (MGRS && MGRS.built === D.built) return MGRS.list;
  const list = [];
  const add = (name, o) => { if (!name || /^(vacant|none|-|tbd|tba|npc|n\/?a|undecided|unknown)$/i.test(name.trim())) return null;
    const tm = name.match(/^(.*?)\s*\((?:tier\s*)?([IV]+)\)\s*$/i); if (tm) { name = tm[1]; o = {...o, tier: tm[2].toUpperCase()}; } let m = list.find(x => sameMgr(x.name, name) || (o.club && x.club && norm(x.club) === norm(o.club) && (norm(x.name).split(" ").includes(norm(name)) || norm(name).split(" ").includes(norm(x.name)))));
    if (!m) { m = {name: name.trim(), id: slug(name), ovr: null, tier: "", club: "", clubId: "", nations: [], owner: ""}; list.push(m); }
    for (const [k, v] of Object.entries(o)) if (v && !(k === "nations")) m[k] ||= v; if (o.nations) m.nations.push(...o.nations); return m; };
  for (const m of D.managers || []) add(m.name, {ovr: m.ovr, tier: m.tier, club: m.club});
  for (const c of D.clubs) if (c.manager) add(c.manager, {club: c.name, clubId: c.id, owner: c.m || ""});
  for (const [k, n] of Object.entries(D.nations || {})) if (n.manager) add(n.manager, {nations: [k], owner: n.m || ""});
  for (const m of list) { const at = D.clubs.find(c => { const cm = (c.manager || "").replace(/\s*\(.*?\)\s*$/, ""); return cm && (sameMgr(cm, m.name) || (m.club && norm(c.name) === norm(m.club) && (norm(cm).split(" ").includes(norm(m.name)) || norm(m.name).split(" ").includes(norm(cm))))); });
    if (at) m.club = at.name; else if (m.club && clubByName[norm(m.club)] && clubByName[norm(m.club)].manager) m.club = "";
    const c = m.club && clubByName[norm(m.club)]; if (c) { m.clubId = c.id; m.owner ||= c.m || ""; }
    const x = (D.mgrx || {})[m.id] || Object.values(D.mgrx || {}).find(v => sameMgr(v.name, m.name));       // edits made on the site win
    if (x) { m.prof = x; if (x.ovr) m.ovr = x.ovr; if (x.tier) m.tier = x.tier; if (x.name) m.shown = x.name; if (x.owner === "none") { m.owner = ""; m.ownSet = true; } else if (x.owner) { m.owner = String(x.owner); m.ownSet = true; } } }
  list.sort((a, b) => (b.ovr || 0) - (a.ovr || 0) || a.name.localeCompare(b.name));
  MGRS = {built: D.built, list}; return list;
}
// attributes grow out of the manager rating; the same manager always gets the same profile
const MGR_ATTRS = [["tac", "Tactics", "Reading games and setting the team up"], ["mot", "Motivation", "Getting more out of players, especially late on"], ["man", "Man-management", "Keeping the dressing room happy"],
  ["yth", "Youth development", "Bringing young players through"], ["dis", "Discipline", "Fewer silly fouls and cards"], ["adp", "Adaptability", "Changing things when the game turns"]];
const MGR_DETAIL = [["Coaching", [["att", "Attacking", "Coaching movement, finishing and chance creation"], ["def", "Defending", "Shape, marking and set-piece defending"],
    ["tec", "Technical", "Ball work, first touch and passing drills"], ["fit", "Fitness", "Keeping legs fresh for the last 20 minutes"], ["gk", "Goalkeeping", "Working with the keepers"]]],
  ["Mind and media", [["det", "Determination", "Never giving up on a game or a season"], ["med", "Media handling", "Press conferences and mind games"]]],
  ["Scouting", [["jpa", "Judging ability", "Seeing how good a player is now"], ["jpp", "Judging potential", "Seeing how good a player will be"]]]];
const MGR_TRAITS = ["Tactical innovator", "Pragmatist", "Player's coach", "Disciplinarian", "Touchline animal", "Media darling", "Mind games", "Youth champion",
  "Trusts veterans", "Big-game specialist", "Rotation lover", "Loyal", "Perfectionist", "Calm under pressure", "Hot-headed", "Set-piece guru"];
function mgrAttrs(m) {
  if (m.prof && m.prof.attrs && Object.keys(m.prof.attrs).length) { const g = mgrAttrsGen(m); return {...g, ...m.prof.attrs}; }
  return mgrAttrsGen(m);
}
function mgrAttrsGen(m) {
  const base = m.ovr || 70; let h = 2166136261; for (const ch of norm(m.name)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  const r = () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; };
  return Object.fromEntries([...MGR_ATTRS, ...MGR_DETAIL.flatMap(g => g[1])].map(([k]) => [k, Math.max(40, Math.min(99, Math.round(base - 8 + r() * 14)))]));
}
const mgrBoost = m => m.ovr ? Math.round(((m.ovr - 80) * 0.004) * 1000) / 10 : 0;     // the same number the match engine uses
function mgrRecord(m) {
  const games = D.matches.filter(x => m.club && (norm(x.home) === norm(m.club) || norm(x.away) === norm(m.club)));
  const r = {P: 0, W: 0, D: 0, L: 0, GF: 0, GA: 0, form: [], games};
  for (const x of games) { const h = norm(x.home) === norm(m.club), f = x.score[h ? "home" : "away"], a = x.score[h ? "away" : "home"];
    r.P++; r.GF += f; r.GA += a; const res = f > a ? "W" : f < a ? "L" : "D"; r[res]++; r.form.push(res); }
  r.form = r.form.slice(-5); return r;
}
const mgrTrophies = m => (D.cabinet || []).filter(t => t.manager && sameMgr(t.manager, m.name));
const canMgr = m => { const u = me(); return !!u && (isStaff(u) || (m.owner && m.owner === u.id)); };
const mgrFace = (m, big) => m.prof && m.prof.img ? `<span class="mg-av${big ? " big" : ""} img" style="background-image:url('${esc(m.prof.img)}')"></span>` : `<span class="mg-av${big ? " big" : ""}">${mgrIni(m.shown || m.name)}</span>`;
const mgrIni = n => esc((n || "?").split(/\s+/).filter(w => /^[A-Za-zÀ-ÿ]/.test(w)).map(w => w[0]).slice(0, 2).join("").toUpperCase());

// pick several from a list: chips + a searchable dropdown; the value is stored as "a; b; c"
function mpick(name, label, value, opts, ph) {
  const sel = String(value || "").split(/\s*[;,]\s*/).filter(Boolean);
  return `<div class="mpick" data-name="${name}"><span class="mp-l">${label}</span><div class="mp-box"><div class="mp-chips">${sel.map(v => `<button type="button" class="mp-chip" data-v="${esc(v)}" aria-label="Remove ${esc(v)}">${esc(v)} ✕</button>`).join("")}</div>
    <input class="mp-q" type="search" placeholder="${esc(ph)}" autocomplete="off" aria-label="${esc(label)}"></div><div class="mp-list" role="listbox" aria-multiselectable="true" hidden>${opts.map(([v, sub]) => `<button type="button" role="option" data-v="${esc(v)}" aria-selected="${sel.includes(v)}"><b>${esc(v)}</b><small>${esc(sub)}</small></button>`).join("")}</div>
    <input type="hidden" name="${name}" value="${esc(sel.join("; "))}"></div>`;
}
function bindMpick(root) {
  root.querySelectorAll(".mpick").forEach(w => {
    const q = w.querySelector(".mp-q"), list = w.querySelector(".mp-list"), chips = w.querySelector(".mp-chips"), hid = w.querySelector("input[type=hidden]");
    const vals = () => [...chips.querySelectorAll(".mp-chip")].map(c => c.dataset.v);
    const sync = () => { hid.value = vals().join("; "); list.querySelectorAll("[role=option]").forEach(o => o.setAttribute("aria-selected", vals().includes(o.dataset.v))); hid.dispatchEvent(new Event("input", {bubbles: true})); };
    const filter = () => { const k = norm(q.value); let n = 0; list.querySelectorAll("[role=option]").forEach(o => { const show = (!k || norm(o.textContent).includes(k)) && n < 60; o.hidden = !show; if (show) n++; }); };
    q.onfocus = () => { list.hidden = false; filter(); }; q.oninput = filter;
    w.addEventListener("focusout", e => { if (!w.contains(e.relatedTarget)) setTimeout(() => { if (!w.contains(document.activeElement)) list.hidden = true; }, 120); });
    list.onclick = e => { const o = e.target.closest("[role=option]"); if (!o) return; const v = o.dataset.v;
      if (vals().includes(v)) chips.querySelector(`.mp-chip[data-v="${CSS.escape(v)}"]`)?.remove(); else if (vals().length < 12) chips.insertAdjacentHTML("beforeend", `<button type="button" class="mp-chip" data-v="${esc(v)}" aria-label="Remove ${esc(v)}">${esc(v)} ✕</button>`);
      sync(); q.focus(); };
    chips.onclick = e => { const c = e.target.closest(".mp-chip"); if (c) { c.remove(); sync(); } };
  });
}
// pick a manager from everyone on the site instead of typing the name
// the three-letter (or club-standard) abbreviations broadcasters actually use, for the match viewer's scoreboard
const CLUB_ABBR = {"liverpool": "LIV", "chelsea": "CHE", "manchester city": "MCI", "tottenham": "TOT", "tottenham hotspur": "TOT", "manchester united": "MUN", "birmingham city": "BIR", "aston villa": "AVL", "arsenal": "ARS", "newcastle united": "NEW", "newcastle interim": "NEW", "stoke city": "STK", "southampton": "SOU", "everton": "EVE", "bournemouth": "BOU", "brentford": "BRE", "brighton hove albion": "BHA", "burnley": "BUR", "crystal palace": "CRY", "fulham": "FUL", "leeds united": "LEE", "nottingham forest": "NFO", "west ham united": "WHU", "wolverhampton wanderers": "WOL", "sunderland": "SUN", "fc barcelona": "BAR", "real madrid": "RMA", "atletico madrid": "ATM", "real sociedad": "RSO", "sevilla": "SEV", "real betis": "BET", "villareal": "VIL", "villarreal": "VIL", "valencia": "VAL", "deportivo coruna": "DEP", "alaves": "ALA", "athletic club": "ATH", "celta vigo": "CEL", "elche": "ELC", "espanyol": "ESP", "getafe": "GET", "girona": "GIR", "levante": "LEV", "mallorca": "MLL", "osasuna": "OSA", "rayo vallecano": "RAY", "real oviedo": "OVI", "inter milan": "INT", "ss napoli": "NAP", "ac milan": "MIL", "juventus": "JUV", "as roma": "ROM", "florentina": "FIO", "fiorentina": "FIO", "atalanta": "ATA", "lecce": "LEC", "como 1907": "COM", "ss lazio": "LAZ", "bologna": "BOL", "cagliari": "CAG", "cremonese": "CRE", "genoa": "GEN", "hellas verona": "VER", "parma": "PAR", "pisa": "PIS", "sassuolo": "SAS", "torino": "TOR", "udinese": "UDI", "bayern munchen": "FCB", "borussia dortmund": "BVB", "rb leipzig": "RBL", "bayer leverkusen": "B04", "1 fc union berlin": "FCU", "wolfsburg": "WOB", "monchengladbach": "BMG", "1 fc koln": "KOE", "vfb stuttgart": "VFB", "fc augsburg": "FCA", "werder bremen": "SVW", "eintracht frankfurt": "SGE", "sc freiburg": "SCF", "hamburger sv": "HSV", "1 fc heidenheim": "FCH", "tsg hoffenheim": "TSG", "mainz 05": "M05", "st pauli": "STP", "psg": "PSG", "as monaco": "ASM", "marseille": "OM", "lille": "LIL", "nice": "NIC", "lens": "RCL", "olympique": "OL", "rennais": "REN", "angers": "ANG", "auxerre": "AUX", "brest": "SB29", "le havre": "HAC", "lorient": "LOR", "metz": "MET", "nantes": "NAN", "paris fc": "PFC", "strasbourg": "RCSA", "toulouse": "TFC", "galatasaray": "GS", "fenerbahce": "FB", "besiktas": "BJK", "trabzonspor": "TS", "istanbul basaksehir": "IBFK", "adana demirspor": "ADS", "konyaspor": "KON", "antalyaspor": "ANT", "alanyaspor": "ALN", "eyupspor": "EYP", "fatih karagumruk": "FKG", "gaziantep fk": "GFK", "genclerbirligi": "GB", "goztepe": "GÖZ", "kasimpasa": "KAS", "kayserispor": "KAY", "kocaelispor": "KOC", "caykur rizespor": "RİZ", "samsunspor": "SAM", "ajax": "AJA", "free agent": "FA", "italy": "ITA", "germany": "GER", "england": "ENG", "spain": "ESP", "brazil": "BRA", "argentina": "ARG", "france": "FRA", "netherlands": "NED", "portugal": "POR", "japan": "JPN", "south korea": "KOR", "croatia": "CRO", "belgium": "BEL", "mexico": "MEX", "usa": "USA", "switzerland": "SUI", "wales": "WAL", "norway": "NOR", "indonesia": "IDN", "czech republic": "CZE", "denmark": "DEN", "egypt": "EGY", "jamaica": "JAM", "uruguay": "URU", "haiti": "HAI", "turkiye": "TUR", "turkey": "TUR", "ireland": "IRL", "poland": "POL", "canada": "CAN", "china": "CHN", "luxembourg": "LUX", "sweden": "SWE", "greece": "GRE", "russia": "RUS", "morocco": "MAR", "scotland": "SCO", "finland": "FIN", "australia": "AUS", "taiwan": "TPE", "colombia": "COL", "somalia": "SOM", "cameroon": "CMR", "israel": "ISR", "nigeria": "NGA", "ghana": "GHA", "senegal": "SEN", "ivory coast": "CIV", "austria": "AUT", "chile": "CHI", "ecuador": "ECU", "iran": "IRN", "hungary": "HUN", "dominican republic": "DOM", "serbia": "SRB", "ukraine": "UKR", "peru": "PER", "paraguay": "PAR", "saudi arabia": "KSA", "qatar": "QAT", "algeria": "ALG", "tunisia": "TUN", "mali": "MLI", "burkina faso": "BFA", "new zealand": "NZL", "iceland": "ISL", "romania": "ROU", "slovakia": "SVK", "slovenia": "SVN", "bosnia and herzegovina": "BIH", "albania": "ALB", "georgia": "GEO", "venezuela": "VEN", "costa rica": "CRC", "panama": "PAN", "honduras": "HON", "philippines": "PHI", "vietnam": "VIE", "thailand": "THA", "india": "IND", "south africa": "RSA"};
/* ---------------- Shirts: kits for clubs and national teams ---------------- */
const KIT_PATS = [["plain", "Plain"], ["stripes", "Stripes"], ["thin", "Thin stripes"], ["pinstripe", "Pinstripes"], ["hoops", "Hoops"], ["band", "Chest band"], ["halves", "Halves"], ["quarters", "Quarters"], ["sash", "Sash"], ["chevron", "Chevron"], ["checks", "Checks"], ["gradient", "Fade"]];
const KIT_FONTS = [["twente", "Twente 24/25", "'SSA Twente Kit'"], ["milan", "AC Milan 18/19", "'SSA Milan Kit'"], ["denmark", "Denmark Euro", "'SSA Denmark Kit'"], ["ea", "EA Sports 15", "'SSA EA Kit'"], ["blaugrana", "Blaugrana", "'Kit Blaugrana'"], ["barca12", "Barcelona 2012", "'Kit Barcelona 2012'"], ["laliga", "La Liga 17-22", "'Kit La Liga 17-22'"], ["milan4", "AC Milan Fourth 23/24", "'Kit AC Milan Fourth 23/24'"], ["milanucl", "AC Milan UCL 24/25", "'Kit AC Milan UCL 24/25'"], ["hilal25", "Al Hilal 24/25", "'Kit Al Hilal 24/25'"], ["hilal24", "Al Hilal 23/24", "'Kit Al Hilal 23/24'"], ["monaco", "AS Monaco", "'Kit AS Monaco'"], ["villa", "Aston Villa 24/25", "'Kit Aston Villa 24/25'"], ["brasil", "Brazil World Cup 2026", "'Kit Brazil World Cup 2026'"], ["germany", "Germany 2024", "'Kit Germany 2024'"], ["germanyaway", "Germany Away 2024", "'Kit Germany Away 2024'"], ["croatia", "Croatia Euro 2024", "'Kit Croatia Euro 2024'"], ["italy", "Italy 2022", "'Kit Italy 2022'"], ["copa", "Copa América 2024", "'Kit Copa América 2024'"], ["adidas24", "Adidas 2024", "'Kit Adidas 2024'"], ["adiunity", "Adidas Unity", "'Kit Adidas Unity'"], ["adifootball", "Adidas Football", "'Kit Adidas Football'"], ["adicup", "AdiCup 2022", "'Kit AdiCup 2022'"], ["faceoff", "Face Off M54", "'Kit Face Off M54'"], ["wc18", "World Cup 2018", "'Kit World Cup 2018'"], ["flamengo", "Flamengo 2024", "'Kit Flamengo 2024'"], ["chelsea", "Chelsea 19/20", "'Kit Chelsea 19/20'"], ["colocolo", "Colo-Colo 2024", "'Kit Colo-Colo 2024'"], ["corinthians", "Corinthians 23/24", "'Kit Corinthians 23/24'"], ["england23", "England 22/23", "'Kit England 22/23'"], ["england22", "England World Cup 2022", "'Kit England World Cup 2022'"], ["espana", "Spain Euro 2024", "'Kit Spain Euro 2024'"], ["manutd08", "Man United 07/08", "'Kit Man United 07/08'"], ["manutd16", "Man United 15/16", "'Kit Man United 15/16'"], ["mancity", "Man City UCL 23/24", "'Kit Man City UCL 23/24'"], ["classic", "Classic", "'Big Shoulders Display',Impact,sans-serif"], ["block", "Block", "Impact,'Arial Black',sans-serif"]];
const kitFont = f => (KIT_FONTS.find(x => x[0] === f) || KIT_FONTS[0])[2];
function toHex(c) { if (/^#[0-9a-f]{6}$/i.test(c || "")) return c; try { const x = document.createElement("canvas").getContext("2d"); x.fillStyle = c || "#888"; const v = x.fillStyle; if (/^#/.test(v)) return v;
  const m = v.match(/\d+/g); return "#" + m.slice(0, 3).map(n => (+n).toString(16).padStart(2, "0")).join(""); } catch (e) { return "#888888"; } }
const kLum = h => { h = toHex(h); const [r, g, b] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255); return .2126 * r + .7152 * g + .0722 * b; };
// a team's kits: saved ones, or a sensible home/away made from the club colour
function kitsOf(team) {
  const c = clubByName[norm(team)], n = !c && D.nations && Object.keys(D.nations).find(k => norm(k) === norm(team)), saved = (c ? c.kits : n ? D.nations[n].kits : null) || {};
  const col = toHex(clubColor(team)), ink = kLum(col) > .6 ? "#111111" : "#ffffff";
  const real = realKits(team);
  if (real && !saved.home && !saved.away) return {home: {...real.home, ...(saved.home || {})}, away: {...real.away, ...(saved.away || {})}, ...(real.third || saved.third ? {third: {...(real.third || {}), ...(saved.third || {})}} : {})};
  return {home: {c1: col, c2: ink, c3: ink, num: ink, pattern: "plain", font: "classic", collar: "crew", sleeves: col, shorts: kLum(col) > .6 ? "#111111" : "#ffffff", socks: col, sponsor: "", ...(saved.home || {})},
    away: {c1: "#f4f4f4", c2: col, c3: col, num: col, pattern: "plain", font: "classic", collar: "v", sleeves: "#f4f4f4", shorts: "#f4f4f4", socks: "#f4f4f4", sponsor: "", ...(saved.away || {})},
    ...(saved.third ? {third: saved.third} : {})};
}
// which kit each side wears: home kit for the home side; the away side switches if the colours clash
function matchKits(home, away) {
  const H = kitsOf(home), A = kitsOf(away), dist = (a, b) => { a = toHex(a); b = toHex(b); return [1, 3, 5].reduce((t, i) => t + Math.abs(parseInt(a.slice(i, i + 2), 16) - parseInt(b.slice(i, i + 2), 16)), 0); };
  let ak = A.home; if (dist(H.home.c1, ak.c1) < 140) ak = dist(H.home.c1, A.away.c1) >= 140 || !A.third ? A.away : A.third;
  return [H.home, ak];
}
// shirt sponsors and kit makers (Wani is real; the rest are made up for SSA). mark: the small badge for the top left; draw: the full chest wordmark
const WANI_MARK = (c, id, w = 12) => `<defs><mask id="${id}m" maskUnits="userSpaceOnUse" x="0" y="0" width="${w}" height="${w * 1.133}"><image href="sponsor-wani.png" width="${w}" height="${w * 1.133}"/></mask></defs><rect width="${w}" height="${w * 1.133}" fill="${c}" mask="url(#${id}m)"/>`;
const SF = "'Big Shoulders Display',Impact,sans-serif";
const SPONSORS = {
  wani: {name: "Wani", mark: (c, id) => WANI_MARK(c, id + "k", 14), mw: 14, mh: 15.9,
    draw: (c, id) => `${WANI_MARK(c, id, 12)}<text x="15" y="11" font-family="${SF}" font-weight="900" font-size="12.5" letter-spacing="1.2" fill="${c}">WANI</text>`, w: 58, h: 14},
  voltra: {name: "Voltra Energy", mark: c => `<path d="M7 0 L13.5 3.75 L13.5 11.25 L7 15 L0.5 11.25 L0.5 3.75Z" fill="none" stroke="${c}" stroke-width="1.6"/><path d="M8 2.6 L4 8.4 L6.8 8.4 L5.8 12.6 L10 6.6 L7.2 6.6Z" fill="${c}"/>`, mw: 14, mh: 15,
    draw: c => `${SPONSORS.voltra.mark(c)}<text x="17" y="11.6" font-family="${SF}" font-style="italic" font-weight="900" font-size="12.5" letter-spacing=".4" fill="${c}">VOLTRA</text>`, w: 74, h: 15},
  novair: {name: "Novair", mark: c => `<path d="M0 10 C6 9 11 4 22 1 C16 5 12 9 9 13 C7 11 4 10.4 0 10Z" fill="${c}"/><path d="M10 13.6 C14 10 19 8 25 7.4 C20 9.6 16.6 12 14.6 14.6Z" fill="${c}" opacity=".7"/>`, mw: 25, mh: 15,
    draw: c => `${SPONSORS.novair.mark(c)}<text x="27" y="12" font-family="${SF}" font-weight="800" font-size="11.5" letter-spacing="2" fill="${c}">NOVAIR</text>`, w: 86, h: 15},
  halden: {name: "Halden Bank", mark: c => `<path d="M0 5 L6 1 L12 5 L12 7.2 L6 3.2 L0 7.2Z M0 9.4 L6 5.4 L12 9.4 L12 11.6 L6 7.6 L0 11.6Z M0 13.8 L6 9.8 L12 13.8 L12 16 L6 12 L0 16Z" fill="${c}"/>`, mw: 12, mh: 16,
    draw: c => `${SPONSORS.halden.mark(c)}<text x="15.5" y="10.4" font-family="Georgia,'Times New Roman',serif" font-weight="700" font-size="10.5" letter-spacing="1.4" fill="${c}">HALDEN</text><text x="15.8" y="16" font-family="Arial,sans-serif" font-weight="700" font-size="4.2" letter-spacing="2.4" fill="${c}">BANK</text>`, w: 68, h: 16},
  orbitel: {name: "Orbitel", mark: c => `<circle cx="7" cy="7.5" r="3.2" fill="${c}"/><ellipse cx="7" cy="7.5" rx="7" ry="2.6" fill="none" stroke="${c}" stroke-width="1.3" transform="rotate(-25 7 7.5)"/>`, mw: 14, mh: 15,
    draw: c => `${SPONSORS.orbitel.mark(c)}<text x="17" y="11.5" font-family="Arial,Helvetica,sans-serif" font-weight="700" font-size="11.5" letter-spacing=".2" fill="${c}">orbitel</text>`, w: 58, h: 15},
  kaiju: {name: "Kaiju Games", mark: c => `<path d="M1 14 L1 6 L4 2 L5.5 6 L7 1 L8.5 6 L10 2 L13 6 L13 14 L9 14 L9 10 L5 10 L5 14Z" fill="${c}"/>`, mw: 14, mh: 15,
    draw: c => `${SPONSORS.kaiju.mark(c)}<text x="17" y="10" font-family="${SF}" font-weight="900" font-size="11" letter-spacing="1.6" fill="${c}">KAIJU</text><text x="17.4" y="15.4" font-family="Arial,sans-serif" font-weight="700" font-size="4.4" letter-spacing="2.6" fill="${c}">GAMES</text>`, w: 54, h: 16},
  aurelia: {name: "Aurelia Motors", mark: c => `<path d="M7 1 L13 14 L10.2 14 L7 6.6 L3.8 14 L1 14Z" fill="${c}"/><rect x="4.2" y="9.6" width="5.6" height="1.6" fill="${c}"/>`, mw: 14, mh: 15,
    draw: c => `${SPONSORS.aurelia.mark(c)}<text x="17" y="10.6" font-family="Georgia,'Times New Roman',serif" font-style="italic" font-weight="700" font-size="11" letter-spacing=".6" fill="${c}">Aurelia</text><text x="17.4" y="15.6" font-family="Arial,sans-serif" font-weight="700" font-size="4" letter-spacing="2.4" fill="${c}">MOTORS</text>`, w: 62, h: 16}};
function sponsorMark(key, color, cx, cy, maxW, id) {
  const S = SPONSORS[key]; if (!S) return ""; const sc = Math.min(maxW / S.w, 1.6);
  return `<g transform="translate(${cx - S.w * sc / 2} ${cy - S.h * sc / 2}) scale(${sc})">${S.draw(color, id)}</g>`;
}
function makerMark(key, color, cx, cy, size, id) {   // small badge, top left of the chest
  const S = SPONSORS[key]; if (!S) return ""; const sc = size / Math.max(S.mw, S.mh);
  return `<g transform="translate(${cx - S.mw * sc / 2} ${cy - S.mh * sc / 2}) scale(${sc})">${S.mark(color, id)}</g>`;
}
// real-life shirts redone for SSA: the colours and patterns teams are known for, with SSA sponsors and fonts
// [main, pattern colour, pattern, trim, name/number, sleeves, shorts, socks, collar]
const KP = (a, font, spon, maker) => { const [c1, c2, pattern, c3, num, sleeves, shorts, socks, collar] = a; return {c1, c2, pattern, c3, num, sleeves: sleeves || c1, shorts, socks, collar: collar || "crew", font, spon, maker, sponsor: ""}; };
const KIT_REAL = {
  "liverpool": ["Classic reds", [["#c8102e", "#c8102e", "plain", "#f6eb61", "#ffffff", 0, "#c8102e", "#c8102e"], ["#f2efe6", "#c8102e", "plain", "#c8102e", "#c8102e", 0, "#f2efe6", "#f2efe6", "v"], ["#1d2d44", "#00a398", "pinstripe", "#00a398", "#00a398", 0, "#1d2d44", "#1d2d44"]], "classic", "novair", "wani"],
  "chelsea": ["Royal blue", [["#034694", "#034694", "plain", "#ffffff", "#ffffff", 0, "#034694", "#ffffff"], ["#f5f5f0", "#034694", "plain", "#034694", "#034694", 0, "#f5f5f0", "#f5f5f0", "v"], ["#1a1a1a", "#ee242c", "plain", "#ee242c", "#ee242c", 0, "#1a1a1a", "#1a1a1a"]], "chelsea", "orbitel", "wani"],
  "manchester city": ["Sky blue", [["#6cabdd", "#6cabdd", "plain", "#1c2c5b", "#ffffff", 0, "#ffffff", "#6cabdd"], ["#1c2c5b", "#6cabdd", "pinstripe", "#6cabdd", "#6cabdd", 0, "#1c2c5b", "#1c2c5b", "v"], ["#e8e1cf", "#1c2c5b", "band", "#1c2c5b", "#1c2c5b", 0, "#e8e1cf", "#e8e1cf"]], "mancity", "aurelia", "wani"],
  "tottenham": ["Lilywhites", [["#ffffff", "#ffffff", "plain", "#132257", "#132257", 0, "#132257", "#ffffff"], ["#132257", "#2a3f8f", "gradient", "#ffffff", "#ffffff", 0, "#132257", "#132257", "v"], ["#7bc4a4", "#132257", "plain", "#132257", "#132257", 0, "#7bc4a4", "#7bc4a4"]], "classic", "voltra", "wani"],
  "tottenham hotspur": "tottenham",
  "manchester united": ["Red Devils", [["#da291c", "#da291c", "plain", "#000000", "#ffffff", 0, "#ffffff", "#000000", "polo"], ["#ffffff", "#da291c", "band", "#000000", "#da291c", 0, "#ffffff", "#ffffff"], ["#1b1b1b", "#da291c", "pinstripe", "#da291c", "#da291c", 0, "#1b1b1b", "#1b1b1b", "v"]], "manutd16", "halden", "wani"],
  "aston villa": ["Claret and blue", [["#670e36", "#670e36", "plain", "#95bfe5", "#ffffff", "#95bfe5", "#ffffff", "#670e36"], ["#f4f1ea", "#670e36", "plain", "#670e36", "#670e36", 0, "#f4f1ea", "#f4f1ea", "v"], ["#95bfe5", "#670e36", "plain", "#670e36", "#670e36", 0, "#95bfe5", "#95bfe5"]], "villa", "kaiju", "wani"],
  "arsenal": ["Red and white sleeves", [["#ef0107", "#ef0107", "plain", "#063672", "#ffffff", "#ffffff", "#ffffff", "#ef0107"], ["#f3e9c6", "#063672", "plain", "#063672", "#063672", 0, "#063672", "#f3e9c6", "v"], ["#063672", "#9c824a", "plain", "#9c824a", "#9c824a", 0, "#063672", "#063672"]], "classic", "aurelia", "wani"],
  "birmingham city": ["Royal blue", [["#1d3b8c", "#1d3b8c", "plain", "#ffffff", "#ffffff", 0, "#ffffff", "#1d3b8c"], ["#ffffff", "#1d3b8c", "band", "#1d3b8c", "#1d3b8c", 0, "#1d3b8c", "#ffffff"], ["#e53935", "#1d3b8c", "plain", "#1d3b8c", "#ffffff", 0, "#e53935", "#e53935"]], "classic", "orbitel", "wani"],
  "newcastle united": ["Black and white stripes", [["#ffffff", "#241f20", "stripes", "#241f20", "#241f20", 0, "#241f20", "#241f20"], ["#4d7c5f", "#d3c38f", "plain", "#d3c38f", "#d3c38f", 0, "#4d7c5f", "#4d7c5f"], ["#1b2a4a", "#ffffff", "plain", "#ffffff", "#ffffff", 0, "#1b2a4a", "#1b2a4a"]], "classic", "voltra", "wani"],
  "fc barcelona": ["Blaugrana", [["#a50044", "#004d98", "stripes", "#edbb00", "#edbb00", "#004d98", "#004d98", "#004d98"], ["#f2c94c", "#a50044", "plain", "#a50044", "#a50044", 0, "#f2c94c", "#f2c94c", "v"], ["#0b1f3a", "#a50044", "pinstripe", "#edbb00", "#edbb00", 0, "#0b1f3a", "#0b1f3a"]], "blaugrana", "orbitel", "wani"],
  "barcelona": "fc barcelona",
  "real madrid": ["Los Blancos", [["#ffffff", "#ffffff", "plain", "#febe10", "#1b1b4d", 0, "#ffffff", "#ffffff", "polo"], ["#1b1b4d", "#febe10", "plain", "#febe10", "#febe10", 0, "#1b1b4d", "#1b1b4d", "v"], ["#f39200", "#1b1b4d", "plain", "#1b1b4d", "#1b1b4d", 0, "#f39200", "#f39200"]], "laliga", "novair", "wani"],
  "atletico madrid": ["Rojiblancos", [["#ffffff", "#cb3524", "stripes", "#272e61", "#272e61", "#cb3524", "#272e61", "#cb3524"], ["#272e61", "#cb3524", "plain", "#cb3524", "#ffffff", 0, "#272e61", "#272e61", "v"], ["#e8d9a8", "#cb3524", "plain", "#cb3524", "#272e61", 0, "#e8d9a8", "#e8d9a8"]], "laliga", "kaiju", "wani"],
  "real sociedad": ["Txuri-urdin", [["#ffffff", "#0067b1", "stripes", "#0067b1", "#0067b1", 0, "#ffffff", "#ffffff", "polo"], ["#e4e44a", "#1b1b1b", "plain", "#1b1b1b", "#1b1b1b", 0, "#1b1b1b", "#e4e44a"]], "laliga", "halden", "wani"],
  "sevilla": ["Los Nervionenses", [["#ffffff", "#ffffff", "plain", "#d7182a", "#d7182a", 0, "#ffffff", "#ffffff", "v"], ["#d7182a", "#d7182a", "plain", "#ffffff", "#ffffff", 0, "#d7182a", "#d7182a"]], "laliga", "voltra", "wani"],
  "real betis": ["Verdiblancos", [["#ffffff", "#00954c", "stripes", "#00954c", "#00954c", 0, "#00954c", "#ffffff"], ["#1b1b1b", "#00954c", "plain", "#00954c", "#00954c", 0, "#1b1b1b", "#1b1b1b"]], "laliga", "aurelia", "wani"],
  "villarreal": ["Yellow Submarine", [["#ffe667", "#ffe667", "plain", "#005187", "#005187", 0, "#ffe667", "#ffe667"], ["#005187", "#ffe667", "plain", "#ffe667", "#ffe667", 0, "#005187", "#005187"]], "laliga", "orbitel", "wani"],
  "villareal": "villarreal",
  "valencia": ["Los Che", [["#ffffff", "#ffffff", "plain", "#ee3524", "#1b1b1b", 0, "#1b1b1b", "#1b1b1b"], ["#1b1b1b", "#ee8707", "plain", "#ee8707", "#ee8707", 0, "#1b1b1b", "#1b1b1b"]], "laliga", "novair", "wani"],
  "inter milan": ["Nerazzurri", [["#0068a8", "#1b1b1b", "stripes", "#1b1b1b", "#ffffff", 0, "#1b1b1b", "#1b1b1b"], ["#ffffff", "#0068a8", "sash", "#0068a8", "#0068a8", 0, "#ffffff", "#ffffff"], ["#e9e2c4", "#0068a8", "plain", "#0068a8", "#0068a8", 0, "#e9e2c4", "#e9e2c4"]], "milanucl", "halden", "wani"],
  "ss napoli": ["Azzurri", [["#12a0d7", "#12a0d7", "plain", "#ffffff", "#ffffff", 0, "#ffffff", "#12a0d7"], ["#ffffff", "#12a0d7", "plain", "#12a0d7", "#12a0d7", 0, "#ffffff", "#ffffff", "v"], ["#123a63", "#12a0d7", "plain", "#12a0d7", "#12a0d7", 0, "#123a63", "#123a63"]], "classic", "voltra", "wani"],
  "atalanta": ["La Dea", [["#1e71b8", "#1b1b1b", "stripes", "#1b1b1b", "#ffffff", 0, "#1b1b1b", "#1b1b1b"], ["#ffffff", "#1e71b8", "plain", "#1e71b8", "#1e71b8", 0, "#ffffff", "#ffffff"]], "classic", "kaiju", "wani"],
  "as roma": ["Giallorossi", [["#8e1f2f", "#8e1f2f", "plain", "#f0bc42", "#f0bc42", 0, "#ffffff", "#1b1b1b"], ["#ffffff", "#8e1f2f", "plain", "#f0bc42", "#8e1f2f", 0, "#ffffff", "#ffffff", "v"], ["#e66a1f", "#8e1f2f", "plain", "#8e1f2f", "#8e1f2f", 0, "#e66a1f", "#e66a1f"]], "classic", "aurelia", "wani"],
  "ac milan": ["Rossoneri", [["#fb090b", "#1b1b1b", "stripes", "#1b1b1b", "#ffffff", 0, "#ffffff", "#1b1b1b"], ["#ffffff", "#fb090b", "band", "#fb090b", "#fb090b", 0, "#ffffff", "#ffffff"], ["#1b1b1b", "#fb090b", "pinstripe", "#fb090b", "#fb090b", 0, "#1b1b1b", "#1b1b1b"]], "milan", "novair", "wani"],
  "juventus": ["Bianconeri", [["#ffffff", "#1b1b1b", "stripes", "#1b1b1b", "#1b1b1b", 0, "#ffffff", "#ffffff", "polo"], ["#f2d16b", "#1b1b1b", "plain", "#1b1b1b", "#1b1b1b", 0, "#1b1b1b", "#f2d16b"], ["#1b1b1b", "#c9a227", "plain", "#c9a227", "#c9a227", 0, "#1b1b1b", "#1b1b1b"]], "classic", "aurelia", "wani"],
  "fiorentina": ["La Viola", [["#592c82", "#592c82", "plain", "#ffffff", "#ffffff", 0, "#592c82", "#592c82"], ["#ffffff", "#592c82", "plain", "#592c82", "#592c82", 0, "#ffffff", "#ffffff"]], "classic", "orbitel", "wani"],
  "florentina": "fiorentina",
  "lecce": ["Giallorossi del Sud", [["#f7d417", "#d4021d", "stripes", "#1b1b1b", "#1b1b1b", 0, "#1b1b1b", "#d4021d"], ["#ffffff", "#d4021d", "plain", "#d4021d", "#d4021d", 0, "#ffffff", "#ffffff"]], "classic", "voltra", "wani"],
  "borussia dortmund": ["Schwarzgelben", [["#fde100", "#fde100", "plain", "#1b1b1b", "#1b1b1b", "#fde100", "#1b1b1b", "#fde100"], ["#1b1b1b", "#fde100", "plain", "#fde100", "#fde100", 0, "#1b1b1b", "#1b1b1b", "v"], ["#5f6b74", "#fde100", "plain", "#fde100", "#fde100", 0, "#5f6b74", "#5f6b74"]], "germany", "kaiju", "wani"],
  "bayern münchen": ["Die Roten", [["#dc052d", "#dc052d", "plain", "#ffffff", "#ffffff", 0, "#dc052d", "#dc052d", "polo"], ["#ffffff", "#0066b2", "band", "#0066b2", "#0066b2", 0, "#ffffff", "#ffffff"], ["#0b1f33", "#dc052d", "plain", "#dc052d", "#ffffff", 0, "#0b1f33", "#0b1f33"]], "germany", "orbitel", "wani"],
  "1. fc köln": ["Die Geißböcke", [["#ffffff", "#ed1c24", "band", "#ed1c24", "#ed1c24", 0, "#ffffff", "#ffffff"], ["#ed1c24", "#ffffff", "plain", "#ffffff", "#ffffff", 0, "#ed1c24", "#ed1c24"]], "germany", "halden", "wani"],
  "bayer leverkusen": ["Die Werkself", [["#1b1b1b", "#e32221", "sash", "#e32221", "#ffffff", 0, "#1b1b1b", "#1b1b1b"], ["#ffffff", "#e32221", "plain", "#e32221", "#e32221", 0, "#ffffff", "#ffffff"]], "germany", "voltra", "wani"],
  "1. fc union berlin": ["Die Eisernen", [["#eb1923", "#eb1923", "plain", "#ffffff", "#ffffff", 0, "#ffffff", "#eb1923"], ["#ffffff", "#eb1923", "plain", "#eb1923", "#eb1923", 0, "#eb1923", "#ffffff"]], "germany", "novair", "wani"],
  "mönchengladbach": ["Die Fohlen", [["#ffffff", "#1b1b1b", "chevron", "#00a650", "#1b1b1b", 0, "#ffffff", "#ffffff"], ["#1b1b1b", "#00a650", "plain", "#00a650", "#00a650", 0, "#1b1b1b", "#1b1b1b"]], "germany", "aurelia", "wani"],
  "wolfsburg": ["Die Wölfe", [["#65b32e", "#65b32e", "plain", "#ffffff", "#ffffff", 0, "#ffffff", "#65b32e"], ["#ffffff", "#65b32e", "plain", "#65b32e", "#65b32e", 0, "#ffffff", "#ffffff"]], "germany", "aurelia", "wani"],
  "rb leipzig": ["Die Roten Bullen", [["#ffffff", "#dd0741", "plain", "#dd0741", "#dd0741", 0, "#ffffff", "#ffffff"], ["#0c2043", "#dd0741", "plain", "#dd0741", "#dd0741", 0, "#0c2043", "#0c2043"]], "germany", "voltra", "wani"],
  "vfb stuttgart": ["Die Roten", [["#ffffff", "#e32219", "band", "#e32219", "#e32219", 0, "#ffffff", "#ffffff"], ["#e32219", "#ffffff", "plain", "#ffffff", "#ffffff", 0, "#e32219", "#e32219"]], "germany", "halden", "wani"],
  "psg": ["Hechter", [["#004170", "#da291c", "band", "#ffffff", "#ffffff", 0, "#004170", "#004170"], ["#ffffff", "#004170", "plain", "#da291c", "#004170", 0, "#ffffff", "#ffffff"], ["#1b1b1b", "#da291c", "plain", "#da291c", "#da291c", 0, "#1b1b1b", "#1b1b1b"]], "classic", "novair", "wani"],
  "lens": ["Sang et Or", [["#fff200", "#ec1c24", "halves", "#ec1c24", "#1b1b1b", 0, "#1b1b1b", "#ec1c24"], ["#1b1b1b", "#fff200", "plain", "#fff200", "#fff200", 0, "#1b1b1b", "#1b1b1b"]], "classic", "kaiju", "wani"],
  "nice": ["Les Aiglons", [["#c4122e", "#1b1b1b", "stripes", "#1b1b1b", "#ffffff", 0, "#1b1b1b", "#1b1b1b"], ["#ffffff", "#c4122e", "plain", "#c4122e", "#c4122e", 0, "#ffffff", "#ffffff"]], "classic", "aurelia", "wani"],
  "as monaco": ["Diagonale", [["#ffffff", "#e7192d", "sash", "#e7192d", "#e7192d", 0, "#ffffff", "#ffffff"], ["#1b1b1b", "#e7192d", "plain", "#e7192d", "#e7192d", 0, "#1b1b1b", "#1b1b1b"]], "monaco", "halden", "wani"],
  "marseille": ["Les Phocéens", [["#ffffff", "#2faee0", "band", "#2faee0", "#2faee0", 0, "#ffffff", "#ffffff", "v"], ["#2faee0", "#ffffff", "plain", "#ffffff", "#ffffff", 0, "#2faee0", "#2faee0"]], "classic", "orbitel", "wani"],
  "lille": ["Les Dogues", [["#e01e13", "#e01e13", "plain", "#20325f", "#ffffff", 0, "#20325f", "#e01e13"], ["#ffffff", "#20325f", "plain", "#e01e13", "#20325f", 0, "#ffffff", "#ffffff"]], "classic", "voltra", "wani"],
  "olympique": ["Les Gones", [["#ffffff", "#da0812", "chevron", "#14387f", "#14387f", 0, "#ffffff", "#ffffff"], ["#14387f", "#da0812", "plain", "#da0812", "#ffffff", 0, "#14387f", "#14387f"]], "classic", "novair", "wani"],
  "rennais": ["Rouge et Noir", [["#e13327", "#1b1b1b", "quarters", "#1b1b1b", "#ffffff", 0, "#1b1b1b", "#1b1b1b"], ["#ffffff", "#e13327", "plain", "#e13327", "#e13327", 0, "#ffffff", "#ffffff"]], "classic", "kaiju", "wani"],
  "galatasaray": ["Sarı-Kırmızı", [["#a90432", "#fdb912", "halves", "#fdb912", "#ffffff", 0, "#a90432", "#a90432"], ["#1b1b1b", "#fdb912", "plain", "#fdb912", "#fdb912", 0, "#1b1b1b", "#1b1b1b"], ["#fdb912", "#a90432", "plain", "#a90432", "#a90432", 0, "#fdb912", "#fdb912"]], "classic", "aurelia", "wani"],
  "istanbul başakşehir": ["Turuncu-Lacivert", [["#f26522", "#f26522", "plain", "#132b51", "#132b51", 0, "#132b51", "#f26522"], ["#132b51", "#f26522", "plain", "#f26522", "#f26522", 0, "#132b51", "#132b51"]], "classic", "orbitel", "wani"],
  "fenerbahçe": ["Sarı Kanaryalar", [["#ffed00", "#002d72", "stripes", "#002d72", "#002d72", 0, "#ffffff", "#ffed00"], ["#002d72", "#ffed00", "plain", "#ffed00", "#ffed00", 0, "#002d72", "#002d72"]], "classic", "halden", "wani"],
  "trabzonspor": ["Bordo-Mavi", [["#7a1e30", "#58b5e0", "halves", "#58b5e0", "#ffffff", 0, "#7a1e30", "#7a1e30"], ["#ffffff", "#7a1e30", "plain", "#7a1e30", "#7a1e30", 0, "#ffffff", "#ffffff"]], "classic", "voltra", "wani"],
  "konyaspor": ["Yeşil-Beyaz", [["#00843d", "#ffffff", "hoops", "#ffffff", "#ffffff", 0, "#ffffff", "#00843d"], ["#ffffff", "#00843d", "plain", "#00843d", "#00843d", 0, "#ffffff", "#ffffff"]], "classic", "kaiju", "wani"],
  "beşiktaş": ["Kara Kartallar", [["#ffffff", "#1b1b1b", "plain", "#1b1b1b", "#1b1b1b", 0, "#ffffff", "#ffffff"], ["#1b1b1b", "#ffffff", "plain", "#ffffff", "#ffffff", 0, "#1b1b1b", "#1b1b1b"], ["#1b1b1b", "#ffffff", "stripes", "#ffffff", "#e30a17", 0, "#1b1b1b", "#1b1b1b"]], "classic", "novair", "wani"],
  "adana demirspor": ["Mavi Şimşekler", [["#0b62ad", "#45b5e8", "stripes", "#ffffff", "#ffffff", 0, "#0b62ad", "#0b62ad"], ["#ffffff", "#0b62ad", "plain", "#0b62ad", "#0b62ad", 0, "#ffffff", "#ffffff"]], "classic", "voltra", "wani"],
  "antalyaspor": ["Kırmızı-Beyaz", [["#e30a17", "#ffffff", "stripes", "#ffffff", "#ffffff", 0, "#ffffff", "#e30a17"], ["#ffffff", "#e30a17", "plain", "#e30a17", "#e30a17", 0, "#ffffff", "#ffffff"]], "classic", "orbitel", "wani"],
  "ajax": ["De Godenzonen", [["#ffffff", "#d2122e", "band", "#d2122e", "#1b1b1b", 0, "#ffffff", "#ffffff"], ["#1b1b1b", "#d2122e", "plain", "#d2122e", "#d2122e", 0, "#1b1b1b", "#1b1b1b"]], "classic", "aurelia", "wani"],
  "ss lazio": ["Biancocelesti", [["#87d8f7", "#87d8f7", "plain", "#ffffff", "#ffffff", 0, "#ffffff", "#87d8f7"], ["#1b1b1b", "#87d8f7", "plain", "#87d8f7", "#87d8f7", 0, "#1b1b1b", "#1b1b1b"]], "classic", "novair", "wani"],
  "stoke city": ["The Potters", [["#ffffff", "#e03a3e", "stripes", "#e03a3e", "#e03a3e", 0, "#ffffff", "#ffffff"], ["#1b2a4a", "#e03a3e", "plain", "#e03a3e", "#ffffff", 0, "#1b2a4a", "#1b2a4a"]], "classic", "kaiju", "wani"],
  "como 1907": ["I Lariani", [["#0d3f8c", "#0d3f8c", "plain", "#ffffff", "#ffffff", 0, "#0d3f8c", "#0d3f8c"], ["#ffffff", "#0d3f8c", "plain", "#0d3f8c", "#0d3f8c", 0, "#ffffff", "#ffffff"]], "classic", "aurelia", "wani"],
  "deportivo coruna": ["Blanquiazul", [["#ffffff", "#0067b1", "stripes", "#0067b1", "#0067b1", 0, "#0067b1", "#0067b1"], ["#1b1b1b", "#0067b1", "plain", "#0067b1", "#ffffff", 0, "#1b1b1b", "#1b1b1b"]], "laliga", "halden", "wani"],
  // national teams
  "italy": ["Azzurri", [["#0a4ea2", "#0a4ea2", "plain", "#c9a227", "#ffffff", 0, "#ffffff", "#0a4ea2", "v"], ["#ffffff", "#0a4ea2", "plain", "#009246", "#0a4ea2", 0, "#ffffff", "#ffffff"]], "italy", "", "wani"],
  "germany": ["Die Mannschaft", [["#ffffff", "#1b1b1b", "band", "#1b1b1b", "#1b1b1b", 0, "#1b1b1b", "#ffffff"], ["#d43584", "#4b2a8a", "gradient", "#ffffff", "#ffffff", 0, "#4b2a8a", "#d43584", "v"]], "germany", "", "wani"],
  "england": ["Three Lions", [["#ffffff", "#ffffff", "plain", "#1a2a5c", "#1a2a5c", 0, "#1a2a5c", "#ffffff", "polo"], ["#c8102e", "#c8102e", "plain", "#1a2a5c", "#ffffff", 0, "#c8102e", "#c8102e"]], "england22", "", "wani"],
  "spain": ["La Roja", [["#c60b1e", "#c60b1e", "plain", "#ffc400", "#ffc400", 0, "#1a2a5c", "#1a2a5c"], ["#f7f3e8", "#c60b1e", "plain", "#c60b1e", "#c60b1e", 0, "#f7f3e8", "#f7f3e8", "v"]], "espana", "", "wani"],
  "brazil": ["Seleção", [["#ffdc02", "#ffdc02", "plain", "#009c3b", "#009c3b", 0, "#1b3fa0", "#ffffff"], ["#1b3fa0", "#1b3fa0", "plain", "#ffdc02", "#ffffff", 0, "#ffffff", "#1b3fa0", "v"]], "brasil", "", "wani"],
  "argentina": ["Albiceleste", [["#ffffff", "#75aadb", "stripes", "#1b1b1b", "#1b1b1b", 0, "#1b1b1b", "#ffffff"], ["#2a2a6e", "#75aadb", "plain", "#75aadb", "#ffffff", 0, "#2a2a6e", "#2a2a6e"]], "classic", "", "wani"],
  "france": ["Les Bleus", [["#1f2d56", "#1f2d56", "plain", "#c9a227", "#ffffff", 0, "#ffffff", "#ed2939", "polo"], ["#ffffff", "#1f2d56", "pinstripe", "#ed2939", "#1f2d56", 0, "#ffffff", "#ffffff"]], "classic", "", "wani"],
  "netherlands": ["Oranje", [["#f36c21", "#f36c21", "plain", "#1b1b1b", "#1b1b1b", 0, "#1b1b1b", "#f36c21", "v"], ["#1b3fa0", "#f36c21", "plain", "#f36c21", "#f36c21", 0, "#1b3fa0", "#1b3fa0"]], "classic", "", "wani"],
  "portugal": ["Seleção das Quinas", [["#c8102e", "#00663b", "plain", "#00663b", "#ffd700", "#00663b", "#00663b", "#c8102e", "polo"], ["#f4efe0", "#00663b", "plain", "#00663b", "#00663b", 0, "#f4efe0", "#f4efe0"]], "classic", "", "wani"],
  "japan": ["Samurai Blue", [["#1b2b6d", "#3a5fcd", "pinstripe", "#ffffff", "#ffffff", 0, "#1b2b6d", "#1b2b6d"], ["#ffffff", "#bc002d", "plain", "#bc002d", "#1b2b6d", 0, "#ffffff", "#ffffff"]], "classic", "", "wani"],
  "south korea": ["Taegeuk Warriors", [["#cd2e3a", "#cd2e3a", "plain", "#0047a0", "#ffffff", 0, "#1b1b1b", "#cd2e3a"], ["#1b1b1b", "#cd2e3a", "plain", "#cd2e3a", "#ffffff", 0, "#1b1b1b", "#1b1b1b", "v"]], "classic", "", "wani"],
  "croatia": ["Vatreni", [["#ffffff", "#ff0000", "checks", "#171796", "#171796", 0, "#ffffff", "#171796"], ["#171796", "#ff0000", "plain", "#ff0000", "#ffffff", 0, "#171796", "#171796"]], "croatia", "", "wani"],
  "belgium": ["Rode Duivels", [["#c8102e", "#c8102e", "plain", "#fdda24", "#fdda24", 0, "#c8102e", "#c8102e"], ["#f4efe0", "#c8102e", "plain", "#1b1b1b", "#c8102e", 0, "#f4efe0", "#f4efe0"]], "classic", "", "wani"],
  "mexico": ["El Tri", [["#006847", "#006847", "plain", "#ce1126", "#ffffff", 0, "#ffffff", "#ce1126"], ["#ffffff", "#006847", "plain", "#ce1126", "#006847", 0, "#ffffff", "#ffffff"]], "classic", "", "wani"],
  "usa": ["Stars and Stripes", [["#ffffff", "#ffffff", "plain", "#0a3161", "#0a3161", 0, "#0a3161", "#ffffff"], ["#0a3161", "#b31942", "stripes", "#ffffff", "#ffffff", 0, "#0a3161", "#0a3161"]], "classic", "", "wani"],
  "southampton": ["The Saints", [["#d71920", "#ffffff", "stripes", "#1b1b1b", "#1b1b1b", 0, "#1b1b1b", "#ffffff"], ["#ffd200", "#1b2a4a", "plain", "#1b2a4a", "#1b2a4a", 0, "#1b2a4a", "#ffd200"]], "classic", "voltra", "wani"],
  "everton": ["The Toffees", [["#003399", "#003399", "plain", "#ffffff", "#ffffff", 0, "#ffffff", "#ffffff"], ["#f4efe0", "#003399", "plain", "#003399", "#003399", 0, "#f4efe0", "#f4efe0", "v"]], "classic", "halden", "wani"],
  "wales": ["Y Dreigiau", [["#c8102e", "#c8102e", "plain", "#00ab39", "#ffffff", 0, "#c8102e", "#c8102e"], ["#f4efe0", "#00ab39", "plain", "#00ab39", "#00ab39", 0, "#f4efe0", "#f4efe0"]], "classic", "", "wani"],
  "norway": ["Løvene", [["#ba0c2f", "#ba0c2f", "plain", "#00205b", "#ffffff", 0, "#ffffff", "#00205b"], ["#ffffff", "#00205b", "plain", "#ba0c2f", "#00205b", 0, "#ffffff", "#ffffff"]], "classic", "", "wani"],
  "indonesia": ["Garuda", [["#ce1126", "#ce1126", "plain", "#ffffff", "#ffffff", 0, "#ffffff", "#ce1126"], ["#ffffff", "#ce1126", "plain", "#ce1126", "#ce1126", 0, "#ffffff", "#ffffff"]], "classic", "", "wani"],
  "czech republic": ["Národní tým", [["#d7141a", "#d7141a", "plain", "#11457e", "#ffffff", 0, "#ffffff", "#11457e"], ["#ffffff", "#11457e", "plain", "#d7141a", "#11457e", 0, "#11457e", "#ffffff"]], "classic", "", "wani"],
  "denmark": ["De Rød-Hvide", [["#c8102e", "#c8102e", "plain", "#ffffff", "#ffffff", 0, "#ffffff", "#c8102e", "polo"], ["#ffffff", "#c8102e", "plain", "#c8102e", "#c8102e", 0, "#c8102e", "#ffffff"]], "denmark", "", "wani"],
  "egypt": ["The Pharaohs", [["#ce1126", "#ce1126", "plain", "#c09300", "#ffffff", 0, "#ffffff", "#1b1b1b"], ["#ffffff", "#ce1126", "plain", "#c09300", "#ce1126", 0, "#1b1b1b", "#ffffff"]], "classic", "", "wani"],
  "jamaica": ["Reggae Boyz", [["#fed100", "#009b3a", "plain", "#009b3a", "#1b1b1b", 0, "#1b1b1b", "#fed100", "v"], ["#1b1b1b", "#009b3a", "plain", "#fed100", "#fed100", 0, "#1b1b1b", "#1b1b1b"]], "classic", "", "wani"],
  "uruguay": ["La Celeste", [["#7bafd4", "#7bafd4", "plain", "#1b1b1b", "#1b1b1b", 0, "#1b1b1b", "#1b1b1b", "polo"], ["#ffffff", "#7bafd4", "plain", "#7bafd4", "#1b1b1b", 0, "#ffffff", "#ffffff"]], "classic", "", "wani"],
  "haiti": ["Les Grenadiers", [["#00209f", "#d21034", "band", "#d21034", "#ffffff", 0, "#00209f", "#00209f"], ["#ffffff", "#00209f", "plain", "#d21034", "#00209f", 0, "#ffffff", "#ffffff"]], "classic", "", "wani"],
  "turkiye": ["Ay-Yıldızlılar", [["#e30a17", "#e30a17", "plain", "#ffffff", "#ffffff", 0, "#e30a17", "#e30a17"], ["#ffffff", "#e30a17", "plain", "#e30a17", "#e30a17", 0, "#ffffff", "#ffffff"]], "classic", "", "wani"],
  "switzerland": ["La Nati", [["#d52b1e", "#d52b1e", "plain", "#ffffff", "#ffffff", 0, "#d52b1e", "#d52b1e"], ["#ffffff", "#d52b1e", "plain", "#d52b1e", "#d52b1e", 0, "#ffffff", "#ffffff"]], "classic", "", "wani"],
  "ireland": ["The Boys in Green", [["#169b62", "#169b62", "plain", "#ff883e", "#ffffff", 0, "#ffffff", "#169b62", "polo"], ["#ffffff", "#169b62", "plain", "#169b62", "#169b62", 0, "#169b62", "#ffffff"]], "classic", "", "wani"],
  "poland": ["Biało-czerwoni", [["#ffffff", "#ffffff", "plain", "#dc143c", "#dc143c", 0, "#dc143c", "#ffffff"], ["#dc143c", "#dc143c", "plain", "#ffffff", "#ffffff", 0, "#dc143c", "#dc143c"]], "classic", "", "wani"],
  "canada": ["Les Rouges", [["#d80621", "#d80621", "plain", "#ffffff", "#ffffff", 0, "#d80621", "#d80621"], ["#ffffff", "#d80621", "plain", "#d80621", "#d80621", 0, "#ffffff", "#ffffff"]], "classic", "", "wani"],
  "china": ["Team Dragon", [["#de2910", "#de2910", "plain", "#ffde00", "#ffde00", 0, "#de2910", "#de2910"], ["#ffffff", "#de2910", "plain", "#de2910", "#de2910", 0, "#ffffff", "#ffffff"]], "classic", "", "wani"],
  "luxembourg": ["Red Lions", [["#ed2939", "#ed2939", "plain", "#00a1de", "#ffffff", 0, "#ed2939", "#ed2939"], ["#ffffff", "#00a1de", "plain", "#00a1de", "#00a1de", 0, "#ffffff", "#ffffff"]], "classic", "", "wani"],
  "sweden": ["Blågult", [["#fecc02", "#fecc02", "plain", "#006aa7", "#006aa7", 0, "#006aa7", "#fecc02"], ["#006aa7", "#fecc02", "plain", "#fecc02", "#fecc02", 0, "#006aa7", "#006aa7"]], "classic", "", "wani"],
  "greece": ["Galanolefki", [["#0d5eaf", "#0d5eaf", "plain", "#ffffff", "#ffffff", 0, "#0d5eaf", "#0d5eaf"], ["#ffffff", "#0d5eaf", "plain", "#0d5eaf", "#0d5eaf", 0, "#ffffff", "#ffffff"]], "classic", "", "wani"],
  "russia": ["Sbornaya", [["#c8102e", "#c8102e", "plain", "#ffffff", "#ffffff", 0, "#c8102e", "#c8102e"], ["#ffffff", "#0039a6", "plain", "#0039a6", "#0039a6", 0, "#ffffff", "#ffffff"]], "classic", "", "wani"],
  "morocco": ["Atlas Lions", [["#c1272d", "#c1272d", "plain", "#006233", "#ffffff", 0, "#006233", "#c1272d"], ["#ffffff", "#006233", "plain", "#c1272d", "#006233", 0, "#ffffff", "#ffffff"]], "classic", "", "wani"],
  "scotland": ["Tartan Army", [["#0b2265", "#0b2265", "plain", "#ffffff", "#ffffff", 0, "#ffffff", "#0b2265"], ["#ffffff", "#7d1e3c", "plain", "#7d1e3c", "#0b2265", 0, "#0b2265", "#ffffff"]], "classic", "", "wani"],
  "finland": ["Huuhkajat", [["#ffffff", "#002f6c", "plain", "#002f6c", "#002f6c", 0, "#002f6c", "#ffffff"], ["#002f6c", "#ffffff", "plain", "#ffffff", "#ffffff", 0, "#002f6c", "#002f6c"]], "classic", "", "wani"],
  "australia": ["Socceroos", [["#ffcd00", "#ffcd00", "plain", "#00843d", "#00843d", 0, "#00843d", "#ffcd00"], ["#00843d", "#ffcd00", "plain", "#ffcd00", "#ffcd00", 0, "#00843d", "#00843d"]], "classic", "", "wani"],
  "taiwan": ["Chinese Taipei", [["#1b3fa0", "#1b3fa0", "plain", "#ffffff", "#ffffff", 0, "#1b3fa0", "#1b3fa0"], ["#ffffff", "#c8102e", "plain", "#c8102e", "#1b3fa0", 0, "#ffffff", "#ffffff"]], "classic", "", "wani"],
  "colombia": ["Los Cafeteros", [["#fcd116", "#fcd116", "plain", "#003893", "#003893", 0, "#003893", "#ce1126"], ["#1b2a4a", "#fcd116", "plain", "#fcd116", "#fcd116", 0, "#1b2a4a", "#1b2a4a"]], "classic", "", "wani"],
  "somalia": ["Ocean Stars", [["#4189dd", "#4189dd", "plain", "#ffffff", "#ffffff", 0, "#4189dd", "#4189dd"], ["#ffffff", "#4189dd", "plain", "#4189dd", "#4189dd", 0, "#ffffff", "#ffffff"]], "classic", "", "wani"],
  "cameroon": ["Indomitable Lions", [["#007a5e", "#007a5e", "plain", "#fcd116", "#fcd116", 0, "#ce1126", "#fcd116"], ["#fcd116", "#007a5e", "plain", "#007a5e", "#007a5e", 0, "#007a5e", "#fcd116"]], "classic", "", "wani"],
  "israel": ["Blue and White", [["#ffffff", "#0038b8", "plain", "#0038b8", "#0038b8", 0, "#ffffff", "#ffffff"], ["#0038b8", "#ffffff", "plain", "#ffffff", "#ffffff", 0, "#0038b8", "#0038b8"]], "classic", "", "wani"],
};
let KIT_REAL_N = null;
function realKits(team) {
  KIT_REAL_N ||= Object.fromEntries(Object.entries(KIT_REAL).map(([k, v]) => [norm(k), typeof v === "string" ? norm(v) : v]));
  let r = KIT_REAL_N[norm(team)]; if (typeof r === "string") r = KIT_REAL_N[r]; if (!r) return null;
  const [label, ks, font, spon, maker] = r, o = {_label: label};
  ["home", "away", "third"].forEach((w, i) => { if (ks[i]) o[w] = KP(ks[i], font, spon, maker); });
  return o;
}

let KITN = 0;
function shirtSvg(k, o = {}) {
  k = k || {}; const id = "kt" + (KITN++), c1 = k.c1 || "#ddd", c2 = k.c2 || "#222", c3 = k.c3 || c2, sl = k.sleeves || c1, back = !!o.back, sz = o.size || 160;
  const body = "M32 10 L16 18 L2 42 L16 52 L24 42 L24 112 Q60 118 96 112 L96 42 L104 52 L118 42 L104 18 L88 10 Q60 26 32 10Z";
  const P = {plain: "", stripes: [0, 1, 2, 3, 4].map(i => `<rect x="${14 + i * 20}" y="0" width="10" height="130" fill="${c2}"/>`).join(""),
    thin: [...Array(12)].map((_, i) => `<rect x="${4 + i * 10}" y="0" width="4" height="130" fill="${c2}"/>`).join(""),
    pinstripe: [...Array(20)].map((_, i) => `<rect x="${3 + i * 6}" y="0" width="1.2" height="130" fill="${c2}" opacity=".8"/>`).join(""),
    hoops: [0, 1, 2, 3, 4].map(i => `<rect x="0" y="${22 + i * 20}" width="120" height="10" fill="${c2}"/>`).join(""),
    band: `<rect x="0" y="44" width="120" height="18" fill="${c2}"/>`, halves: `<rect x="60" y="0" width="60" height="130" fill="${c2}"/>`,
    quarters: `<rect x="60" y="0" width="60" height="60" fill="${c2}"/><rect x="0" y="60" width="60" height="70" fill="${c2}"/>`,
    sash: `<path d="M${back ? 120 : 0} 14 L${back ? 92 : 28} 14 L${back ? 0 : 120} 104 L${back ? 0 : 120} 130 L${back ? 28 : 92} 130Z" fill="${c2}"/>`.replace(/L(\d+) 130 L(\d+) 130Z/, (m) => m),
    chevron: `<path d="M0 26 L60 62 L120 26 L120 44 L60 80 L0 44Z" fill="${c2}"/>`,
    checks: [...Array(6)].flatMap((_, r) => [...Array(6)].map((_, c) => (r + c) % 2 ? `<rect x="${c * 20}" y="${10 + r * 20}" width="20" height="20" fill="${c2}"/>` : "")).join(""),
    gradient: `<rect width="120" height="130" fill="url(#${id}g)"/>`}[k.pattern || "plain"] || "";
  const collar = back ? `<path d="M40 10 Q60 18 80 10" stroke="${c3}" stroke-width="5" fill="none"/>` : k.collar === "v" ? `<path d="M40 11 L60 32 L80 11" stroke="${c3}" stroke-width="5" fill="none" stroke-linejoin="round"/>`
    : k.collar === "polo" ? `<path d="M40 10 L48 26 L60 18 L72 26 L80 10" fill="${c3}"/><path d="M60 18 L60 34" stroke="${c3}" stroke-width="2"/>` : `<path d="M38 10 Q60 30 82 10" stroke="${c3}" stroke-width="5" fill="none"/>`;
  const font = kitFont(k.font), name = String(o.name || "").toUpperCase().slice(0, 14), num = o.number != null && o.number !== "" ? String(o.number) : "";
  const txt = back ? `${name ? `<text x="60" y="40" text-anchor="middle" font-family="${esc(font)}" font-size="${name.length > 9 ? 9 : 11}" font-weight="${/Kit'|'Kit /.test(font) ? 400 : 700}" letter-spacing="1" fill="${k.num || c2}">${esc(name)}</text>` : ""}
      ${num ? `<text x="60" y="${name ? 92 : 86}" text-anchor="middle" font-family="${esc(font)}" font-size="${/Kit'|'Kit /.test(font) ? 50 : 46}" font-weight="${/Kit'|'Kit /.test(font) ? 400 : 800}" fill="${k.num || c2}" stroke="${kLum(k.num || c2) > .5 ? "rgba(0,0,0,.25)" : "rgba(255,255,255,.25)"}" stroke-width=".6">${esc(num)}</text>` : ""}`
    : `${k.spon && SPONSORS[k.spon] ? sponsorMark(k.spon, k.num || c2, 60, 62, 46, id) : k.sponsor ? `<text x="60" y="66" text-anchor="middle" font-family="'Big Shoulders Display',Impact,sans-serif" font-size="${k.sponsor.length > 12 ? 9 : 13}" font-weight="900" letter-spacing=".5" fill="${k.num || c2}">${esc(k.sponsor.toUpperCase())}</text>` : ""}
      ${k.maker && SPONSORS[k.maker] ? makerMark(k.maker, k.num || c2, 41, 35, 10, id + "mk") : ""}
      ${o.crest ? `<image href="${esc(o.crest)}" x="72" y="28" width="14" height="14"/>` : `<path d="M74 29 L84 29 L84 36 Q84 41 79 43 Q74 41 74 36Z" fill="${k.num || c2}" opacity=".9"/>`}${num && o.frontNum ? `<text x="41" y="40" text-anchor="middle" font-family="${esc(font)}" font-size="13" font-weight="${/Kit'|'Kit /.test(font) ? 400 : 800}" fill="${k.num || c2}">${esc(num)}</text>` : ""}`;
  return `<svg class="shirt" viewBox="0 0 120 124" width="${sz}" height="${sz * 124 / 120}" role="img" aria-label="${esc(o.label || "Shirt")}"><defs><clipPath id="${id}"><path d="${body}"/></clipPath><linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient>
    <linearGradient id="${id}s" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".18"/><stop offset=".25" stop-color="#fff" stop-opacity=".08"/><stop offset=".5" stop-color="#000" stop-opacity="0"/><stop offset=".8" stop-color="#fff" stop-opacity=".06"/><stop offset="1" stop-color="#000" stop-opacity=".2"/></linearGradient></defs>
    <g clip-path="url(#${id})"><rect width="120" height="130" fill="${c1}"/>${P}<path d="M2 42 L16 18 L32 10 L24 42 L24 52 L16 52Z" fill="${sl}"/><path d="M118 42 L104 18 L88 10 L96 42 L96 52 L104 52Z" fill="${sl}"/>
    <path d="M2 42 L16 52 L19 47 L6 38Z" fill="${c3}"/><path d="M118 42 L104 52 L101 47 L114 38Z" fill="${c3}"/>${txt}<rect width="120" height="130" fill="url(#${id}s)"/></g>
    ${collar}<path d="${body}" fill="none" stroke="rgba(0,0,0,.35)" stroke-width="1.2"/></svg>`;
}
// small round token for the pitch in the kit's colours
const kitDot = k => `background:${k.pattern === "stripes" || k.pattern === "thin" ? `repeating-linear-gradient(90deg,${k.c1} 0 4px,${k.c2} 4px 8px)` : k.pattern === "hoops" ? `repeating-linear-gradient(0deg,${k.c1} 0 4px,${k.c2} 4px 8px)` : k.pattern === "halves" ? `linear-gradient(90deg,${k.c1} 50%,${k.c2} 50%)` : k.c1};color:${k.num};border-color:${k.c3 || k.c2}`;
// the editor: three kits, each with colours, pattern, collar, font and sponsor, previewed front and back
function kitEditor(team, kits, sample) {
  const K = {home: kitsOf(team).home, away: kitsOf(team).away, third: (kits && kits.third) || null, ...(kits || {})};
  return `<div class="card kited" data-team="${esc(team)}"><h3>Shirts</h3><p class="hint" style="margin:0 0 10px">Design the kits ${esc(team)} wear in sims and on the site. In a match the away side switches kits by itself if the colours clash.</p>
    <input type="hidden" name="kits" value="${esc(JSON.stringify(kits || {}))}">
    ${(() => { const R = realKits(team); return R ? `<div class="kit-real"><div><b>Real-life shirts</b><small>${esc(R._label)}: ${esc(team)}'s real colours and patterns, redone with SSA sponsors and fonts</small></div><div class="kit-real-row">${["home", "away", "third"].filter(w => R[w]).map(w => shirtSvg(R[w], {size: 54})).join("")}</div><button type="button" class="btn sm" data-kreal>Use these</button></div>` : ""; })()}
    <div class="seg kit-tabs">${["home", "away", "third"].map((w, i) => `<button type="button" data-kw="${w}" class="${i ? "" : "on"}">${w[0].toUpperCase() + w.slice(1)}</button>`).join("")}</div>
    <div class="kit-body"><div class="kit-prev"></div><div class="kit-form"></div></div>
    <p class="hint">Preview name and number: <input class="kit-sn" value="${esc(sample.name || "")}" maxlength="14" style="width:140px"> <input class="kit-sno" type="number" min="1" max="99" value="${esc(sample.number || 10)}" style="width:70px"></p></div>`;
}
function bindKitEditor(form) {
  const box = form.querySelector(".kited"); if (!box) return;
  const hid = box.querySelector("input[name=kits]"), team = box.dataset.team, base = kitsOf(team);
  let K = {}; try { K = JSON.parse(hid.value || "{}"); } catch (e) {}
  const cur = {home: {...base.home, ...(K.home || {})}, away: {...base.away, ...(K.away || {})}, third: K.third ? {...base.away, ...K.third} : null};
  let w = "home";
  const save = () => { const o = {home: cur.home, away: cur.away}; if (cur.third) o.third = cur.third; hid.value = JSON.stringify(o); hid.dispatchEvent(new Event("change")); };
  const col = (k, l) => `<label class="kc"><input type="color" data-kk="${k}" value="${toHex(cur[w][k])}"><span>${l}</span></label>`;
  const draw = () => {
    const k = cur[w], nm = box.querySelector(".kit-sn").value, no = box.querySelector(".kit-sno").value;
    const crestU = (clubByName[norm(team)] || {}).logo || "";
    box.querySelector(".kit-prev").innerHTML = k ? `<figure>${shirtSvg(k, {size: 170, label: "Front", crest: crestU})}<figcaption>Front</figcaption></figure><figure>${shirtSvg(k, {back: true, name: nm, number: no, size: 170, label: "Back"})}<figcaption>Back</figcaption></figure>
      <figure class="kit-full"><span style="background:${k.shorts}"></span><span style="background:${k.socks}"></span><figcaption>Shorts and socks</figcaption></figure>` : `<p class="hint">No third kit yet.</p>`;
    box.querySelector(".kit-form").innerHTML = !k ? `<button type="button" class="btn" data-kadd>Add a third kit</button>` : `
      <div class="kit-cols">${col("c1", "Main")}${col("c2", "Pattern")}${col("c3", "Trim")}${col("sleeves", "Sleeves")}${col("num", "Name and number")}${col("shorts", "Shorts")}${col("socks", "Socks")}</div>
      <div class="kit-pats">${KIT_PATS.map(([p, l]) => `<button type="button" data-kp="${p}" class="${k.pattern === p ? "on" : ""}" title="${l}">${shirtSvg({...k, pattern: p, sponsor: "", spon: "", maker: ""}, {size: 46})}<small>${l}</small></button>`).join("")}</div>
      <p class="kit-lab">Name and number font</p><div class="kit-fonts">${KIT_FONTS.map(([v, l, f]) => `<button type="button" data-kf="${v}" class="${k.font === v ? "on" : ""}"><span style="font-family:${esc(f)}">10</span><small>${l}</small></button>`).join("")}</div>
      <div class="fgrid"><label class="fld">Collar<select data-ks="collar">${[["crew", "Round"], ["v", "V-neck"], ["polo", "Polo"]].map(([v, l]) => `<option value="${v}"${k.collar === v ? " selected" : ""}>${l}</option>`).join("")}</select></label>

        <label class="fld">Sponsor text<input data-ks="sponsor" maxlength="24" value="${esc(k.sponsor || "")}" placeholder="Only if no sponsor logo"></label></div>
      <p class="kit-lab">Kit maker <small class="mute">(small logo, top left of the chest)</small></p><div class="kit-spons mk"><button type="button" data-kmk="" class="${k.maker ? "" : "on"}"><span class="ksp-none">None</span><small>No logo</small></button>${Object.entries(SPONSORS).map(([key, S]) => `<button type="button" data-kmk="${key}" class="${k.maker === key ? "on" : ""}"><svg viewBox="0 0 30 22" width="40" height="29">${makerMark(key, "currentColor", 15, 11, 18, "mk" + key)}</svg><small>${esc(S.name)}</small></button>`).join("")}</div>
      <p class="kit-lab">Chest sponsor</p><div class="kit-spons"><button type="button" data-ksp="" class="${k.spon ? "" : "on"}"><span class="ksp-none">None</span><small>Text or nothing</small></button>${Object.entries(SPONSORS).map(([key, S]) => `<button type="button" data-ksp="${key}" class="${k.spon === key ? "on" : ""}"><svg viewBox="0 0 100 22" width="104" height="23">${sponsorMark(key, "currentColor", 50, 11, 94, "sp" + key)}</svg><small>${esc(S.name)}</small></button>`).join("")}</div>
      ${w === "third" ? `<button type="button" class="ghost sm" data-kdel>Remove the third kit</button>` : ""}<button type="button" class="ghost sm" data-kreset>Reset this kit</button>`;
    box.querySelectorAll("[data-kk]").forEach(i => i.oninput = () => { cur[w][i.dataset.kk] = i.value; save(); drawPrev(); });
    box.querySelectorAll("[data-kp]").forEach(b => b.onclick = () => { cur[w].pattern = b.dataset.kp; save(); draw(); });
    box.querySelectorAll("[data-kmk]").forEach(b => b.onclick = () => { cur[w].maker = b.dataset.kmk; box.querySelectorAll("[data-kmk]").forEach(x => x.classList.toggle("on", x === b)); save(); drawPrev(); });
    box.querySelectorAll("[data-ksp]").forEach(b => b.onclick = () => { cur[w].spon = b.dataset.ksp; box.querySelectorAll("[data-ksp]").forEach(x => x.classList.toggle("on", x === b)); save(); drawPrev(); });
    box.querySelectorAll("[data-kf]").forEach(b => b.onclick = () => { cur[w].font = b.dataset.kf; box.querySelectorAll("[data-kf]").forEach(x => x.classList.toggle("on", x === b)); save(); drawPrev(); });
    box.querySelectorAll("[data-ks]").forEach(i => i.oninput = i.onchange = () => { cur[w][i.dataset.ks] = i.value; save(); drawPrev(); });
    const add = box.querySelector("[data-kadd]"); if (add) add.onclick = () => { cur.third = {...base.away, c1: "#1b1b1b", sleeves: "#1b1b1b", c2: base.home.c1, c3: base.home.c1, num: base.home.c1, shorts: "#1b1b1b", socks: "#1b1b1b"}; save(); draw(); };
    const del = box.querySelector("[data-kdel]"); if (del) del.onclick = () => { cur.third = null; save(); draw(); };
    const rs = box.querySelector("[data-kreset]"); if (rs) rs.onclick = () => { cur[w] = {...(w === "home" ? base.home : base.away)}; save(); draw(); };
  };
  const drawPrev = () => { const k = cur[w]; if (!k) return; const f = box.querySelectorAll(".kit-prev svg"); const nm = box.querySelector(".kit-sn").value, no = box.querySelector(".kit-sno").value;
    if (f[0]) f[0].outerHTML = shirtSvg(k, {size: 170, crest: (clubByName[norm(team)] || {}).logo || ""}); const f2 = box.querySelectorAll(".kit-prev svg")[1]; if (f2) f2.outerHTML = shirtSvg(k, {back: true, name: nm, number: no, size: 170});
    const ss = box.querySelectorAll(".kit-full span"); if (ss[0]) { ss[0].style.background = k.shorts; ss[1].style.background = k.socks; } };
  const kr = box.querySelector("[data-kreal]"); if (kr) kr.onclick = () => { const R = realKits(team); cur.home = {...R.home}; cur.away = {...R.away}; cur.third = R.third ? {...R.third} : null; save(); draw(); kr.textContent = "Applied. Save to keep them"; };
  box.querySelectorAll("[data-kw]").forEach(b => b.onclick = () => { w = b.dataset.kw; box.querySelectorAll("[data-kw]").forEach(x => x.classList.toggle("on", x === b)); draw(); });
  box.querySelector(".kit-sn").oninput = box.querySelector(".kit-sno").oninput = drawPrev;
  draw();
}
// kits shown on club and national team pages
function kitShowcase(team, sample) {
  const K = kitsOf(team), crestUrl = (clubByName[norm(team)] || {}).logo || "";
  return `<div class="card kitshow"><h3>Shirts</h3><div class="kitshow-row">${["home", "away", "third"].filter(w => K[w]).map(w => `<figure>${shirtSvg(K[w], {size: 130, crest: crestUrl, label: w + " kit"})}<figcaption>${w[0].toUpperCase() + w.slice(1)}</figcaption></figure>`).join("")}
    ${sample ? `<figure>${shirtSvg(K.home, {back: true, name: sample.name, number: sample.number, size: 130})}<figcaption>${esc(sample.name)}</figcaption></figure>` : ""}</div></div>`;
}

function teamRunCard(o) {
  const ord = n => n + (["th", "st", "nd", "rd"][(n % 100 - 20) % 10] || ["th", "st", "nd", "rd"][n % 100] || "th");
  const hx = toHex(o.color), L = kLum(hx);
  return `<article class="tr" style="--tc:${o.color};--ti:${L > .55 ? "#111" : "#fff"};--tb:${L < .08 ? "rgba(255,255,255,.28)" : "transparent"}"><span class="tr-kit" aria-hidden="true">${shirtSvg(o.kit, {size: 120})}</span>
    <header class="tr-h"><span class="tr-crest">${o.crest}</span><div><b>${esc(o.name)}</b><small>${esc(o.sub)}${o.pos ? ` · <em>${ord(o.pos)}</em>` : ""}</small></div></header>
    <div class="tr-stats">${o.stats.map(([v, l]) => `<span><b>${v}</b><small>${l}</small></span>`).join("")}</div>
    <footer class="tr-f"><a class="tr-go" href="${o.main[0]}">${o.main[1]}<i>→</i></a><a class="tr-page" href="${o.page[0]}">${o.page[1]}</a><span class="tr-un">${o.unclaim}</span></footer></article>`;
}
/* ---------------- Manager view: an FM-style assistant for a club ---------------- */
const MV = {pool: "all", pos: "", run: null, stars: false, n: 25};
// how gettable a player is: free agents and the transfer-listed are easy, a club's stars almost never move
let MV_ROLES = null;
function mvRoles() {
  if (MV_ROLES && MV_ROLES.built === D.built) return MV_ROLES.m;
  const m = {};
  D.clubs.filter(c => ACTIVE(c)).forEach(c => { const sq = D.players.filter(q => norm(q.club) === norm(c.name) && !q.retired); const [xi] = currentXi(c, sq), sc = xiScore(xi);
    const starters = xi.filter(x => x[1]).map(x => x[1][0]), top = starters.slice().sort((a, b) => b.ovr - a.ovr);
    sq.forEach(q => m[q.id] = {club: c, sc, starts: starters.includes(q), rank: top.indexOf(q), n: sq.length}); });
  MV_ROLES = {built: D.built, m}; return m;
}
function mvAvail(p, c, myScore) {
  if (p.club === "Free Agent") return [1, "Free agent", "fa"];
  if (p.for_sale || p.price) return [.95, "Transfer listed", "sale"];
  const r = mvRoles()[p.id]; if (!r) return [.6, "", ""];
  const bigger = r.sc - myScore;                               // how much stronger his current side is than yours
  if (!r.starts) return [bigger > 2 ? .7 : .85, `Bench at ${r.club.name}, wants minutes`, "bench"];
  if (r.rank >= 0 && r.rank < 3 && (r.n >= 8)) return [bigger > -1 ? .05 : .25, `Star at ${r.club.name}, not for sale`, "star"];
  if (bigger > 1.5) return [.3, `Starter at a stronger club`, "hard"];
  return [(p.age || 25) >= 30 ? .6 : .45, `Starter at ${r.club.name}`, "hard"];
}
const POS_LINE = p => p === "GK" ? "GK" : ["CB", "LB", "RB", "LWB", "RWB"].includes(p) ? "DEF" : ["CDM", "CM", "CAM", "LM", "RM"].includes(p) ? "MID" : "ATT";
V.manage = (cid) => {
  const u = me(), mine = myClubs(), c = cid ? D.clubs.find(x => x.id === decodeURIComponent(cid)) : mine[0];
  if (!c) return mine.length ? "" : `<h1 class="page">Manager view</h1><div class="empty">Run a club to use the manager view. Claim one from its club page.</div>`;
  const sq = D.players.filter(p => norm(p.club) === norm(c.name) && !p.retired), real = sq.filter(p => !p.npc), [xi, form, src] = currentXi(c, sq);
  const score = xiScore(xi), R = D.tables[c.league] || [], li = R.findIndex(r => norm(r.team) === norm(c.name)), row = R[li], ord = k => k + 1 + (["st", "nd", "rd"][k] || "th");
  const rivals = D.clubs.filter(x => ACTIVE(x) && x.league === c.league).map(x => [x, xiScore(currentXi(x, D.players.filter(q => norm(q.club) === norm(x.name) && !q.retired))[0])]).sort((a, b) => b[1] - a[1]);
  const sr = rivals.findIndex(([x]) => x.id === c.id), mg = managersAll().find(m => m.club && norm(m.club) === norm(c.name));
  // depth: how many real players per line against what a season needs
  const need = {GK: 2, DEF: 7, MID: 7, ATT: 5}, have = {GK: 0, DEF: 0, MID: 0, ATT: 0}; real.forEach(p => have[POS_LINE(p.pos)]++);
  const weak = xi.map(([pos, s_], i) => ({pos, i, p: s_ ? s_[0] : null, r: s_ ? s_[1] : NPC_OVR})).sort((a, b) => a.r - b.r);
  const holes = weak.filter(w => !w.p || w.p.npc), soft = weak.filter(w => w.p && !w.p.npc && w.r < score - 4).slice(0, 3);
  const ages = real.filter(p => p.age), avgAge = ages.length ? ages.reduce((a, p) => a + p.age, 0) / ages.length : 0, old = ages.filter(p => p.age >= 32), kids = ages.filter(p => p.age <= 21 && (p.pot || 0) >= 80);
  const inXi = new Set(xi.filter(x => x[1]).map(x => x[1][0].id));
  const surplus = real.filter(p => !inXi.has(p.id)).map(p => ({p, depth: real.filter(q => q.pos === p.pos && q.ovr >= p.ovr).length})).filter(x => x.depth >= 3).slice(0, 5);
  const hot = real.filter(p => (p.form || []).length >= 2).map(p => ({p, a: p.form.slice(-5).reduce((t, f) => t + (f.r || 0), 0) / p.form.slice(-5).length})).sort((a, b) => b.a - a.a);
  const out = real.filter(p => p.hp && (p.hp.inj || (p.hp.s && p.hp.s !== "fit")));
  const tips = [];
  if (holes.length) tips.push(["dn", `${holes.length} spot${holes.length > 1 ? "s" : ""} in your XI ${holes.length > 1 ? "are" : "is"} filled by placeholders or nobody: ${[...new Set(holes.map(h => h.pos))].join(", ")}. That's where a signing changes the most.`]);
  for (const [ln, n] of Object.entries(need)) if (have[ln] < n) tips.push(["warm", `Thin at ${{GK: "goalkeeper", DEF: "the back", MID: "midfield", ATT: "the top end"}[ln]}: ${have[ln]} real player${have[ln] === 1 ? "" : "s"}, a season needs about ${n}.`]);
  if (soft.length) tips.push(["warm", `Weak links in the XI: ${soft.map(w => `${pLink(w.p.name)} at ${w.pos} (${w.r})`).join(", ")}.`]);
  if (sr >= 0) tips.push([sr <= 1 ? "up" : "cool", `On paper your XI (${score.toFixed(1)}) is the ${ord(sr)}-best of ${rivals.length} SSA sides in the ${esc(c.league)}${row ? `, and you're ${ord(li)} in the table` : ""}${row && li - sr >= 2 ? ". You should be higher" : row && sr - li >= 2 ? ". You're punching above your weight" : ""}.`]);
  if (old.length >= 3) tips.push(["warm", `An ageing squad: ${old.length} players are 32 or older (${old.slice(0, 3).map(p => esc(p.name)).join(", ")}). Plan for their replacements.`]);
  if (kids.length) tips.push(["up", `Bright futures: ${kids.slice(0, 3).map(p => `${pLink(p.name)} (${p.age}, potential ${p.pot})`).join(", ")}. Give them minutes.`]);
  if (out.length) tips.push(["dn", `Injured: ${out.map(p => pLink(p.name)).join(", ")}.`]);
  if (hot[0] && hot[0].a >= 7.3) tips.push(["up", `In form: ${pLink(hot[0].p.name)} has averaged ${hot[0].a.toFixed(1)} lately.`]);
  if (surplus.length) tips.push(["cool", `Surplus to requirements: ${surplus.map(x => pLink(x.p.name)).join(", ")} ${surplus.length > 1 ? "are" : "is"} behind at least two others in ${surplus.length > 1 ? "their" : "his"} position. Loan or sale candidates.`]);
  if (!tips.length) tips.push(["up", "A well-balanced squad. No obvious problems."]);
  return `<section class="mv-head" style="--tc:${clubColor(c.name)}">${crest(c.name)}<div><small>Manager view${mine.length > 1 ? ` · <select id="mv-club" aria-label="Club">${mine.map(x => `<option value="${esc(x.id)}"${x.id === c.id ? " selected" : ""}>${esc(x.name)}</option>`).join("")}</select>` : ""}</small><h1>${esc(c.name)}</h1>
      <div class="lgm-chips"><span><b>${row ? ord(li) : "–"}</b> in the ${esc(c.league || "–")}</span><span><b>${score.toFixed(1)}</b> XI rating</span><span><b>${esc(form || "–")}</b></span><span><b>${money(c.budget)}</b> to spend</span><span><b>${real.length}</b> players</span>${mg ? `<span>🧑‍💼 <b>${esc(mg.name)}</b>${mg.ovr ? ` ${mg.ovr}` : ""}</span>` : ""}</div></div>
      <div class="mv-acts"><a class="btn" href="#/edit/club/${encodeURIComponent(c.id)}">Lineup and tactics</a><a class="btn ghostbtn" href="#/transfers">Transfer market</a><a class="btn ghostbtn" href="#/club/${encodeURIComponent(c.id)}">Club page</a></div></section>
    <div class="mv-grid">
      <div class="card mv-ass"><h3>🗒️ Assistant's report</h3>${tips.map(([k, t]) => `<p class="mv-tip ${k}">${t}</p>`).join("")}</div>
      <div class="card"><h3>Squad depth</h3><div class="mv-depth">${Object.entries(need).map(([ln, n]) => `<div><span>${ln}</span><div class="mv-bar"><i style="width:${Math.min(100, have[ln] / n * 100)}%" class="${have[ln] >= n ? "ok" : have[ln] >= n - 2 ? "mid" : "low"}"></i></div><b>${have[ln]}/${n}</b></div>`).join("")}</div>
        <div class="mv-age"><span><b>${avgAge ? avgAge.toFixed(1) : "–"}</b><small>average age</small></span><span><b>${kids.length}</b><small>prospects</small></span><span><b>${old.length}</b><small>32 or older</small></span><span><b>${out.length}</b><small>injured</small></span></div>
        <h4 class="mv-sub">Your XI, weakest first</h4><div class="mv-xi">${weak.map(w => `<div class="${!w.p || w.p.npc ? "hole" : w.r < score - 4 ? "soft" : ""}"><span>${w.pos}</span><b>${w.p ? (w.p.npc ? "Placeholder" : pLink(w.p.name)) : "Empty"}</b><em>${w.r}</em></div>`).join("")}</div></div></div>
    <div class="card mv-fit"><h3>🔎 Fit check</h3><p class="hint" style="margin:0 0 10px">Would a player improve ${esc(c.name)}? Search anyone, or let the assistant scout the best signings below.</p>
      <div class="mv-fitq"><input id="mv-q" placeholder="Type a player's name…" list="mv-pl" autocomplete="off"><datalist id="mv-pl">${D.players.filter(p => !p.retired && !p.npc && norm(p.club) !== norm(c.name)).map(p => `<option value="${esc(p.name)}">`).join("")}</datalist><div id="mv-fitout"></div></div></div>
    <div class="card"><h3>🎯 Recommended signings</h3><div class="mv-ctl"><div class="chips">${[["all", "Anyone"], ["fa", "Free agents"], ["sale", "For sale"], ["afford", "Can afford"]].map(([k, l]) => `<a href="#" data-mvp="${k}" class="${MV.pool === k ? "on" : ""}">${l}</a>`).join("")}</div>
      <select id="mv-pos" aria-label="Position"><option value="">Any position</option>${["GK", "CB", "LB", "RB", "CDM", "CM", "CAM", "LW", "RW", "ST"].map(p => `<option${MV.pos === p ? " selected" : ""}>${p}</option>`).join("")}</select></div>
      <label class="mv-stars"><input type="checkbox" id="mv-stars"${MV.stars ? " checked" : ""}> Include stars their clubs would never sell</label>
      <div id="mv-recs"><p class="hint">Scouting…</p></div></div>
    ${surplus.length ? `<div class="card"><h3>📤 Could leave</h3><div class="mv-out">${surplus.map(x => `<a href="#/player/${encodeURIComponent(x.p.id)}">${mvFace(x.p)}<span><b>${esc(x.p.name)}</b><small>${x.p.ovr} ${esc(x.p.pos)} · ${x.depth - 1} ahead of him</small></span></a>`).join("")}</div></div>` : ""}`;
};
const mvFace = p => `<span class="mv-face"${p.img ? ` style="background-image:url('${esc(p.img)}')"` : ""}>${p.img ? "" : esc((p.name || "?").split(/\s+/).map(w => w[0]).join("").slice(0, 2))}<em>${p.ovr}</em></span>`;
function mvFit(c, p, sq, before, shape, sb) {
  const after = pickXi([...sq, p], shape), sa = xiScore(after), si = after.findIndex(([, s_]) => s_ && s_[0] === p);
  return {p, sa, gain: sa - sb, pos: si >= 0 ? after[si][0] : null, r: si >= 0 ? after[si][1][1] : null, rep: si >= 0 ? before[si][1] : null};
}
function bindManage(cid) {
  const sel = $("#mv-club"); if (sel) sel.onchange = () => location.hash = "#/manage/" + encodeURIComponent(sel.value);
  const c = cid ? D.clubs.find(x => x.id === decodeURIComponent(cid)) : myClubs()[0]; if (!c) return;
  const sq = D.players.filter(p => norm(p.club) === norm(c.name) && !p.retired), [before] = currentXi(c, sq), shape = before.map(x => x[0]), sb = xiScore(before);
  const row = x => `<a class="mv-rec" href="#/fit/${encodeURIComponent(x.p.id)}/${encodeURIComponent(c.id)}">${mvFace(x.p)}<span class="mv-rt"><b>${esc(x.p.name)}</b><small>${x.p.ovr} ${esc(x.p.pos)} · ${esc(x.p.club)}${x.p.age ? ` · ${x.p.age}` : ""}</small></span>
    <span class="mv-rp">${x.pos ? `starts at <b>${x.pos}</b> (${x.r})${x.rep ? ` over ${x.rep[0].npc ? "a placeholder" : esc(x.rep[0].name)}` : " in an empty spot"}` : "wouldn't start"}</span><span class="mv-rg ${x.gain > 0 ? "up" : ""}">${x.gain > 0 ? "+" : ""}${x.gain.toFixed(2)}<small>XI</small></span>
    <span class="mv-rm">${x.p.club === "Free Agent" ? "Free" : money(x.p.price || x.p.value)}${x.av ? `<small class="mv-av ${x.av[2]}">${esc(x.av[1])}</small>` : ""}</span></a>`;
  const q = $("#mv-q"); if (q) q.oninput = () => { const p = D.players.find(x => norm(x.name) === norm(q.value)); const o = $("#mv-fitout"); if (!p) { o.innerHTML = ""; return; }
    const x = mvFit(c, p, sq.filter(z => z.id !== p.id), before, shape, sb); x.av = mvAvail(p, c, sb); o.innerHTML = `<div class="mv-recs1">${row(x)}</div><p class="hint">${x.pos ? `He'd walk into the XI at ${x.pos}, lifting it from ${sb.toFixed(2)} to ${x.sa.toFixed(2)}.` : `He wouldn't get into the current XI (${sb.toFixed(2)}).`} <a href="#/fit/${encodeURIComponent(p.id)}/${encodeURIComponent(c.id)}">Full fit report</a></p>`; };
  const run = MV.run = Symbol(), box = $("#mv-recs");
  const pool = D.players.filter(p => !p.retired && !p.npc && norm(p.club) !== norm(c.name) && (!MV.pos || p.pos === MV.pos || (p.alt || []).includes(MV.pos)) &&
    (MV.pool === "fa" ? p.club === "Free Agent" : MV.pool === "sale" ? (p.for_sale || p.price) : MV.pool === "afford" ? (p.club === "Free Agent" || (p.price || p.value || 0) <= (c.budget || 0)) : true));
  const res = []; let i = 0;
  const step = () => { if (MV.run !== run || !document.body.contains(box)) return;
    for (const end = Math.min(pool.length, i + 40); i < end; i++) { const x = mvFit(c, pool[i], sq, before, shape, sb); x.av = mvAvail(pool[i], c, sb);
      const cost = pool[i].club === "Free Agent" ? 0 : (pool[i].price || pool[i].value || 0), pricey = cost > (c.budget || 0) ? .4 : 1;
      x.score = x.gain * x.av[0] * pricey + (x.av[2] === "fa" ? .05 : 0); res.push(x); }
    const ok = res.filter(x => x.pos && x.gain > 0 && (MV.stars || x.av[2] !== "star")).sort((a, b) => b.score - a.score || b.gain - a.gain), top = ok.slice(0, MV.n);
    box.innerHTML = (top.length ? top.map(row).join("") : `<p class="hint">Nobody in this pool would get into your XI.</p>`) + (ok.length > MV.n && i >= pool.length ? `<button type="button" class="btn ghostbtn" id="mv-more">Show ${Math.min(25, ok.length - MV.n)} more</button>` : "") +
      (i < pool.length ? `<p class="hint">Scouting ${i} of ${pool.length}…</p>` : `<p class="hint">Scouted ${pool.length} players, ${ok.length} would start for you. Ranked by how much they'd lift your XI and how realistic the move is: free agents and transfer-listed players first, a club's stars only if you tick the box.</p>`);
    const more = $("#mv-more"); if (more) more.onclick = () => { MV.n += 25; bindManage(cid); };
    if (i < pool.length) setTimeout(step, 0); };
  step();
  document.querySelectorAll("[data-mvp]").forEach(a => a.onclick = e => { e.preventDefault(); MV.pool = a.dataset.mvp; document.querySelectorAll("[data-mvp]").forEach(x => x.classList.toggle("on", x === a)); bindManage(cid); });
  const ps = $("#mv-pos"); if (ps) ps.onchange = () => { MV.pos = ps.value; MV.n = 25; bindManage(cid); };
  const sx = $("#mv-stars"); if (sx) sx.onchange = () => { MV.stars = sx.checked; bindManage(cid); };
}

/* ---------------- Add a club (staff) ---------------- */
V.addclub = (pre) => {
  const u = me();
  if (!D.api) return `<div class="empty">Editing isn't switched on yet.</div>`;
  if (!u) return `<h1 class="page">Log in first</h1><a class="btn big" href="${esc(D.api)}/login">Log in with Discord</a>`;
  if (!can(u, "add_clubs")) return `<div class="empty">Only SSA staff can add clubs.</div>`;
  const users = Object.entries(D.users || {}).sort((a, b) => a[1].name.localeCompare(b[1].name));
  const shells = D.clubs.filter(c => c.shell), P0 = pre ? D.clubs.find(c => c.id === decodeURIComponent(pre) && c.shell) : null;
  return `<h1 class="page">Add a club</h1><p class="sub">The club joins SSA right away. It starts its league on 0 points until it plays.</p>
  ${shells.length ? `<div class="card ac-shells"><h3>Real clubs waiting to join</h3><p class="hint" style="margin:0 0 10px">Every league is filled to its real size with the actual clubs. Click one to fill in the form, then add its manager and who runs it.</p>
    ${LEAGUES.filter(l => shells.some(c => c.league === l)).map(l => `<div class="ac-sl"><b>${lgFlag(l)} ${esc(l)}</b><div>${shells.filter(c => c.league === l).map(c => `<button type="button" class="ac-sh${P0 && P0.id === c.id ? " on" : ""}" data-shell="${esc(c.id)}">${crest(c.name)}<span>${esc(c.name)}</span></button>`).join("")}</div></div>`).join("")}</div>` : ""}
  <form id="addclub" class="edit" style="gap:16px">
    <div class="card"><h3>The basics</h3><div class="ac-grid">
      <label class="fld">Club name<input name="name" required maxlength="50" placeholder="e.g. Brighton & Hove Albion"></label>
      <label class="fld">League<select name="league">${LEAGUES.map(l => `<option>${esc(l)}</option>`).join("")}<option value="">No league yet</option><option value="__new">+ New league…</option></select></label>
      <label class="fld ac-newl" hidden>New league's name<input name="new_league" maxlength="40" placeholder="e.g. Eredivisie"></label>
      <label class="fld">Transfer budget (€)<input name="budget" type="number" min="0" step="1000000" value="50000000"></label>
      <label class="fld">Club colour<input name="color" type="color" value="#2f5bea"></label>
      <label class="fld">Run by<select name="owner"><option value="">Nobody yet (claimable)</option>${users.map(([id, x]) => `<option value="${esc(id)}">${esc(x.name)}</option>`).join("")}</select></label>
    </div><label class="fld">About the club<textarea name="about" rows="3" maxlength="600" placeholder="Optional"></textarea></label></div>
    ${mgrPick("", "the new club")}
    <div class="card"><h3>Logo</h3>
      <label class="ac-opt"><input type="radio" name="logo" value="auto" checked> <span><b>Find it for me</b><small>Kairo looks up the crest on Wikipedia within a few minutes.</small></span></label>
      <label class="fld ac-wiki" style="max-width:480px">Wikipedia page (optional)<input name="wiki" maxlength="80" placeholder="e.g. Brighton & Hove Albion F.C."><small>Only needed if the club's page isn't called "Name F.C.".</small></label>
      <label class="ac-opt"><input type="radio" name="logo" value="up"> <span><b>Upload my own</b><small>A transparent PNG looks best.</small></span></label>
      <div class="ac-up" hidden><span class="crest ac-prev" style="background:#2f5bea">?</span><input type="file" accept="image/png,image/jpeg,image/webp"></div>
      <label class="ac-opt"><input type="radio" name="logo" value="none"> <span><b>No logo for now</b><small>It shows the club's initials until someone adds one.</small></span></label></div>
    <p><button class="btn big" type="submit">Add club</button> <span class="status hint"></span></p></form>`;
};
function bindAddClub() {
  const f = $("#addclub"); if (!f) return; bindMgrPick(f);
  const pick = id => { const c = D.clubs.find(x => x.id === id); if (!c) return; f.elements["name"].value = c.name; f.league.value = LEAGUES.includes(c.league) ? c.league : "__new"; f.league.onchange && f.league.onchange();
    if (!LEAGUES.includes(c.league)) f.new_league.value = c.league; if (c.color) f.color.value = toHex(c.color); f.logo.value = c.logo ? "none" : "auto"; f.querySelectorAll("input[name=logo]").forEach(r => r.onchange && r.onchange());
    document.querySelectorAll(".ac-sh").forEach(b => b.classList.toggle("on", b.dataset.shell === id)); f.dataset.shell = id; f.scrollIntoView({behavior: "smooth", block: "start"}); };
  document.querySelectorAll("[data-shell]").forEach(b => b.onclick = () => pick(b.dataset.shell));
  const lg = f.league, nl = f.querySelector(".ac-newl"), up = f.querySelector(".ac-up"), wk = f.querySelector(".ac-wiki"), st = f.querySelector(".status");
  lg.onchange = () => nl.hidden = lg.value !== "__new";
  f.querySelectorAll("input[name=logo]").forEach(r => r.onchange = () => { up.hidden = f.logo.value !== "up"; wk.hidden = f.logo.value !== "auto"; });
  f.querySelector("input[type=file]").onchange = async e => { const x = e.target.files[0]; if (!x) return;
    try { f._img = await shrink(x); const p = f.querySelector(".ac-prev"); p.outerHTML = `<img class="crest logo ac-prev" src="${f._img}" alt="">`; } catch (err) { st.textContent = err.message; } };
  f.onsubmit = async e => { e.preventDefault();
    const name = f.elements["name"].value.trim(); if (!name) { st.textContent = "Give the club a name."; return; }
    if (D.clubs.some(c => norm(c.name) === norm(name) && !c.shell)) { st.textContent = `${name} is already in SSA.`; return; }
    let league = lg.value; if (league === "__new") { league = f.new_league.value.trim(); if (!league) { st.textContent = "Type the new league's name."; return; } }
    let mgr = f.manager.value; if (mgr === "__new") { mgr = f.manager_new.value.trim(); if (!mgr) { st.textContent = "Type the new manager's name."; return; } }
    const mode = f.logo.value; if (mode === "up" && !f._img) { st.textContent = "Pick a logo to upload, or let Kairo find it."; return; }
    const changes = {_new: {name, league, new_league: lg.value === "__new", budget: Math.max(0, +f.budget.value || 0), owner: f.owner.value, auto_logo: mode === "auto", wiki: f.wiki.value.trim()},
      color: f.color.value, about: f.about.value.trim(), manager: mgr};
    const btn = f.querySelector("button[type=submit]"); btn.disabled = true; st.textContent = "Saving…";
    try { await api("/edit", {method: "POST", body: JSON.stringify({kind: "club", id: "new", label: `Add club: ${name}`, changes, image: mode === "up" ? f._img : null})});
      st.innerHTML = `Sent. Kairo adds ${esc(name)} within a minute or two while the bot is online${mode === "auto" ? ", then finds the logo" : ""}. Check progress in <a href='#/settings'>Settings</a>.`; }
    catch (err) { st.textContent = err.message; btn.disabled = false; } };
}
function mgrPick(cur, where, nation) {
  const u = me(), st = isStaff(u), L = managersAll(), cc = cur.replace(/\s*\(.*?\)\s*$/, ""), curM = cur ? L.find(x => sameMgr(x.shown || x.name, cc)) || L.find(x => x.club && norm(x.club) === norm(where) && (norm(cc).split(" ").includes(norm(x.name)) || norm(x.name).split(" ").includes(norm(cc)))) : null;
  const opt = x => { const v = x.shown || x.name, on = curM && x.id === curM.id;
    return `<option value="${esc(v)}"${on ? " selected" : ""} data-ovr="${x.ovr || ""}">${esc(v)}${x.ovr ? ` · ${x.ovr}` : ""}${x.tier ? ` · Tier ${esc(x.tier)}` : ""}${x.club ? ` · ${esc(x.club)}` : " · free"}</option>`; };
  const mine = L.filter(x => u && x.owner === u.id && (!x.club || norm(x.club) === norm(where))), free = L.filter(x => !x.club && !mine.includes(x)),
    taken = L.filter(x => x.club && !mine.includes(x));
  return `<div class="card mgpick"><h3>Manager</h3><label class="fld" style="max-width:480px">Who manages ${esc(where)}<select name="manager">
      <option value=""${cur ? "" : " selected"}>Vacant</option>
      ${mine.length ? `<optgroup label="Your managers">${mine.map(opt).join("")}</optgroup>` : ""}
      ${free.length ? `<optgroup label="Free managers">${free.map(opt).join("")}</optgroup>` : ""}
      ${(nation || st) && taken.length ? `<optgroup label="${nation ? "Club managers (can do both jobs)" : "At other clubs (moves him here)"}">${taken.map(opt).join("")}</optgroup>` : ""}
      ${cur && !curM ? `<option value="${esc(cur)}" selected>${esc(cur)}</option>` : ""}
      <option value="__new">+ Someone new…</option></select></label>
    <label class="fld mgp-new" style="max-width:480px;display:none">New manager's name<input name="manager_new" maxlength="60" placeholder="Full name"></label>
    <p class="hint mgp-info"></p>
    <p class="hint">${nation ? "A club manager can run a national team at the same time." : st ? "Picking someone from another club moves him here and leaves that club without a manager." : "You can pick your own managers or free ones. To bring in someone from another club, ask staff."}</p></div>`;
}
function bindMgrPick(form) {
  const sel = form.querySelector(".mgpick select[name=manager]"); if (!sel) return;
  const nw = form.querySelector(".mgp-new"), info = form.querySelector(".mgp-info");
  const upd = () => { nw.style.display = sel.value === "__new" ? "" : "none"; const o = sel.selectedOptions[0], r = +((o && o.dataset.ovr) || 0);
    info.textContent = sel.value === "" ? "No manager: no manager bonus in sims." : sel.value === "__new" ? "A new manager has no rating until staff give him one." :
      r ? `Manager rating ${r}: ${r >= 80 ? "+" : ""}${Math.round((r - 80) * 4) / 10}% chances in sims.` : "Unrated: no effect in sims until staff rate him."; };
  sel.onchange = upd; upd();
}
let MGF = {own: ""};
document.addEventListener("click", e => { const a = e.target.closest("[data-mgf]"); if (!a) return; e.preventDefault(); MGF.own = a.dataset.mgf; route(); });
V.managers = () => {
  const L = managersAll();
  const f = MGF.own, LL = L.filter(m => !f || (f === "un" ? !m.owner : !!m.owner));
  return `<h1 class="page">Managers</h1><p class="sub">${L.length} managers across SSA. Better managers give their side a small edge in match sims.</p>
    <div class="chips" style="margin-bottom:12px">${[["", "All"], ["un", "Unclaimed"], ["cl", "Claimed"]].map(([k, l]) => `<a href="#/managers" class="${f === k ? "on" : ""}" data-mgf="${k}">${l} <small>${k ? L.filter(m => k === "un" ? !m.owner : !!m.owner).length : L.length}</small></a>`).join("")}</div>
    <div class="mg-grid">${LL.map(m => { const c = m.club && clubByName[norm(m.club)];
      return `<a class="mg-card" href="#/manager/${encodeURIComponent(m.id)}" style="--clubc:${clubColor(m.club)}">${mgrFace(m)}
        <span class="mg-n"><b>${esc(m.shown || m.name)}</b><small>${c ? crest(c.name) + " " + esc(c.name) : m.nations.length ? flagImg(m.nations[0]) + " " + esc(m.nations[0]) : "No club"}</small></span>
        <span class="mg-r">${m.ovr ? `<b>${m.ovr}</b><small>${m.tier ? "Tier " + esc(m.tier) : "rating"}</small>` : `<small class="mute">unrated</small>`}</span></a>`; }).join("")}</div>`;
};
V.manager = (id, tab = "overview") => {
  const m = managersAll().find(x => x.id === decodeURIComponent(id || ""));
  if (!m) return `<h1 class="page">Managers</h1><div class="empty">No manager called that. <a href="#/managers">All managers</a></div>`;
  const c = m.club && clubByName[norm(m.club)], A = mgrAttrs(m), R = mgrRecord(m), T = mgrTrophies(m), own = m.owner && (D.users || {})[m.owner];
  const row = (D.tables[c?.league] || []), pos = c ? row.findIndex(r => norm(r.team) === norm(c.name)) : -1, t = (c && c.tactics) || {};
  const tabs = [["overview", "Overview"], ["attributes", "Attributes"], ["career", "Career"], ["record", "Record"], ["trophies", `Trophies${T.length ? ` (${T.length})` : ""}`]];
  const pf = m.prof || {};
  const head = `<section class="mg-hero" style="--clubc:${clubColor(m.club)}">${mgrFace(m, true)}
    <div class="mg-hi"><small>Manager${m.tier ? ` · Tier ${esc(m.tier)}` : ""}${pf.nation ? ` · ${esc(pf.nation)}` : ""}${pf.age ? ` · ${esc(pf.age)}` : ""}</small><h1>${esc(m.shown || m.name)}</h1>${pf.nick ? `<em class="mg-nick">"${esc(pf.nick)}"</em>` : ""}
      <p>${c ? `${crest(c.name)} <a href="#/club/${encodeURIComponent(c.id)}">${esc(c.name)}</a> · ${esc(c.league || "")}${pos >= 0 ? ` · ${pos + 1}${["st", "nd", "rd"][pos] || "th"}` : ""}` : "Without a club"}${m.nations.length ? ` · ${m.nations.map(n => `${flagImg(n)} <a href="#/nations/${encodeURIComponent(n)}">${esc(n)}</a>`).join(", ")}` : ""}</p>
      <p class="mg-own">${own ? `${own.avatar ? `<img src="${esc(own.avatar)}" alt="">` : ""}Played by ${esc(own.name)}${m.ownSet ? "" : ` <span class="mute">(runs ${c ? esc(c.name) : "the team"})</span>`}` : `<span class="mute">Nobody plays this manager yet.</span>`} ${claimBtn("club", "manager:" + m.id, m.shown || m.name, m.owner)}</p></div>
    <div class="mg-big">${m.ovr ? `<b>${m.ovr}</b><small>manager rating</small>` : `<small>No rating yet</small>`}${canMgr(m) ? `<a class="btn sm mg-edit" href="#/edit/manager/${encodeURIComponent(m.id)}">✏️ Edit</a>` : ""}</div></section>
    <nav class="chips mg-tabs">${tabs.map(([k, l]) => `<a class="${tab === k ? "on" : ""}" href="#/manager/${encodeURIComponent(m.id)}/${k}">${l}</a>`).join("")}</nav>`;
  const bar = (k, l, d) => `<div class="mg-at" title="${esc(d)}"><span>${l}</span><i><b style="width:${A[k]}%"></b></i><em>${A[k]}</em></div>`;
  if (tab === "attributes") return head + `<div class="grid g2"><div class="card"><h3>Key attributes</h3><div class="mg-attrs">${MGR_ATTRS.map(([k, l, d]) => bar(k, l, d)).join("")}</div></div>
    ${MGR_DETAIL.map(([g, L]) => `<div class="card"><h3>${g}</h3><div class="mg-attrs">${L.map(([k, l, d]) => bar(k, l, d)).join("")}</div></div>`).join("")}</div>
    <p class="hint">${pf.attrs && Object.keys(pf.attrs).length ? "Set on the site. Anything not set is worked out from the manager rating." : "Worked out from the manager rating until someone sets them."} The manager rating is what counts in sims; Motivation also helps a team that's chasing a game late on.</p>`;
  if (tab === "career") { const C = pf.career || [];
    return head + `${pf.playing ? `<div class="card" style="margin-bottom:14px"><h3>Playing career</h3><p>${esc(pf.playing).replace(/\n/g, "<br>")}</p></div>` : ""}
      ${C.length ? `<ol class="mg-tl">${C.map(x => { const cc = clubByName[norm(x.club)]; return `<li><span class="mg-tl-y">${x.from && x.to ? `${esc(x.from)} – ${esc(x.to)}` : x.from ? `${esc(x.from)} – now` : x.to ? (x.to === "pre-RP" ? "Before the RP" : `until ${esc(x.to)}`) : "Now"}</span><div><b>${cc ? crest(cc.name) + " " : ""}${cc ? `<a href="#/club/${encodeURIComponent(cc.id)}">${esc(x.club)}</a>` : esc(x.club)}</b>${x.role ? `<small>${esc(x.role)}</small>` : ""}${x.note ? `<p>${esc(x.note)}</p>` : ""}</div></li>`; }).join("")}</ol>`
        : `<div class="empty card">No career history yet.${canMgr(m) ? ` <a href="#/edit/manager/${encodeURIComponent(m.id)}">Add it</a>.` : ""}</div>`}`; }
  if (tab === "record") return head + `<div class="fr-nums prof-nums"><div><b>${R.P}</b><small>games</small></div><div><b>${R.W}-${R.D}-${R.L}</b><small>won-drawn-lost</small></div>
      <div><b>${R.P ? Math.round(R.W / R.P * 100) : 0}%</b><small>win rate</small></div><div><b>${R.GF}:${R.GA}</b><small>goals</small></div></div>
    ${R.form.length ? `<p class="mg-form">Last ${R.form.length}: ${R.form.map(x => `<span class="f-${x}">${x}</span>`).join("")}</p>` : ""}
    <p class="hint">Every recorded game ${c ? `of ${esc(c.name)}` : ""} while they're the manager on file.</p>
    ${R.games.length ? `<div class="grid g2">${R.games.slice(-8).reverse().map(matchCard).join("")}</div>` : `<div class="empty card">No recorded games yet.</div>`}`;
  if (tab === "trophies") return head + (T.length ? `<div class="grid g3">${T.map(x => `<div class="card mg-tro"><span class="mg-cup">🏆</span><div><b>${esc(x.trophy)}</b><small>${esc(x.season)}${x.club ? " · " + esc(x.club) : ""}${x.nation ? " · " + esc(x.nation) : ""}</small>${x.note ? `<p>${esc(x.note)}</p>` : ""}</div></div>`).join("")}</div>` : `<div class="empty card">No trophies yet.</div>`);
  const boost = mgrBoost(m);
  const facts = [["Nationality", pf.nation], ["Age", pf.age], ["Birthday", pf.birthday], ["From", pf.hometown], ["Coaching licence", pf.licence], ["Favourite formation", pf.formation], ["Contract until", pf.contract]].filter(x => x[1]);
  return head + (pf.motto ? `<blockquote class="mg-motto">“${esc(pf.motto)}”</blockquote>` : "") +
    (pf.bio || pf.style || (pf.traits || []).length ? `<div class="card mg-bio">${pf.style ? `<span class="tag blue">${esc(pf.style)}</span> ` : ""}${(pf.traits || []).map(t => `<span class="tag">${esc(t)}</span>`).join(" ")}${pf.bio ? `<p>${esc(pf.bio).replace(/\n/g, "<br>")}</p>` : ""}</div>` : "") +
    (facts.length || pf.philosophy || pf.favs || pf.rivals ? `<div class="grid g2" style="margin-bottom:14px">${facts.length ? `<div class="card"><h3>Profile</h3><dl class="mg-facts">${facts.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join("")}</dl></div>` : ""}
      ${pf.philosophy || pf.favs || pf.rivals ? `<div class="card">${pf.philosophy ? `<h3>Philosophy</h3><p>${esc(pf.philosophy).replace(/\n/g, "<br>")}</p>` : ""}${pf.favs ? `<h3>Trusted players</h3><p class="mg-links">${pf.favs.split(/\s*[;,]\s*/).filter(Boolean).map(n => findP(n) ? pLink(n) : esc(n)).join("")}</p>` : ""}${pf.rivals ? `<h3>Rivalries</h3><p class="mg-links">${pf.rivals.split(/\s*[;,]\s*/).filter(Boolean).map(n => { const r = managersAll().find(x => sameMgr(x.shown || x.name, n)); return r ? `<a href="#/manager/${encodeURIComponent(r.id)}">${esc(n)}</a>` : clubByName[norm(n)] ? cLink(n) : D.nations && D.nations[n] ? `<a href="#/nations/${encodeURIComponent(n)}">${esc(n)}</a>` : esc(n); }).join("")}</p>` : ""}</div>` : ""}</div>` : "") + `<div class="grid g2"><div class="card"><h3>Key attributes</h3><div class="mg-attrs">${MGR_ATTRS.map(([k, l, d]) => `<div class="mg-at" title="${esc(d)}"><span>${l}</span><i><b style="width:${A[k]}%"></b></i><em>${A[k]}</em></div>`).join("")}</div>
      <p class="hint">${pf.attrs && Object.keys(pf.attrs).length ? "Set on the site." : "Built from the manager rating until someone sets them."}</p></div>
    <div class="card"><h3>In match sims</h3><p class="mg-imp ${boost > 0 ? "up" : boost < 0 ? "down" : ""}"><b>${boost > 0 ? "+" : ""}${boost}%</b> chances for their team</p>
      <p class="hint">Managers rated above 80 give their side a small boost in every sim; below 80 a small drop.</p>
      ${Object.keys(t).length ? `<h3 style="margin-top:14px">How they set up</h3><div class="tacsum">${["mentality", "press", "tempo", "width", "style"].filter(k => t[k]).map(k => `<span class="tag blue">${TAC[k][0]}: ${esc(TAC[k][2].find(o => o[0] === t[k])?.[1] || t[k])}</span>`).join(" ")}</div>` : ""}
      <h3 style="margin-top:14px">Quick record</h3><p>${R.P ? `${R.W}W ${R.D}D ${R.L}L in ${R.P} games · ${T.length} trophies` : "No games recorded yet"}</p></div></div>`;
};

/* ---------------- admin changelog: sooin only (the Worker refuses everyone else) ---------------- */
let ADM = {cat: "", q: "", who: "", items: null};
const admHue = n => { let h = 0; for (const c of String(n || "")) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };
const admAv = n => { const u = (D.users || {}), hit = Object.values(u).find(x => x && x.name === n); return hit && hit.avatar ? `<img class="adm-av" src="${esc(hit.avatar)}" alt="">` : `<span class="adm-av" style="--h:${admHue(n)}">${esc(String(n || "?").replace(/[^\p{L}\p{N}]/gu, "").slice(0, 1).toUpperCase() || "?")}</span>`; };
function admDiff(lines) {
  const rows = lines.map(l => { const m = String(l).match(/^(.*?): (.*) → (.*)$/); if (!m) return `<tr><td colspan="4" class="adm-plain">${esc(l)}</td></tr>`;
    const a = parseFloat(m[2]), b = parseFloat(m[3]), num = !isNaN(a) && !isNaN(b) && /^-?[\d.]+$/.test(m[2].trim()) && /^-?[\d.]+$/.test(m[3].trim()), d = num ? Math.round((b - a) * 100) / 100 : null;
    const fld0 = m[1].replace(/^attrs\./, "").replace(/^sub\./, "").replace(/_/g, " "), fld = ({ovr: "OVR", pot: "Potential"})[fld0.toLowerCase()] || fld0;
    return `<tr><td class="adm-f">${esc(fld)}</td><td class="adm-old">${esc(m[2]) || "<i>empty</i>"}</td><td class="adm-to">${esc(m[3]) || "<i>empty</i>"}</td><td class="adm-d">${d ? `<span class="${d > 0 ? "up" : "down"}">${d > 0 ? "▲ +" : "▼ "}${d}</span>` : ""}</td></tr>`; }).join("");
  return `<table class="adm-cmp"><thead><tr><th>What</th><th>Before</th><th>After</th><th></th></tr></thead><tbody>${rows}</tbody></table>`;
}
// which OC or club a log line is about
function admTarget(x) {
  const m = String(x.text || "").match(/(?:sent|edited) (player|club) (?:edit: )?(.+?)(?: \(|: |$)/);
  if (!m) return null;
  const name = m[2].trim();
  if (m[1] === "player") { const p = D.players.find(q => q.name === name); return p ? {k: "p", id: p.id, name} : null; }
  const c = D.clubs.find(q => q.name === name); return c ? {k: "c", id: c.id, name} : null;
}
// the before/after of one edit, from the change feed: everything that changed on that OC or club in the minutes after it was sent
function admEditCmp(x, tg) {
  const t0 = x.t / 1000 - 30, ev = ((CHG || {}).events || []).filter(e => e.k === tg.k && e.id === tg.id && e.t >= t0 && e.t <= t0 + 600 && e.f !== "new");
  const link = `<a class="opt sm" href="#/changes/${tg.k === "p" ? "player" : "club"}/${encodeURIComponent(tg.id)}">📈 Full history of ${esc(tg.name)}</a>`;
  if (!ev.length) return `<p class="hint">${CHG && CHG.since && x.t / 1000 < CHG.since ? "This edit was made before change tracking started, so the old values weren't saved." : "No numbers changed with this edit (text, traits, pictures and the like aren't compared), or it hasn't reached the site yet."}</p>${link}`;
  const lines = ev.map(e => `${chLabel(e.f)}: ${chVal(e.a)} → ${chVal(e.b)}`);
  return admDiff(lines) + `<p style="margin:10px 0 0">${link}</p>`;
}
/* owner-only: big stat jumps, grouped per edit, worst first */
function statFlags(days = 14) {
  const ev = ((CHG || {}).events || []).filter(e => e.k === "p" && (e.f === "ovr" || e.f === "pot" || e.f.startsWith("a.")) && Date.now() / 1000 - e.t < days * 864e2);
  const G = [];
  ev.slice().sort((x, y) => x.t - y.t).forEach(e => { let g = G.find(x => x.id === e.id && x.by === e.by && Math.abs(x.t - e.t) < 900); if (!g) G.push(g = {id: e.id, n: e.n, by: e.by || "?", t: e.t, ovr: null, pot: null, at: {}});
    g.t = Math.max(g.t, e.t); if (e.f === "ovr") g.ovr = g.ovr ? [g.ovr[0], e.b] : [e.a, e.b]; else if (e.f === "pot") g.pot = g.pot ? [g.pot[0], e.b] : [e.a, e.b]; else { const k = e.f.slice(2); g.at[k] = g.at[k] ? [g.at[k][0], e.b] : [e.a, e.b]; } });
  return G.map(g => { const dO = g.ovr && g.ovr[0] != null ? g.ovr[1] - g.ovr[0] : 0, dP = g.pot && g.pot[0] != null ? g.pot[1] - g.pot[0] : 0;
      const ad = Object.entries(g.at).filter(([, [x]]) => x != null).map(([k, [x, y]]) => [k, x, y, (y || 0) - (x || 0)]).filter(x => x[3]).sort((x, y) => y[3] - x[3]);   // stats filled in for the first time aren't jumps
      const up = ad.filter(x => x[3] > 0).reduce((t, x) => t + x[3], 0), big = ad.filter(x => x[3] >= 8);
      const sc = dO * 3 + Math.max(0, dP) * 1.5 + up * 0.5 + big.length * 4 + (g.ovr && g.ovr[1] >= 90 && g.ovr[0] < 90 ? 6 : 0);
      return {...g, dO, dP, ad, up, big, sc, lvl: sc >= 20 || dO >= 5 ? "red" : sc >= 9 || dO >= 3 || big.length ? "amber" : ""}; })
    .filter(g => g.lvl).sort((x, y) => (y.lvl === "red") - (x.lvl === "red") || y.t - x.t);
}
function flagsHtml() {
  const F = statFlags(), seen = +(localStorage.getItem("ssa-flags-seen") || 0);
  if (!F.length) return `<details class="flg-box"><summary>🚩 Big stat changes <span class="mute">none in the last two weeks</span></summary></details>`;
  const pl = id => D.players.find(p => p.id === id);
  const card = g => { const p = pl(g.id);
    return `<article class="flg ${g.lvl}${g.t > seen ? " new" : ""}">${p && p.img && !p.noface ? `<span class="flg-face" style="background-image:url('${esc(p.img)}')"></span>` : `<span class="flg-face none">🚩</span>`}
      <div><div class="flg-top"><b>${p ? pLink(p.name) : esc(g.n)}</b>${p ? `<small>${esc(p.club || "")} · ${esc(p.pos || "")}</small>` : ""}${g.t > seen ? `<span class="flg-new">new</span>` : ""}</div>
      <p class="flg-by">by <b>${esc(g.by)}</b> · ${new Date(g.t * 1000).toLocaleString("en-GB", {dateStyle: "medium", timeStyle: "short"})}</p>
      <div class="flg-chips">${g.ovr && g.dO ? `<span class="${g.dO > 0 ? "up" : "dn"}">Rating ${g.ovr[0] ?? "–"} → <b>${g.ovr[1]}</b> (${g.dO > 0 ? "+" : ""}${g.dO})</span>` : ""}${g.pot && g.dP ? `<span class="${g.dP > 0 ? "up" : "dn"}">Potential ${g.pot[0] ?? "–"} → <b>${g.pot[1]}</b></span>` : ""}
        ${g.ad.slice(0, 6).map(([k, x, y, d]) => `<span class="${d >= 8 ? "big" : d > 0 ? "up" : "dn"}">${esc((CH_ATTR || {})[k] || k)} ${x ?? "–"} → <b>${y}</b></span>`).join("")}${g.ad.length > 6 ? `<span>+${g.ad.length - 6} more</span>` : ""}</div></div></article>`; };
  const nNew = F.filter(g => g.t > seen).length;
  return `<details class="flg-box"${nNew ? " open" : ""}><summary><span class="flg-ttl">🚩 <b>Big stat changes</b><span class="flg-n">${F.length}</span>${nNew ? `<span class="flg-new">${nNew} new</span>` : ""}</span><span class="flg-sub">Last two weeks · only you see this</span>${nNew ? `<button type="button" class="opt sm" id="flg-seen">Mark all as seen</button>` : ""}<span class="flg-chev" aria-hidden="true">▾</span></summary>
    <p class="hint">Edits where a rating jumps by 3 or more, potential by 4 or more, any attribute by 8 or more, lots of attributes at once, or someone crosses 90. Red is the biggest.</p><div class="flg-list">${F.map(card).join("")}</div></details>`;
}
document.addEventListener("click", e => { if (e.target && e.target.id === "flg-seen") { e.preventDefault(); try { localStorage.setItem("ssa-flags-seen", String(Math.floor(Date.now() / 1000))); } catch (x) {} route(); } });
V.admin = () => {
  if (!isAdmin()) return `<div class="empty">This page is only for the site owner.</div>`;
  if (!ADM.items) { setTimeout(async () => { try { ADM.items = (await api("/admin/log")).items; } catch (e) { ADM.items = []; ADM.err = e.message; }
      try { CHG = await fetch("changes.json?x=" + Date.now(), {cache: "no-cache"}).then(r => r.json()); } catch (e) { CHG ||= {events: [], since: 0}; } route(); }, 0); return `<p class="hint">Loading the changelog…</p>`; }
  const cats = ["", ...new Set(ADM.items.map(x => x.cat))], q = ADM.q.toLowerCase();
  const rows = ADM.items.filter(x => (!ADM.cat || x.cat === ADM.cat) && (!ADM.who || x.who === ADM.who) && (!q || (x.text + " " + x.who + " " + (x.detail || []).join(" ")).toLowerCase().includes(q)));
  const day = 864e5, now = Date.now(), recent = ADM.items.filter(x => now - x.t < day);
  const people = {}; ADM.items.forEach(x => { const p = people[x.who] ||= {n: 0, today: 0, cats: {}, last: 0}; p.n++; if (now - x.t < day) p.today++; p.cats[x.cat] = (p.cats[x.cat] || 0) + 1; p.last = Math.max(p.last, x.t); });
  const ppl = Object.entries(people).sort((a, b) => b[1].today - a[1].today || b[1].last - a[1].last);
  const dayKey = t => new Date(t).toLocaleDateString("en-GB", {weekday: "long", day: "numeric", month: "long"});
  let lastDay = "";
  const list = rows.slice(0, 400).map(x => { const dk = dayKey(x.t), hdr = dk !== lastDay ? `<h3 class="adm-day">${dk === dayKey(now) ? "Today" : dk === dayKey(now - day) ? "Yesterday" : esc(dk)}</h3>` : ""; lastDay = dk;
    const det = x.detail && x.detail.length, tg = admTarget(x), cmp = !det && tg ? admEditCmp(x, tg) : "";
    if (cmp) return hdr + `<details class="adm-item adm-x"><summary><div class="adm-l">${admAv(x.who)}</div><div class="adm-b"><div class="adm-top"><b>${esc(x.who)}</b><span class="adm-cat c-${esc(x.cat.replace(/\s+/g, "").toLowerCase())}">${esc(x.cat)}</span><time>${new Date(x.t).toLocaleTimeString("en-GB", {hour: "2-digit", minute: "2-digit"})}</time></div>
      <p class="adm-txt">${esc(x.text)} <span class="adm-open">Show what changed ▾</span></p></div></summary><div class="adm-xb">${cmp}</div></details>`;
    return hdr + `<article class="adm-item"><div class="adm-l">${admAv(x.who)}</div><div class="adm-b"><div class="adm-top"><b>${esc(x.who)}</b><span class="adm-cat c-${esc(x.cat.replace(/\s+/g, "").toLowerCase())}">${esc(x.cat)}</span><time>${new Date(x.t).toLocaleTimeString("en-GB", {hour: "2-digit", minute: "2-digit"})}</time></div>
      <p class="adm-txt">${esc(x.text)}</p>${det ? (det <= 6 ? admDiff(x.detail) : `<details class="adm-more"><summary>${det} changes, before and after</summary>${admDiff(x.detail)}</details>`) : ""}</div></article>`; }).join("");
  return `<header class="pl-hero"><div><h1 class="page">Changelog</h1><p class="sub">Everything that happened on the site and the bot, newest first. Only you can see this.</p></div>
    <div class="pl-stats"><span><b>${recent.length}</b><small>last 24 hours</small></span><span><b>${Object.values(people).filter(p => p.today).length}</b><small>people active</small></span><span><b>${ADM.items.length}</b><small>entries kept</small></span></div></header>
    ${ADM.err ? `<p class="hint">${esc(ADM.err)}</p>` : ""}
    ${flagsHtml()}
    <h2 class="sec">Who did what</h2>
    <div class="adm-people"><button type="button" class="adm-p${ADM.who ? "" : " on"}" data-admwho=""><span class="adm-av all">∗</span><span><b>Everyone</b><small>${ADM.items.length} entries</small></span></button>
      ${ppl.map(([n, p]) => `<button type="button" class="adm-p${ADM.who === n ? " on" : ""}" data-admwho="${esc(n)}">${admAv(n)}<span><b>${esc(n)}</b><small>${p.today ? `${p.today} today · ` : ""}${p.n} total</small><em>${Object.entries(p.cats).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([c, k]) => `${esc(c)} ${k}`).join(" · ")}</em></span></button>`).join("")}</div>
    <div class="filters pl-filters adm-f-bar"><span class="seg">${cats.map(c => `<button type="button" class="${ADM.cat === c ? "on" : ""}" data-admcat="${esc(c)}">${esc(c || "Everything")} <small>${c ? ADM.items.filter(x => x.cat === c).length : ADM.items.length}</small></button>`).join("")}</span>
      <input id="admq" type="search" placeholder="Search names, OCs, fields…" value="${esc(ADM.q)}"><button class="opt" id="admre" type="button">⟳ Reload</button></div>
    <div class="adm-feed">${list || `<p class="hint">Nothing matches.</p>`}</div>`;
};

/* ---------------- Approvals: claims waiting for staff, your own requests and your edits ---------------- */
V.approvals = () => {
  const u = me();
  if (!u) return `<h1 class="page">Approvals</h1><p class="sub">Log in with Discord to see your claims and edits.</p>${D.api ? `<a class="btn big" href="${esc(D.api)}/login">Log in with Discord</a>` : ""}`;
  const staff = can(u, "claims"), isOwn = u.id === ADMIN_ID, all = D.claims || [], mine = all.filter(c => c.user.id === u.id);
  const link = c => c.kind === "player" ? `#/player/${encodeURIComponent(c.id)}` : c.id.startsWith("manager:") ? `#/manager/${encodeURIComponent(c.id.slice(8))}` : c.id.startsWith("nation:") ? `#/nations/${encodeURIComponent(c.id.slice(7))}` : `#/club/${encodeURIComponent(c.id)}`;
  const what = c => c.kind === "player" ? "OC" : c.id.startsWith("manager:") ? "manager" : c.id.startsWith("nation:") ? "national team" : "club";
  const face = c => { if (c.kind === "player") { const p = D.players.find(x => x.id === c.id); return p && p.img && !p.noface ? `<span class="appr-face" style="background-image:url('${esc(p.img)}')"></span>` : `<span class="appr-face none">🙋</span>`; }
    const cl = D.clubs.find(x => x.id === c.id); return cl ? `<span class="appr-face crest-f">${crest(cl.name)}</span>` : `<span class="appr-face none">${c.id.startsWith("nation:") ? "🌍" : "📋"}</span>`; };
  const owner = c => { if (c.kind === "player") { const p = D.players.find(x => x.id === c.id); return p && p.o ? ["taken", "Registered to someone else"] : ["free", "Unclaimed"]; }
    if (c.id.startsWith("manager:")) { const m = managersAll().find(x => x.id === c.id.slice(8)); return m && m.owner ? ["taken", "Played by someone else"] : ["free", "Unclaimed"]; }
    if (c.id.startsWith("nation:")) return (D.nations[c.id.slice(7)] || {}).m ? ["taken", "Has a manager"] : ["free", "No manager"];
    const cl = D.clubs.find(x => x.id === c.id); return cl && cl.m ? ["taken", "Has a manager"] : ["free", "No manager"]; };
  const card = (c, acts) => { const [ok, txt] = owner(c);
    return `<article class="appr-card claim-row" data-cid="${esc(c.cid)}" data-label="${esc(c.label)}">${face(c)}
      <div class="appr-body"><div class="appr-top"><span class="appr-kind">${what(c)}</span><span class="appr-own ${ok}">${txt}</span><time>${date(c.t)}</time></div>
        <h3><a href="${link(c)}">${esc(c.label)}</a></h3><p class="appr-who">${acts ? `Claimed by <b>${esc(c.user.name)}</b>` : "Waiting for staff"}</p>
        ${c.note ? `<p class="appr-note">“${esc(c.note)}”</p>` : ""}</div>
      ${acts ? `<div class="claim-acts appr-acts"><button class="btn" type="button" data-decide="1">✓ Approve</button><button class="opt" type="button" data-decide="0">Turn down</button><span class="status" role="status"></span></div>` : ""}</article>`; };
  const tabs = (staff ? [["queue", "Waiting for you", all.length], ["mine", "Your requests", mine.length]] : [["mine", "Your requests", mine.length]]).concat(isOwn ? [["perms", "Permissions", 0]] : []);
  const T = APPR.tab && tabs.some(t => t[0] === APPR.tab) ? APPR.tab : tabs[0][0];
  const body = T === "perms" ? permsHtml() : T === "queue"
    ? (all.length ? `<div class="appr-list">${all.slice().sort((a, b) => a.t - b.t).map(c => card(c, true)).join("")}</div>` : `<div class="empty card">Nothing waiting. New claims show up here.</div>`)
    : `${mine.length ? `<h2 class="sec">Your claims</h2><div class="appr-list">${mine.map(c => card(c, false)).join("")}</div>` : ""}
       <h2 class="sec">Your recent edits</h2><div class="card" id="mine"><p class="hint">Loading…</p></div>`;
  return `<header class="appr-head"><div><h1 class="page">Approvals</h1><p class="sub">${staff ? "Claims waiting for a decision, and everything you've sent." : "Your claims and the edits you've sent, and whether they went through."}</p></div>
    <div class="pl-stats">${staff ? `<span><b>${all.length}</b><small>waiting for you</small></span>` : ""}<span><b>${mine.length}</b><small>your claims waiting</small></span></div></header>
    <div class="seg appr-tabs">${tabs.map(([k, l, n]) => `<button type="button" data-apprtab="${k}" class="${T === k ? "on" : ""}">${l}${n ? ` <span class="nav-badge">${n}</span>` : ""}</button>`).join("")}</div>
    ${body}`;
};
let APPR = {tab: ""};
function permsHtml() {
  const P = D.perms || {}, ids = Object.keys(P);
  const known = {}; D.players.forEach(p => { if (p.o && !p.npc) (known[p.o] ||= []).push(p.name); });
  const row = id => { const x = P[id] || {}; return `<article class="perm-card card" data-pid="${esc(id)}"><header><div><h3>${esc(x.name || id)}</h3><small>${esc(id)}${known[id] ? " · " + esc(known[id].slice(0, 3).join(", ")) : ""}</small></div><button class="opt sm" type="button" data-permdel="${esc(id)}">Remove all</button></header>
    <div class="perm-ticks">${PERM_KEYS.map(([k, l, h]) => `<label class="perm-tick"><input type="checkbox" data-permk="${k}"${(x.perms || []).includes(k) ? " checked" : ""}><span><b>${esc(l)}</b><small>${esc(h)}</small></span></label>`).join("")}</div>
    <p class="perm-save"><button class="btn sm" type="button" data-permsave="${esc(id)}">Save</button> <span class="status" role="status"></span></p></article>`; };
  return `<p class="hint">Give one person a single job on the site without making them staff. Staff can already do all of these. Changes take a minute or two to show for them.</p>
    <div class="card perm-add"><h3>Give someone a permission</h3><p class="bd-sl-add"><input id="perm-who" list="perm-dl" placeholder="Discord ID, or pick an OC's owner"><datalist id="perm-dl">${Object.entries(known).filter(([id]) => !P[id] && !(D.staff || []).includes(id)).map(([id, n]) => `<option value="${esc(id)}">${esc(n.slice(0, 3).join(", "))}</option>`).join("")}</datalist><input id="perm-name" placeholder="Name to show (optional)"><button class="btn" type="button" id="perm-addb">Add</button></p><span class="status" id="perm-st"></span></div>
    ${ids.length ? `<div class="perm-list">${ids.map(row).join("")}</div>` : `<div class="empty card">Nobody has extra permissions yet.</div>`}`;
}
async function permSend(uid, name, perms, st) {
  if (st) st.textContent = "Saving…";
  const r = await api("/edit", {method: "POST", body: JSON.stringify({kind: "club", id: "perms", label: "Permissions", changes: {_perms: {uid, name, perms}}})});
  if (r && !r.error) { D.perms = D.perms || {}; if (perms.length) D.perms[uid] = {name: name || (D.perms[uid] || {}).name || uid, perms}; else delete D.perms[uid]; if (st) st.textContent = "Sent. It goes live in a minute or two."; setTimeout(route, 700); }
  else if (st) st.textContent = (r && r.error) || "Couldn't save that.";
}
document.addEventListener("click", e => {
  const t = e.target; if (!t.closest) return;
  const sv = t.closest("[data-permsave]"); if (sv) { const card = sv.closest(".perm-card"), id = sv.dataset.permsave; permSend(id, (D.perms[id] || {}).name, [...card.querySelectorAll("[data-permk]:checked")].map(x => x.dataset.permk), card.querySelector(".status")); return; }
  const dl = t.closest("[data-permdel]"); if (dl) { permSend(dl.dataset.permdel, "", [], dl.closest(".perm-card").querySelector(".status")); return; }
  if (t.closest("#perm-addb")) { const id = ($("#perm-who").value || "").replace(/\D/g, ""), st = $("#perm-st"); if (!id) { st.textContent = "Enter their Discord ID."; return; }
    if ((D.staff || []).includes(id)) { st.textContent = "They're staff already, so they can do all of this."; return; }
    D.perms = D.perms || {}; D.perms[id] = D.perms[id] || {name: ($("#perm-name").value || "").trim() || id, perms: [], draft: true}; APPR.tab = "perms"; route(); }
});
document.addEventListener("click", e => { const b = e.target.closest && e.target.closest("[data-apprtab]"); if (b) { APPR.tab = b.dataset.apprtab; route(); } });

/* ---------------- profile: what you own, plus best fit for all your OCs at once ---------------- */
let PROF = {who: "all", sort: "overall"};
V.profile = (sub) => {
  const u = me();
  if (!D.api) return `<h1 class="page">Profile</h1><div class="empty">Logging in isn't switched on yet.</div>`;
  if (!u) return `<h1 class="page">Profile</h1><p class="sub">Log in with Discord to see your OCs, the clubs you manage and where your players would fit best.</p><a class="btn big" href="${esc(D.api)}/login">Log in with Discord</a>`;
  const ocs = D.players.filter(p => p.o === u.id).sort((a, b) => b.ovr - a.ovr);
  const act = ocs.filter(p => !p.retired), ret = ocs.filter(p => p.retired);
  const clubs = D.clubs.filter(c => c.m === u.id), nts = Object.entries(D.nations || {}).filter(([, n]) => n.m === u.id).map(([k]) => k);
  const tot = act.reduce((t, p) => t + (p.value || 0), 0), avgO = act.length ? act.reduce((t, p) => t + p.ovr, 0) / act.length : 0;
  const fa = act.filter(p => p.club === "Free Agent").length;
  return `<div class="prof-head">${u.avatar ? `<img src="${esc(u.avatar)}" alt="">` : `<span class="prof-av">${esc((u.name || "?")[0].toUpperCase())}</span>`}<div><h1 class="page" style="margin:0">${esc(u.name)}</h1><p class="sub" style="margin:4px 0 0">${isStaff(u) ? "SSA staff · " : ""}${act.length} OC${act.length === 1 ? "" : "s"}${clubs.length ? ` · manages ${clubs.map(c => esc(c.name)).join(", ")}` : ""}${nts.length ? ` · ${nts.map(esc).join(", ")} national team` : ""}</p></div></div>
  <div class="fr-nums prof-nums"><div><b>${act.length}</b><small>active OCs</small></div><div><b>${avgO ? avgO.toFixed(1) : "–"}</b><small>average rating</small></div><div><b>${money(tot)}</b><small>combined value</small></div><div><b>${fa}</b><small>free agent${fa === 1 ? "" : "s"}</small></div></div>
  ${(() => { const n = isStaff(u) ? (D.claims || []).length : (D.claims || []).filter(c => c.user.id === u.id).length; return n ? `<a class="appr-hint card" href="#/approvals">🙋 ${n} claim${n === 1 ? "" : "s"} ${isStaff(u) ? "waiting for you" : "waiting for staff"} · open Approvals →</a>` : ""; })()}
  <h2 class="sec">Your OCs</h2>
  ${act.length ? `<div class="album prof-album">${act.map(sticker).join("")}</div>` : `<div class="empty card">No OCs are linked to your Discord account yet. Open your OC's page and press <b>🙋 Claim</b>, and staff will register him to you.</div>`}
  ${ret.length ? `<p class="hint" style="margin-top:10px">Retired: ${ret.map(p => pLink(p.name)).join(", ")}</p>` : ""}
  ${(() => { const mm = managersAll().filter(m => m.owner === u.id);
    return mm.length ? `<h2 class="sec">Your managers</h2><div class="mg-grid">${mm.map(m => { const c = m.club && clubByName[norm(m.club)];
      return `<a class="mg-card" href="#/manager/${encodeURIComponent(m.id)}" style="--clubc:${clubColor(m.club)}">${mgrFace(m)}<span class="mg-n"><b>${esc(m.shown || m.name)}</b><small>${c ? crest(c.name) + " " + esc(c.name) : m.nations.length ? flagImg(m.nations[0]) + " " + esc(m.nations[0]) : "No club"}${m.ownSet ? "" : " · runs your club"}</small></span>
        <span class="mg-r">${m.ovr ? `<b>${m.ovr}</b><small>${m.tier ? "Tier " + esc(m.tier) : "rating"}</small>` : `<small class="mute">unrated</small>`}</span></a>`; }).join("")}</div>
      <p class="hint" style="margin-top:8px">Open a manager and press <b>✏️ Edit</b> to change his picture, bio, attributes, career and more.</p>` : ""; })()}
  ${clubs.length || nts.length ? `<h2 class="sec">Teams you run <small class="tr-count">${clubs.length + nts.length}</small></h2><div class="tr-grid">${clubs.map(c => { const sq = D.players.filter(p => norm(p.club) === norm(c.name) && !p.retired); const [xi] = currentXi(c, sq);
      const tr = xi.length ? xiScore(xi) : 0, row = ((D.tables || {})[c.league] || []).findIndex(r => norm(r.team) === norm(c.name)), K = kitsOf(c.name).home;
      return teamRunCard({crest: crest(c.name), name: c.name, sub: c.league || "No league", pos: row >= 0 ? row + 1 : 0, color: clubColor(c.name), kit: K,
        stats: [[sq.length, "players"], [tr ? tr.toFixed(1) : "–", "team rating"], [money(c.budget), "to spend"]],
        main: [`#/manage/${encodeURIComponent(c.id)}`, "Manager view"], page: [`#/edit/club/${encodeURIComponent(c.id)}`, "Lineup and tactics"], unclaim: claimBtn("club", c.id, c.name, c.m)}); }).join("")}
    ${nts.map(n => teamRunCard({crest: flagImg(n), name: n, sub: "National team", pos: 0, color: clubColor(n), kit: kitsOf(n).home, stats: [[D.nations[n].squad.length, "called up"], [D.nations[n].manager ? esc(D.nations[n].manager.replace(/ \(.*\)$/, "")) : "–", "manager"]],
      main: [`#/edit/nation/${encodeURIComponent(n)}`, "Manage squad"], page: [`#/nations/${encodeURIComponent(n)}`, "Team page"], unclaim: claimBtn("club", "nation:" + n, n, D.nations[n].m)})).join("")}</div>` : ""}
  ${act.length ? `<h2 class="sec">Best fit for all your OCs</h2>
  <div class="card"><div class="bulk-bar"><div class="chips" id="bk-who">${[["all", "All my OCs"], ["fa", "Free agents"], ["club", "At clubs"]].map(([k, l]) => `<a href="#" data-who="${k}" class="${PROF.who === k ? "on" : ""}">${l}</a>`).join("")}</div>
    <div class="chips" id="bk-sort">${[["overall", "Best overall"], ["indiv", "Individual success"], ["team", "Team success"], ["impact", "Biggest impact"], ["afford", "Can afford"]].map(([k, l]) => `<a href="#" data-bs2="${k}" class="${PROF.sort === k ? "on" : ""}">${l}</a>`).join("")}</div>
    <button class="btn bf-btn" id="bk-run" type="button">Check them all</button></div>
    <div id="bk-out"><p class="hint">Runs the same check as Best fit for each of your OCs and shows their top three clubs.</p></div></div>` : ""}
  <h2 class="sec">Your recent edits</h2><div class="card" id="mine"><p class="hint">Loading…</p></div>`;
};
function bulkRun() {
  const u = me(), out = $("#bk-out"); if (!u || !out) return;
  const ps = D.players.filter(p => p.o === u.id && !p.retired && (PROF.who === "all" || (PROF.who === "fa" ? p.club === "Free Agent" : p.club !== "Free Agent"))).sort((a, b) => b.ovr - a.ovr);
  if (!ps.length) { out.innerHTML = `<p class="hint">None of your OCs match that filter.</p>`; return; }
  const key = {overall: "overall", team: "team", indiv: "indiv", impact: "impact", afford: "overall"}[PROF.sort];
  out.innerHTML = `<div class="bulk" id="bk-list"></div><p class="hint" id="bk-prog">Checking 0 of ${ps.length}…</p>`;
  let i = 0; const run = PROF.run = Symbol(), used = {}, usedPos = {};
  const step = () => {
    if (PROF.run !== run || !$("#bk-list")) return;
    const pen = x => (used[x.c.id] || 0) * (key === "overall" ? 30 : key === "team" ? 22 : key === "indiv" ? 12 : 4) + (usedPos[x.c.id + "|" + x.pos] ? (key === "impact" ? 3 : 25) : 0);
    const p = ps[i], rows = bestFits(p).filter(x => PROF.sort !== "afford" || x.afford).sort((a, b) => (b[key] - pen(b)) - (a[key] - pen(a))).slice(0, 3);
    rows.forEach((x, k) => { used[x.c.id] = (used[x.c.id] || 0) + (k === 0 ? 1.4 : .7); if (k === 0 && x.starts) usedPos[x.c.id + "|" + x.pos] = 1; });
    const tag = x => x.starts ? (x.f.v[1] === "Starts" ? `<span class="vt first">Starts</span>` : `<span class="vt rotation">Rotation</span>`) : x.f.v[1] === "The Foden trap" ? `<span class="vt trap">Foden trap</span>` : `<span class="vt backup">Backup</span>`;
    $("#bk-list").insertAdjacentHTML("beforeend", `<div class="bulk-row"><div class="bulk-p">${sticker(p)}<div><b>${esc(p.name)}</b><small>${p.ovr} ${esc(p.pos)} · ${esc(p.club)}</small><a class="ghostlink" href="#/fit/${encodeURIComponent(p.id)}/best" style="margin:0">All clubs</a></div></div>
      <ol class="bulk-fits">${rows.map(x => `<li><a href="#/fit/${encodeURIComponent(p.id)}/${encodeURIComponent(x.c.id)}">${crest(x.c.name)}<span><b>${esc(x.c.name)}</b> ${tag(x)}<small>${x.starts ? `starts at ${x.pos} (${x.r})` : `${x.pos} ${x.r ?? ""}, #${x.rank} there`} · team ${x.f.sb.toFixed(1)} → ${x.f.sa.toFixed(1)}${x.afford ? "" : ` · <span class="neg">can't afford</span>`}</small></span></a></li>`).join("") || `<li class="hint">No club fits.</li>`}</ol></div>`);
    i++; $("#bk-prog").textContent = i < ps.length ? `Checking ${i} of ${ps.length}…` : `Done: ${ps.length} OC${ps.length === 1 ? "" : "s"} checked. Click a club for the full report.`;
    if (i < ps.length) setTimeout(step, 0);
  };
  setTimeout(step, 0);
}
const DESIGNS = [["classic", "Classic", "The sticker album: navy, gold and collectible stickers."], ["clean", "Clean", "Quiet and modern. White space, thin lines, nothing extra."],
  ["broadcast", "Broadcast", "Like a TV match graphic: dark, bold, slanted headings."], ["teletext", "Teletext", "Page 302 on the ceefax: blocky letters on black."]];
V.settings = () => {
  const opt = (k, v, label, extra = "") => `<button class="opt ${SET[k] === v ? "on" : ""}" data-k="${k}" data-v="${v}" aria-pressed="${SET[k] === v}">${extra}${label}</button>`;
  const sw = c => `<span class="sw" style="background:${c}"></span>`;
  const sec = (title, desc, body) => `<div class="card"><h3>${title}</h3>${desc ? `<p>${desc}</p>` : ""}<div class="opts">${body}</div></div>`;
  const clubs = D.clubs.filter(c => ACTIVE(c)).sort((a, b) => a.name.localeCompare(b.name));
  return `<h1 class="page">Settings</h1><p class="sub">Changes apply straight away and are saved in this browser only.</p>
  <div class="set">
   ${D.api ? `<div class="card"><h3>Your account</h3>${me() ? `<div class="acct">${me().avatar ? `<img src="${esc(me().avatar)}" alt="">` : ""}<div><b>${esc(me().name)}</b><p>You can edit ${isStaff(me()) ? "every player and club, as SSA staff" : "your own players, and clubs you manage"}. Look for the Edit button on their pages.</p></div><button class="opt" id="logout">Log out</button></div><div id="mine" class="mine"></div>` : `<p>Log in with Discord to edit your players and clubs. The site only sees your Discord name and ID.</p><a class="btn big" href="${esc(D.api)}/login">Log in with Discord</a>`}</div>` : ""}

   <h2 class="sec">Look</h2>
   <div class="card"><h3>Design</h3><p>The whole look and layout of the site. Everything below works on top of it.</p><div class="dz-grid">${DZN.map(([k, n, d]) => `<button class="opt dz-opt ${SET.design === k ? "on" : ""}" data-k="design" data-v="${k}" aria-pressed="${SET.design === k}"><span class="dzp dzp-${k}"><i></i><i></i><i></i><i></i></span><b>${n}</b><small>${d}</small></button>`).join("")}</div></div>
   ${SET.design === "legacy" ? `<div class="card"><h3>Legacy style</h3><p>The four older styles.</p><div class="designs">${DESIGNS.map(([k, n, d]) => `<button class="opt design-opt ${SET.ldesign === k ? "on" : ""}" data-k="ldesign" data-v="${k}" aria-pressed="${SET.ldesign === k}"><span class="dprev dp-${k}"><i></i><i></i><i></i></span><b>${n}</b><small>${d}</small></button>`).join("")}</div></div>` : ""}
   ${sec("Theme", "Dark or light. Every design has both.",
     opt("theme", "dark", "Dark", '<span class="prev" style="background:#080d1f"></span>') + opt("theme", "light", "Light", '<span class="prev" style="background:#eef2f8"></span>') + opt("theme", "system", "Match device", '<span class="prev" style="background:linear-gradient(90deg,#eef2f8 50%,#080d1f 50%)"></span>'))}
   ${sec("Colour", "The top bar, buttons and links.",
     opt("accent", "blue", "Album blue", sw("#2346b0")) + opt("accent", "red", "Red card", sw("#c22b36")) + opt("accent", "green", "Pitch green", sw("#168a57")) + opt("accent", "purple", "Purple", sw("#6233c2")) + opt("accent", "orange", "Sunset", sw("#d2601a")) + opt("accent", "teal", "Teal", sw("#0f8586")) + opt("accent", "rose", "Rose", sw("#c2336f")) + opt("accent", "slate", "Slate", sw("#2c3550")))}
   ${sec("Headline font", "",
     opt("font", "sporty", '<span style="font-family:Archivo;font-stretch:118%;font-weight:800;font-size:16px">Stadium</span>') + opt("font", "poster", '<span style="font-family:\'Big Shoulders Display\';font-weight:900;font-size:19px">Poster</span>') + opt("font", "editorial", '<span style="font-family:Fraunces,serif;font-weight:700;font-size:18px">Matchday programme</span>') + opt("font", "clean", '<span style="font-family:Barlow;font-weight:700;font-size:17px">Clean</span>') +
     opt("font", "kit-twente", '<span style="font-family:\'SSA Twente\';font-size:20px">Twente 24/25</span>') + opt("font", "kit-milan", '<span style="font-family:\'SSA Milan\';font-size:20px">AC Milan 18/19</span>') +
     opt("font", "kit-denmark", '<span style="font-family:\'SSA Denmark\';font-size:20px">Denmark Euro</span>') + opt("font", "kit-ea", '<span style="font-family:\'SSA EA\';font-size:19px">EA Sports</span>'))}
   ${sec("Text size", "", opt("size", "normal", "Normal") + opt("size", "large", '<span style="font-size:18px">Larger</span>'))}
   ${sec("Background", "", opt("bg", "plain", "Plain", '<span class="prev" style="background:var(--page)"></span>') + opt("bg", "dots", "Album dots", '<span class="prev pv-dots"></span>') + opt("bg", "stripes", "Pitch stripes", '<span class="prev pv-stripes"></span>') + opt("bg", "aurora", "Aurora", '<span class="prev pv-aurora"></span>') + opt("bg", "floodlights", "Floodlights", '<span class="prev pv-flood"></span>') + opt("bg", "custom", "Your own picture", '<span class="prev pv-custom"></span>') +
     (SET.bg === "custom" ? `<div class="bgcustom">
       <div class="bgrow"><label class="file">Upload a picture<input type="file" id="bgfile" accept="image/*"></label><span class="mute">or</span><input id="bgurl" type="url" placeholder="Paste an image link (https://…)"><button class="opt" id="bgurlgo" type="button">Use link</button>${(() => { try { return localStorage.getItem("ssa-bg"); } catch (e) { return null; } })() ? `<button class="opt" id="bgclear" type="button">Remove picture</button>` : ""}</div>
       <p class="hint" id="bgmsg">Stays in this browser only. Big pictures are shrunk first.</p>
       <div class="bgrow"><b>Fade</b>${opt("bgdim", "light", "Light") + opt("bgdim", "medium", "Medium") + opt("bgdim", "strong", "Strong")}<b style="margin-left:12px">Blur</b>${opt("bgblur", "off", "Sharp") + opt("bgblur", "on", "Blurred")}</div>
     </div>` : ""))}

   <div class="card"><h3>Colour scheme</h3><p>Pick a ready-made scheme, or set each colour yourself. These go on top of the design and the theme.</p>
     <div class="schemes"><button class="opt scheme ${!SET.cBar && !SET.cAccent && !SET.cPage && !SET.cCard ? "on" : ""}" data-scheme="-1"><span class="sw4"><i style="background:#1b3a94"></i><i style="background:#2346b0"></i><i style="background:#eef2f8"></i><i style="background:#fff"></i></span>Design default</button>${SCHEMES.map(([n, b, a, pg, c], i) => `<button class="opt scheme ${SET.cBar === b && SET.cAccent === a && SET.cPage === pg ? "on" : ""}" data-scheme="${i}"><span class="sw4"><i style="background:${b}"></i><i style="background:${a}"></i><i style="background:${pg}"></i><i style="background:${c}"></i></span>${n}</button>`).join("")}</div>
     <div class="pickers">${[["cBar", "Top bar", "#1b3a94"], ["cAccent", "Buttons and links", "#2346b0"], ["cPage", "Page background", "#eef2f8"], ["cCard", "Cards", "#ffffff"]].map(([k, l, d]) => `<label class="picker"><input type="color" data-pick="${k}" value="${SET[k] || d}"><span><b>${l}</b><small>${SET[k] ? esc(SET[k]) : "default"}</small></span>${SET[k] ? `<button type="button" class="ghost sm" data-unpick="${k}">Reset</button>` : ""}</label>`).join("")}</div></div>
   ${sec("Corners", "", opt("corners", "round", "Rounded") + opt("corners", "sharp", "Sharp") + opt("corners", "soft", "Extra round"))}
   ${sec("Contrast", "Darker text and clearer lines, easier to read in sunlight.", opt("contrast", "normal", "Normal") + opt("contrast", "high", "High contrast"))}
   ${sec("Top bar", "", opt("head", "full", "Full") + opt("head", "compact", "Compact") + opt("head", "static", "Scrolls away"))}

   <h2 class="sec">Football</h2>
   ${sec("Pitch", "The lineup pitches on club, national team and fit pages.", opt("pitch", "classic", "Classic stripes", '<span class="prev" style="background:repeating-linear-gradient(180deg,#1d7f4b 0 6px,#228a53 6px 12px)"></span>') + opt("pitch", "night", "Floodlit night", '<span class="prev" style="background:linear-gradient(#0f3b2a,#06261a)"></span>') + opt("pitch", "chalk", "Tactics board", '<span class="prev" style="background:#2b3a33"></span>') + opt("pitch", "paper", "Paper", '<span class="prev" style="background:#f3efe2;box-shadow:inset 0 0 0 1px #c9c2a8"></span>'))}
   ${sec("Stat bars", "The colours on attribute bars.", opt("bars", "tiers", "By quality", sw("linear-gradient(90deg,#d8343f,#2346b0,#1e9e62,#d9a520)")) + opt("bars", "accent", "Site colour", sw("var(--blue)")) + opt("bars", "mono", "Grey", sw("#8a93ad")))}
   ${sec("Money", "", opt("money", "short", "Short (€62M)") + opt("money", "full", "Full (€62,000,000)"))}

   <h2 class="sec">Stickers</h2>
   ${sec("Sticker size", "In the album and on club pages.", opt("stksize", "small", "Small") + opt("stksize", "normal", "Normal") + opt("stksize", "large", "Large"))}
   ${sec("Sticker style", "How player stickers are framed everywhere on the site.",
     opt("stk", "tiers", "Gold, silver, bronze", sw("linear-gradient(145deg,#f6d27a,#b8862b)")) + opt("stk", "club", "Club colours", sw("linear-gradient(145deg,#fff,#2346b0)")) + opt("stk", "holo", "Holographic", sw("linear-gradient(135deg,#ffd6e8,#c9f0ff,#d9ffd6,#fff2c2)")))}
   ${sec("Shine", "The moving foil on gold and holographic stickers.", opt("motion", "on", "On") + opt("motion", "off", "Off"))}

   <h2 class="sec">Sound</h2>
   ${sec("Sound effects", "Pack openings, walkouts, squad battles and selling in Ultimate Team. Automatic means on for computers and off for phones.", opt("sound", "auto", "Automatic") + opt("sound", "on", "On") + opt("sound", "off", "Off"))}
   ${sec("Volume", "", opt("vol", "low", "Quiet") + opt("vol", "medium", "Medium") + opt("vol", "high", "Loud"))}

   <h2 class="sec">Lists</h2>
   ${sec("Results look", "How games show on Home and the Results page. You can also switch on the Results page.", opt("resview", "ft", "Full-time") + opt("resview", "stats", "Stats"))}
   ${sec("Players page opens as", "Takes effect the next time you open Players. You can also switch there with the Album, Cards and Table buttons.", opt("view", "album", "Album") + opt("view", "cards", "Cards") + opt("view", "table", "Table"))}
   ${sec("Nationality", "How a player's country is shown in tables, on player pages and on stickers. Stickers use the short code unless you pick flag only.", opt("nat", "name", "Flag and name") + opt("nat", "code", "Flag and code (JPN)") + opt("nat", "flag", "Flag only") + `<div class="natprev">Preview: ${natHtml("Japan / South Korea", SET.nat)} · ${natHtml("England", SET.nat)} · ${natHtml("USA", SET.nat)}</div>`)}
   ${sec("Table rows", "", opt("zebra", "off", "Plain") + opt("zebra", "on", "Striped"))}
   ${sec("Highlight mine", "Outline the players and clubs you own or manage, once you're logged in.", opt("mine", "on", "On") + opt("mine", "off", "Off"))}
   ${sec("Start page", "Where the site opens when you visit the bare link.", opt("start", "home", "Home") + opt("start", "players", "Players") + opt("start", "club", "My favourite club") + opt("start", "news", "News") + opt("start", "fit", "Fit check"))}
   ${sec("Spacing", "", opt("density", "comfortable", "Comfortable") + opt("density", "compact", "Compact"))}
   ${sec("Favourite league", "The Players page starts filtered to this league.", opt("league", "", "All leagues") + LEAGUES.map(l => opt("league", l, l)).join(""))}

   <h2 class="sec">Your club</h2>
   <div class="card"><h3>Favourite club</h3><p>Shown at the top of the home page and highlighted in the league tables.</p>
     <select id="favclub" class="selbig"><option value="">No favourite</option>${clubs.map(c => `<option ${norm(SET.club) === norm(c.name) ? "selected" : ""}>${esc(c.name)}</option>`).join("")}</select></div>

   <div class="card"><h3>Hard refresh</h3><p>Reloads the whole site fresh, the same as Ctrl+F5 on a computer. Use it if something looks old or broken after an update.</p><button class="btn" data-hardrefresh>⟳ Hard refresh</button></div>
   <div><button class="opt" id="reset">Reset all settings</button></div>
  </div>`;
};

/* ---------------- router ---------------- */
function route() {
  const tm = location.hash.match(/^#\/login\?token=([^&]+)/);
  if (tm) { try { localStorage.setItem("ssa-session", decodeURIComponent(tm[1])); } catch (e) {} location.replace("#/settings"); return; }
  if (!D) return;       // data still loading: the first load draws the page when it arrives
  const [, rawPage = "", arg, arg2] = (location.hash || "#/").split("/");
  const page = rawPage.split("?")[0];
  const fn = V[page || "home"] || V.home;
  try { tmApply(); } catch (e) {}
  $("#app").innerHTML = (page === "" || page === "home" ? tmBanner() : "") + fn(arg, arg2);
  if (page === "edit") bindEdit();
  if (page === "tots") bindTots();
  if (page === "clubs") bindClubs();
  if (page === "manage") bindManage(arg);
  if (page === "addclub") { bindAddClub(); if (arg) { const b = document.querySelector(`[data-shell="${CSS.escape(decodeURIComponent(arg))}"]`); if (b) b.click(); } }
  if (page === "ut") bindUt();
  if (page === "sim") bindSim();
  if (page === "dev") bindDev();
  if (page === "nations") bindNations();
  if (page === "intl") bindIntl();
  if (page === "ntform") bindNtform();
  if (page === "addnation") bindAddNation();
  if (page === "irank") bindIrank();
  if (page === "cups") bindCupsPage();
  if (page === "users") { const q = $("#userq"); if (q) { q.oninput = () => { USERQ = q.value; const y = scrollY; route(); const n = $("#userq"); n.focus(); n.setSelectionRange(n.value.length, n.value.length); scrollTo(0, y); }; } }
  if (page === "admin") { document.querySelectorAll("[data-admcat]").forEach(b => b.onclick = () => { ADM.cat = b.dataset.admcat; route(); }); document.querySelectorAll("[data-admwho]").forEach(b => b.onclick = () => { ADM.who = b.dataset.admwho; route(); });
    const q = $("#admq"); if (q) q.onchange = () => { ADM.q = q.value; route(); }; const rr = $("#admre"); if (rr) rr.onclick = () => { ADM.items = null; route(); }; }
  const an = document.getElementById("nav-admin"); if (an) an.hidden = !isAdmin();
  if (an && isAdmin() && CHG) { const seen = +(localStorage.getItem("ssa-flags-seen") || 0), nn = statFlags().filter(g => g.t > seen).length; an.innerHTML = `Changelog${nn ? ` <span class="nav-badge" title="Big stat changes">🚩${nn}</span>` : ""}`; }
  const ap = document.getElementById("nav-appr"); if (ap) { const u2 = me(), n2 = u2 ? (can(u2, "claims") ? (D.claims || []).length : (D.claims || []).filter(c => c.user.id === u2.id).length) : 0;
    ap.hidden = !u2; ap.innerHTML = `Approvals${n2 ? ` <span class="nav-badge">${n2}</span>` : ""}`; }
  bindClaims();
  if (page === "fit") {
    const go = () => { const nm = $("#fitp").value.trim(), q = D.players.find(x => norm(x.name) === norm(nm)), c = $("#fitc").value; if (q) location.hash = `#/fit/${encodeURIComponent(q.id)}${c ? "/" + encodeURIComponent(c) : ""}`; };
    $("#fitp").onchange = go; $("#fitc").onchange = go;
    $("#fitp").oninput = () => { $("#fitbest").disabled = !D.players.some(x => norm(x.name) === norm($("#fitp").value.trim())); };
    $("#fitbest").onclick = () => { const q = D.players.find(x => norm(x.name) === norm($("#fitp").value.trim())); if (q) location.hash = `#/fit/${encodeURIComponent(q.id)}/best`; };
    document.querySelectorAll("[data-bs]").forEach(a => a.onclick = e => { e.preventDefault(); FITSORT = a.dataset.bs; const q = D.players.find(x => x.id === decodeURIComponent(arg));
      document.querySelectorAll("[data-bs]").forEach(b => b.classList.toggle("on", b === a)); $("#bflist").innerHTML = bestList(q, BESTROWS);
      $("#bfdesc").textContent = {overall: "A mix of everything below, minus clubs that can't pay", indiv: "Where he starts, in his best role, as the main man", team: "The strongest side he'd play for, and where they'd rank in their league", impact: "Where he raises the team rating the most", afford: "Best overall, only clubs with the budget"}[FITSORT] + "."; });
  }
  if (page === "player" && $("#fitclub")) {
    const p = D.players.find(x => x.id === decodeURIComponent(arg));
    const draw = () => { const c = D.clubs.find(x => x.id === $("#fitclub").value); $("#fitout").innerHTML = c ? fitHtml(p, c) : '<p class="hint">Pick a club to see where he\'d play and who he\'d replace.</p>'; $("#fitfull").href = `#/fit/${encodeURIComponent(p.id)}${c ? "/" + encodeURIComponent(c.id) : ""}`; };
    $("#fitclub").onchange = draw; draw();
    const of = $("#offer");
    if (of) of.querySelectorAll('input[name="kind"]').forEach(r => r.onchange = () => { const ln = of.querySelector('input[name="kind"]:checked').value === "loan"; of.querySelector(".of-loan").hidden = !ln; of.querySelector(".of-buy").hidden = ln; of.querySelector('button[type="submit"]').textContent = ln ? "Send loan offer" : "Send offer"; });
    if (of) of.onsubmit = async e => {
      e.preventDefault();
      const st = of.querySelector(".status"), btn = of.querySelector("button[type=submit]"), fd = new FormData(of), ln = fd.get("kind") === "loan";
      btn.disabled = true; st.textContent = "Sending…";
      try {
        const o = ln ? {club: fd.get("club"), loan: true, until: fd.get("until"), fee: +fd.get("lfee") || 0, buy: +fd.get("buy") || 0, mandatory: !!fd.get("mandatory"), note: fd.get("note") || ""} : {club: fd.get("club"), fee: +fd.get("fee") || 0, wage: +fd.get("wage") || 0, years: +fd.get("years") || 3};
        await api("/edit", {method: "POST", body: JSON.stringify({kind: "player", id: p.id, label: `${ln ? "Loan offer" : "Offer"} for ${p.name}`, changes: {_offer: o}})});
        st.innerHTML = "Sent. Within a minute or two Kairo posts it in #transfer-window for everyone involved to accept. Track it in <a href='#/settings'>Settings</a>.";
      } catch (err) { st.textContent = err.message; btn.disabled = false; }
    };
  }
  if (page === "news") document.querySelectorAll(".chips a[data-f]").forEach(a => a.onclick = e => { e.preventDefault(); NEWSF = a.dataset.f; route(); });
  if (page === "profile" && me()) {
    if ($("#bk-run")) {
      $("#bk-run").onclick = bulkRun;
      document.querySelectorAll("[data-who]").forEach(a => a.onclick = e => { e.preventDefault(); PROF.who = a.dataset.who; document.querySelectorAll("[data-who]").forEach(b => b.classList.toggle("on", b === a)); if ($("#bk-list")) bulkRun(); });
      document.querySelectorAll("[data-bs2]").forEach(a => a.onclick = e => { e.preventDefault(); PROF.sort = a.dataset.bs2; document.querySelectorAll("[data-bs2]").forEach(b => b.classList.toggle("on", b === a)); if ($("#bk-list")) bulkRun(); });
      if (arg === "fits") bulkRun();
    }
    api("/mine").then(m => {
      const rows = [...m.pending.map(x => `<li><span class="tag">Waiting</span>${esc(x.label)}</li>`), ...m.done.slice(0, 15).map(x => `<li><span class="tag ${x.ok ? "in" : "red"}">${x.ok ? "Done" : "Not saved"}</span>${esc(x.msg || x.label)}</li>`)];
      $("#mine").innerHTML = rows.length ? `<ul class="mine-list">${rows.join("")}</ul>` : `<p class="hint">No edits yet.</p>`;
    }).catch(() => { $("#mine").innerHTML = `<p class="hint">Couldn't load your edits right now.</p>`; });
  }
  if (page === "approvals" && me() && $("#mine")) {
    api("/mine").then(m => {
      const rows = [...m.pending.map(x => `<li><span class="tag">Waiting</span>${esc(x.label)}</li>`), ...m.done.slice(0, 40).map(x => `<li><span class="tag ${x.ok ? "in" : "red"}">${x.ok ? "Done" : "Not saved"}</span>${esc(x.msg || x.label)}</li>`)];
      $("#mine").innerHTML = rows.length ? `<ul class="mine-list">${rows.join("")}</ul>` : `<p class="hint">No edits yet.</p>`;
    }).catch(() => { $("#mine").innerHTML = `<p class="hint">Couldn't load your edits right now.</p>`; });
  }
  if (page === "settings" && me() && D.api) {
    $("#logout").onclick = () => { try { localStorage.removeItem("ssa-session"); } catch (e) {} route(); };
    api("/mine").then(m => {
      const rows = [...m.pending.map(x => `<li><span class="tag">Waiting</span>${esc(x.label)}</li>`), ...m.done.slice(0, 10).map(x => `<li><span class="tag ${x.ok ? "in" : "red"}">${x.ok ? "Done" : "Not saved"}</span>${esc(x.msg || x.label)}</li>`)];
      $("#mine").innerHTML = rows.length ? `<h4>Your recent edits</h4><ul>${rows.join("")}</ul>` : "";
    }).catch(() => {});
  }
  document.querySelectorAll("#nav a, .tb-right a").forEach(a => { const h = a.getAttribute("href").split("/")[1]; a.classList.toggle("on", h === page || (h === "" && !page) || (h === "players" && page === "player") || (h === "clubs" && page === "club") || (h === "profile" && page === "edit")); });
  document.querySelectorAll(".ngroup").forEach(g => { g.classList.toggle("on", !!g.querySelector(".ngmenu a.on")); g.classList.remove("open"); g.querySelector(".ngbtn").setAttribute("aria-expanded", "false"); });
  document.querySelectorAll("#nav .mg").forEach(g => g.classList.toggle("on", !!g.querySelector("a.on:not([data-hardrefresh]):not(.mg-look)")));
  document.querySelectorAll("#nav .mg-look").forEach(a => a.classList.remove("on"));
  { const hr = document.querySelector("#nav [data-hardrefresh]"); if (hr) hr.classList.remove("on");
    const g = [...document.querySelectorAll("#nav .mg.on")].find(x => x.dataset.g !== "more") || document.querySelector("#nav .mg.on"), cur = g && g.querySelector("a.on b");
    const tab = !page || page === "home" ? "home" : g ? g.dataset.g : "more";
    document.querySelectorAll(".tabbar [data-tab]").forEach(b => b.classList.toggle("on", b.dataset.tab === tab));
    const wh = $("#tb-where"); if (wh) wh.innerHTML = g && cur && tab !== "home" ? `<span>${g.querySelector(".mg-t").textContent}</span><b>${cur.textContent}</b>` : "";
    document.querySelectorAll("[data-mirror]").forEach(a => { const o = document.getElementById(a.dataset.mirror); a.hidden = !o || o.hidden; }); }
  const u_ = me(), nm = $("#nav-me");
  if (nm) nm.innerHTML = u_ ? `${u_.avatar ? `<img src="${esc(u_.avatar)}" alt="">` : `<span class="nav-av">${esc((u_.name || "?")[0].toUpperCase())}</span>`}<span>${esc(u_.name)}</span>` : (D.api ? "Log in" : "Profile");
  menuSet(false);
  if (page === "changes") document.querySelectorAll(".ch-span button").forEach(b => b.onclick = () => { CHP.span = +b.dataset.span; route(); });
  if (page === "ballon") bindBallon();
  if (page === "match") document.querySelectorAll(".mt-tabs button").forEach(b => b.onclick = () => { MT = b.dataset.mt; document.querySelectorAll(".mt-tabs button").forEach(x => x.classList.toggle("on", x === b)); document.querySelectorAll(".mt-pane").forEach(p => p.hidden = p.dataset.p !== MT); });
  if (page === "results") {
    drawResults();
    document.querySelectorAll(".res-comps button").forEach(b => b.onclick = () => { RF.comp = b.dataset.c; RES_N = 24; document.querySelectorAll(".res-comps button").forEach(x => x.classList.toggle("on", x === b)); drawResults(); });
    document.querySelectorAll(".res-stage button").forEach(b => b.onclick = () => { RF.stage = b.dataset.s; RES_N = 24; document.querySelectorAll(".res-stage button").forEach(x => x.classList.toggle("on", x === b)); drawResults(); });
    $("#rf-q").oninput = e => { RF.q = e.target.value; RES_N = 24; drawResults(); };
    $("#res-more button").onclick = () => { RES_N += 24; drawResults(); };
    document.querySelectorAll(".res-seg button").forEach(b => b.onclick = () => { SET.resview = b.dataset.rv; saveSet(); document.querySelectorAll(".res-seg button").forEach(x => x.classList.toggle("on", x === b)); drawResults(); });
  }
  if (page === "players") {
    drawPlayers();
    $("#f-q").oninput = e => { PS.q = e.target.value; drawPlayers(); };
    $("#f-pos").onchange = e => { PS.pos = e.target.value; drawPlayers(); };
    $("#f-league").onchange = e => { PS.league = e.target.value; drawPlayers(); };
    $("#f-nation").onchange = e => { PS.nation = e.target.value; drawPlayers(); };
    $("#f-ret").onchange = e => { PS.ret = e.target.checked; drawPlayers(); };
    $("#f-own").onchange = e => { PS.own = e.target.value; document.querySelectorAll(".own-legend button").forEach(b => b.classList.toggle("on", b.dataset.own === PS.own)); drawPlayers(); };
    document.querySelectorAll(".own-legend button").forEach(b => b.onclick = () => { PS.own = PS.own === b.dataset.own ? "" : b.dataset.own; $("#f-own").value = PS.own; document.querySelectorAll(".own-legend button").forEach(x => x.classList.toggle("on", x.dataset.own === PS.own)); drawPlayers(); });
    $("#f-sort").onchange = e => { const [k, d] = e.target.value.split("|"); PS.sort = k; PS.dir = +d; drawPlayers(); };
    document.querySelectorAll(".seg button").forEach(b => b.onclick = () => { PS.view = SET.view = b.dataset.v; saveSet(); document.querySelectorAll(".seg button").forEach(x => x.classList.toggle("on", x === b)); drawPlayers(); });
  }
  if (page === "settings") {
    $("#favclub").onchange = e => { SET.club = e.target.value; saveSet(); };
    const keep = u => { try { localStorage.setItem("ssa-bg", u); applyBg(); $("#bgmsg").textContent = "Background set."; route(); } catch (e) { $("#bgmsg").textContent = "That picture is too big to keep in the browser. Try a smaller one."; } };
    if ($("#bgfile")) $("#bgfile").onchange = async e => { const f = e.target.files[0]; if (!f) return; try { keep(await shrinkBg(f)); } catch (err) { $("#bgmsg").textContent = err.message; } };
    if ($("#bgurlgo")) $("#bgurlgo").onclick = () => { const u = $("#bgurl").value.trim(); if (!/^https:\/\//.test(u)) { $("#bgmsg").textContent = "Paste a link that starts with https://"; return; } keep(u); };
    if ($("#bgclear")) $("#bgclear").onclick = () => { try { localStorage.removeItem("ssa-bg"); } catch (e) {} applyBg(); route(); };
    document.querySelectorAll("[data-scheme]").forEach(b => b.onclick = () => { const i = +b.dataset.scheme, sc = SCHEMES[i];
      Object.assign(SET, sc ? {cBar: sc[1], cAccent: sc[2], cPage: sc[3], cCard: sc[4]} : {cBar: "", cAccent: "", cPage: "", cCard: ""}); saveSet(); const y = scrollY; route(); scrollTo(0, y); });
    document.querySelectorAll("[data-pick]").forEach(inp => { inp.oninput = () => { SET[inp.dataset.pick] = inp.value; applyColors(); }; inp.onchange = () => { SET[inp.dataset.pick] = inp.value; saveSet(); const y = scrollY; route(); scrollTo(0, y); }; });
    document.querySelectorAll("[data-unpick]").forEach(b => b.onclick = e => { e.preventDefault(); SET[b.dataset.unpick] = ""; saveSet(); const y = scrollY; route(); scrollTo(0, y); });
    $("#reset").onclick = () => { Object.assign(SET, SET_DEF); PS.view = SET.view; PS.league = ""; saveSet(); route(); };
    document.querySelectorAll(".opt[data-k]").forEach(b => b.onclick = () => {
      SET[b.dataset.k] = b.dataset.v; saveSet();
      if (b.dataset.k === "view") PS.view = SET.view;
      if (b.dataset.k === "league") PS.league = SET.league;
      const y = window.scrollY; route(); window.scrollTo(0, y);
    });
  }
  if (page === "stats") {
    const keep = () => { const y = scrollY; route(); setTimeout(() => scrollTo(0, y), 0); };
    document.querySelectorAll("[data-s]").forEach(b => b.onclick = () => { SS.season = b.dataset.s; keep(); });
    document.querySelectorAll(".res-comps [data-l]").forEach(b => b.onclick = () => { SS.league = b.dataset.l; keep(); });
    document.querySelectorAll("[data-line]").forEach(b => b.onclick = () => { SS.line = b.dataset.line; keep(); });
    document.querySelectorAll("[data-scope]").forEach(b => b.onclick = () => { SS.comp = b.dataset.scope; SS.sub = ""; keep(); });
    document.querySelectorAll("[data-sub]").forEach(b => b.onclick = () => { SS.sub = b.dataset.sub; keep(); });
    document.querySelectorAll("[data-sk]").forEach(b => b.onclick = () => { SS.sort = b.dataset.sk; keep(); });
    const mo = $("#sx-more"); if (mo) mo.onclick = () => { SS.n = (SS.n || 50) + 50; keep(); };
  }
  window.scrollTo(0, 0);
}
function menuSet(open, sheet) {
  const n = $("#nav"); if (!n) return;
  n.classList.toggle("open", !!open); if (open && sheet) n.dataset.sheet = sheet; else delete n.dataset.sheet;
  $("#burger").setAttribute("aria-expanded", String(!!open && !sheet));
  document.documentElement.classList.toggle("menu-open", !!open);
  const sc = $("#menu-scrim"); if (sc) sc.hidden = !open;
  document.querySelectorAll(".tabbar [data-sheet]").forEach(b => { const on = !!open && b.dataset.sheet === sheet; b.setAttribute("aria-expanded", String(on)); b.classList.toggle("open", on); });
}
$("#burger").onclick = () => menuSet(!$("#nav").classList.contains("open"));
document.querySelectorAll(".ngbtn").forEach(b => b.onclick = e => {
  e.stopPropagation(); const g = b.parentElement, open = !g.classList.contains("open");
  document.querySelectorAll(".ngroup").forEach(x => { x.classList.remove("open"); x.querySelector(".ngbtn").setAttribute("aria-expanded", "false"); });
  g.classList.toggle("open", open); b.setAttribute("aria-expanded", String(open));
});
document.addEventListener("click", e => { if (!e.target.closest(".ngroup")) document.querySelectorAll(".ngroup.open").forEach(x => { x.classList.remove("open"); x.querySelector(".ngbtn").setAttribute("aria-expanded", "false"); }); });
document.addEventListener("keydown", e => { if (e.key === "Escape") document.querySelectorAll(".ngroup.open").forEach(x => { x.classList.remove("open"); x.querySelector(".ngbtn").setAttribute("aria-expanded", "false"); x.querySelector(".ngbtn").focus(); }); });
function lookPick() {
  if (SET.lookseen || $("#look-pick")) return;
  document.body.insertAdjacentHTML("beforeend", `<aside id="look-pick" class="look-pick" aria-label="Pick a design"><b>New: pick your look</b><p>The site has new designs. Try them here, or keep the old one with Legacy.</p><div>${DZN.map(([k, n]) => `<button type="button" class="${SET.design === k ? "on" : ""}" data-look="${k}">${n}</button>`).join("")}</div><button type="button" class="look-x" data-look="">Done</button></aside>`);
}
document.addEventListener("click", e => { const b = e.target.closest && e.target.closest("[data-look]"); if (!b) return;
  if (b.dataset.look) { SET.design = b.dataset.look; saveSet(); document.querySelectorAll("#look-pick [data-look]").forEach(x => x.classList.toggle("on", x.dataset.look === SET.design)); if (location.hash.startsWith("#/settings")) route(); }
  else { SET.lookseen = 1; saveSet(); const lp = $("#look-pick"); if (lp) lp.remove(); } });
setTimeout(lookPick, 1500);
document.querySelectorAll(".tabbar [data-sheet]").forEach(b => b.onclick = () => { const n = $("#nav"); menuSet(!(n.classList.contains("open") && n.dataset.sheet === b.dataset.sheet), b.dataset.sheet); });
document.addEventListener("click", e => { if (e.target.id === "menu-scrim" || (e.target.closest && e.target.closest("#nav a, .tabbar a"))) menuSet(false); });
document.addEventListener("keydown", e => { if (e.key === "Escape" && $("#nav").classList.contains("open")) { const sh = $("#nav").dataset.sheet; menuSet(false); (sh ? document.querySelector(`.tabbar [data-sheet="${sh}"]`) : $("#burger")).focus(); } });
{ let lastY = 0; addEventListener("scroll", () => { const y = scrollY, t = $("#top"); if (t) t.classList.toggle("scrolled", y > 8); lastY = y; }, {passive: true}); }
/* v18 smooth */
function vt(f) {      // cross-fade between two states of the page, where the browser can
  if (!document.startViewTransition || SET.motion === "off" || document.hidden) return f();
  try { const t = document.startViewTransition(f); t.ready.catch(() => {}); t.finished.catch(() => {}); } catch (e) { f(); }
}
const SCY = {}; let NAVBACK = false, LASTHASH = location.hash;
if (window.navigation && navigation.addEventListener) navigation.addEventListener("navigate", e => { NAVBACK = e.navigationType === "traverse"; });
window.addEventListener("hashchange", () => {
  SCY[LASTHASH] = window.scrollY; const back = NAVBACK, h = location.hash; NAVBACK = false; LASTHASH = h;
  vt(() => { route(); if (back && SCY[h] != null) window.scrollTo(0, SCY[h]); });     // going back lands where you were
});
fetch("data.json", {cache: "no-cache"}).then(r => r.json()).then(d => {
  (d.players || []).forEach(p => { if (!p.img) { p.img = NOFACE; p.noface = true; } });   // placeholder silhouette for anyone without a picture
  D = d; LEAGUES = [...new Set([...LEAGUES, ...(d.leagues_extra || [])])]; idx();
  $("#season-line").textContent = `Season ${d.season} · ${d.game_date}`;
  $("#built").textContent = "Last updated " + new Date(d.built * 1000).toLocaleString("en-GB", {dateStyle: "medium", timeStyle: "short"});
  if ((!location.hash || location.hash === "#/" || location.hash === "#") && SET.start && SET.start !== "home") {
    const fav = D.clubs.find(c => norm(c.name) === norm(SET.club));
    const to = SET.start === "club" ? (fav ? `#/club/${encodeURIComponent(fav.id)}` : "") : `#/${SET.start}`;
    if (to) { history.replaceState(null, "", to); }
  }
  route(); liveStart();
  if (isAdmin() && !CHG) fetch("changes.json?x=" + Date.now(), {cache: "no-cache"}).then(r => r.json()).then(j => { CHG ||= j; const an = $("#nav-admin"), seen = +(localStorage.getItem("ssa-flags-seen") || 0), nn = statFlags().filter(g => g.t > seen).length; if (an && nn) an.innerHTML = `Changelog <span class="nav-badge" title="Big stat changes">🚩${nn}</span>`; }).catch(() => {});
}).catch(e => { $("#app").innerHTML = `<div class="empty">Couldn't load the archive (${esc(e.message)}).</div>`; });
