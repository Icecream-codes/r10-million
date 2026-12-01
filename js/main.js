// R10 Million: The First Year — screens and interaction.
import * as E from "./engine.js";
import { CHARACTERS, byId } from "./content/characters.js";
import EP1 from "./content/episode1.js";
import { LITERACY, LITERACY_FOOTNOTE } from "./content/literacy.js";
import { CREDITS } from "./content/credits.js";
import { rands, signed, short, esc } from "./format.js";
import * as sfx from "./audio.js";
import * as A from "./analytics.js";
import { makeShareCard } from "./share.js";

const $ = (sel, root = document) => root.querySelector(sel);
const frame = $("#frame"), screenEl = $("#screen"), hud = $("#hud"), sheet = $("#sheet"), toastEl = $("#toast");
const SAVE = "r10.save.v1", AGE = "r10.age.v1";
const params = new URLSearchParams(location.search);

let demo = params.has("demo") ? params.get("demo") !== "0" : localStorage.getItem("r10.demo") === "1";
if (params.has("demo")) localStorage.setItem("r10.demo", demo ? "1" : "0");

const app = { state: null, pending: null, shown: 0, busy: false, raf: 0, lastLiteracy: null, lastItems: [], litShown: new Set() };

// ------------------------------------------------------------------ scene and HUD
let flip = false;
function setScene(src, grade = "golden", layout = "bottom") {
  frame.dataset.grade = grade;
  frame.dataset.layout = layout;
  if (!src) return;
  const a = $("#scene-a"), b = $("#scene-b");
  const cur = flip ? b : a, next = flip ? a : b;
  if (cur.getAttribute("src") === src && cur.classList.contains("on")) return;
  const swap = () => { next.classList.add("on"); cur.classList.remove("on"); };
  next.classList.remove("on");
  next.onload = swap;
  next.src = src;
  if (next.complete && next.naturalWidth) requestAnimationFrame(swap);
  flip = !flip;
}

function showHud(on) {
  hud.hidden = !on;
  screenEl.classList.toggle("no-hud", !on);
}

const decisionsFor = (s) => EP1.decisions.filter((d) => !s.demo || d.demo);
const currentDecision = () => decisionsFor(app.state)[app.state.current_decision];

function updateHud(s) {
  const list = decisionsFor(s);
  $("#hud-ep").textContent = "EPISODE 1";
  $("#hud-pips").innerHTML = list.map((_, i) => `<i class="${i < s.current_decision ? "on" : i === s.current_decision ? "now" : ""}"></i>`).join("");
  const locked = s.finances.investments.filter((i) => i.locked).reduce((a, i) => a + i.amount, 0);
  const sub = [];
  if (locked) sub.push(`${short(locked)} locked`);
  const other = E.invested(s) - locked + E.invested(s, { counted: false });
  if (other) sub.push(`${short(other)} invested`);
  if (s.finances.debt) sub.push(`Debt ${short(s.finances.debt)}`);
  $("#bal-sub").textContent = sub.join(" · ");
  frame.dataset.mood = E.moodFor(E.netWorth(s)); // mood follows verified net worth
}

function setBalance(v) { app.shown = v; $("#bal-value").textContent = rands(v); }

function animateBalance(to, { from = app.shown, dur = 900 } = {}) {
  cancelAnimationFrame(app.raf);
  const el = $("#bal-value"), t0 = performance.now();
  let lastTick = 0;
  const step = (t) => {
    const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
    el.textContent = rands(from + (to - from) * e);
    if (t - lastTick > 70 && k < 1) { sfx.tick(); lastTick = t; }
    if (k < 1) app.raf = requestAnimationFrame(step); else app.shown = to;
  };
  app.raf = requestAnimationFrame(step);
}

function flashDelta(delta) {
  if (!delta) return;
  const b = $("#balance"), d = document.createElement("div");
  d.className = "delta" + (delta > 0 ? " pos" : "");
  d.textContent = signed(delta);
  b.appendChild(d);
  b.classList.remove("hit"); void b.offsetWidth; b.classList.add("hit");
  setTimeout(() => d.remove(), 1900);
}

function toast(text) {
  toastEl.textContent = text;
  toastEl.hidden = false;
  clearTimeout(app.toastTimer);
  app.toastTimer = setTimeout(() => (toastEl.hidden = true), 3400);
}

function paint(html, cls = "") {
  screenEl.className = `screen fade-in ${cls}`;
  screenEl.innerHTML = html;
  screenEl.scrollTop = 0;
}

