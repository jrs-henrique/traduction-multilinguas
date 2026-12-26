const API = "https://api.mymemory.translated.net/get";

// optional: put your email here to go from 5,000 to 50,000 characters a day
const EMAIL = "";

const languages = [
  { code: "pt", name: "Português", color: "#5fe3a1", example: "A noite está cheia de estrelas." },
  { code: "en", name: "English",   color: "#8db4ff", example: "The night is full of stars." },
  { code: "es", name: "Español",   color: "#ffcb52", example: "La noche está llena de estrellas." },
  { code: "it", name: "Italiano",  color: "#74dfe9", example: "La notte è piena di stelle." },
  { code: "fr", name: "Français",  color: "#ff93bd", example: "La nuit est pleine d'étoiles." },
  { code: "de", name: "Deutsch",   color: "#c3e65a", example: "Die Nacht ist voller Sterne." },
  { code: "ru", name: "Русский",   color: "#ff8d68", example: "Ночь полна звёзд." },
  { code: "ro", name: "Română",    color: "#c8a5ff", example: "Noaptea este plină de stele." }
];

const $ = id => document.getElementById(id);
const net = $("net"), wires = $("wires"), box = $("box"), text = $("text");
const source = $("source"), status = $("status");

let controller = null, neuron;

function svg(tag, className, parent) {
  const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
  el.setAttribute("class", className);
  parent.append(el);
  return el;
}

function build() {
  for (const lang of languages) {
    source.add(new Option(lang.name, lang.code));

    const row = document.createElement("li");
    row.style.setProperty("--color", lang.color);
    row.innerHTML = `
      <div class="top">
        <h2>${lang.name}</h2>
        <button class="copy quiet" type="button">Copy</button>
        <a class="quiet" target="_blank" rel="noopener">Open in Google Translate</a>
      </div>
      <p class="translation" lang="${lang.code}"></p>
      <p class="others" lang="${lang.code}"></p>`;
    $("results").append(row);

    const wire = svg("g", "wire", wires);
    wire.style.setProperty("--color", lang.color);
    lang.line = svg("path", "line", wire);
    lang.pulse = svg("path", "pulse", wire);
    lang.pulse.setAttribute("pathLength", 100);
    lang.head = svg("path", "head", wire);

    lang.row = row;
    lang.wire = wire;
    lang.output = row.querySelector(".translation");
    lang.others = row.querySelector(".others");
    lang.link = row.querySelector("a");
    row.querySelector(".copy").addEventListener("click", e => copy(e.target, lang));
    show(lang, "done", lang.example);
  }
  neuron = svg("circle", "neuron", wires);
  neuron.setAttribute("r", 9);
}

// the arrows follow the real position of the search box and of each row
function draw() {
  const base = net.getBoundingClientRect();
  const from = box.getBoundingClientRect();
  const narrow = matchMedia("(max-width: 860px)").matches;
  const x1 = narrow ? 14 : from.right - base.left;
  const y1 = narrow ? from.bottom - base.top : from.top + from.height / 2 - base.top;

  neuron.setAttribute("cx", x1);
  neuron.setAttribute("cy", y1);

  for (const lang of languages) {
    const to = lang.row.getBoundingClientRect();
    const x2 = to.left - base.left - 8;
    const y2 = to.top + to.height / 2 - base.top;
    const end = x2 - 12;
    const d = narrow
      ? `M${x1} ${y1} V${y2 - 22} Q${x1} ${y2} ${end} ${y2}`
      : `M${x1} ${y1} C${x1 + (end - x1) * 0.55} ${y1} ${x1 + (end - x1) * 0.4} ${y2} ${end} ${y2}`;
    lang.line.setAttribute("d", d);
    lang.pulse.setAttribute("d", d);
    lang.head.setAttribute("d", `M${end - 2} ${y2 - 8} L${x2} ${y2} L${end - 2} ${y2 + 8} Z`);
  }
}

