const API = "https://api.mymemory.translated.net/get";

// optional: put your email here to go from 5,000 to 50,000 characters a day
const EMAIL = "";

// root = language of the middle layer that this one is linked to
// no browser has a Latin voice, so the Italian one reads it
const languages = [
  { code: "el", name: "Ελληνικά",   color: "var(--greek)", voice: "el-GR", example: "Η νύχτα είναι γεμάτη αστέρια." },

  { code: "la", name: "Latina",     color: "var(--latin)", voice: "it-IT", example: "Nox plena stellarum est." },
  { code: "pt", name: "Português",  root: "la", voice: "pt-BR", example: "A noite está cheia de estrelas." },
  { code: "es", name: "Español",    root: "la", voice: "es-ES", example: "La noche está llena de estrellas." },
  { code: "it", name: "Italiano",   root: "la", voice: "it-IT", example: "La notte è piena di stelle." },
  { code: "fr", name: "Français",   root: "la", voice: "fr-FR", example: "La nuit est pleine d'étoiles." },
  { code: "ro", name: "Română",     root: "la", voice: "ro-RO", example: "Noaptea este plină de stele." },

  { code: "de", name: "Deutsch",    color: "var(--german)", voice: "de-DE", example: "Die Nacht ist voller Sterne." },
  { code: "en", name: "English",    root: "de", voice: "en-US", example: "The night is full of stars." },
  { code: "nl", name: "Nederlands", root: "de", voice: "nl-NL", example: "De nacht is vol sterren." },

  { code: "ru", name: "Русский",    color: "var(--russian)", voice: "ru-RU", example: "Ночь полна звёзд." },
  { code: "pl", name: "Polski",     root: "ru", voice: "pl-PL", example: "Noc jest pełna gwiazd." },
  { code: "uk", name: "Українська", root: "ru", voice: "uk-UA", example: "Ніч повна зірок." }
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

    lang.parent = languages.find(l => l.code === lang.root);
    const color = lang.color || lang.parent.color;

    const row = document.createElement("div");
    row.className = lang.parent ? "row" : "row root";
    row.style.setProperty("--color", color);
    row.innerHTML = `
      <div class="top">
        <h2>${lang.name}</h2>
        <button class="listen" type="button" aria-label="Listen to ${lang.name}">
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
        </button>
        <button class="copy quiet" type="button">Copy</button>
        <a class="quiet" target="_blank" rel="noopener">Google Translate</a>
      </div>
      <p class="translation" lang="${lang.code}"></p>
      <p class="others" lang="${lang.code}"></p>`;
    if (lang.parent) {
      lang.parent.children.append(row);
    } else {
      const family = document.createElement("section");
      lang.children = document.createElement("div");
      lang.children.className = "children";
      family.append(row, lang.children);
      $("results").append(family);
    }

    const wire = svg("g", "wire", wires);
    wire.style.setProperty("--color", color);
    lang.line = svg("path", "line", wire);
    lang.pulse = svg("path", "pulse", wire);
    lang.pulse.setAttribute("pathLength", 100);
    lang.head = svg("path", "head", wire);

    lang.row = row;
    lang.wire = wire;
    lang.output = row.querySelector(".translation");
    lang.others = row.querySelector(".others");
    lang.link = row.querySelector("a");
    lang.listen = row.querySelector(".listen");
    lang.listen.addEventListener("click", () => listen(lang));
    row.querySelector(".copy").addEventListener("click", e => copy(e.target, lang));
    show(lang, "done", lang.example);
  }
  neuron = dot("var(--paper)");
  for (const lang of languages) {
    if (languages.some(l => l.parent === lang)) lang.dot = dot(lang.color);
  }
}

function dot(color) {
  const el = svg("circle", "neuron", wires);
  el.setAttribute("r", 9);
  el.style.fill = color;
  return el;
}

