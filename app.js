// Mens Buddhi: the Decision Oracle, plus an excuse foundry.

const $ = (s) => document.querySelector(s);
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const sleep = (ms) => new Promise((r) => setTimeout(r, reducedMotion ? Math.min(ms, 120) : ms));

// ---------- small utilities ----------

function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function seeded(seed) {
  let a = seed || 1;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const pick = (rng, arr) => arr[Math.floor(rng() * arr.length)];
const capitalise = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const article = (word) => (/^(hour|honest|heir)/i.test(word) || /^[aeiou]/i.test(word) && !/^(uni|use|euro|one)/i.test(word) ? "an" : "a");

const store = {
  get(key, fallback) {
    try {
      const v = JSON.parse(localStorage.getItem(key));
      return v ?? fallback;
    } catch {
      return fallback;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* storage blocked; the ledger simply forgets on reload */
    }
  },
};

// ---------- tabs ----------

const tabs = [$("#tab-oracle"), $("#tab-excuse")];
function selectTab(tab, focus = false) {
  for (const t of tabs) {
    const on = t === tab;
    t.setAttribute("aria-selected", String(on));
    t.tabIndex = on ? 0 : -1;
    document.getElementById(t.getAttribute("aria-controls")).hidden = !on;
  }
  if (focus) tab.focus();
  if (tab.id === "tab-excuse" && !$("#excuse").textContent) forgeExcuse();
}
tabs.forEach((t, i) => {
  t.addEventListener("click", () => selectTab(t));
  t.addEventListener("keydown", (e) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    selectTab(tabs[(i + 1) % tabs.length], true);
  });
});

// ======================================================================
// The Oracle
// ======================================================================