// ------------------------------------------------------------------ save
function save() {
  try {
    const last = app.state.decisions[app.state.decisions.length - 1];
    localStorage.setItem(SAVE, JSON.stringify({ state: app.state, pending: app.pending ? { parent: app.pending.parent.id, option: last && last.option } : null }));
  } catch { /* ignore */ }
}
function loadSave() {
  try {
    const s = JSON.parse(localStorage.getItem(SAVE) || "null");
    return s && s.state && s.state.version === 1 && byId(s.state.character.archetype) ? s : null;
  } catch { return null; }
}
const clearSave = () => localStorage.removeItem(SAVE);

function resume(saved) {
  app.state = saved.state;
  app.pending = null;
  if (saved.pending) {
    const parent = EP1.decisions.find((d) => d.id === saved.pending.parent);
    const opt = parent && parent.options.find((o) => o.id === saved.pending.option);
    if (opt && opt.followUp) app.pending = { parent, follow: opt.followUp };
  }
  A.session(true);
  showHud(true); setBalance(app.state.finances.balance); updateHud(app.state);
  go(currentDecision() || app.pending ? "decision" : "closing");
}

// ------------------------------------------------------------------ screens
const screens = {};
function go(name, arg) { app.screen = name; closeSheet(); screens[name](arg); }

screens.age = () => {
  showHud(false); setScene("assets/scenes/title.jpg", "golden", "center");
  paint(`<div class="spacer"></div><div class="panel">
    <div class="age-badge">18+</div>
    <h2 class="prompt">This story is for adults.</h2>
    <p class="narration">R10 Million: The First Year uses fictional money only. There's no betting and no real money anywhere in the game.</p>
    <button class="btn primary" data-act="ageYes">I'm 18 or older</button>
    <button class="btn ghost" data-act="ageNo">I'm under 18</button>
    <p class="fine">Concept prototype for the Super Group Graduate Programme 2027 panel.</p>
  </div>`, "no-hud");
};

screens.underage = () => {
  paint(`<div class="spacer"></div><div class="panel"><h2 class="prompt">Sorry, this experience is for adults only.</h2><p class="narration">Come back when you're 18.</p></div>`, "no-hud");
};

