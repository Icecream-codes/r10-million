// Episode 1: The Day Everything Changed (design doc section 5).
// Content only: words, choices and money items. The engine does the arithmetic.

import { byId } from "./characters.js";

const ch = (s) => byId(s.character.archetype);
const told = (s) => (s.decisions.find((d) => d.id === "1.1" && !d.followUp) || {}).option || "A";
const spend = (category, amount, label) => ({ type: "spend", category, amount, label });

// ---------------------------------------------------------------- 1.1
const whoDoYouTell = {
  id: "1.1",
  demo: true,
  title: "Who do you tell?",
  when: () => "Day 1 · 9:14 PM",
  where: (s) => ch(s).home,
  image: (s) => ch(s).image,
  grade: "night",
  narration: () => "Your hands are shaking. You refresh the app three times. The balance doesn't change.",
  prompt: "What do you do first?",
  options: [
    {
      id: "A", label: "Tell nobody", sub: "Open a second account. Act normal.",
      effect: { pressures: { secrecy: 1 }, stacks: { mental_health: -1, financial_health: 1 } },
      outcome: () => "You open a second account and say nothing. Nobody notices. Yet. Keeping a secret this big is its own kind of pressure.",
    },
    {
      id: "B", label: "Tell one person", sub: "Your mother, partner or best friend. “Don't tell anyone.”",
      effect: { items: [spend("lifestyle", 20_000, "Celebration dinner and a thank-you gift")], pressures: { partial_disclosure: 1, trust_test: 1 }, stacks: { social_capital: 1 } },
      outcome: () => "Dinner for two and a gift to say thank you. They promise to keep it quiet. They tell one person. By next week, four people know.",
    },
    {
      id: "C", label: "Tell the whole family", sub: "Family WhatsApp group: “I've been blessed.”",
      effect: { items: [spend("family", 50_000, "Small handouts to stop the flood")], pressures: { family_expectations: 3, community_pressure: 1 }, stacks: { social_capital: 1, financial_health: -1, external_risk: 1 } },
      outcome: () => "Within 24 hours, more than 30 people know. Malume needs money for his business. A cousin needs school fees. A neighbour's child is sick. You send small amounts just to stop the flood.",
      literacy: "quiet",
    },
    {
      id: "D", label: "Post it", sub: "Screenshot the balance. “God is good.”",
      effect: { items: [spend("lifestyle", 5_000, "Content for the post")], pressures: { public_pressure: 5, scam_vulnerability: 2, lifestyle_expectation: 1 }, flags: { went_public: true }, stacks: { external_risk: 2, financial_health: -1 } },
      outcome: () => "The post goes viral in your area. Strangers fill your DMs. Old friends resurface. A financial advisor calls. So does a scammer. And an ex.",
      literacy: "quiet",
    },
  ],
};

// ---------------------------------------------------------------- 1.2
const celebrationItems = (s) => {
  const c = ch(s);
  const items = [spend("lifestyle", c.celebrate, c.id === "madlamini" ? "Catering and drinks for the mourners" : "Bottles, VIP section, you're buying")];
  if (s.flags.went_public) items.push(spend("lifestyle", 20_000, "Your followers showed up too"));
  if ((s.pressures.family_expectations || 0) >= 3) items.push(spend("family", 15_000, "Half the family came along"));
  return items;
};

