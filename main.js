/* =========================================================
   Ayoub Bouzid — video editor portfolio
   Texts, photo and clips come from content/site.json and
   content/clips.json, which you edit in the admin page (/admin).
   ========================================================= */

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const canHover = matchMedia("(hover: hover)").matches;

// Default settings, replaced by content/site.json when it loads.
const SITE = {
  whatsapp: "393509413045",
  whatsappMessage: "Hi Ayoub! I saw your portfolio and I'd like a video edited:",
  instagram: "ayoub.json",
  tiktok: "ayoub.json",
};

// Escape text before putting it into HTML.
const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
// Only allow files from this site (media/, img/) or https links.
function safeUrl(u) {
  u = String(u || "").trim();
  if (/^\/?(media|img)\/[^"'<>\\]+$/i.test(u)) return u.startsWith("/") ? u : "/" + u;
  if (/^https:\/\/[^"'<>\\\s]+$/i.test(u)) return u;
  return "";
}
const handle = (h) => String(h || "").replace(/^@/, "").replace(/[^\w.\-]/g, "");
const digits = (n) => String(n || "").replace(/\D/g, "");

/* ===== Theme (dark / light) ===== */
const root = document.documentElement;
$("#themeBtn").addEventListener("click", () => {
  const t = root.dataset.theme === "dark" ? "light" : "dark";
  root.dataset.theme = t;
  localStorage.setItem("theme", t);
});
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", (e) => {
  if (!localStorage.getItem("theme")) root.dataset.theme = e.matches ? "dark" : "light";
});

/* ===== Small details ===== */
$("#year").textContent = new Date().getFullYear();
$("#today").textContent = new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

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
  LANGS.map(([c, n]) => `<li role="none"><a role="menuitem" href="${translateUrl(c)}" rel="noopener noreferrer">${n}<span>${c.toUpperCase()}</span></a></li>`).join("");
function closeMenu() { tMenu.hidden = true; tBtn.setAttribute("aria-expanded", "false"); }
tBtn.addEventListener("click", (e) => {
  e.stopPropagation();
  const open = tMenu.hidden;
  tMenu.hidden = !open;
  tBtn.setAttribute("aria-expanded", String(open));
});
document.addEventListener("click", (e) => { if (!tMenu.contains(e.target)) closeMenu(); });

/* ===== Contact links ===== */
function applyContacts() {
  const wa = digits(SITE.whatsapp);
  $("#waBtn").href = "https://wa.me/" + wa + "?text=" + encodeURIComponent(SITE.whatsappMessage);
  $("#waNumber").textContent = "+" + wa.replace(/^(\d{2})(\d{3})(\d{3})(\d+)$/, "$1 $2 $3 $4");
  $("#igBtn").href = "https://www.instagram.com/" + handle(SITE.instagram) + "/";
  $("#ttBtn").href = "https://www.tiktok.com/@" + handle(SITE.tiktok);
}
applyContacts();

/* ===== Load texts & photo from content/site.json ===== */
async function loadJSON(path) {
  try {
    const r = await fetch(path, { cache: "no-cache" });
    return r.ok ? await r.json() : null;
  } catch (e) { return null; }
}
loadJSON("/content/site.json").then((s) => {
  if (!s) return;
  Object.assign(SITE, s);
  $$("[data-cms]").forEach((el) => {
    const v = s[el.dataset.cms];
    if (typeof v === "string" && v.trim()) el.textContent = el.dataset.cms === "instagram" || el.dataset.cms === "tiktok" ? handle(v) : v;
  });
  $$("[data-cms-img]").forEach((el) => {
    const key = el.dataset.cmsImg;
    const v = safeUrl(s[key] || (key === "avatar" ? s.photo : ""));
    if (v) el.src = v;
  });
  $$("[data-cms-paras]").forEach((el) => {
    const v = s[el.dataset.cmsParas];
    if (typeof v === "string" && v.trim()) {
      el.innerHTML = v.split(/\n\s*\n/).map((p) => `<p>${esc(p.trim())}</p>`).join("");
    }
  });
  applyContacts();
});

/* ===== Clips ===== */
const PLAY = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor" stroke="none"/></svg>`;
let CLIPS = [];
let filter = "All";

function clipCard(c, i) {
  const ratio = /16:9/.test(c.format) ? "wide" : /1:1/.test(c.format) ? "square" : "tall";
  const poster = safeUrl(c.poster);
  return `
  <button type="button" class="clip clip-${ratio} reveal" data-i="${i}" aria-label="Play ${esc(c.title)}">
    <span class="clip-media">
      <video muted loop playsinline preload="metadata" ${poster ? `poster="${esc(poster)}"` : ""} src="${esc(safeUrl(c.video))}#t=0.1"></video>
      <span class="clip-shade"></span>
      <span class="clip-cat">${esc(c.category || "Edit")}</span>
      <span class="clip-play">${PLAY}</span>
    </span>
    <span class="clip-foot"><b>${esc(c.title)}</b>${c.description ? `<small>${esc(c.description)}</small>` : ""}</span>
  </button>`;
}
function placeholderCards() {
  const soon = ["Short-form", "Real estate", "Motion graphics"].map((t, k) => `
    <div class="clip clip-tall clip-soon reveal" style="--h:${k * 70}">
      <span class="clip-media"><span class="soon-in"><b>${t}</b><span>New edit coming soon</span></span></span>
    </div>`).join("");
  return soon + `
    <a class="clip clip-tall clip-cta reveal" href="#start">
      <span class="clip-media"><span class="soon-in"><b>Your<br>video<br>next</b><span>Start with us →</span></span></span>
    </a>`;
}
function renderFilters() {
  const cats = ["All", ...new Set(CLIPS.map((c) => c.category).filter(Boolean))];
  $("#filters").innerHTML = cats.length > 2
    ? cats.map((c) => `<button type="button" role="tab" aria-selected="${c === filter}">${esc(c)}</button>`).join("")
    : "";
}
function renderClips() {
  const list = CLIPS.map((c, i) => [c, i]).filter(([c]) => filter === "All" || c.category === filter);
  $("#clips").innerHTML = list.length ? list.map(([c, i]) => clipCard(c, i)).join("") : placeholderCards();
  $$("#clips .reveal").forEach((el) => io.observe(el));
  wirePreviews();
}
$("#filters").addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  filter = b.textContent;
  renderFilters();
  renderClips();
});

