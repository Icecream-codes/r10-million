// "Share your story" card (design doc section 12), 1080 x 1920 for Stories, TikTok and WhatsApp status.
// Deliberately unbranded: a Betway logo on a card people post publicly would make it gambling advertising.

import { rands } from "./format.js";

function loadImage(src) {
  return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
}

function wrap(ctx, text, x, y, maxW, lineH) {
  const words = String(text).split(" ");
  let line = "";
  for (const w of words) {
    const test = line ? line + " " + w : w;
    if (ctx.measureText(test).width > maxW && line) { ctx.fillText(line, x, y); line = w; y += lineH; } else line = test;
  }
  if (line) ctx.fillText(line, x, y);
  return y + lineH;
}

export async function makeShareCard({ character, image, persona, balance, netWorth, choices, episode }) {
  const W = 1080, H = 1920;
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const x = c.getContext("2d");
  const F = "-apple-system, 'Segoe UI', Roboto, Arial, sans-serif";

  x.fillStyle = "#0b0b0c"; x.fillRect(0, 0, W, H);
  try {
    const img = await loadImage(image);
    x.filter = "saturate(1.15) sepia(0.25) brightness(0.55)";
    x.drawImage(img, 0, 0, W, H);
    x.filter = "none";
  } catch { /* plain background */ }
  const g = x.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "rgba(0,0,0,0.55)"); g.addColorStop(0.35, "rgba(0,0,0,0.15)"); g.addColorStop(0.62, "rgba(0,0,0,0.85)"); g.addColorStop(1, "rgba(0,0,0,0.97)");
  x.fillStyle = g; x.fillRect(0, 0, W, H);

  const L = 90;
  x.fillStyle = "#f2c14e"; x.font = `700 34px ${F}`; x.fillText("MY FIRST WEEK WITH", L, 210);
  x.font = `900 150px ${F}`; x.fillText("R10 MILLION", L - 6, 360);
  x.fillStyle = "#f6f2ea"; x.font = `600 44px ${F}`; x.fillText(`${character.name} · ${character.label}`, L, 440);

  let y = 1040;
  x.fillStyle = "#b9b2a6"; x.font = `600 30px ${F}`; x.fillText("MY MONEY PERSONALITY", L, y);
  x.fillStyle = "#f2c14e"; x.font = `800 84px ${F}`; x.fillText(persona.name, L, y + 95);
  x.fillStyle = "#f6f2ea"; x.font = `400 40px ${F}`; y = wrap(x, persona.line, L, y + 160, W - 2 * L, 52);

  y += 30;
  x.fillStyle = "#b9b2a6"; x.font = `600 30px ${F}`; x.fillText(`${episode.toUpperCase()} · BALANCE AFTER ONE WEEK`, L, y);
  x.fillStyle = "#f6f2ea"; x.font = `800 72px ${F}`; x.fillText(rands(balance), L, y + 80);
  if (netWorth !== balance) { x.fillStyle = "#b9b2a6"; x.font = `400 34px ${F}`; x.fillText(`Net worth ${rands(netWorth)}`, L, y + 130); }

  y += 200;
  x.fillStyle = "#b9b2a6"; x.font = `600 30px ${F}`; x.fillText("MY BIGGEST CALLS", L, y);
  x.fillStyle = "#f6f2ea"; x.font = `500 38px ${F}`;
  y += 60;
  for (const ch of choices.slice(0, 3)) { y = wrap(x, "• " + ch, L, y, W - 2 * L, 48); }

  x.fillStyle = "#f2c14e"; x.font = `600 32px ${F}`;
  wrap(x, "Tip: " + persona.tip, L, H - 230, W - 2 * L, 44);
  x.fillStyle = "#8e887d"; x.font = `400 26px ${F}`;
  x.fillText("R10 Million: The First Year · concept prototype · fictional money · 18+", L, H - 70);

  return new Promise((res) => c.toBlob((b) => res(b), "image/png"));
}
