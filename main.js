/* ===== Settings you can change ===== */
const CONFIG = {
  // WhatsApp number in international format, digits only (no +, no spaces).
  whatsapp: "393509413045",
  whatsappMessage: "Hi Ayoub! I saw your portfolio and I have a project idea:",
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

/* ===== Search: whole site, with a results dropdown ===== */
const search = $("#search");
const results = $("#searchResults");
const norm = (t) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ").trim();
const tabName = (id) => { const t = $(`.tab[data-tab="${id}"] .tab-in`); return t ? t.textContent.replace(/\d+\s*$/, "").trim() : id; };
// Extra words people may type that do not appear on the page.
const EXTRA = {
  contact: "whatsapp phone call message email reach hire talk",
  start: "form brief quote price budget cost hire order request begin",
  process: "steps how workflow timeline domain deploy maintenance support",
  about: "who bio story student university education languages skills cv resume",
  services: "offer what do website app mobile script automation",
  work: "projects portfolio examples",
};
let INDEX = [], picks = [], sel = -1;
function buildIndex() {
  INDEX = [];
  $$(".panel").forEach((panel) => {
    const tab = panel.id, section = tabName(tab);
    const lede = panel.querySelector(".lede, .hero-sub");
    INDEX.push({ title: section, where: "Page", text: norm(section + " " + (lede ? lede.textContent : "") + " " + (EXTRA[tab] || "")), tab, el: null });
    $$("h3, .stat", panel).forEach((h) => {
      if (h.closest(".brief-done")) return;
      const box = h.matches(".stat") ? h : (h.closest(".card, .flow-step, .about-block, .service, .timeline li, .brief-page") || h.parentElement);
      const title = (h.matches(".stat") ? h.querySelector("span").textContent : h.textContent).replace(/\s+/g, " ").trim();
      const desc = h.matches(".stat") ? h.querySelector("b").textContent : ((box.querySelector("p") || {}).textContent || "");
      INDEX.push({ title: title.slice(0, 70), where: section, desc: desc.replace(/\s+/g, " ").trim().slice(0, 90), text: norm(box.textContent + " " + section), tab, el: box });
    });
  });
}
function rank(q) {
  const words = norm(q).split(" ").filter(Boolean);
  return INDEX.map((e) => {
    if (!words.every((w) => e.text.includes(w))) return null;
    const t = norm(e.title);
    let score = words.reduce((s, w) => s + (t.includes(w) ? 3 : 1) + (t.startsWith(w) ? 2 : 0), 0);
    if (e.where === "Page") score += 1;
    return { e, score };
  }).filter(Boolean).sort((x, y) => y.score - x.score).slice(0, 7).map((x) => x.e);
}
const esc = (t) => t.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
function render() {
  const q = search.value.trim();
  if (!q) return closeResults();
  if (!INDEX.length) buildIndex();
  picks = rank(q); sel = picks.length ? 0 : -1;
  results.innerHTML = picks.length
    ? picks.map((p, i) => `<button type="button" role="option" class="sr-item${i === sel ? " on" : ""}" data-i="${i}"><span class="sr-where">${esc(p.where)}</span><b>${esc(p.title)}</b>${p.desc ? `<small>${esc(p.desc)}</small>` : ""}</button>`).join("")
    : `<p class="sr-empty">Nothing found for “${esc(q)}”. Try “website”, “Python” or “WhatsApp”.</p>`;
  results.hidden = false;
  search.setAttribute("aria-expanded", "true");
}
function closeResults() { results.hidden = true; search.setAttribute("aria-expanded", "false"); sel = -1; }
function highlight() { $$(".sr-item", results).forEach((b, i) => b.classList.toggle("on", i === sel)); }
function goTo(p) {
  closeResults();
  search.value = "";
  search.blur();
  if (location.hash !== "#" + p.tab) location.hash = "#" + p.tab;
  if (!p.el) return;
  setTimeout(() => {
    p.el.classList.add("in");
    p.el.scrollIntoView({ block: "center", behavior: reduceMotion ? "auto" : "smooth" });
    p.el.classList.remove("flash"); void p.el.offsetWidth; p.el.classList.add("flash");
  }, 380);
}
search.addEventListener("input", render);
search.addEventListener("focus", () => { if (search.value.trim()) render(); });
search.addEventListener("keydown", (e) => {
  if (e.key === "ArrowDown" && picks.length) { e.preventDefault(); sel = (sel + 1) % picks.length; highlight(); }
  else if (e.key === "ArrowUp" && picks.length) { e.preventDefault(); sel = (sel - 1 + picks.length) % picks.length; highlight(); }
  else if (e.key === "Enter") { e.preventDefault(); if (picks[sel]) goTo(picks[sel]); }
  else if (e.key === "Escape") { search.value = ""; closeResults(); search.blur(); }
});
results.addEventListener("mousedown", (e) => e.preventDefault()); // keep focus while clicking
results.addEventListener("click", (e) => { const b = e.target.closest(".sr-item"); if (b) goTo(picks[+b.dataset.i]); });
document.addEventListener("click", (e) => { if (!e.target.closest(".search-wrap")) closeResults(); });
document.addEventListener("keydown", (e) => {
  const typing = /input|textarea/i.test(document.activeElement.tagName);
  if (e.key === "/" && !typing) { e.preventDefault(); search.focus(); }
  if (e.key === "Escape") closeMenu();
});

/* ===== Reveal on scroll ===== */
// Blocks that come into view together rise one after another (a short stagger).
const io = new IntersectionObserver((entries) => {
  let k = 0;
  entries.forEach((en) => {
    if (!en.isIntersecting) return;
    const el = en.target;
    const d = Math.min(k++, 6) * 0.09;
    el.style.setProperty("--d", d + "s");
    el.classList.add("in");
    io.unobserve(el);
    // Drop the delay afterwards, so hover effects stay instant.
    setTimeout(() => el.style.removeProperty("--d"), (d + 1) * 1000);
  });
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
  panels.forEach((p) => {
    const on = p.id === id;
    p.classList.toggle("active", on);
    // Replay the rise each time a page is opened.
    if (on && !instant && !reduceMotion) $$(".reveal", p).forEach((el) => { el.classList.remove("in"); io.observe(el); });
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


/* ===== Start a project: 4-step brief sent to WhatsApp ===== */
(function brief() {
  const form = $("#brief");
  const pages = $$(".brief-page", form);
  const stepsUi = $$(".brief-steps li", form);
  const next = $("#briefNext"), back = $("#briefBack"), err = $("#briefError");
  const STEPS = 4, SAVE = "brief-draft";
  let page = 0, message = "", started = false;

  // Chip buttons behave like radio buttons or checkboxes.
  $$(".chips", form).forEach((group) => {
    const multi = group.dataset.type === "checkbox";
    $$("button", group).forEach((b) => {
      b.setAttribute("aria-pressed", "false");
      b.addEventListener("click", () => {
        if (!multi) $$("button", group).forEach((x) => x.setAttribute("aria-pressed", "false"));
        b.setAttribute("aria-pressed", String(multi ? b.getAttribute("aria-pressed") !== "true" : true));
        group.classList.remove("bad");
        save();
      });
    });
  });

  const chipVal = (g) => $$('button[aria-pressed="true"]', g).map((b) => b.textContent.trim());
  function data() {
    const d = {};
    $$("input, textarea", form).forEach((i) => { d[i.name] = i.value.trim(); });
    $$(".chips", form).forEach((g) => { d[g.dataset.name] = chipVal(g); });
    return d;
  }
  function save() { try { localStorage.setItem(SAVE, JSON.stringify(data())); } catch (e) {} }
  function restore() {
    let d; try { d = JSON.parse(localStorage.getItem(SAVE) || "null"); } catch (e) {}
    if (!d) return;
    $$("input, textarea", form).forEach((i) => { if (d[i.name]) i.value = d[i.name]; });
    $$(".chips", form).forEach((g) => (d[g.dataset.name] || []).forEach((v) => {
      const b = $$("button", g).find((x) => x.textContent.trim() === v);
      if (b) b.setAttribute("aria-pressed", "true");
    }));
  }
  form.addEventListener("input", (e) => { e.target.classList.remove("bad"); save(); });

  function validate(i) {
    const p = pages[i];
    let firstBad = null;
    $$("[required]", p).forEach((el) => {
      const ok = el.type === "email" ? /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(el.value.trim()) : el.value.trim().length > 0;
      el.classList.toggle("bad", !ok);
      if (!ok && !firstBad) firstBad = el;
    });
    $$('.chips[data-required="1"]', p).forEach((g) => {
      const ok = chipVal(g).length > 0;
      g.classList.toggle("bad", !ok);
      if (!ok && !firstBad) firstBad = g;
    });
    err.hidden = !firstBad;
    if (firstBad) {
      err.textContent = firstBad.type === "email" && firstBad.value ? "Please check your email address." : "Please fill in the fields marked with *.";
      firstBad.focus ? firstBad.focus() : null;
    }
    return !firstBad;
  }

  function go(i) {
    page = i;
    pages.forEach((p, k) => p.classList.toggle("active", k === i));
    stepsUi.forEach((s, k) => s.classList.toggle("on", k <= Math.min(i, STEPS - 1)));
    $("#briefBar").style.width = (Math.min(i + 1, STEPS) / STEPS) * 100 + "%";
    back.hidden = i === 0 || i >= STEPS;
    $("#briefNav").hidden = i >= STEPS;
    $("#briefCount").textContent = `${i + 1} / ${STEPS}`;
    next.textContent = i === STEPS - 1 ? "Send on WhatsApp" : "Next →";
    next.classList.toggle("btn-wa", i === STEPS - 1);
    err.hidden = true;
    if (started) form.scrollIntoView({ block: "nearest", behavior: reduceMotion ? "auto" : "smooth" });
  }

  function buildMessage(d) {
    const line = (label, v) => {
      const val = Array.isArray(v) ? v.join(", ") : v;
      return val ? `*${label}:* ${val}\n` : "";
    };
    return "🚀 *New project request*\n\n" +
      line("Name", d.name) + line("Email", d.email) + line("Phone", d.phone) + line("Business", d.business) + "\n" +
      line("Needs", d.type) + line("Idea", d.idea) + line("Visitors should", d.goals) + line("Current site", d.site) + line("Domain", d.domain) + "\n" +
      line("Style", d.style) + line("References", d.refs) + line("Assets", d.assets) + line("Languages", d.langs) + "\n" +
      line("Timing", d.when) + line("Budget", d.budget) + line("Notes", d.notes) +
      "\n_Sent from ayoub-bouzid.vercel.app_";
  }

  next.addEventListener("click", () => {
    if (!validate(page)) return;
    if (page < STEPS - 1) return go(page + 1);
    // Last step: open WhatsApp with the whole brief ready to send.
    message = buildMessage(data());
    const url = "https://wa.me/" + CONFIG.whatsapp + "?text=" + encodeURIComponent(message);
    $("#briefReopen").href = url;
    const w = window.open(url, "_blank");
    if (w) w.opener = null; else location.href = url;
    go(STEPS);
  });
  back.addEventListener("click", () => go(Math.max(0, page - 1)));
  $("#briefCopy").addEventListener("click", async (e) => {
    try { await navigator.clipboard.writeText(message.replace(/\*/g, "")); e.target.textContent = "Copied ✓"; }
    catch (x) { e.target.textContent = "Copy failed"; }
  });
  $("#briefNew").addEventListener("click", () => {
    form.reset();
    $$(".chips button", form).forEach((b) => b.setAttribute("aria-pressed", "false"));
    localStorage.removeItem(SAVE);
    $("#briefCopy").textContent = "Copy my answers";
    go(0);
  });
  form.addEventListener("submit", (e) => e.preventDefault());

  restore();
  go(0);
  started = true;
})();