screens.title = () => {
  showHud(false); setScene("assets/scenes/title.jpg", "golden");
  frame.dataset.mood = "golden";
  const saved = loadSave();
  paint(`<div class="spacer"></div><div class="panel title-screen">
    <div class="eyebrow">ONE YEAR · TEN MILLION RAND</div>
    <h1 class="wordmark"><span class="gold">R10<br>MILLION</span><span class="sub">THE FIRST YEAR</span></h1>
    <p class="tagline">Inspired by real South African stories of sudden wealth. Five lives. Eight episodes. Every choice compounds.</p>
    ${saved
      ? `<button class="btn primary" data-act="resume">Continue ${esc(byId(saved.state.character.archetype).name)}'s story</button><button class="btn ghost" data-act="new">New story</button>`
      : `<button class="btn primary" data-act="new">Start</button>`}
    <div class="row" style="justify-content:center;margin-top:6px">
      <button class="link" data-act="how">How it works</button>
      <button class="link" data-act="credits">Credits</button>
      <button class="link" data-act="sound">${sfx.isMuted() ? "Sound: off" : "Sound: on"}</button>
    </div>
    <p class="fine">Fictional money · No wagering · 18+ · Concept prototype</p>
  </div>`, "no-hud");
};

screens.select = () => {
  showHud(false); setScene("assets/scenes/title.jpg", "golden");
  paint(`<div class="select-head"><div class="kicker">Choose your story</div><h2>Who gets the R10 million?</h2><p>Each life comes with its own pressures.</p></div>
    <div class="cards">${CHARACTERS.map((c) => `
      <button class="card" data-act="pick" data-id="${c.id}">
        <img src="${c.image}" alt="" loading="lazy">
        <div class="ct"><span>${esc(c.label)}</span><b>${esc(c.name)}, ${c.age} · ${esc(c.home)}</b><em>${esc(c.teaser)}</em></div>
      </button>`).join("")}</div>
    <button class="link" data-act="title">Back</button>`, "no-hud");
};

screens.profile = (id) => {
  const c = byId(id);
  showHud(false); setScene(c.image, "golden");
  paint(`<div class="spacer"></div><div class="panel">
    <div class="kicker">${esc(c.label)} · ${esc(c.home)}</div>
    <h2 class="prompt" style="font-size:2em">${esc(c.name)}, ${c.age}</h2>
    <p class="narration">${esc(c.backstory)}</p>
    <div class="pressures">${c.pressures.map((p) => `<span>${esc(p)}</span>`).join("")}</div>
    <p class="flaw">Fatal flaw: <b>${esc(c.flaw)}</b></p>
    <button class="btn primary" data-act="start" data-id="${c.id}">Start Episode 1</button>
    <button class="btn ghost" data-act="select">Choose someone else</button>
  </div>`, "no-hud");
};

screens.episode = () => {
  showHud(false); setScene(E.val(EP1.intro.image, app.state), "night", "center");
  paint(`<div class="ep-card" style="margin:auto" data-act="next">
    <div class="num">${esc(EP1.number.toUpperCase())}</div>
    <h2>${esc(EP1.title)}</h2>
    <p>${esc(EP1.timeline)}</p>
  </div><p class="fine">Tap to begin</p>`, "no-hud center");
  clearTimeout(app.epTimer);
  app.epTimer = setTimeout(() => app.screen === "episode" && go("notification"), 2800);
};

screens.notification = () => {
  const s = app.state, I = EP1.intro;
  showHud(false); setScene(E.val(I.image, s), "night", "center");
  paint(`<div style="text-align:center;margin-top:8%">
      <div class="lock-time">21:12</div>
      <div class="lock-date">Day 1 · ${esc(E.val(I.where, s))}</div>
      <div class="notif">
        <div class="notif-top"><span class="notif-icon">R</span>Your bank<span class="now">now</span></div>
        <b>Payment received</b>
        <p>R10,000,000.00 has been paid into your account.<br>Ref: ${esc(E.val(I.reference, s))}</p>
      </div>
    </div>
    <div class="spacer"></div>
    <div class="panel"><p class="narration">${esc(E.val(I.narration, s))}</p>
      <button class="btn primary" data-act="openApp">Open your banking app</button></div>`, "no-hud");
  setTimeout(() => sfx.ring(), 600);
};

function optHtml(o, i, s) {
  const h = s.flags.literacy_popups_read > 0 ? E.val(o.hint, s) : null;
  const hint = h ? `<span class="hint">${esc(h)}</span>` : "";
  return `<button class="opt" data-act="choose" data-i="${i}">
    <span class="k">${"ABCD"[i]}</span>
    <span class="t">${esc(E.val(o.label, s))}${o.sub ? `<small>${esc(E.val(o.sub, s))}</small>` : ""}${hint}</span>
  </button>`;
}

function callHtml(c) {
  return `<div class="call">
    <div class="avatar">${esc(c.initials)}</div>
    <div>
      <div class="who">${esc(c.caller)} · calling</div>
      <div class="rel">${esc(c.relation)}</div>
      ${c.lead ? `<div class="lead">${esc(c.lead)}</div>` : ""}
      <div class="line">“${esc(c.line)}”</div>
      <span class="ask">The ask: ${rands(c.amount)} · ${esc(c.what)}</span>
    </div>
  </div>`;
}

screens.decision = () => {
  const s = app.state;
  const d = app.pending ? app.pending.follow : currentDecision();
  if (!d) return go("closing");
  const parent = app.pending ? app.pending.parent : d;
  setScene(E.val(d.image || parent.image, s), d.grade || parent.grade);
  showHud(true); updateHud(s);
  const call = !app.pending && d.call ? d.call(s) : null;
  paint(`<div class="spacer"></div><div class="panel">
    <div class="kicker">${esc(E.val(parent.when, s))} · ${esc(E.val(parent.where, s))}</div>
    <div class="dtitle">${esc(E.val(d.title, s))}</div>
    ${call ? callHtml(call) : `<p class="narration">${esc(E.val(d.narration, s))}</p>`}
    <h2 class="prompt">${esc(E.val(d.prompt, s))}</h2>
    <div class="options">${d.options.map((o, i) => optHtml(o, i, s)).join("")}</div>
    <p class="fine">Hold an option to see what it costs.</p>
  </div>`);
  if (call) setTimeout(() => sfx.ring(), 300);
  app.busy = false;
};

function chipsHtml(items) {
  return items.map((it) => {
    if (it.type === "spend") return `<span class="chip neg">${signed(-it.amount)} · ${esc(it.label)}</span>`;
    if (it.type === "invest") return `<span class="chip neu">${rands(it.amount)} → ${esc(it.label)}</span>`;
    if (it.type === "income") return `<span class="chip neg">${signed(it.monthly)}/month · ${esc(it.label)}</span>`;
    if (it.type === "debt" && it.amount < 0) return `<span class="chip pos">Debt cleared</span>`;
    return "";
  }).join("");
}

function choose(i) {
  if (app.busy || screenEl.querySelector(".opt.sel")) return;
  app.busy = true;
  const before = app.state;
  const follow = !!app.pending;
  const d = follow ? app.pending.follow : currentDecision();
  const parent = follow ? app.pending.parent : d;
  const o = d.options[i];
  sfx.choose();
  const res = E.choose(before, follow ? { ...d, id: parent.id } : d, o, { followUp: follow });
  A.track("decision", { decision: parent.id, option: o.id, label: E.val(o.label, before), followUp: follow, archetype: before.character.archetype });

  const btns = screenEl.querySelectorAll(".opt");
  btns.forEach((b, j) => b.classList.add(j === i ? "sel" : "dim"));

  if (o.followUp) {
    app.state = res.state;
    app.pending = { parent: d, follow: o.followUp };
    save();
    setTimeout(() => go("decision"), 500);
    return;
  }

  app.pending = null;
  app.state = res.state;
  save();
  const panel = $(".panel", screenEl);
  setTimeout(() => {
    btns.forEach((b, j) => j !== i && b.remove());
    panel.querySelector(".fine")?.remove();
    const chips = chipsHtml(res.items);
    panel.insertAdjacentHTML("beforeend", `<div class="fade-in">
      <p class="outcome">${esc(E.val(o.outcome, before))}</p>
      ${chips ? `<div class="chips">${chips}</div>` : ""}
      <button class="btn primary" data-act="continue">Continue</button>
    </div>`);
    panel.scrollTop = panel.scrollHeight;
    if (res.delta) { animateBalance(app.state.finances.balance); flashDelta(res.delta); sfx.spend(); } else sfx.calm();
    updateHud(app.state);
    for (const ev of res.events) { frame.dataset.mood = ev.mood; toast(ev.text); sfx.warn(); }
    app.busy = false;
  }, 380);
  app.lastLiteracy = E.val(o.literacy, before);
  app.lastItems = res.items;
}

function next() {
  const lit = app.lastLiteracy;
  app.lastLiteracy = null;
  const proceed = () => (currentDecision() ? go("decision") : go("closing"));
  if (lit && LITERACY[lit] && !app.litShown.has(lit)) {
    app.litShown.add(lit);
    literacySheet(lit, proceed);
  } else proceed();
}

// One row per decision (follow-ups folded in), with money split into spent, invested and debt repaid.
function groupDecisions(s, joiner) {
  const money = {};
  for (const e of s.finances.expense_history) {
    const m = (money[e.decision] ||= { spent: 0, invested: 0, debt: 0 });
    if (e.invested) m.invested += e.amount; else if (e.category === "debt") m.debt += e.amount; else m.spent += e.amount;
  }
  const out = [];
  for (const d of s.decisions) {
    if (d.followUp && out.length) { const g = out[out.length - 1]; g.label = joiner ? g.label + joiner + d.label : d.label; }
    else out.push({ id: d.id, label: d.label, ...(money[d.id] || { spent: 0, invested: 0, debt: 0 }) });
  }
  return out;
}

function moneyTag(g) {
  if (g.spent) return `<span class="c">${signed(-g.spent)}</span>`;
  if (g.invested) return `<span class="c inv">${short(g.invested)} invested</span>`;
  if (g.debt) return `<span class="c inv">${short(g.debt)} debt paid</span>`;
  return "";
}

screens.closing = () => {
  const s = app.state;
  showHud(true); updateHud(s); setBalance(s.finances.balance);
  setScene(E.val(EP1.closing.image, s), EP1.closing.grade, "summary");
  const p = E.personality(s);
  if (!app.completedTracked) { A.track("complete", { archetype: s.character.archetype, balance: s.finances.balance, netWorth: E.netWorth(s), persona: p.id }); app.completedTracked = true; }
  const inv = E.invested(s), unv = E.invested(s, { counted: false });
  const rows = [["financial_health", "Money health"], ["social_capital", "Relationships"], ["mental_health", "Peace of mind"], ["external_risk", "Risk exposure"], ["recovery_potential", "Bounce-back"]];
  const meter = rows.map(([k, label]) => {
    const r = E.describeStack(k, s.stacks[k]);
    return `<span>${label}</span><span class="dots ${k === "external_risk" ? "risk" : ""}">${[0, 1, 2, 3, 4].map((n) => `<i class="${n <= r.level ? "on" : ""}"></i>`).join("")}</span><span class="w">${r.word}</span>`;
  }).join("");
  const grouped = groupDecisions(s, " → ");
  const titleOf = (id) => { const d = EP1.decisions.find((x) => x.id === id); return d ? E.val(d.title, s) : id; };
  paint(`<div class="panel summary" style="margin-top:auto">
    <div class="kicker">${esc(EP1.number)} complete · One week later</div>
    <h2>${esc(EP1.title)}</h2>
    <div class="big">${rands(s.finances.balance)}</div>
    <div class="breakdown">In the bank${inv ? ` · ${rands(inv)} invested` : ""}${unv ? ` · ${rands(unv)} unverified` : ""}${s.finances.debt ? ` · ${rands(s.finances.debt)} debt` : ""}<br>
      Spent this week ${rands(E.spent(s))} · Net worth ${rands(E.netWorth(s))} · Days with the money: 7</div>
    <div class="box persona"><h3>Your money personality</h3><b>${esc(p.name)}</b><p>${esc(p.line)}</p></div>
    <div class="box"><h3>How your year is shaping up</h3><div class="meter">${meter}</div></div>
    <div class="box"><h3>Your choices</h3><ul class="choices-list">${grouped.map((g) => `<li><span><b>${esc(titleOf(g.id))}</b><br>${esc(g.label)}</span>${moneyTag(g)}</li>`).join("")}</ul></div>
    <p class="voiceover">“${esc(EP1.closing.voiceover)}”</p>
    <div class="box"><h3>Coming up · ${esc(EP1.closing.next.replace("Episode 2 · ", "Episode 2: "))}</h3><ul class="teasers">${EP1.closing.teasers(s).map((t) => `<li>${esc(t)}</li>`).join("")}</ul></div>
    <button class="btn primary" data-act="share">Share my week</button>
    <button class="btn ghost" data-act="bridge">Continue</button>
  </div>`);
};

// The only screen with Betway on it (design doc "Betway Bridge"; deck: Betway second, and only if the player chooses).
screens.bridge = () => {
  showHud(false); setScene(E.val(EP1.closing.image, app.state), "bridge", "center");
  A.track("bridge", { archetype: app.state.character.archetype });
  paint(`<div class="spacer"></div><div class="panel bridge">
    <div class="kicker">That was ${esc(EP1.number)}</div>
    <h2>This was a game. For the two in three South Africans who gamble, the stakes are real.</h2>
    <p class="src">National Gambling Board national study (FY2023/24): 65.7% gambling participation.</p>
    <p class="lead">R10 million changes everything. But knowledge changes more.</p>
    <div class="bw-panel">
      <div class="top"><span class="lbl">Concept · presented by</span><img src="assets/brand/betway-wordmark.png" alt="Betway"></div>
      <p>Betway believes in playing responsibly. If you or someone you know needs help, call the National Responsible Gambling Programme on <a href="tel:0800006008">0800 006 008</a>. Free, confidential, 24/7.</p>
      <button class="btn betway" data-act="explore">Explore Betway responsibly (18+)</button>
      <p class="rg">Gambling is not a way to make money. 18+ only. Visiting Betway is optional and separate from this game.</p>
    </div>
    <div class="row"><button class="btn ghost" data-act="again">Play again</button><button class="btn ghost" data-act="share">Share your story</button></div>
  </div>`, "no-hud");
};

screens.stats = () => {
  showHud(false); setScene("assets/scenes/title.jpg", "bridge", "center");
  const ids = EP1.decisions.map((d) => d.id);
  const sum = A.summarise(A.load(), ids);
  const pct = (a, b) => (b ? Math.round((a / b) * 100) + "%" : "–");
  const bars = (obj, total) => Object.entries(obj).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<div class="bar"><div><i style="width:${total ? (v / total) * 100 : 0}%"></i><span>${esc(k)}</span></div><b>${pct(v, total)}</b></div>`).join("");
  const titles = Object.fromEntries(EP1.decisions.map((d) => [d.id, typeof d.title === "string" ? d.title : "The job"]));
  paint(`<div class="stats panel" style="flex:1">
    <div class="kicker">Presenter view · this device only</div>
    <h2>Prototype analytics</h2>
    <p class="fine" style="text-align:left;margin:0">${sum.synthetic ? `${sum.synthetic} of ${sum.sessions} sessions are synthetic test data.` : "Live sessions on this device."}</p>
    <div class="kpis">
      <div class="kpi"><b>${sum.sessions}</b><span>Started</span></div>
      <div class="kpi"><b>${pct(sum.completed, sum.sessions)}</b><span>Finished Ep 1</span></div>
      <div class="kpi"><b>${pct(sum.popupsRead, sum.popupsShown)}</b><span>Read tips</span></div>
      <div class="kpi"><b>${pct(sum.shares, sum.completed)}</b><span>Shared</span></div>
      <div class="kpi"><b>${sum.bridge}</b><span>Saw Betway</span></div>
      <div class="kpi"><b>${pct(sum.explore, sum.bridge)}</b><span>Chose Betway</span></div>
    </div>
    <div class="box bars"><h3>Drop-off: players reaching each decision</h3>${bars(Object.fromEntries(ids.map((id) => [`${id} ${titles[id]}`, sum.reached[id] || 0])), sum.sessions)}</div>
    ${ids.map((id) => `<div class="box bars"><h3>${id} ${esc(titles[id])}</h3>${bars(sum.choices[id] || {}, Object.values(sum.choices[id] || {}).reduce((a, b) => a + b, 0))}</div>`).join("")}
    <div class="row"><button class="btn ghost" data-act="synth">Add 250 test plays</button><button class="btn ghost" data-act="clearStats">Clear</button></div>
    <button class="btn primary" style="margin-top:9px" data-act="title">Back to the game</button>
  </div>`, "no-hud");
};

