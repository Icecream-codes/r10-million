// Financial literacy pop-ups (design doc 14.6). Skippable, tracked.
// Rule: no unsourced statistics. Maths is labelled illustrative.

import { rands } from "../format.js";

const fv = (pv, rate, years) => pv * Math.pow(1 + rate, years);
const round = (n, to = 1000) => Math.round(n / to) * to;

export const LITERACY = {
  quiet: {
    kind: "Real talk",
    body: () => "In story after story of sudden money, the pressure starts the moment people find out. A quiet period buys you time to make a plan before the requests arrive.",
  },
  "night-maths": {
    kind: "The maths",
    body: (s, items) => {
      const cost = (items || []).filter((i) => i.type === "spend").reduce((a, i) => a + i.amount, 0);
      return `${rands(cost)} tonight. Left invested at an illustrative 8% a year, the same money would be about ${rands(round(fv(cost, 0.08, 10)))} in ten years.`;
    },
  },
  structure: {
    kind: "Real talk",
    body: () => "A salary isn't only income. It's routine, purpose and a reason to get up. Many windfall stories start going wrong in the empty weeks after someone stops working.",
  },
  fsca: {
    kind: "Real talk",
    body: () => "“Guaranteed” high returns are the classic sign of a scam. Before you pay anyone, check that the adviser and the product are registered with the Financial Sector Conduct Authority (FSCA).",
  },
  inflation: {
    kind: "The maths",
    body: () => `Cash that sits still loses value. At an illustrative 4% inflation, R10 million loses about ${rands(400_000)} of buying power in a year.`,
  },
  sars: {
    kind: "Real talk",
    body: () => "Scammers pose as attorneys, banks and SARS. Never pay a “tax bill” from a phone call or a link. Check with SARS directly, through its official channels, and with your own attorney.",
  },
  boundaries: {
    kind: "Real talk",
    body: () => "Saying yes to the first big ask sets the price of the next one. Many families find a fixed monthly amount easier to live with than a new decision every day.",
  },
};

export const LITERACY_FOOTNOTE = "General information, not financial advice.";
