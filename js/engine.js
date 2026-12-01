// R10 Million: The First Year — deterministic rules engine.
// Every rand in the game moves through this file. Content files describe *what*
// happens; this file decides *how much*. No randomness, no AI, no DOM.

export const START_BALANCE = 10_000_000;

export const STACKS = ["financial_health", "social_capital", "mental_health", "external_risk", "recovery_potential"];

// Expense categories from the design doc (section 14.2), used by the audit and summary.
export const CATEGORIES = {
  housing: "Housing",
  vehicle: "Vehicle",
  family: "Family support",
  lifestyle: "Lifestyle",
  investment: "Investment",
  relationships: "Relationships",
  scams: "Scams and losses",
  advisors: "Advisors and legal",
  debt: "Debt servicing",
  misc: "Miscellaneous",
};

const clone = (o) => JSON.parse(JSON.stringify(o));

export function newState(character, opts = {}) {
  const s = {
    version: 1,
    character: { archetype: character.id, name: character.name, backstory: character.backstory },
    finances: {
      balance: START_BALANCE, // liquid cash the player can spend
      monthly_income: character.job ? character.job.income : 0,
      monthly_expenses: 0,
      debt: character.startingDebt || 0,
      investments: [], // { id, label, amount, counted, locked, risk }
      assets: [],
      expense_history: [], // { decision, category, amount, label }
    },
    stacks: Object.fromEntries(STACKS.map((k) => [k, 0])),
    pressures: {}, // named consequence stacks from the design doc: secrecy, family_expectations, ...
    relationships: { family: "strong", partner: "none", friends: "loyal", advisor: "none" },
    flags: {
      has_car: false, has_house: false, has_business: false, is_employed: !!character.job,
      is_blacklisted: false, took_gambling_path: false, was_scammed: false, accepted_help: false,
      went_public: false, literacy_popups_read: 0, ...(character.flags || {}),
    },
    decisions: [], // { id, option, label, cash, followUp }
    current_episode: 1,
    current_decision: 0,
    demo: !!opts.demo,
  };
  applyMods(s, character.modifiers || {});
  return s;
}

function applyMods(s, mods) {
  for (const [k, v] of Object.entries(mods.stacks || {})) s.stacks[k] = (s.stacks[k] || 0) + v;
  for (const [k, v] of Object.entries(mods.pressures || {})) s.pressures[k] = (s.pressures[k] || 0) + v;
}

// Resolve a value that may be a function of state.
export const val = (x, s, ...rest) => (typeof x === "function" ? x(s, ...rest) : x);

// Money items an option produces, before applying. Each item:
//   { type: "spend", category, amount, label }      cash leaves, net worth falls
//   { type: "invest", amount, label, counted, locked, risk, id }  cash becomes an asset
//   { type: "income", monthly, label }               change to monthly income
export function moneyItems(option, s) {
  const eff = val(option.effect, s) || {};
  return (eff.items || []).map((it) => ({ ...it, amount: Math.round(it.amount || 0) }));
}

export function cashDelta(option, s) {
  return -moneyItems(option, s)
    .filter((i) => i.type === "spend" || i.type === "invest")
    .reduce((a, i) => a + i.amount, 0);
}

// Apply an option. Returns { state, delta, items, events } and never mutates the input.
export function choose(state, decision, option, meta = {}) {
  const s = clone(state);
  const eff = val(option.effect, state) || {};
  const items = moneyItems(option, state);
  let delta = 0;
  for (const it of items) {
    if (it.type === "spend") {
      s.finances.balance -= it.amount; delta -= it.amount;
      s.finances.expense_history.push({ decision: decision.id, category: it.category, amount: it.amount, label: it.label });
    } else if (it.type === "invest") {
      s.finances.balance -= it.amount; delta -= it.amount;
      s.finances.investments.push({ id: it.id || decision.id, label: it.label, amount: it.amount, counted: it.counted !== false, locked: !!it.locked, risk: it.risk || "medium" });
      s.finances.expense_history.push({ decision: decision.id, category: it.category || "investment", amount: it.amount, label: it.label, invested: true });
    } else if (it.type === "income") {
      s.finances.monthly_income = Math.max(0, s.finances.monthly_income + it.monthly);
    } else if (it.type === "debt") {
      s.finances.debt = Math.max(0, s.finances.debt + it.amount);
    }
  }
  for (const [k, v] of Object.entries(eff.stacks || {})) s.stacks[k] = (s.stacks[k] || 0) + v;
  for (const [k, v] of Object.entries(eff.pressures || {})) s.pressures[k] = (s.pressures[k] || 0) + v;
  Object.assign(s.flags, eff.flags || {});
  Object.assign(s.relationships, eff.relationships || {});
  s.decisions.push({ id: decision.id, option: option.id, label: val(option.label, state), cash: delta, followUp: !!meta.followUp });
  if (!option.followUp) s.current_decision += 1;
  if (s.finances.balance < 0) throw new Error(`Balance went negative at ${decision.id}${option.id}`);
  const events = milestoneEvents(netWorth(state), netWorth(s));
  return { state: s, delta, items, events };
}