const firstNight = {
  id: "1.2",
  title: "The first night",
  when: () => "Day 1 · 8:00 PM",
  where: (s) => ch(s).home,
  image: () => "assets/scenes/ep1-first-night.jpg",
  grade: "night",
  narration: (s) => ch(s).id === "madlamini"
    ? "The house is full of mourners. Aunts in the kitchen, men around the fire outside. The money is real. So is the grief."
    : "It's 8 PM. The money is real. Jozi is lit up and your phone is buzzing.",
  prompt: "What do you do tonight?",
  options: [
    {
      id: "A",
      label: (s) => (ch(s).id === "madlamini" ? "Sit with the papers" : "Stay home and research"),
      sub: (s) => (ch(s).id === "madlamini" ? "Read the policy documents. Ask questions." : "Google “what to do with a lot of money.”"),
      effect: { pressures: { financial_literacy: 1 }, stacks: { recovery_potential: 1, financial_health: 1 } },
      outcome: () => "You read until 2 AM. You still can't sleep, but you understand more than you did this morning. The temptation hasn't gone anywhere.",
    },
    {
      id: "B",
      label: (s) => (ch(s).id === "madlamini" ? "Feed everyone properly" : "Go out and celebrate"),
      sub: (s) => (ch(s).id === "madlamini" ? "Catering, drinks. Everyone is watching." : "Call your people. Bottles. VIP."),
      effect: (s) => ({ items: celebrationItems(s), pressures: { lifestyle_inflation: 1, social_proof: 1 }, stacks: { financial_health: -1, social_capital: 1 } }),
      outcome: (s) => (ch(s).id === "madlamini"
        ? "Nobody goes home hungry. People will talk about this night for years, and they'll expect the same next time."
        : "A night nobody will forget. Photos surface by morning. More people know."),
      literacy: "night-maths",
    },
    {
      id: "C", label: "Go to church and pray", sub: "Give thanks. Ask for guidance.",
      followUp: {
        title: "Sowing a seed",
        image: () => "assets/scenes/ep1-church.jpg",
        grade: "golden",
        narration: () => "After the service the pastor takes your hand. “God has blessed you so that you can bless His house. This is your season to sow a seed.”",
        prompt: "What do you give?",
        options: [
          {
            id: "C1", label: "A thanksgiving offering", sub: "R10,000. From the heart.",
            effect: { items: [spend("misc", 10_000, "Thanksgiving offering")], pressures: { spiritual_obligation: 1 }, stacks: { social_capital: 1, mental_health: 1 } },
            outcome: () => "The congregation prays with you. For the first time today, you feel calm.",
          },
          {
            id: "C2", label: "Sow the seed he suggests", sub: "R100,000. A big statement.",
            effect: { items: [spend("misc", 100_000, "“Seed” for the church building fund")], pressures: { spiritual_obligation: 2, enabler: 1 }, stacks: { social_capital: 1, financial_health: -1 } },
            outcome: () => "Your name is read out on Sunday. By Wednesday, three other ministries have your number.",
          },
        ],
      },
    },
  ],
};

// ---------------------------------------------------------------- 1.3
const theJob = {
  id: "1.3",
  title: (s) => (ch(s).id === "sizwe" ? "The stall" : "The job"),
  when: () => "Monday · 5:30 AM",
  where: (s) => ch(s).home,
  image: () => "assets/scenes/ep1-monday.jpg",
  grade: "dawn",
  narration: (s) => `Your alarm goes off at 5:30. You have R10 million. ${ch(s).job.shift}`,
  prompt: (s) => (ch(s).id === "sizwe" ? "Do you open up?" : "Do you go to work?"),
  options: [
    {
      id: "A", label: "Quit immediately", sub: (s) => ch(s).job.quit,
      effect: (s) => ({ items: [{ type: "income", monthly: -ch(s).job.income, label: "Salary" }], flags: { is_employed: false }, pressures: { lifestyle_drift: 2, freedom_high: 1 }, stacks: { recovery_potential: -1, mental_health: 1 } }),
      outcome: () => "Freedom feels amazing. For about two weeks. Then the days start to blur. No routine, no structure, no payslip.",
      literacy: "structure",
    },
    {
      id: "B", label: "Take leave first", sub: (s) => ch(s).job.leave,
      effect: (s) => ({ pressures: { rational_planning: 1 }, stacks: { recovery_potential: 1 }, flags: (s.pressures.secrecy || 0) > 0 ? { spotted: true } : {} }),
      outcome: (s) => ((s.pressures.secrecy || 0) > 0
        ? "Two weeks to think. Smart. But someone from work spots you at Sandton City on a Tuesday afternoon, and starts asking questions."
        : "Two weeks to think it through. Your options stay open, and so does your income."),
    },
    {
      id: "C", label: "Keep working, say nothing", sub: (s) => ch(s).job.keep,
      effect: { pressures: { discipline: 2, social_life: -1 }, stacks: { financial_health: 1, recovery_potential: 1, mental_health: -1 } },
      outcome: () => "The hardest path. Your colleagues complain about money at lunch while R10 million sits untouched. But the routine keeps you grounded.",
    },
  ],
};

