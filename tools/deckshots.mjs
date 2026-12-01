// Clean screenshots of the real game for the deck (no hover states).
import p from "puppeteer-core";
const OUT = process.argv[2];
const BASE = "http://127.0.0.1:8765/?nosw&demo=0";
const shots = {
  "game-d11": "&preset=siphokazi&to=decision",
  "game-d15": "&preset=siphokazi&path=C,B,B,A&to=decision",
  "game-bridge": "&preset=siphokazi&path=C,B,B,A,A&to=bridge",
  "game-closing": "&preset=siphokazi&path=C,B,B,A,A&to=closing",
};
const b = await p.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true });
for (const [name, q] of Object.entries(shots)) {
  const pg = await b.newPage();
  await pg.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true });
  await pg.goto(BASE + q, { waitUntil: "networkidle0" });
  await pg.mouse.move(0, 0);
  await new Promise((r) => setTimeout(r, 2500));
  await pg.screenshot({ path: `${OUT}/${name}.png` });
  console.log("saved", name);
}
await b.close();