function show(lang, state, content, others = []) {
  lang.row.dataset.state = state;
  lang.wire.dataset.state = state;
  lang.output.textContent = content;
  lang.others.textContent = others.join(" / ");
}

function updateLinks() {
  const q = text.value.trim() || text.placeholder;
  for (const lang of languages) {
    const params = new URLSearchParams({ sl: source.value || "auto", tl: lang.code, text: q, op: "translate" });
    lang.link.href = "https://translate.google.com/?" + params;
  }
}

async function translate(q, from, to, signal) {
  if (from === to) return { text: q, others: [] };

  const params = new URLSearchParams({ q, langpair: (from || "Autodetect") + "|" + to });
  if (EMAIL) params.set("de", EMAIL);

  const res = await fetch(API + "?" + params, { signal });
  const json = await res.json().catch(() => ({}));
  const details = String(json.responseDetails || "");

  // MyMemory sends its errors with HTTP 200, the real code is in responseStatus
  if (details.includes("DISTINCT LANGUAGES")) return { text: q, others: [] };
  if (res.status === 429 || Number(json.responseStatus) === 429 || json.quotaFinished) {
    throw new Error("The free daily limit is used up. Try again tomorrow.");
  }
  if (!res.ok || Number(json.responseStatus) !== 200) {
    throw new Error("The translation service did not answer. Try again.");
  }

  const text = json.responseData.translatedText;
  return { text, others: alternatives(text, json.matches || []), detected: json.responseData.detectedLanguage };
}

function alternatives(text, matches) {
  const clean = t => t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  const seen = new Set([clean(text), ""]);
  const others = [];
  for (const m of matches) {
    const t = clean(m.translation || "");
    if (m.match < 0.95 || seen.has(t)) continue;
    seen.add(t);
    others.push(m.translation);
  }
  return others.slice(0, 3);
}

async function translateAll() {
  const q = text.value.trim();
  if (!q) {
    status.textContent = "Type a sentence first.";
    return text.focus();
  }
  if (new TextEncoder().encode(q).length > 500) {
    status.textContent = "This text is too long. Keep it under 500 characters (about 250 in Russian).";
    return;
  }

  controller?.abort();
  const current = controller = new AbortController();
  const from = source.value;
  let detected = from, failed = 0;
  status.textContent = `Translating into ${languages.length} languages…`;

  await Promise.all(languages.map(async lang => {
    show(lang, "loading", "…");
    try {
      const result = await translate(q, from, lang.code, current.signal);
      if (current !== controller) return;
      detected = detected || result.detected;
      show(lang, "done", result.text, result.others);
    } catch (e) {
      if (current !== controller) return;
      failed++;
      show(lang, "error", e instanceof TypeError ? "Could not reach the translation service. Check your connection." : e.message);
    }
  }));
  if (current !== controller) return;

  if (failed) {
    status.textContent = `${failed} of ${languages.length} translations failed.`;
  } else {
    const name = detected && new Intl.DisplayNames("en", { type: "language" }).of(detected);
    status.textContent = name ? `Translated from ${name}.` : "Translated.";
  }
}

async function copy(button, lang) {
  try {
    await navigator.clipboard.writeText(lang.output.textContent);
    button.textContent = "Copied";
  } catch {
    button.textContent = "Copy failed";
  }
  setTimeout(() => button.textContent = "Copy", 1500);
}

function grow() {
  text.style.height = "auto";
  text.style.height = text.scrollHeight + "px";
}

$("search").addEventListener("submit", e => {
  e.preventDefault();
  translateAll();
});

text.addEventListener("keydown", e => {
  if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
    e.preventDefault();
    translateAll();
  }
});

text.addEventListener("input", () => { grow(); updateLinks(); });
source.addEventListener("change", updateLinks);

build();
updateLinks();
draw();

const observer = new ResizeObserver(draw);
[net, box, ...languages.map(l => l.row)].forEach(el => observer.observe(el));
addEventListener("scroll", draw, { passive: true });
document.fonts.ready.then(draw);