const MOODS = {
  serene: {
    ritual: [
      "The Oracle breathes in for four counts. Out for six.",
      "A single leaf drifts across the altar. It is read carefully.",
      "Somewhere, a gong is struck very gently, so as not to startle anyone.",
      "The mists part like a well-mannered crowd.",
      "The Oracle consults the stillness. The stillness consults back.",
      "Incense is lit. It smells of lavender and of firm decisions.",
    ],
    yes: [
      ["Yes", "The river flows toward it. So should you, ideally in comfortable shoes."],
      ["It is so", "All signs align, including two you did not know were signs."],
      ["Yes, gently", "Proceed the way a cat enters a room: slowly, then as if you own it."],
    ],
    no: [
      ["No", "The lotus closes at this suggestion. Let it pass like weather."],
      ["Not this", "There is a better version of this idea further down the path. Wait for it."],
      ["Let it go", "The Oracle has seen this road. It has potholes and one disappointing café."],
    ],
    note: ["Margin of error: a single, peaceful breath.", "Calibrated against a very calm pond."],
    range: [72, 96],
  },
  melodramatic: {
    ritual: [
      "The candles gutter. Thunder, from nowhere. Probably a passing lorry.",
      "The Oracle clutches the orb and gasps as if remembering an old betrayal.",
      "A choir begins to sing. Nobody hired a choir.",
      "The curtains billow though every window is shut. Especially that one.",
      "\"I have seen it,\" whispers the Oracle, then faints, then gets back up.",
      "Lightning strikes the orb. It was fine. It enjoyed it.",
    ],
    yes: [
      ["Yes. Destiny demands it", "Songs will be written about this choice. Most of them in a minor key."],
      ["A thousand times yes", "The stars rearranged themselves to spell it out. One of them is misspelled."],
      ["Yes, and weep", "Weep with joy, specifically. The Oracle wants to be clear about that."],
    ],
    no: [
      ["Never", "Not in this life, nor the next one, nor the slightly odd one after that."],
      ["No. A thousand times no", "The Oracle tears its robes at the very thought. They were rental robes."],
      ["Doom awaits", "Not literal doom. More of a deeply awkward Tuesday. Still, no."],
    ],
    note: ["Exceeds one hundred percent. The Oracle cannot be contained by maths.", "Measured in heartbeats per tragic gesture."],
    range: [101, 140],
  },
  petty: {
    ritual: [
      "The Oracle sighs loudly so that you know it is being inconvenienced.",
      "It checks whether you said please. You did not say please.",
      "The orb is polished with exaggerated slowness.",
      "The Oracle mentions, unprompted, that you never visit.",
      "It answers a different question first, out of spite.",
      "A small note is made in a small book. Your name is in it.",
    ],
    yes: [
      ["Fine. Yes", "Do it. But the Oracle wants it on record that it saw this coming first."],
      ["Yes, obviously", "Did you really need an Oracle for this? Apparently you did."],
      ["Yes, whatever", "Go on, then. Don't come crying to the orb afterwards."],
    ],
    no: [
      ["No", "And frankly the Oracle is a little hurt you had to ask."],
      ["Absolutely not", "The Oracle remembers the last time you ignored its advice. So do the neighbours."],
      ["No, and here is why", "Actually the Oracle will not be explaining why. Think about what you did."],
    ],
    note: ["Confidence adjusted for how you phrased that.", "Margin of error: exactly as wide as your attitude."],
    range: [55, 99],
  },
  sleepy: {
    ritual: [
      "The Oracle wakes with a start. \"I was not asleep. I was consulting.\"",
      "A yawn of prophetic proportions echoes around the temple.",
      "The Oracle stares into the orb. The orb stares into the Oracle. Both blink slowly.",
      "Coffee is poured directly onto the altar. This is apparently fine.",
      "The Oracle reads the omens upside down, then decides that also counts.",
      "There is a long pause. A long, long pause.",
    ],
    yes: [
      ["Mm. Yes", "Probably yes. Definitely yes. Can we talk about this after a nap."],
      ["Yeah, sure", "The vibes are good. The Oracle could not tell you which vibes, specifically."],
      ["Yes (zzz)", "This answer was given in a dream and is legally binding."],
    ],
    no: [
      ["Nah", "Too much effort. For you, and especially for the Oracle."],
      ["No, sleep on it", "Literally. Sleep on it. The Oracle is about to."],
      ["Not today", "Today is cancelled. Ask tomorrow, after ten, gently."],
    ],
    note: ["Reading taken with one eye open.", "Confidence may drift. Like the Oracle."],
    range: [31, 68],
  },
  bureaucratic: {
    ritual: [
      "Your question has been received and assigned reference number {ref}.",
      "The Oracle stamps three forms. One of them is a form requesting more forms.",
      "Your query is forwarded to the Department of Omens, Sub-office of Mild Portents.",
      "A queue forms behind the orb. You are now number one. You were always number one.",
      "The Oracle checks your question against regulation 14(b). It passes, narrowly.",
      "A clerk somewhere photocopies the future in triplicate.",
    ],
    yes: [
      ["Approved", "Your application to proceed is granted, subject to the usual terms and some unusual ones."],
      ["Yes (provisional)", "Please carry this verdict at all times. It is valid for six to eight working days."],
      ["Permit granted", "You may go ahead. Keep the receipt. The receipt is very important."],
    ],
    no: [
      ["Denied", "Your request did not meet the criteria. The criteria are confidential."],
      ["Rejected", "Please resubmit in black ink, in person, during opening hours (closed)."],
      ["Not at this time", "Your case has been placed in the pending tray, which is also the bin."],
    ],
    note: ["Figure audited by the Office of Plausible Numbers.", "Confidence accurate to the nearest form."],
    range: [60, 92],
  },
};

const AMBIGUOUS = [
  ["Ask again after soup", "The omens are unclear until someone has had a warm meal."],
  ["Both", "Somehow, yes and no. The Oracle is as surprised as you are."],
  ["The goat knows", "This one is above the Oracle's pay grade. Find a goat. Ask it."],
];

// A few subjects where the Oracle has firm, pre-existing opinions.
const OVERRIDES = [
  { test: /\b(pizza|cake|dessert|biscuit|cookie|chips|fries|snack)s?\b/i, verdict: "yes", gloss: "On matters of snacks the Oracle has never once said no." },
  { test: /\b(my ex|text (him|her|them) back|get back together)\b/i, verdict: "no", gloss: "The Oracle has seen the ex. The Oracle has seen enough." },
  { test: /\b(nap|sleep in|go to bed)\b/i, verdict: "yes", gloss: "Rest is the oldest prophecy. It always comes true eventually." },
  { test: /\b(reply all)\b/i, verdict: "no", gloss: "Nobody in recorded history has needed to reply all." },
];

