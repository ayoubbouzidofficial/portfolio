/* ===== Settings you can change ===== */
const CONFIG = {
  // WhatsApp number in international format, digits only (no +, no spaces).
  whatsapp: "393509413045",
  whatsappMessage: "Hi Ayoub! I saw your portfolio and I have a project idea:",
  // Link to your Google Form (Process, step 1). Left empty, those buttons open WhatsApp.
  formUrl: "",
  // Optional public email, shown as an extra button when filled in.
  email: "",
  github: "https://github.com/ayoubbouzidofficial"
};

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ===== Theme (dark / light) ===== */
const root = document.documentElement;
function setTheme(t) {
  root.dataset.theme = t;
  localStorage.setItem("theme", t);
}
$("#themeBtn").addEventListener("click", () => setTheme(root.dataset.theme === "dark" ? "light" : "dark"));
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", (e) => {
  if (!localStorage.getItem("theme")) root.dataset.theme = e.matches ? "dark" : "light";
});

/* ===== Small details ===== */
$("#year").textContent = new Date().getFullYear();
$("#today").textContent = new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
const waLink = "https://wa.me/" + CONFIG.whatsapp + "?text=" + encodeURIComponent(CONFIG.whatsappMessage);
if (CONFIG.whatsapp) $("#waBtn").href = waLink;
["#formBtn", "#formBtn2"].forEach((s) => { $(s).href = CONFIG.formUrl || waLink; });
if (CONFIG.email) {
  const b = document.createElement("a");
  b.className = "btn btn-outline btn-lg";
  b.href = "mailto:" + CONFIG.email + "?subject=" + encodeURIComponent("New project idea");
  b.textContent = "Send an email";
  $(".contact-actions").appendChild(b);
}

/* ===== Translate menu (uses Google Translate's page proxy) ===== */
const LANGS = [
  ["it", "Italiano"], ["fr", "Français"], ["es", "Español"], ["de", "Deutsch"],
  ["ar", "العربية"], ["pt", "Português"], ["tr", "Türkçe"], ["zh-CN", "中文"]
];
const tMenu = $("#translateMenu"), tBtn = $("#translateBtn");
function translateUrl(lang) {
  const { hostname, pathname, protocol } = location;
  if (protocol === "file:" || hostname === "localhost" || hostname === "127.0.0.1") {
    return "https://translate.google.com/?sl=en&tl=" + lang;
  }
  const host = hostname.replace(/-/g, "--").replace(/\./g, "-");
  return `https://${host}.translate.goog${pathname}?_x_tr_sl=en&_x_tr_tl=${lang}&_x_tr_hl=${lang}`;
}
tMenu.innerHTML =
  `<li><span class="note">Read this site in your language (Google Translate)</span></li>` +
  LANGS.map(([c, n]) => `<li role="none"><a role="menuitem" href="${translateUrl(c)}" rel="noopener">${n}<span>${c.toUpperCase()}</span></a></li>`).join("");
function closeMenu() { tMenu.hidden = true; tBtn.setAttribute("aria-expanded", "false"); }
tBtn.addEventListener("click", (e) => {
  e.stopPropagation();
  const open = tMenu.hidden;
  tMenu.hidden = !open;
  tBtn.setAttribute("aria-expanded", String(open));
});
document.addEventListener("click", (e) => { if (!tMenu.contains(e.target)) closeMenu(); });