// Net worth counts cash, plus investments that are verifiable, minus debt.
export function netWorth(s) {
  const inv = s.finances.investments.filter((i) => i.counted).reduce((a, i) => a + i.amount, 0);
  return s.finances.balance + inv - s.finances.debt;
}

export function invested(s, { counted = true } = {}) {
  return s.finances.investments.filter((i) => i.counted === counted).reduce((a, i) => a + i.amount, 0);
}

export function spent(s) {
  return s.finances.expense_history.filter((e) => !e.invested).reduce((a, e) => a + e.amount, 0);
}

export function spendByCategory(s) {
  const out = {};
  for (const e of s.finances.expense_history) out[e.category] = (out[e.category] || 0) + e.amount;
  return out;
}

// Balance milestones (design doc 14.4), measured on net worth.
export const MILESTONES = [
  { at: 7_500_000, mood: "cool", text: "A quarter of your R10 million is gone." },
  { at: 5_000_000, mood: "warn", text: "Half your money is gone." },
  { at: 2_500_000, mood: "amber", text: "Three-quarters gone. The advisors stop calling." },
  { at: 1_000_000, mood: "red", text: "Ninety percent gone. Options are narrowing." },
  { at: 500_000, mood: "emergency", text: "Emergency mode." },
  { at: 0, mood: "broke", text: "What now?" },
];

export function moodFor(nw) {
  let mood = "golden";
  for (const m of MILESTONES) if (nw < m.at) mood = m.mood;
  return mood;
}

export function milestoneEvents(before, after) {
  return MILESTONES.filter((m) => before >= m.at && after < m.at).map((m) => ({ type: "milestone", ...m }));
}

// Ending score (design doc 15.4). Used from Episode 8; exposed now for the stats view and tests.
export function endingScore(s) {
  const k = s.stacks;
  return k.financial_health * 3 + k.social_capital * 2 + k.mental_health * 2 + k.recovery_potential * 2 - k.external_risk * 3;
}

export function tierFor(score) {
  if (score >= 25) return "Best";
  if (score >= 18) return "Good";
  if (score >= 10) return "Mixed";
  if (score >= 3) return "Poor";
  return "Worst";
}

// Plain-language reading of a stack value for the episode summary (stacks stay hidden as numbers).
export function describeStack(key, v) {
  const words = {
    financial_health: ["Bleeding", "Leaking", "Holding", "Steady", "Strong"],
    social_capital: ["Broken", "Strained", "Holding", "Warm", "Strong"],
    mental_health: ["Struggling", "Under strain", "Holding", "Calm", "Grounded"],
    external_risk: ["Low", "Low", "Watch it", "High", "Very high"],
    recovery_potential: ["Fragile", "Thin", "Holding", "Good", "Strong"],
  }[key];
  const idx = key === "external_risk"
    ? v <= 0 ? 0 : v <= 1 ? 1 : v <= 2 ? 2 : v <= 4 ? 3 : 4
    : v <= -3 ? 0 : v <= -1 ? 1 : v === 0 ? 2 : v <= 2 ? 3 : 4;
  return { word: words[idx], level: idx };
}

// Week-one money personality, from the named pressures.
export function personality(s) {
  const p = (k) => s.pressures[k] || 0;
  const scores = {
    vault: p("secrecy") * 2 + p("discipline") + p("boundary_setter") + p("boundaries_forming"),
    provider: p("enabler") * 2 + p("family_expectations") + p("family_obligation") + p("spiritual_obligation"),
    main: p("public_pressure") + p("lifestyle_inflation") * 2 + p("lifestyle_drift") + p("social_proof"),
    planner: p("financial_literacy") * 2 + p("financial_structure") + p("rational_planning") * 2,
    target: p("scam_exposure") * 2 + p("scam_vulnerability"),
    drifter: p("procrastination") * 2 + p("avoidance") * 2,
  };
  const order = ["target", "provider", "main", "drifter", "planner", "vault"];
  let best = "vault", bestScore = -Infinity;
  for (const k of order) if (scores[k] > bestScore) { best = k; bestScore = scores[k]; }
  return { id: best, ...PERSONALITIES[best] };
}

export const PERSONALITIES = {
  vault: { name: "The Vault", line: "You kept it quiet and kept it whole.", tip: "Silence buys time. Use it to write a plan before anyone else writes one for you." },
  provider: { name: "The Provider", line: "Everyone ate this week. Did you?", tip: "Generosity works better with a budget. Decide what you can give each month, then stop deciding every day." },
  main: { name: "The Main Character", line: "The whole timeline knows your name.", tip: "Visible money attracts requests and scams. The less the world knows, the more choices you keep." },
  planner: { name: "The Planner", line: "Research before celebrations.", tip: "A plan you can explain in one sentence beats a product you can't." },
  target: { name: "The Target", line: "Somebody out there has your number.", tip: "“Guaranteed” returns are the oldest red flag. Check an adviser's FSCA registration before you pay anyone." },
  drifter: { name: "The Drifter", line: "“Later” is doing a lot of work.", tip: "Doing nothing is a decision too. Idle cash loses value to inflation every month." },
};