// ------------------------------------------------------------------ sheets
function openSheet(html) {
  sheet.innerHTML = `<div class="sheet-body" role="dialog" aria-modal="true">${html}</div>`;
  sheet.hidden = false;
  sheet.querySelector("button")?.focus({ preventScroll: true });
}
function closeSheet() { sheet.hidden = true; sheet.innerHTML = ""; app.sheetThen = null; }

function literacySheet(id, then) {
  const L = LITERACY[id];
  openSheet(`<div class="kind">${esc(L.kind)}</div>
    <p>${esc(L.body(app.state, app.lastItems))}</p>
    <div class="row"><button class="btn primary" data-sact="litRead" data-id="${id}">Got it</button><button class="btn ghost" data-sact="litSkip" data-id="${id}">Skip</button></div>
    <p class="foot" style="margin-top:10px">${esc(LITERACY_FOOTNOTE)}</p>`);
  app.sheetThen = then;
}

function menuSheet() {
  openSheet(`<h3>Menu</h3><div class="menu-list">
    <button class="btn ghost" data-sact="sound">${sfx.isMuted() ? "Turn sound on" : "Turn sound off"}</button>
    <button class="btn ghost" data-sact="restart">Restart this story</button>
    <button class="btn ghost" data-sact="demo">${demo ? "Demo mode: on (2 decisions)" : "Demo mode: off (5 decisions)"}</button>
    <button class="btn ghost" data-sact="how">How it works</button>
    <button class="btn ghost" data-sact="credits">Credits</button>
    <button class="btn ghost" data-sact="stats">Presenter analytics</button>
    <button class="btn primary" data-sact="close">Back to the story</button>
  </div>`);
}