// Previews play silently: on hover with a mouse, or while on screen on phones.
let previewIO;
function wirePreviews() {
  if (previewIO) previewIO.disconnect();
  const vids = $$("#clips video");
  if (reduceMotion) return;
  if (canHover) {
    vids.forEach((v) => {
      const card = v.closest(".clip");
      card.addEventListener("mouseenter", () => v.play().catch(() => {}));
      card.addEventListener("mouseleave", () => { v.pause(); });
    });
  } else {
    previewIO = new IntersectionObserver((entries) => entries.forEach((en) => {
      if (en.isIntersecting) en.target.play().catch(() => {}); else en.target.pause();
    }), { threshold: 0.7 });
    vids.forEach((v) => previewIO.observe(v));
  }
}

// Showreel inside the editor window: the clip marked "featured" in the admin.
function showReel() {
  const reel = CLIPS.find((c) => c.featured) || null;
  if (!reel) return;
  const v = document.createElement("video");
  v.className = "ed-video";
  Object.assign(v, { muted: true, loop: true, playsInline: true, autoplay: !reduceMotion, preload: "auto" });
  v.setAttribute("muted", "");
  v.src = safeUrl(reel.video);
  if (safeUrl(reel.poster)) v.poster = safeUrl(reel.poster);
  $("#reelBox").prepend(v);
  $("#reelBox").classList.add("has-video");
  $("#reelBox").addEventListener("click", () => openPlayer(reel));
}

loadJSON("/content/clips.json").then((d) => {
  CLIPS = ((d && d.clips) || []).filter((c) => c && !c.hidden && safeUrl(c.video));
  renderFilters();
  renderClips();
  showReel();
});