/* ===== Projects ===== */
const ARROW = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9"/></svg>`;
function art(type) {
  if (type === "web") return `
    <div class="card-art mock" aria-hidden="true">
      <div class="mock-bar"><i></i><i></i><i></i></div>
      <div class="mock-body">
        <div class="mock-h"></div><div class="mock-l" style="width:90%"></div><div class="mock-l" style="width:60%"></div>
        <div class="mock-row"><div class="mock-tile" style="background:#4fd8f0"></div><div class="mock-tile" style="background:#ffb36b"></div></div>
      </div>
    </div>`;
  if (type === "phone") return `
    <div class="card-art" aria-hidden="true"><div class="phone"><div class="phone-screen">
      <div class="mock-h" style="width:60%;height:16px;background:#5b3fd6"></div>
      <div class="mock-l" style="width:85%"></div><div class="mock-l" style="width:70%"></div>
      <div class="mock-tile" style="background:#d9d3ff;height:70px"></div>
      <div class="mock-tile" style="background:#ffe1c7;height:46px"></div>
    </div></div></div>`;
  if (type === "code") return `
<div class="card-art code" aria-hidden="true"><span class="c"># find_agencies.py</span>
<span class="k">for</span> town <span class="k">in</span> towns:
    agencies = <span class="f">search</span>(<span class="s">"real estate"</span>, town)
    report.<span class="f">add</span>(agencies)

report.<span class="f">save</span>(<span class="s">"prospects.pdf"</span>)  <span class="c"># ✓ done</span></div>`;
  return `<div class="card-art cta-art" aria-hidden="true"><b>Your<br>idea<br>here</b><span>Web · Mobile · Scripts</span></div>`;
}
function card(p) {
  const tag = p.url ? "a" : "div";
  const ext = p.url && p.url.startsWith("http") ? ` target="_blank" rel="noopener"` : "";
  const href = p.url ? ` href="${p.url}"${ext}` : "";
  const search = [p.title, p.kind, p.desc, ...p.stack].join(" ").toLowerCase();
  return `
  <${tag} class="card reveal"${href} data-search="${search.replace(/"/g, "")}">
    <div class="card-media" style="background:${p.bg}">
      ${p.status ? `<span class="badge">${p.status}</span>` : ""}
      ${art(p.art)}
      <span class="kind">${p.kind}</span>
      <span class="card-title-in">${p.title}</span>
      ${p.url ? `<span class="arrow">${ARROW}</span>` : ""}
    </div>
    <div class="card-foot">
      <div><h3>${p.title}</h3><p>${p.desc}</p></div>
      <div class="card-stack">${p.stack.map((s) => `<span>${s}</span>`).join("")}</div>
    </div>
  </${tag}>`;
}
$("#projects").innerHTML = (window.PROJECTS || []).map(card).join("");

/* ===== Search ===== */
const search = $("#search");
function filter() {
  const q = search.value.trim().toLowerCase();
  let shown = 0;
  $$("#projects .card").forEach((c) => {
    const hit = !q || c.dataset.search.includes(q);
    c.hidden = !hit;
    if (hit) { shown++; c.classList.add("in"); }
  });
  $("#emptyMsg").hidden = shown > 0;
}
search.addEventListener("input", () => {
  filter();
  if (search.value.trim() && location.hash !== "#work") location.hash = "#work";
});
search.addEventListener("keydown", (e) => {
  if (e.key === "Enter") { e.preventDefault(); location.hash = "#work"; }
  if (e.key === "Escape") { search.value = ""; filter(); search.blur(); }
});
$("#clearSearch").addEventListener("click", () => { search.value = ""; filter(); search.focus(); });
document.addEventListener("keydown", (e) => {
  const typing = /input|textarea/i.test(document.activeElement.tagName);
  if (e.key === "/" && !typing) { e.preventDefault(); search.focus(); }
  if (e.key === "Escape") closeMenu();
});

/* ===== Reveal on scroll ===== */
const io = new IntersectionObserver((entries) => {
  entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } });
}, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
$$(".reveal").forEach((el) => io.observe(el));