const howHtml = () => `<h3>How it works</h3>
  <p>You've just received R10 million. Over eight episodes, one year, you decide what happens to it: family, lifestyle, business and the things you didn't see coming. This prototype plays Episode 1.</p>
  <p>Every rand is worked out by a fixed rules engine, and your choices compound. What you decide on day one changes who calls you on day five.</p>
  <p>Hold any option to see what it costs before you choose. The money is fictional, and there's no betting anywhere in the story.</p>
  <button class="btn primary" data-sact="close">Got it</button>`;

const creditsHtml = () => `<h3>Credits</h3>
  <p style="font-size:0.86em">Concept prototype by Banele Tshabalala for the Super Group Graduate Programme 2027 panel. Characters and events are fictional, inspired by real South African stories of sudden wealth.</p>
  <ul class="credits">${CREDITS.map((c) => `<li><a href="${esc(c.source)}" target="_blank" rel="noopener">${esc(c.title)}</a>, ${esc(c.author)}, ${esc(c.license)}. Cropped and colour-graded.</li>`).join("")}
  <li>Betway logo: Super Group, shown only on the final screen.</li></ul>
  <button class="btn primary" style="margin-top:12px" data-sact="close">Close</button>`;

async function shareFlow() {
  const s = app.state, c = byId(s.character.archetype), p = E.personality(s);
  const grouped = groupDecisions(s, null);
  const choices = grouped.slice().sort((a, b) => (b.spent + b.invested + b.debt) - (a.spent + a.invested + a.debt)).slice(0, 3)
    .map((g) => g.label + (g.spent ? ` (${short(-g.spent)})` : g.invested ? ` (${short(g.invested)} invested)` : g.debt ? ` (${short(g.debt)} debt paid)` : ""));
  openSheet(`<p>Making your card…</p>`);
  const blob = await makeShareCard({ character: c, image: c.image, persona: p, balance: s.finances.balance, netWorth: E.netWorth(s), choices, episode: EP1.number });
  const url = URL.createObjectURL(blob);
  const file = new File([blob], "r10-million-week-one.png", { type: "image/png" });
  const canShare = navigator.canShare && navigator.canShare({ files: [file] });
  openSheet(`<img class="card-preview" src="${url}" alt="Your share card">
    ${canShare ? `<button class="btn primary" data-sact="doShare">Share</button>` : ""}
    <a class="btn ${canShare ? "ghost" : "primary"}" href="${url}" download="r10-million-week-one.png" data-sact="downloaded">Download</a>
    <button class="btn ghost" data-sact="close">Close</button>`);
  app.shareFile = file;
  A.track("share", { archetype: s.character.archetype });
}