/* ===== Clip player ===== */
const player = $("#player"), pv = $("#playerVideo");
let lastFocus = null;
function openPlayer(c) {
  lastFocus = document.activeElement;
  pv.src = safeUrl(c.video);
  pv.poster = safeUrl(c.poster) || "";
  $("#playerTitle").textContent = c.title || "";
  player.classList.toggle("wide", /16:9/.test(c.format || ""));
  player.hidden = false;
  document.body.style.overflow = "hidden";
  pv.play().catch(() => {});
  $("#playerClose").focus();
}
function closePlayer() {
  pv.pause();
  pv.removeAttribute("src");
  pv.load();
  player.hidden = true;
  document.body.style.overflow = "";
  if (lastFocus) lastFocus.focus();
}
$("#clips").addEventListener("click", (e) => {
  const b = e.target.closest("button.clip");
  if (b) openPlayer(CLIPS[+b.dataset.i]);
});
$("#playerClose").addEventListener("click", closePlayer);
player.addEventListener("click", (e) => { if (e.target === player) closePlayer(); });
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") { if (!player.hidden) closePlayer(); closeMenu(); }
});
// Make saving the clips a little harder (no right-click menu on videos).
document.addEventListener("contextmenu", (e) => { if (e.target.closest("video, .clip, .ed-preview")) e.preventDefault(); });

/* ===== Tools strip: repeat the logos so it loops without a gap ===== */
(function tools() {
  const track = $("#toolsTrack");
  const items = track.innerHTML;
  track.innerHTML = items.repeat(4);
  $$(".tool", track).forEach((t, k) => { if (k >= 4) t.setAttribute("aria-hidden", "true"); });
})();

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