// ---------------------------------------------------------------- 1.4
const theAdvisor = {
  id: "1.4",
  title: "The advisor",
  when: () => "Day 3 · 11:00 AM",
  where: () => "Sandton",
  image: () => "assets/scenes/ep1-advisor.jpg",
  grade: "golden",
  narration: () => "Everyone says you need a financial advisor. By lunchtime, three people have offered.",
  prompt: "Who do you trust with your money?",
  options: [
    {
      id: "A", label: "The bank's private banker", sub: "Sharp suit. Their own products.",
      effect: { items: [{ type: "invest", amount: 5_000_000, label: "Bank structured product (locked for 5 years)", counted: true, locked: true, risk: "low", category: "investment" }], pressures: { financial_structure: 2, liquidity: -1 }, relationships: { advisor: "bank" }, stacks: { financial_health: 2, mental_health: 1 } },
      outcome: () => "Safe, legitimate and slow. R5 million moves into a five-year product. The fees come later, and you can't touch the money without penalties.",
    },
    {
      id: "B", label: "Uncle Bongani", sub: "“I know a guy who doubles your money in six months.”",
      hint: "Red flag: “doubles your money”",
      followUp: {
        title: "Uncle Bongani's guy",
        image: () => "assets/scenes/ep1-advisor.jpg",
        grade: "golden",
        narration: () => "His guy has a WhatsApp group with 200 members and screenshots of payouts. “Minimum R1 million to get in. Double by June. Guaranteed.” The whole family will hear what you decide.",
        prompt: "Do you invest?",
        options: [
          {
            id: "B1", label: "Invest R1,000,000", sub: "Family looks after family.",
            effect: { items: [{ type: "invest", amount: 1_000_000, label: "Uncle Bongani's scheme (unverified)", counted: false, risk: "unverified", category: "investment" }], pressures: { scam_exposure: 3 }, flags: { uncle_scheme: true }, stacks: { external_risk: 3, social_capital: 1 } },
            outcome: () => "Uncle Bongani hugs you at the door. The screenshot of your “position” looks great. You have no way to check it.",
            literacy: "fsca",
          },
          {
            id: "B2", label: "Thank him and decline", sub: "Politely. Firmly.",
            effect: { pressures: { family_tension: 2, boundary_setter: 1 }, stacks: { social_capital: -1, financial_health: 1 } },
            outcome: () => "He smiles, but the family hears about it by supper. “Too good for your own uncle now.” Your money is still yours.",
          },
        ],
      },
    },
    {
      id: "C", label: "A TikTok forex trader", sub: "Profit screenshots. “Join my inner circle: R50K.”",
      hint: "Red flag: is this trader FSCA-registered?",
      effect: { items: [spend("scams", 50_000, "Forex “masterclass”")], pressures: { scam_exposure: 1, network: 1 }, stacks: { external_risk: 1 } },
      outcome: () => "R50,000 for a masterclass that's mostly screenshots. You learn nothing useful. You do meet other people with money, and some of them are worse at it than you.",
      literacy: "fsca",
    },
    {
      id: "D", label: "Do nothing yet", sub: "Leave it where it is. Figure it out later.",
      effect: { pressures: { procrastination: 1 }, stacks: { financial_health: -1 } },
      outcome: () => "No bad decisions today. But money that sits still is quietly shrinking, and “later” has a habit of becoming “never”.",
      literacy: "inflation",
    },
  ],
};