// ------------------------------------------------------------------ synthetic data for the presenter view
function mulberry32(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function synth(n = 250) {
  const rnd = mulberry32(Date.now() & 0xffff), out = [];
  const pick = (arr, w) => { let r = rnd() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < arr.length; i++) { if ((r -= w[i]) <= 0) return arr[i]; } return arr[arr.length - 1]; };
  for (let k = 0; k < n; k++) {
    const sid = "syn" + Math.floor(rnd() * 1e9).toString(36), t = Date.now() - Math.floor(rnd() * 864e5);
    const c = pick(CHARACTERS, [24, 18, 22, 16, 20]);
    let s = E.newState(c);
    const ev = (type, props = {}) => out.push({ t, sid, type, synthetic: true, ...props });
    ev("start"); ev("character", { archetype: c.id });
    let quit = false;
    for (const d of EP1.decisions) {
      if (rnd() < 0.05) { quit = true; break; }
      const weights = d.options.map((_, i) => [0.3, 0.25, 0.28, 0.17][i] || 0.2);
      let o = pick(d.options, weights);
      s = E.choose(s, d, o).state;
      ev("decision", { decision: d.id, option: o.id, label: E.val(o.label, E.newState(c)) });
      if (o.followUp) { const f = pick(o.followUp.options, [0.6, 0.4]); s = E.choose(s, { ...o.followUp, id: d.id }, f, { followUp: true }).state; }
      if (E.val(o.literacy, s)) ev("popup", { read: rnd() < 0.62 });
    }
    if (quit) continue;
    ev("complete");
    if (rnd() < 0.34) ev("share");
    if (rnd() < 0.88) { ev("bridge"); if (rnd() < 0.11) ev("explore"); }
  }
  A.append(out);
}