/* ===== Tabs: one page per tab ===== */
const panels = $$(".panel");
const tabs = $$(".tab");
const order = panels.map((p) => p.id);
let currentTab = null;
function showTab(id, instant) {
  if (!order.includes(id)) id = "home";
  if (id === currentTab) return false;
  panels.forEach((p) => {
    const on = p.id === id;
    p.classList.toggle("active", on);
    // Replay the rise each time a page is opened.
    if (on && !instant && !reduceMotion) $$(".reveal", p).forEach((el) => { el.classList.remove("in"); io.observe(el); });
  });
  tabs.forEach((t) => {
    const on = t.dataset.tab === id;
    t.classList.toggle("active", on);
    if (on) t.setAttribute("aria-current", "page"); else t.removeAttribute("aria-current");
  });
  const title = $("#" + id).dataset.title;
  document.title = id === "home" ? "Ayoub Bouzid — Video Editor" : `${title} · Ayoub Bouzid`;
  currentTab = id;
  if (!instant) scrollTo({ top: 0, behavior: "auto" });
  return true;
}
// A link can point to a tab (#start) or to a part inside a tab (#contact, #work…).
function onHash() {
  const id = decodeURIComponent(location.hash.slice(1));
  if (!id || id === "top") { if (!currentTab) showTab("home", true); scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" }); return; }
  if (order.includes(id)) { if (!showTab(id)) scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" }); return; }
  const el = document.getElementById(id);
  const panel = el && el.closest(".panel");
  if (!panel) return showTab("home");
  const switched = showTab(panel.id, !currentTab);
  setTimeout(() => {
    $$(".reveal", el).concat(el.classList.contains("reveal") ? [el] : []).forEach((r) => r.classList.add("in"));
    const y = el.getBoundingClientRect().top + scrollY - 70;
    scrollTo({ top: y, behavior: reduceMotion || switched ? "auto" : "smooth" });
  }, switched ? 60 : 0);
}
addEventListener("hashchange", onHash);
// Clicking a link to the hash you're already on still scrolls there.
document.addEventListener("click", (e) => {
  const a = e.target.closest('a[href^="#"]');
  if (a && a.getAttribute("href") === location.hash && a.getAttribute("href") !== "#") { e.preventDefault(); onHash(); }
});
showTab("home", true);
if (location.hash) onHash();

/* ===== Back-to-top button ===== */
const toTop = $(".to-top");
toTop.addEventListener("click", (e) => { e.preventDefault(); scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" }); });
addEventListener("scroll", () => toTop.classList.toggle("show", scrollY > innerHeight * 0.8), { passive: true });

/* ===== Hire me button: follows the mouse a little (magnetic) ===== */
const hire = $("#hireBtn");
if (!reduceMotion && canHover) {
  hire.addEventListener("mousemove", (e) => {
    const r = hire.getBoundingClientRect();
    const x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2;
    hire.style.setProperty("--mx", (x * 0.25).toFixed(1) + "px");
    hire.style.setProperty("--my", (y * 0.35).toFixed(1) + "px");
  });
  hire.addEventListener("mouseleave", () => { hire.style.setProperty("--mx", "0px"); hire.style.setProperty("--my", "0px"); });
}

/* ===== Editor window tilts gently toward the mouse ===== */
const termEl = $(".terminal");
const showcase = $(".showcase");
if (!reduceMotion && canHover) {
  showcase.addEventListener("mousemove", (e) => {
    const r = showcase.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    termEl.style.setProperty("--ry", (x * 10).toFixed(2) + "deg");
    termEl.style.setProperty("--rx", (-y * 8).toFixed(2) + "deg");
  });
  showcase.addEventListener("mouseleave", () => { termEl.style.setProperty("--ry", "0deg"); termEl.style.setProperty("--rx", "0deg"); });
}

/* ===== Running timecode in the editor (matches the playhead, 12 s loop, 25 fps) ===== */
(function timecode() {
  const tc = $("#timecode");
  if (reduceMotion) return;
  const LOOP = 12, t0 = performance.now();
  const two = (n) => String(n).padStart(2, "0");
  function tick(now) {
    const s = ((now - t0) / 1000) % LOOP;
    tc.textContent = `00:00:${two(Math.floor(s))}:${two(Math.floor((s % 1) * 25))}`;
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
})();

/* ===== Start with us: 4-step brief sent to WhatsApp ===== */
(function brief() {
  const form = $("#brief");
  const pages = $$(".brief-page", form);
  const stepsUi = $$(".brief-steps li", form);
  const next = $("#briefNext"), back = $("#briefBack"), err = $("#briefError");
  const STEPS = 4, SAVE = "brief-video";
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
    $$("input, textarea", form).forEach((i) => { if (typeof d[i.name] === "string") i.value = d[i.name].slice(0, 1500); });
    $$(".chips", form).forEach((g) => (d[g.dataset.name] || []).forEach((v) => {
      const b = $$("button", g).find((x) => x.textContent.trim() === v);
      if (b) b.setAttribute("aria-pressed", "true");
    }));
  }
  form.addEventListener("input", (e) => { e.target.classList.remove("bad"); save(); });

  function validate(i) {
    const p = pages[i];
    let firstBad = null, msg = "Please fill in the fields marked with *.";
    $$("input, textarea", p).forEach((el) => {
      const v = el.value.trim();
      let ok = !el.required || v.length > 0;
      if (ok && el.type === "email" && v) { ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v); if (!ok) msg = "Please check your email address."; }
      if (ok && el.type === "tel" && v) { ok = digits(v).length >= 7; if (!ok) msg = "Please check your WhatsApp number."; }
      el.classList.toggle("bad", !ok);
      if (!ok && !firstBad) firstBad = el;
    });
    $$('.chips[data-required="1"]', p).forEach((g) => {
      const ok = chipVal(g).length > 0;
      g.classList.toggle("bad", !ok);
      if (!ok && !firstBad) firstBad = g;
    });
    err.hidden = !firstBad;
    if (firstBad) { err.textContent = msg; if (firstBad.focus) firstBad.focus(); }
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
    return "🎬 *New video request*\n\n" +
      line("Name", d.name) + line("WhatsApp", d.phone) + line("Email", d.email) + line("Brand", d.brand) + "\n" +
      line("Editing", d.type) + line("Videos", d.count) + line("Format", d.format) + line("Length", d.length) +
      line("Footage", d.footage) + line("Footage link", d.link) + line("Idea", d.idea) + "\n" +
      line("Vibe", d.vibe) + line("Add", d.extras) + line("Captions", d.langs) + line("References", d.refs) + "\n" +
      line("Deadline", d.when) + line("Budget", d.budget) + line("Notes", d.notes) +
      "\n_Agreed: 50% before start, 50% on delivery, 2 free rounds of changes._";
  }

  next.addEventListener("click", () => {
    if (!validate(page)) return;
    if (page < STEPS - 1) return go(page + 1);
    // Last step: open WhatsApp with the whole brief ready to send.
    message = buildMessage(data());
    const url = "https://wa.me/" + digits(SITE.whatsapp) + "?text=" + encodeURIComponent(message);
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