const askForm = $("#ask-form");
const qInput = $("#question");
const askBtn = $("#ask-btn");
const errorEl = $("#ask-error");
const altar = $("#altar");
const ritualEl = $("#ritual");
const verdictEl = $("#verdict");
let busy = false;
const spoken = new Map();
let ledger = store.get("mens-buddhi:ledger", []);
if (!Array.isArray(ledger)) ledger = [];

function validate(q) {
  if (!q) return "The Oracle hears only silence. Type a question first.";
  if (q.length < 4) return "That is barely a question. Give the Oracle a few more words to work with.";
  if (!q.endsWith("?")) return "That sounds like a statement. The Oracle only answers questions, so end it with a question mark.";
  if (/^(why|how|what|when|where|who|which)\b/i.test(q)) return "The Oracle deals strictly in yes or no. Try starting with should, will, can or is.";
  return "";
}

function consult(question, moodKey) {
  const mood = MOODS[moodKey];
  const norm = question.toLowerCase().replace(/[^a-z0-9 ]/g, "").replace(/\s+/g, " ").trim();
  const rng = seeded(hash(norm + "|" + moodKey));
  const roll = rng();
  let kind = roll < 0.08 ? "maybe" : roll < 0.54 ? "yes" : "no";
  let gloss = null;
  for (const o of OVERRIDES) {
    if (o.test.test(question)) {
      kind = o.verdict;
      gloss = o.gloss;
      break;
    }
  }
  const [answer, defaultGloss] = kind === "maybe" ? pick(rng, AMBIGUOUS) : pick(rng, mood[kind]);
  const [lo, hi] = mood.range;
  const confidence = Math.round((lo + rng() * (hi - lo)) * 10) / 10;
  const ref = "OR-" + String(hash(norm) % 90000 + 10000);
  const lines = [];
  const pool = [...mood.ritual];
  for (let i = 0; i < 3; i++) lines.push(pool.splice(Math.floor(rng() * pool.length), 1)[0].replace("{ref}", ref));
  return { answer, gloss: gloss || defaultGloss, confidence, note: pick(rng, mood.note), lines, kind };
}

async function ceremony(question, moodKey) {
  busy = true;
  askBtn.disabled = true;
  askBtn.textContent = "Consulting";
  verdictEl.hidden = true;
  ritualEl.replaceChildren();
  altar.dataset.state = "ritual";

  const key = question.toLowerCase().trim() + "|" + moodKey;
  const repeat = spoken.has(key);
  const result = consult(question, moodKey);
  const lines = repeat ? ["The Oracle has already spoken on this matter.", "It repeats itself, with visible reluctance."] : result.lines;

  for (const line of lines) {
    const p = document.createElement("p");
    p.textContent = line;
    ritualEl.appendChild(p);
    await sleep(repeat ? 700 : 1100);
  }

  altar.dataset.state = "spoken";
  await sleep(350);
  $("#answer").textContent = result.answer;
  $("#gloss").textContent = result.gloss;
  verdictEl.hidden = false;
  // restart the stamp animation
  const ans = $("#answer");
  ans.style.animation = "none";
  void ans.offsetWidth;
  ans.style.animation = "";

  const fill = $("#meter-fill");
  const meter = $("#meter");
  const valueEl = $("#meter-value");
  fill.style.width = "0";
  valueEl.textContent = "0%";
  await sleep(60);
  fill.style.width = Math.min(100, result.confidence) + "%";
  meter.setAttribute("aria-valuenow", String(Math.min(100, result.confidence)));
  meter.setAttribute("aria-valuetext", `${result.confidence} percent`);
  $("#meter-note").textContent = result.note;
  await countUp(valueEl, result.confidence);

  spoken.set(key, true);
  ledger.unshift({ q: question, a: result.answer, m: moodKey, c: result.confidence });
  ledger = ledger.slice(0, 12);
  store.set("mens-buddhi:ledger", ledger);
  renderLedger();

  busy = false;
  askBtn.disabled = false;
  askBtn.textContent = "Consult";
}