// ------------------------------------------------------------------ actions
function startStory(id) {
  app.state = E.newState(byId(id), { demo });
  app.pending = null; app.litShown = new Set(); app.completedTracked = false;
  frame.dataset.mood = "golden";
  A.session(true);
  A.track("start", { demo });
  A.track("character", { archetype: id });
  save();
  go("episode");
}

const actions = {
  ageYes: () => { localStorage.setItem(AGE, "1"); A.track("age_gate", { ok: true }); go("title"); },
  ageNo: () => { A.track("age_gate", { ok: false }); go("underage"); },
  new: () => { clearSave(); go("select"); },
  resume: () => resume(loadSave()),
  title: () => go("title"),
  select: () => go("select"),
  pick: (el) => go("profile", el.dataset.id),
  start: (el) => startStory(el.dataset.id),
  next: () => go("notification"),
  openApp: (el) => {
    el.disabled = true;
    showHud(true); updateHud(app.state); setBalance(0);
    sfx.reveal();
    animateBalance(app.state.finances.balance, { from: 0, dur: 1700 });
    setTimeout(() => go("decision"), 2100);
  },
  choose: (el) => choose(Number(el.dataset.i)),
  continue: () => next(),
  share: () => shareFlow(),
  bridge: () => go("bridge"),
  explore: () => {
    A.track("explore", { archetype: app.state.character.archetype });
    openSheet(`<div class="kind">Concept only</div><h3>This is where Betway would come in</h3>
      <p>In the live product, this button would open a compliance-approved Betway page. Betway's own age, location and self-exclusion checks would run before any account is created.</p>
      <p>It isn't active in this prototype.</p><button class="btn primary" data-sact="close">Close</button>`);
  },
  again: () => { clearSave(); go("select"); },
  how: () => openSheet(howHtml()),
  credits: () => openSheet(creditsHtml()),
  sound: () => { sfx.setMuted(!sfx.isMuted()); go("title"); },
  synth: () => { synth(250); go("stats"); },
  clearStats: () => { A.clear(); go("stats"); },
};

const sheetActions = {
  close: () => closeSheet(),
  litRead: (el) => {
    app.state.flags.literacy_popups_read += 1; save();
    A.track("popup", { id: el.dataset.id, read: true });
    const then = app.sheetThen; closeSheet(); then && then();
  },
  litSkip: (el) => {
    A.track("popup", { id: el.dataset.id, read: false });
    const then = app.sheetThen; closeSheet(); then && then();
  },
  sound: () => { sfx.setMuted(!sfx.isMuted()); menuSheet(); },
  restart: () => { const id = app.state && app.state.character.archetype; closeSheet(); id ? startStory(id) : go("select"); },
  demo: () => { demo = !demo; localStorage.setItem("r10.demo", demo ? "1" : "0"); $("#demo-badge").hidden = !demo; menuSheet(); },
  how: () => openSheet(howHtml()),
  credits: () => openSheet(creditsHtml()),
  stats: () => go("stats"),
  doShare: async () => { try { await navigator.share({ files: [app.shareFile], title: "My first week with R10 million" }); } catch { /* cancelled */ } },
  downloaded: () => {},
};