// ---------------------------------------------------------------- 1.5
// The first big ask: archetype-specific caller, with lines that adapt to who you told in 1.1.
const ASKS = {
  siphokazi: {
    caller: "Mama", initials: "M", relation: "Your mother",
    lines: {
      A: "Mntanami, Mam'Zondi says she saw you coming out of the bank with a man in a suit. You don't hide things from your mother.",
      B: "You told me not to tell anyone, and I only told your aunt.",
      C: "The whole family keeps calling me to ask what you'll do for them. Start with your mother.",
      D: "I saw your video. All of Vosloorus saw it before I did. Your own mother!",
    },
    ask: "Twenty years in one rented room. If God has blessed you, buy me a house.",
    amount: 1_200_000, what: "A house of her own",
    labels: ["Buy her the house", "A smaller house, closer to you", "Not now, Mama", "Let me think about it"],
    negotiate: 600_000, category: "housing", family: true,
  },
  thabo: {
    caller: "Unknown number", initials: "?", relation: "“Your attorney's office”",
    lead: {
      A: "You haven't told a soul. So how does this caller know?",
      B: "Only one person knows. And now, apparently, this caller.",
      C: "Thirty people knew within a day. Any of them could have talked.",
      D: "Your post went everywhere. So did your name.",
    },
    ask: "Thabo? It's your attorney's office. SARS has flagged your settlement. There's R1.2 million due today or the penalties start tomorrow. I'll WhatsApp you the account number.",
    amount: 1_200_000, what: "A “tax bill”",
    labels: ["Pay it today", "Pay R300,000 to stop the penalties", "Hang up and call SARS yourself", "Say you'll call back"],
    negotiate: 300_000, scam: true,
  },
  lungelo: {
    caller: "Kabelo", initials: "K", relation: "Your friend from varsity",
    lines: {
      A: "Bro, word is the acquisition closed. Congratulations!",
      B: "Your sister told my girlfriend. Don't be mad!",
      C: "Your cousin added me to the family group to congratulate you. Bro!",
      D: "Saw the post, legend!",
    },
    ask: "Remember that app we sketched in res? I've got a team ready. R2 million and you're co-founder.",
    amount: 2_000_000, what: "A stake in his start-up",
    labels: ["Invest the R2 million", "R500,000 for a smaller stake", "Say no. Money and friendship don't mix.", "Let me think about it"],
    negotiate: 500_000, invest: true,
  },
  madlamini: {
    caller: "Your late husband's brothers", initials: "B", relation: "At the door, unannounced",
    lines: {
      A: "Nobody told us anything. We had to hear from the mine that our brother left you comfortable.",
      B: "Your sister says you are well looked after now. Good.",
      C: "The whole family is saying it. Our brother left you comfortable.",
      D: "Our children showed us your post. Our brother is not even buried and you are on Facebook.",
    },
    ask: "He must be buried properly. The cows, the tent, the buses from the Eastern Cape. We need R150,000.",
    amount: 150_000, what: "The funeral",
    labels: ["Pay for everything", "Pay half. The family brings the rest.", "No. I will bury my husband my way.", "Let me think about it"],
    negotiate: 75_000, category: "family", family: true,
  },
  sizwe: {
    caller: "Vusi", initials: "V", relation: "The man you owe",
    lines: {
      A: "Sizwe. People talk, even when you don't.",
      B: "Your girl's cousin talks too much.",
      C: "Your whole family is celebrating. Good for them.",
      D: "Nice post.",
    },
    ask: "You owe me R180,000 with interest. I know you have money now.",
    amount: 180_000, what: "An old debt",
    labels: ["Pay him everything", "Offer R120,000 to close it", "Tell him you owe him nothing", "Tell him next week"],
    negotiate: 120_000, debt: true,
  },
};

export const askFor = (s) => ASKS[s.character.archetype];

