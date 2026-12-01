// Browser walkthrough: plays the game like a user, screenshots each step, fails on console errors.
// Usage: node tools/qa.mjs [baseUrl] [outDir]
import puppeteer from "puppeteer-core";
import { mkdirSync } from "node:fs";

const BASE = process.argv[2] || "http://127.0.0.1:8765/";
const OUT = process.argv[3] || "qa-shots";
const CHROME = process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
mkdirSync(OUT, { recursive: true });

const errors = [];
const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ["--no-first-run", "--autoplay-policy=no-user-gesture-required"] });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let n = 0;

async function run(name, viewport, steps) {
  const page = await browser.newPage();
  await page.setViewport(viewport);
  page.on("console", (m) => { if (m.type() === "error") errors.push(`${name}: ${m.text()}`); });
  page.on("pageerror", (e) => errors.push(`${name}: ${e.message}`));
  page.on("requestfailed", (r) => errors.push(`${name}: failed ${r.url()}`));
  page.on("response", (r) => { if (r.status() >= 400) errors.push(`${name}: ${r.status()} ${r.url()}`); });
  const shot = async (label) => { await wait(700); await page.screenshot({ path: `${OUT}/${String(++n).padStart(2, "0")}-${name}-${label}.png` }); };
  const click = async (sel) => { await page.waitForSelector(sel, { visible: true, timeout: 8000 }); await page.click(sel); };
  await steps(page, { shot, click });
  await page.close();
}

// Full playthrough on a phone-sized viewport.
await run("phone", { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: false }, async (page, { shot, click }) => {
  await page.goto(BASE + "?nosw&demo=0", { waitUntil: "networkidle0" });
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: "networkidle0" });
  await shot("age");
  await click('[data-act="ageYes"]'); await shot("title");
  await click('[data-act="new"]'); await shot("select");
  await click('[data-act="pick"][data-id="siphokazi"]'); await shot("profile");
  await click('[data-act="start"]'); await shot("episode-card");
  await click('[data-act="next"]'); await wait(900); await shot("notification");
  await click('[data-act="openApp"]'); await wait(2600); await shot("d11");
  await click('.opt[data-i="2"]'); await wait(900); await shot("d11-outcome");
  await click('[data-act="continue"]'); await shot("literacy");
  await click('[data-sact="litRead"]'); await shot("d12");
  await click('.opt[data-i="2"]'); await wait(900); await shot("d12-followup");
  await click('.opt[data-i="1"]'); await wait(900); await shot("d12-outcome");
  await click('[data-act="continue"]'); await shot("d13");
  await click('.opt[data-i="1"]'); await wait(900);
  await click('[data-act="continue"]'); await shot("d14-with-hints");
  // hold an option to see the cost preview
  const box = await (await page.$('.opt[data-i="0"]')).boundingBox();
  await page.mouse.move(box.x + 40, box.y + 20); await page.mouse.down(); await wait(700); await shot("d14-hold-preview"); await page.mouse.up();
  await click('.opt[data-i="0"]'); await wait(900); await shot("d14-outcome");
  await click('[data-act="continue"]'); await shot("d15-call");
  await click('.opt[data-i="0"]'); await wait(1200); await shot("d15-outcome-milestone");
  await click('[data-act="continue"]');
  if (await page.$('[data-sact="litRead"]')) { await shot("d15-literacy"); await click('[data-sact="litSkip"]'); }
  await wait(600); await shot("closing-top");
  await page.evaluate(() => { const p = document.querySelector(".panel"); p.scrollTop = p.scrollHeight; }); await shot("closing-bottom");
  await click('[data-act="share"]'); await wait(1500); await shot("share-card");
  await click('[data-sact="close"]');
  await click('[data-act="bridge"]'); await shot("bridge");
  await click('[data-act="explore"]'); await shot("explore");
});

// Thabo's scam call, via preset, plus the Sizwe debt path.
await run("thabo", { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true }, async (page, { shot }) => {
  await page.goto(BASE + "?nosw&preset=thabo&path=A,A,C,D", { waitUntil: "networkidle0" });
  await shot("d15-scam-call");
});
await run("sizwe", { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true }, async (page, { shot, click }) => {
  await page.goto(BASE + "?nosw&preset=sizwe&path=D,B,A,C", { waitUntil: "networkidle0" });
  await shot("d15-debt-call");
  await click('.opt[data-i="0"]'); await wait(1000); await shot("d15-debt-paid");
});
await run("madlamini", { width: 375, height: 667, deviceScaleFactor: 2, isMobile: true }, async (page, { shot }) => {
  await page.goto(BASE + "?nosw&preset=madlamini&path=C", { waitUntil: "networkidle0" });
  await shot("small-phone-d12");
});

// Demo mode on a laptop screen (how the panel will see it).
await run("desktop", { width: 1440, height: 900, deviceScaleFactor: 1 }, async (page, { shot, click }) => {
  await page.goto(BASE + "?nosw&demo=1&preset=lungelo&to=notification", { waitUntil: "networkidle0" });
  await shot("demo-notification");
  await click('[data-act="openApp"]'); await wait(2600); await shot("demo-d11");
  await page.keyboard.press("2"); await wait(1000); await shot("demo-d11-key2");
  await page.keyboard.press("Enter"); await wait(300);
  if (await page.$('[data-sact="litRead"]')) await page.keyboard.press("Enter");
  await wait(900); await shot("demo-d15");
  await page.goto(BASE + "?nosw#stats", { waitUntil: "networkidle0" });
  await click('[data-act="synth"]'); await wait(600); await shot("stats");
});

await browser.close();
console.log(errors.length ? "ERRORS:\n" + errors.join("\n") : "No console errors.");
console.log(`${n} screenshots in ${OUT}`);
process.exit(errors.length ? 1 : 0);
