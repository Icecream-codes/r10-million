// Event tracking for the prototype. Stays on this device (localStorage); nothing is sent anywhere.
// Production would send the same events, with consent, to the analytics stack (POPIA).

const KEY = "r10.events.v1";
const MAX = 5000;

export function track(type, props = {}) {
  try {
    const ev = load();
    ev.push({ t: Date.now(), sid: session(), type, ...props });
    localStorage.setItem(KEY, JSON.stringify(ev.slice(-MAX)));
  } catch { /* storage full or blocked: analytics must never break the game */ }
}

export function load() {
  try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { return []; }
}

export function clear() { localStorage.removeItem(KEY); }

let sid = null;
export function session(reset = false) {
  if (reset || !sid) sid = Math.random().toString(36).slice(2, 10);
  return sid;
}

export function append(events) {
  const ev = load().concat(events);
  localStorage.setItem(KEY, JSON.stringify(ev.slice(-MAX)));
}

// Aggregate for the stats screen.
export function summarise(events, decisionIds) {
  const sessions = new Map();
  for (const e of events) {
    if (!sessions.has(e.sid)) sessions.set(e.sid, { synthetic: !!e.synthetic, events: [] });
    sessions.get(e.sid).events.push(e);
  }
  const started = [...sessions.values()].filter((s) => s.events.some((e) => e.type === "start"));
  const reached = Object.fromEntries(decisionIds.map((d) => [d, 0]));
  const choices = Object.fromEntries(decisionIds.map((d) => [d, {}]));
  const byArch = {};
  let completed = 0, popupsShown = 0, popupsRead = 0, bridge = 0, explore = 0, shares = 0;
  for (const s of started) {
    const seen = new Set();
    for (const e of s.events) {
      if (e.type === "character") byArch[e.archetype] = (byArch[e.archetype] || 0) + 1;
      if (e.type === "decision" && !e.followUp) {
        if (!seen.has(e.decision)) { seen.add(e.decision); reached[e.decision] = (reached[e.decision] || 0) + 1; }
        choices[e.decision][e.label] = (choices[e.decision][e.label] || 0) + 1;
      }
      if (e.type === "complete") completed++;
      if (e.type === "popup") { popupsShown++; if (e.read) popupsRead++; }
      if (e.type === "bridge") bridge++;
      if (e.type === "explore") explore++;
      if (e.type === "share") shares++;
    }
  }
  return { sessions: started.length, synthetic: started.filter((s) => s.synthetic).length, completed, reached, choices, byArch, popupsShown, popupsRead, bridge, explore, shares };
}