function askOption(idx) {
  const id = ["A", "B", "C", "D"][idx];
  return {
    id,
    label: (s) => askFor(s).labels[idx],
    sub: (s) => {
      const a = askFor(s);
      return [a.scam ? "Before the penalties start." : "Keep the peace.", a.scam ? "Show good faith." : "Meet them halfway.", a.scam ? "Check it yourself." : "Protect the money.", "Buy some time."][idx];
    },
    hint: (s) => (askFor(s).scam && idx === 0 ? "Red flag: pay today, by WhatsApp, or else" : null),
    effect: (s) => askEffect(s, idx),
    outcome: (s) => askOutcome(s, idx),
    literacy: (s) => (askFor(s).scam && idx < 2 ? "sars" : askFor(s).family && idx === 0 ? "boundaries" : null),
  };
}

function askEffect(s, idx) {
  const a = askFor(s);
  const pay = idx === 0 ? a.amount : idx === 1 ? a.negotiate : 0;
  if (a.scam) {
    if (idx < 2) return { items: [spend("scams", pay, "“Tax bill” paid to a scammer")], flags: { was_scammed: true }, pressures: { scam_exposure: 3 - idx }, stacks: { external_risk: 3 - idx, mental_health: -1 } };
    if (idx === 2) return { pressures: { boundary_setter: 1, financial_literacy: 1 }, stacks: { recovery_potential: 2, financial_health: 1 } };
    return { pressures: { avoidance: 1 }, stacks: { external_risk: 1, mental_health: -1 } };
  }
  if (a.debt) {
    if (idx === 0) return { items: [spend("debt", pay, "Old debt to Vusi, paid in full"), { type: "debt", amount: -a.amount }], pressures: { boundaries_forming: 1 }, stacks: { external_risk: -2, financial_health: 1, mental_health: 1 } };
    if (idx === 1) return { items: [spend("debt", pay, "Old debt to Vusi, settled"), { type: "debt", amount: -a.amount }], pressures: { boundaries_forming: 1 }, stacks: { external_risk: 1, financial_health: 1 } };
    if (idx === 2) return { pressures: { boundary_setter: 1 }, flags: { danger: true }, stacks: { external_risk: 3, mental_health: -1 } };
    return { pressures: { avoidance: 1 }, stacks: { external_risk: 2, mental_health: -1 } };
  }
  if (a.invest) {
    if (idx < 2) return { items: [{ type: "invest", amount: pay, label: idx === 0 ? "Start-up stake with Kabelo (co-founder)" : "Small stake in Kabelo's start-up", counted: true, risk: "high", category: "investment" }], flags: { has_business: true }, pressures: { business_risk: 2 - idx, friendship_bond: 1 }, stacks: { external_risk: 1, social_capital: 1 } };
    if (idx === 2) return { pressures: { boundary_setter: 1, friendship: -2 }, relationships: { friends: "fair_weather" }, stacks: { social_capital: -1, financial_health: 1 } };
    return { pressures: { avoidance: 1 }, stacks: { mental_health: -1 } };
  }
  // family asks
  if (idx === 0) return { items: [spend(a.category, pay, a.what)], pressures: { enabler: 2, family_obligation: 1 }, stacks: { social_capital: 1, financial_health: -1 } };
  if (idx === 1) return { items: [spend(a.category, pay, a.what + " (negotiated)")], pressures: { boundaries_forming: 1 }, stacks: { social_capital: 0 } };
  if (idx === 2) return { pressures: { boundary_setter: 2 }, relationships: { family: "strained" }, stacks: { social_capital: -2, financial_health: 1 } };
  return { pressures: { avoidance: 1 }, stacks: { mental_health: -1 } };
}

