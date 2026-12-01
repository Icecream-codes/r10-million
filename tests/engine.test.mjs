// Walks every Episode 1 path for every character and checks the money adds up.
// Run: node --test tests/
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import * as E from "../js/engine.js";
import { CHARACTERS } from "../js/content/characters.js";
import EP1 from "../js/content/episode1.js";
import { LITERACY } from "../js/content/literacy.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function* paths(state, decisions, idx = 0) {
  if (idx >= decisions.length) { yield state; return; }
  const d = decisions[idx];
  for (const opt of d.options) {
    if (opt.followUp) {
      const s1 = E.choose(state, d, opt).state;
      for (const f of opt.followUp.options) yield* paths(E.choose(s1, { ...opt.followUp, id: d.id }, f, { followUp: true }).state, decisions, idx + 1);
    } else {
      yield* paths(E.choose(state, d, opt).state, decisions, idx + 1);
    }
  }
}

const allOptions = (d) => d.options.flatMap((o) => (o.followUp ? [o, ...o.followUp.options] : [o]));

test("every option resolves its text for every character", () => {
  for (const c of CHARACTERS) {
    const s = E.newState(c);
    for (const d of EP1.decisions) {
      for (const k of ["title", "narration", "prompt"]) assert.ok(String(E.val(d[k], s)).length > 3, `${c.id} ${d.id} ${k}`);
      for (const o of allOptions(d)) {
        assert.ok(String(E.val(o.label, s)).length > 2, `${c.id} ${d.id}${o.id} label`);
        if (!o.followUp) assert.ok(String(E.val(o.outcome, s)).length > 10, `${c.id} ${d.id}${o.id} outcome`);
        const lit = E.val(o.literacy, s);
        if (lit) assert.ok(LITERACY[lit], `literacy ${lit} exists`);
      }
    }
  }
});

test("every image the content references exists", () => {
  for (const c of CHARACTERS) {
    const s = E.newState(c);
    const imgs = [c.image, E.val(EP1.intro.image, s), E.val(EP1.closing.image, s)];
    for (const d of EP1.decisions) {
      imgs.push(E.val(d.image, s));
      for (const o of d.options) if (o.followUp) imgs.push(E.val(o.followUp.image, s));
    }
    for (const i of imgs) assert.ok(existsSync(path.join(ROOT, i)), `missing ${i}`);
  }
});

test("money is conserved on every path, and ranges are reported", () => {
  const report = [];
  let total = 0;
  for (const c of CHARACTERS) {
    let min = Infinity, max = -Infinity, nwMin = Infinity, nwMax = -Infinity, n = 0;
    for (const s of paths(E.newState(c), EP1.decisions)) {
      n++;
      const outflow = s.finances.expense_history.reduce((a, e) => a + e.amount, 0);
      assert.equal(s.finances.balance + outflow, E.START_BALANCE, `${c.id} conservation ${s.decisions.map((d) => d.option).join("")}`);
      assert.ok(s.finances.balance >= 0);
      assert.equal(s.current_decision, EP1.decisions.length);
      for (const k of E.STACKS) assert.ok(Number.isFinite(s.stacks[k]));
      const nw = E.netWorth(s);
      min = Math.min(min, s.finances.balance); max = Math.max(max, s.finances.balance);
      nwMin = Math.min(nwMin, nw); nwMax = Math.max(nwMax, nw);
      assert.ok(E.personality(s).name);
    }
    total += n;
    report.push(`${c.id.padEnd(10)} paths ${String(n).padStart(4)}  cash R${(min / 1e6).toFixed(2)}m–R${(max / 1e6).toFixed(2)}m  net worth R${(nwMin / 1e6).toFixed(2)}m–R${(nwMax / 1e6).toFixed(2)}m`);
  }
  console.log("\n" + report.join("\n") + `\ntotal paths ${total}\n`);
});

test("1.5 caller lines adapt to who you told in 1.1", () => {
  const d11 = EP1.decisions[0], d15 = EP1.decisions[4];
  for (const c of CHARACTERS) {
    const lines = new Set();
    for (const o of d11.options) lines.add(JSON.stringify(d15.call(E.choose(E.newState(c), d11, o).state)));
    assert.equal(lines.size, 4, `${c.id} has four distinct caller variants`);
  }
});

test("demo mode plays 1.1 and 1.5 only", () => {
  assert.deepEqual(EP1.decisions.filter((d) => d.demo).map((d) => d.id), ["1.1", "1.5"]);
});

test("Sizwe's windfall never comes from betting", () => {
  const sizwe = CHARACTERS.find((c) => c.id === "sizwe");
  assert.doesNotMatch(sizwe.reference, /bet|win/i);
  assert.doesNotMatch(sizwe.backstory, /betway|accumulator|jackpot/i);
  assert.match(sizwe.backstory, /developer .* buys the family stand/);
});