/* ===== Tabs: one page per tab, like GitHub ===== */
const panels = $$(".panel");
const tabs = $$(".tab");
const order = panels.map((p) => p.id);
let currentTab = null;
function showTab(id, instant) {
  if (!order.includes(id)) id = "overview";
  if (id === currentTab) return;
  const prev = order.indexOf(currentTab);
  const next = order.indexOf(id);
  panels.forEach((p) => {
    const on = p.id === id;
    p.classList.toggle("active", on);
    p.classList.toggle("from-left", on && prev > next);
  });
  tabs.forEach((t) => {
    const on = t.dataset.tab === id;
    t.classList.toggle("active", on);
    if (on) { t.setAttribute("aria-current", "page"); t.scrollIntoView({ block: "nearest", inline: "nearest" }); }
    else t.removeAttribute("aria-current");
  });
  const title = $("#" + id).dataset.title;
  document.title = id === "overview" ? "Ayoub Bouzid — Vibe Coder" : `${title} · Ayoub Bouzid`;
  currentTab = id;
  if (!instant) scrollTo({ top: 0, behavior: "auto" });
}
function onHash() {
  const id = location.hash.slice(1);
  if (!id || id === "top") { if (!currentTab) showTab("overview", true); scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" }); return; }
  if (order.includes(id)) showTab(id);
}
addEventListener("hashchange", onHash);
showTab(order.includes(location.hash.slice(1)) ? location.hash.slice(1) : "overview", true);
$("#workCount").textContent = (window.PROJECTS || []).length;

/* ===== Back-to-top button ===== */
const toTop = $(".to-top");
toTop.addEventListener("click", (e) => { e.preventDefault(); scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" }); });
addEventListener("scroll", () => toTop.classList.toggle("show", scrollY > innerHeight * 0.8), { passive: true });

/* ===== Terminal tilts gently toward the mouse ===== */
const termEl = $(".terminal");
const showcase = $(".showcase");
if (!reduceMotion && matchMedia("(hover: hover)").matches) {
  showcase.addEventListener("mousemove", (e) => {
    const r = showcase.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    termEl.style.setProperty("--ry", (x * 10).toFixed(2) + "deg");
    termEl.style.setProperty("--rx", (-y * 8).toFixed(2) + "deg");
  });
  showcase.addEventListener("mouseleave", () => { termEl.style.setProperty("--ry", "0deg"); termEl.style.setProperty("--rx", "0deg"); });
}

/* ===== Typing terminal in the hero ===== */
const SCRIPT = [
  ["p", "$ "], ["", "claude \"build me a portfolio that feels like an award site\"\n"],
  ["dim", "  › planning layout, type scale, dark mode…\n"],
  ["dim", "  › writing index.html, styles.css, main.js\n"],
  ["ok", "  ✓ "], ["", "prototype ready in "], ["hl", "12 min\n"],
  ["p", "$ "], ["", "test --phone --desktop\n"],
  ["ok", "  ✓ "], ["", "looks right on every screen\n"],
  ["p", "$ "], ["", "git push && vercel deploy --prod\n"],
  ["ok", "  ✓ "], ["", "live → "], ["hl", "your idea, online\n"]
];
const term = $("#termText");
function renderAll() {
  term.innerHTML = SCRIPT.map(([c, t]) => `<span class="${c}">${t}</span>`).join("");
}
async function typeIt() {
  if (reduceMotion) return renderAll();
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  for (;;) {
    term.innerHTML = "";
    for (const [cls, text] of SCRIPT) {
      const span = document.createElement("span");
      term.appendChild(span);
      const output = cls === "dim" || cls === "ok" || cls === "hl";
      const body = text.replace(/\n$/, "");
      if (output) {
        // Program output glides in as a whole, with a soft blur-to-sharp wave.
        span.className = cls + " line-in";
        span.textContent = body;
        await sleep(120);
      } else {
        // What "I" type appears key by key, with a human rhythm.
        span.className = cls;
        for (const ch of body) {
          span.textContent += ch;
          await sleep(26 + Math.random() * 46 + (ch === " " ? 30 : 0));
        }
      }
      if (text.endsWith("\n")) { term.appendChild(document.createTextNode("\n")); await sleep(output ? 260 : 420); }
    }
    await sleep(4200);
  }
}
typeIt();