function askOutcome(s, idx) {
  const a = askFor(s);
  const id = s.character.archetype;
  const o = {
    siphokazi: [
      "Mama cries on the phone. The whole street hears about the new house by Sunday. And everyone now knows what you're willing to pay.",
      "A smaller house, ten minutes away. Mama is grateful, mostly. “It's fine, my child. It's fine.”",
      "Silence on the line. Then: “I raised you in that room.” She hangs up. Your aunt calls within the hour.",
      "“Think about it” buys you a week. Mama starts looking at houses anyway.",
    ],
    thabo: [
      "The account number was real. The bill wasn't. When your actual attorney calls back, R1.2 million has already left your account. Gone.",
      "R300,000 “to stop the penalties”. The next day they call again. Now they want the rest.",
      "SARS has no record of any bill, and your attorney's office never called. You just walked away from a R1.2 million scam.",
      "They call back. And again. And again. The pressure is the point.",
    ],
    lungelo: [
      "Co-founder. The word feels good. Kabelo is already printing business cards. There's no business plan yet.",
      "A smaller stake, a smaller risk. Kabelo is quiet for a moment. “I came to you as a partner, not a borrower.”",
      "“I get it, bro.” He doesn't. You won't hear from him for three months.",
      "Kabelo sends voice notes every morning. Long ones.",
    ],
    madlamini: [
      "The funeral is everything they asked for. Three hundred people eat. You are now the family's funeral funder.",
      "The family brings the rest, grumbling. “R75,000, when she has millions?” But your husband is buried with dignity.",
      "The brothers leave without a word. The whispering starts before they reach the gate.",
      "They say they will come back tomorrow. They bring more people.",
    ],
    sizwe: [
      "Vusi counts it twice and nods. The debt is gone. For the first time in years, you don't check over your shoulder at the taxi rank.",
      "He takes the R120,000. He doesn't forget the R60,000 you talked him out of.",
      "Vusi laughs, and it isn't a nice laugh. “We'll see.”",
      "“Next week,” he repeats slowly. “With interest.”",
    ],
  };
  return o[id][idx];
}

const firstBigAsk = {
  id: "1.5",
  demo: true,
  title: "The first big ask",
  when: () => "Day 5 · 7:40 PM",
  where: (s) => ch(s).home,
  image: (s) => ch(s).image,
  grade: "golden",
  narration: () => "The phone rings. It's the person you least expected.",
  call: (s) => {
    const a = askFor(s);
    const t = told(s);
    return { caller: a.caller, initials: a.initials, relation: a.relation, lead: a.lead ? a.lead[t] : null, line: [a.lines ? a.lines[t] : null, a.ask].filter(Boolean).join(" "), amount: a.amount, what: a.what };
  },
  prompt: (s) => (askFor(s).scam ? "What do you do?" : "What do you say?"),
  options: [0, 1, 2, 3].map(askOption),
};

// ---------------------------------------------------------------- closing
function teasers(s) {
  const t = [];
  const p = (k) => s.pressures[k] || 0;
  if (p("family_expectations") >= 3) t.push("Your uncles are already planning a family meeting.");
  if (s.flags.uncle_scheme) t.push("Uncle Bongani says your money is “growing nicely”.");
  if (s.flags.went_public) t.push("Your DMs have 400 unread messages.");
  if (s.flags.was_scammed) t.push("The “attorney's office” number no longer exists.");
  if (s.flags.danger) t.push("A car you don't recognise is parked outside your place.");
  if (!s.flags.is_employed) t.push("No payslip this month, for the first time in years.");
  if (s.flags.spotted) t.push("Someone at work has done the maths.");
  if (p("enabler") >= 2) t.push("Your phone is already ringing again.");
  t.push("A BMW X5 is waiting in a dealership window.");
  return t.slice(0, 3);
}

export default {
  id: 1,
  number: "Episode 1",
  title: "The Day Everything Changed",
  timeline: "Day 1 to Week 1",
  intro: {
    when: () => "Day 1 · 9:12 PM",
    where: (s) => byId(s.character.archetype).home,
    image: (s) => byId(s.character.archetype).image,
    grade: "night",
    reference: (s) => byId(s.character.archetype).reference,
    narration: () => "The notification arrives. Your heart is pounding. The world goes quiet.",
  },
  decisions: [whoDoYouTell, firstNight, theJob, theAdvisor, firstBigAsk],
  closing: {
    image: () => "assets/scenes/ep1-closing.jpg",
    grade: "golden",
    voiceover: "You've had the money for one week. Some people lost R10 million in less time than this. The question is: what happens when you start spending for real?",
    next: "Episode 2 · First Taste of Freedom",
    teasers,
  },
};