function countUp(el, target) {
  return new Promise((resolve) => {
    if (reducedMotion) {
      el.textContent = target.toFixed(1) + "%";
      return resolve();
    }
    const start = performance.now();
    const dur = 1500;
    const step = (now) => {
      const t = Math.min(1, (now - start) / dur);
      const eased = 1 - Math.pow(1 - t, 3);
      el.textContent = (target * eased).toFixed(1) + "%";
      if (t < 1) requestAnimationFrame(step);
      else resolve();
    };
    requestAnimationFrame(step);
  });
}

function renderLedger() {
  const ol = $("#ledger");
  ol.replaceChildren();
  for (const row of ledger) {
    const li = document.createElement("li");
    const b = document.createElement("b");
    b.textContent = row.a;
    li.append(`${row.q} `, b, ` (${capitalise(row.m === "sleepy" ? "underslept" : row.m)}, ${row.c}%)`);
    ol.appendChild(li);
  }
  $("#ledger-empty").hidden = ledger.length > 0;
}

askForm.addEventListener("submit", (e) => {
  e.preventDefault();
  if (busy) return;
  const q = qInput.value.trim();
  const problem = validate(q);
  errorEl.textContent = problem;
  qInput.setAttribute("aria-invalid", String(Boolean(problem)));
  if (problem) {
    qInput.focus();
    return;
  }
  const mood = document.querySelector('input[name="mood"]:checked').value;
  ceremony(q, mood);
});

qInput.addEventListener("input", () => {
  if (errorEl.textContent) {
    errorEl.textContent = "";
    qInput.removeAttribute("aria-invalid");
  }
});

renderLedger();

// ======================================================================
// Excuse foundry
// ======================================================================

// Each part has a plausibility level: 0 believable, 1 stretching it, 2 unhinged.
const L = (level, items) => items.map((text) => ({ level, text }));

const PARTS = {
  adjective: [
    ...L(0, ["late", "crowded", "broken", "delayed", "noisy"]),
    ...L(1, ["suspicious", "overconfident", "damp", "enormous", "emotional", "elderly"]),
    ...L(2, ["interdimensional", "ancient", "sentient", "unusually persuasive", "glowing", "invisible"]),
  ],
  creature: [
    ...L(0, ["bus", "train", "neighbour", "delivery driver", "traffic light", "lift"]),
    ...L(1, ["pigeon", "goose", "man dressed as a traffic cone", "self-checkout machine", "marching band", "toddler with a whistle"]),
    ...L(2, ["raccoon", "minor Greek deity", "version of myself from next Thursday", "fog bank", "owl in a waistcoat", "mime"]),
  ],
  act: [
    ...L(0, ["blocked", "knocked over", "ran off with", "would not stop talking to me about", "accidentally took"]),
    ...L(1, ["stole", "sat on", "refused to give back", "challenged me to a staring contest over", "filed a formal complaint about"]),
    ...L(2, ["put a curse on", "swallowed", "turned into a small cloud and absorbed", "held a referendum about", "hid inside a painting of"]),
  ],
  object: [
    ...L(0, ["my keys", "the only road out", "my bike", "the front door", "my phone charger"]),
    ...L(1, ["my left shoe", "the last umbrella", "my entire sandwich", "my sense of direction", "a box of spoons I was carrying"]),
    ...L(2, ["the concept of Tuesday", "my shadow", "the moon's spare key", "my free will", "every clock on my street"]),
  ],
  place: [
    ...L(0, ["at the junction", "outside my building", "on the stairs", "at the station"]),
    ...L(1, ["in the middle of a roundabout", "halfway up a tree", "outside the bakery", "in a revolving door"]),
    ...L(2, ["at the edge of reality", "in a parallel car park", "inside a very large teapot", "on the wrong side of the mirror"]),
  ],
  fix: [
    ...L(0, ["wait twenty minutes", "walk the long way round", "go back for it", "call a locksmith"]),
    ...L(1, ["negotiate for a quarter of an hour", "fill in three separate forms", "apologise to a horse", "win a game of rock paper scissors"]),
    ...L(2, ["answer three riddles", "trade my middle name for safe passage", "defeat it in a dance-off", "sign a contract in invisible ink"]),
  ],
};