// ------------------------------------------------------------------ input
let pressTimer = null, longPressed = false;
screenEl.addEventListener("pointerdown", (e) => {
  const b = e.target.closest(".opt");
  if (!b || b.classList.contains("sel")) return;
  longPressed = false;
  clearTimeout(pressTimer);
  pressTimer = setTimeout(() => { longPressed = true; peek(b); }, 450);
});
for (const t of ["pointerup", "pointerleave", "pointercancel", "pointermove"]) {
  screenEl.addEventListener(t, (e) => { if (t !== "pointermove" || Math.abs(e.movementY) > 4) clearTimeout(pressTimer); });
}
screenEl.addEventListener("contextmenu", (e) => { if (e.target.closest(".opt")) e.preventDefault(); });

function peek(b) {
  const d = app.pending ? app.pending.follow : currentDecision();
  if (!d) return;
  const o = d.options[Number(b.dataset.i)];
  let text;
  if (o.followUp) text = "Opens a follow-up decision";
  else {
    const items = E.moneyItems(o, app.state);
    const out = items.filter((i) => i.type === "spend").reduce((a, i) => a + i.amount, 0);
    const inv = items.filter((i) => i.type === "invest").reduce((a, i) => a + i.amount, 0);
    const inc = items.filter((i) => i.type === "income").reduce((a, i) => a + i.monthly, 0);
    const parts = [];
    if (out) parts.push(`This will cost ${rands(out)}`);
    if (inv) parts.push(`Moves ${rands(inv)} into an investment`);
    if (inc) parts.push(`${signed(inc)} a month`);
    text = parts.join(" · ") || "No cost today";
  }
  b.querySelector(".peek")?.remove();
  b.insertAdjacentHTML("beforeend", `<span class="peek">${esc(text)}</span>`);
  sfx.tap();
  setTimeout(() => b.querySelector(".peek")?.remove(), 2600);
}

screenEl.addEventListener("click", (e) => {
  const el = e.target.closest("[data-act]");
  if (!el) return;
  if (longPressed && el.classList.contains("opt")) { longPressed = false; return; }
  if (el.dataset.act !== "choose") sfx.tap();
  actions[el.dataset.act]?.(el, e);
});
sheet.addEventListener("click", (e) => {
  const el = e.target.closest("[data-sact]");
  if (!el) { if (e.target === sheet && !app.sheetThen) closeSheet(); return; }
  sfx.tap();
  sheetActions[el.dataset.sact]?.(el, e);
});
$("#menu-btn").addEventListener("click", () => { sfx.tap(); menuSheet(); });

document.addEventListener("keydown", (e) => {
  if (!sheet.hidden) {
    if (e.key === "Escape" && !app.sheetThen) closeSheet();
    if (e.key === "Enter") { e.preventDefault(); sheet.querySelector("[data-sact]")?.click(); }
    return;
  }
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const idx = "abcd".indexOf(e.key.toLowerCase()) >= 0 ? "abcd".indexOf(e.key.toLowerCase()) : "1234".indexOf(e.key);
  if (idx >= 0) { screenEl.querySelector(`.opt[data-i="${idx}"]`)?.click(); return; }
  if (e.key === "Enter" || e.key === " ") {
    const c = screenEl.querySelector('[data-act="continue"], [data-act="openApp"], [data-act="next"]');
    if (c) { e.preventDefault(); c.click(); }
  }
});

// ------------------------------------------------------------------ boot
function bootPreset() {
  // QA and screenshots: ?preset=siphokazi&path=C,B,A,B.B1&to=decision
  const c = byId(params.get("preset"));
  if (!c) return false;
  localStorage.setItem(AGE, "1");
  app.state = E.newState(c, { demo });
  for (const tok of (params.get("path") || "").split(",").filter(Boolean)) {
    const [oid, fid] = tok.split(".");
    const d = currentDecision();
    const o = d && d.options.find((x) => x.id === oid);
    if (!o) break;
    app.state = E.choose(app.state, d, o).state;
    if (o.followUp) {
      const f = o.followUp.options.find((x) => x.id === fid);
      if (!f) { app.pending = { parent: d, follow: o.followUp }; break; }
      app.state = E.choose(app.state, { ...o.followUp, id: d.id }, f, { followUp: true }).state;
    }
  }
  setBalance(app.state.finances.balance);
  const to = params.get("to") || "decision";
  go(to, to === "profile" ? c.id : undefined);
  return true;
}

$("#demo-badge").hidden = !demo;
if ("serviceWorker" in navigator && location.protocol.startsWith("http") && !params.has("nosw")) {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}
if (location.hash === "#stats") go("stats");
else if (params.has("screen") && screens[params.get("screen")]) go(params.get("screen"));
else if (!bootPreset()) go(localStorage.getItem(AGE) === "1" ? "title" : "age");