// the arrows follow the real position of the search box and of each row
function draw() {
  const base = net.getBoundingClientRect();
  const narrow = matchMedia("(max-width: 1345px)").matches;

  // where the arrows leave a box: its right side, or its bottom left corner on a small screen
  function exit(el, circle) {
    const r = el.getBoundingClientRect();
    const x = narrow ? r.left - base.left + (el === box ? -6 : 9) : r.right - base.left;
    const y = narrow ? r.bottom - base.top : r.top + r.height / 2 - base.top;
    circle.setAttribute("cx", x);
    circle.setAttribute("cy", y);
    return [x, y];
  }

  const start = exit(box, neuron);
  for (const lang of languages) {
    if (lang.dot) lang.exit = exit(lang.row, lang.dot);
  }

  for (const lang of languages) {
    const [x1, y1] = lang.parent ? lang.parent.exit : start;
    const to = lang.row.getBoundingClientRect();
    const x2 = to.left - base.left - 8;
    const y2 = to.top + to.height / 2 - base.top;
    const end = x2 - 12;
    const d = narrow
      ? `M${x1} ${y1} V${y2 - 18} Q${x1} ${y2} ${end} ${y2}`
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

  stop();
  controller?.abort();
  const current = controller = new AbortController();
  const from = source.value;
  const translations = {};
  let detected = from, failed = 0;
  status.textContent = `Translating into ${languages.length} languages…`;

  await Promise.all(languages.map(async lang => {
    show(lang, "loading", "…");
    try {
      const result = await translate(q, from, lang.code, current.signal);
      if (current !== controller) return;
      detected = detected || result.detected;
      translations[lang.code] = result.text;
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
    const name = languageName(detected);
    status.textContent = name ? `Translated from ${name}.` : "Translated.";
  }

  if (failed === languages.length) return;
  try {
    await save({ source: from, text: q, detected: detected || "", date: Date.now(), translations });
    if (!$("saved").hidden) showHistory();
  } catch {
    if (current === controller) status.textContent += " It could not be saved to History.";
  }
}

function languageName(code) {
  try {
    return code ? new Intl.DisplayNames("en", { type: "language" }).of(code) : "";
  } catch {
    return "";
  }
}

// History: a database inside the browser (IndexedDB), one entry per sentence and source language
let database = null;

function openDatabase() {
  database ??= new Promise((resolve, reject) => {
    const request = indexedDB.open("traduction-multilinguas", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("translations", { keyPath: ["source", "text"] });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => { database = null; reject(request.error); };
  });
  return database;
}

// runs one transaction and gives back the result of the request made by `work`
async function transact(mode, work) {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction("translations", mode);
    const request = work(transaction.objectStore("translations"));
    transaction.oncomplete = () => resolve(request.result);
    transaction.onerror = transaction.onabort = () => reject(transaction.error);
  });
}

// a repeated sentence updates its entry, and a language that failed now keeps its older translation
function save(entry) {
  return transact("readwrite", store => {
    const request = store.get([entry.source, entry.text]);
    request.onsuccess = () => {
      store.put({ ...entry, translations: { ...request.result?.translations, ...entry.translations } });
    };
    return request;
  });
}

function buildHistory() {
  const columns = [{ name: "Sentence" }, ...languages];
  for (const lang of columns) {
    const th = document.createElement("th");
    th.scope = "col";
    th.textContent = lang.name;
    if (lang.code) {
      th.lang = lang.code;
      th.style.color = lang.color || lang.parent.color;
    }
    $("columns").append(th);
  }
}

async function showHistory() {
  let entries;
  try {
    entries = await transact("readonly", store => store.getAll());
  } catch {
    $("table").hidden = true;
    $("saved-status").textContent = "This browser did not let the page open its database.";
    return;
  }

  entries.sort((a, b) => b.date - a.date);
  $("entries").replaceChildren(...entries.map(historyRow));
  $("table").hidden = !entries.length;
  $("saved-status").textContent = entries.length
    ? `${entries.length} ${entries.length === 1 ? "sentence" : "sentences"} saved in this browser.`
    : "Nothing saved yet. Every sentence you translate will appear here.";
}

function historyRow(entry) {
  const row = document.createElement("tr");

  const sentence = document.createElement("th");
  sentence.scope = "row";
  const words = document.createElement("p");
  words.textContent = entry.text;
  if (entry.detected) words.lang = entry.detected;

  const details = document.createElement("p");
  details.className = "details";
  const date = new Date(entry.date).toLocaleDateString("en", { dateStyle: "medium" });
  details.textContent = [languageName(entry.detected), date].filter(Boolean).join(", ");

  const remove = document.createElement("button");
  remove.type = "button";
  remove.className = "quiet";
  remove.textContent = "Delete";
  remove.setAttribute("aria-label", `Delete "${entry.text}"`);
  remove.addEventListener("click", async () => {
    try {
      await transact("readwrite", store => store.delete([entry.source, entry.text]));
      await showHistory();
    } catch {
      $("saved-status").textContent = "This sentence could not be deleted. Try again.";
    }
  });
  sentence.append(words, details, remove);
  row.append(sentence);

  for (const lang of languages) {
    const cell = document.createElement("td");
    cell.lang = lang.code;
    cell.textContent = entry.translations[lang.code] ?? "–";
    row.append(cell);
  }
  return row;
}

function openPage() {
  const history = location.hash === "#history";
  net.hidden = history;
  $("saved").hidden = !history;
  for (const link of document.querySelectorAll("nav a")) {
    if ((link.hash === "#history") === history) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
  if (history) showHistory();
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

function findVoice(lang) {
  const voices = speechSynthesis.getVoices();
  const locale = v => v.lang.replace("_", "-");
  const same = voices.filter(v => locale(v) === lang.voice);
  const close = voices.filter(v => locale(v).slice(0, 2) === lang.voice.slice(0, 2));
  return same.find(v => /Natural|Google/.test(v.name)) || same[0] || close[0];
}

function updateVoices() {
  for (const lang of languages) lang.listen.classList.toggle("missing", !findVoice(lang));
}

let speaking = null;

function stop() {
  speechSynthesis.cancel();
  if (speaking) speaking.listen.classList.remove("on");
  speaking = null;
}

function listen(lang) {
  const again = speaking === lang;
  stop();
  if (again) return;

  const voice = findVoice(lang);
  if (!voice) {
    status.textContent = `This browser has no voice for ${lang.name}. Try Microsoft Edge.`;
    return;
  }

  const speech = new SpeechSynthesisUtterance(lang.output.textContent);
  speech.voice = voice;
  speech.lang = voice.lang;
  speech.rate = 0.9;
  speech.onend = speech.onerror = () => {
    if (lang.speech === speech && speaking === lang) stop();
  };
  lang.speech = speech;
  speaking = lang;
  lang.listen.classList.add("on");
  speechSynthesis.speak(speech);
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

function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  $("theme").textContent = theme === "dark" ? "Light theme" : "Dark theme";
}

$("theme").addEventListener("click", () => {
  const theme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  setTheme(theme);
  try { localStorage.setItem("theme", theme); } catch {}
});

setTheme(document.documentElement.dataset.theme);
build();
buildHistory();
openPage();
addEventListener("hashchange", openPage);
updateVoices();
speechSynthesis.addEventListener("voiceschanged", updateVoices);
updateLinks();
draw();

const observer = new ResizeObserver(draw);
[net, box, ...languages.map(l => l.row)].forEach(el => observer.observe(el));
addEventListener("scroll", draw, { passive: true });
document.fonts.ready.then(draw);