const OPENERS = {
  casual: ["So,", "Okay, listen.", "You will not believe this, but", "Long story short,", "Right, so here is what happened:", "I can explain."],
  formal: ["Please accept my apologies;", "I regret to report that", "For the avoidance of doubt,", "I must inform you that", "With respect,"],
};

const CLOSERS = {
  casual: ["Anyway, I'm here now.", "I did bring you a croissant. I ate it on the way, but the thought counts.", "Please do not ask follow-up questions.", "It won't happen again. Statistically it probably will.", "I'd rather not talk about it."],
  formal: ["I trust this accounts for my late arrival.", "I remain, as ever, slightly behind schedule.", "A full written report will follow, eventually.", "I appreciate your understanding in this delicate matter."],
};

const TEMPLATES = [
  (p) => `${p.subject} ${p.act} ${p.object} ${p.place}, and I had to ${p.fix}.`,
  (p) => `on my way here, ${p.subject} ${p.act} ${p.object}, so naturally I had to ${p.fix}.`,
  (p) => `I was all set to leave on time, but ${p.subject} ${p.act} ${p.object} ${p.place}. I then had to ${p.fix}.`,
  (p) => `${p.subject} ${p.place} ${p.act} ${p.object}. The only solution was to ${p.fix}.`,
];

const PLAUS_NAMES = ["Believable", "Stretching it", "Unhinged"];

function pool(name, level, rng) {
  // Believable uses level 0. Stretching mixes 0 and 1. Unhinged mixes 1 and 2.
  const allowed = level === 0 ? [0] : level === 1 ? [0, 1, 1] : [1, 2, 2];
  const want = pick(rng, allowed);
  const items = PARTS[name].filter((x) => x.level === want);
  return pick(rng, items).text;
}

function buildSubject(level, rng) {
  const noun = pool("creature", level, rng);
  const useAdj = rng() < 0.7;
  const owner = level === 0 && rng() < 0.4 ? "my" : null;
  if (owner) return `${owner} ${useAdj ? pool("adjective", level, rng) + " " : ""}${noun}`;
  if (useAdj) {
    const adj = pool("adjective", level, rng);
    return `${article(adj)} ${adj} ${noun}`;
  }
  return `${article(noun)} ${noun}`;
}

let lastExcuse = "";
function makeExcuse(level, formal) {
  const rng = Math.random;
  const parts = {
    subject: buildSubject(level, rng),
    act: pool("act", level, rng),
    object: pool("object", level, rng),
    place: pool("place", level, rng),
    fix: pool("fix", level, rng),
  };
  const tone = formal ? "formal" : "casual";
  const opener = pick(rng, OPENERS[tone]);
  let body = pick(rng, TEMPLATES)(parts);
  // Sentence case: capitalise the body if the opener ends a sentence.
  if (/[.:;]$/.test(opener) && !opener.endsWith(";")) body = capitalise(body);
  if (formal) body = body.replace(/\bI (then )?had to\b/g, (m, then) => `I was ${then || ""}obliged to`).replace(/\bso naturally\b/, "and consequently");
  return `${opener} ${body} ${pick(rng, CLOSERS[tone])}`;
}

function forgeExcuse() {
  const level = Number($("#plaus").value);
  const formal = $("#formal").checked;
  let text = "";
  for (let i = 0; i < 5 && (!text || text === lastExcuse); i++) text = makeExcuse(level, formal);
  lastExcuse = text;
  $("#excuse").textContent = text;
  $("#copied").textContent = "";
}

$("#plaus").addEventListener("input", (e) => {
  const name = PLAUS_NAMES[Number(e.target.value)];
  $("#plaus-out").textContent = name;
  e.target.setAttribute("aria-valuetext", name);
  forgeExcuse();
});
$("#formal").addEventListener("change", forgeExcuse);
$("#forge").addEventListener("click", forgeExcuse);
$("#copy-excuse").addEventListener("click", async () => {
  const text = $("#excuse").textContent;
  try {
    await navigator.clipboard.writeText(text);
    $("#copied").textContent = "Copied. Use it wisely, or at least confidently.";
  } catch {
    const range = document.createRange();
    range.selectNodeContents($("#excuse"));
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
    $("#copied").textContent = "Selected. Press Ctrl+C or Cmd+C to copy.";
  }
});
