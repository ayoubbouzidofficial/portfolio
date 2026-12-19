/* =========================================================
   Ayoub Bouzid — video editor portfolio
   Texts, photos and videos come from content/site.json and
   content/clips.json, which you edit in the admin page (/admin).
   This file runs on both pages (home and order).
   ========================================================= */

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const canHover = matchMedia("(hover: hover)").matches;

// Default settings, replaced by content/site.json when it loads.
const SITE = {
  whatsapp: "393509413045",
  whatsappMessage: "Hi Ayoub! I saw your portfolio and I have a question:",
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

$$("#year").forEach((el) => { el.textContent = new Date().getFullYear(); });

/* ===== Contact links (WhatsApp, Instagram, TikTok) ===== */
function applyContacts() {
  const wa = digits(SITE.whatsapp);
  const links = {
    whatsapp: "https://wa.me/" + wa + "?text=" + encodeURIComponent(SITE.whatsappMessage),
    instagram: "https://www.instagram.com/" + handle(SITE.instagram) + "/",
    tiktok: "https://www.tiktok.com/@" + handle(SITE.tiktok),
  };
  $$("[data-link]").forEach((a) => { if (links[a.dataset.link]) a.href = links[a.dataset.link]; });
  $$("[data-cms-phone]").forEach((el) => { el.textContent = "+" + wa.replace(/^(\d{2})(\d{3})(\d{3})(\d+)$/, "$1 $2 $3 $4"); });
}
applyContacts();

/* ===== Load texts & photos from content/site.json ===== */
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
    const key = el.dataset.cms, v = s[key];
    if (typeof v === "string" && v.trim()) el.textContent = key === "instagram" || key === "tiktok" ? handle(v) : v;
  });
  $$("[data-cms-img]").forEach((el) => {
    const v = safeUrl(s[el.dataset.cmsImg]);
    if (v) el.src = v;
  });
  applyContacts();
});

/* ===== Reveal on scroll: blocks rise one after another ===== */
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

/* ===== Hire me button: follows the mouse a little (magnetic) ===== */
const hire = $("#hireBtn");
if (hire && !reduceMotion && canHover) {
  hire.addEventListener("mousemove", (e) => {
    const r = hire.getBoundingClientRect();
    const x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2;
    hire.style.setProperty("--mx", (x * 0.25).toFixed(1) + "px");
    hire.style.setProperty("--my", (y * 0.35).toFixed(1) + "px");
  });
  hire.addEventListener("mouseleave", () => { hire.style.setProperty("--mx", "0px"); hire.style.setProperty("--my", "0px"); });
}

/* ===== Tools strip: logos turning sideways, that you can grab ===== */
// It turns on its own. Put a finger (or hold the mouse) on it to grab it:
// drag to spin it faster, backwards, or hold still to stop it. Let go and it
// glides, then eases back to its normal turning speed.
const track = $("#toolsTrack");
if (track) {
  const COPIES = 4;
  track.innerHTML = track.innerHTML.repeat(COPIES);
  $$(".tool", track).forEach((t, k) => { if (k >= 6) t.setAttribute("aria-hidden", "true"); });
  $$("img", track).forEach((i) => { i.draggable = false; });

  const strip = track.parentElement;
  const LOOP_SECONDS = 30;                 // time for one full set of logos to pass
  let setWidth = 1, auto = 0;              // width of one set of logos, normal speed (px/s)
  let x = 0, v = 0;                        // position and current speed (px/s)
  let dragging = false, lastX = 0, lastT = 0, moved = 0, pid = null;

  function measure() {
    setWidth = track.scrollWidth / COPIES || 1;
    auto = reduceMotion ? 0 : -setWidth / LOOP_SECONDS;
    if (!dragging && v === 0) v = auto;
  }
  // Keep the position inside one set, so it loops forever without a gap.
  const wrap = () => { x = ((x % setWidth) - setWidth) % setWidth; };

  let prev = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - prev) / 1000);
    prev = now;
    if (!dragging) {
      // Glide after a flick, easing back to the normal speed.
      v += (auto - v) * (1 - Math.exp(-dt * 1.6));
      x += v * dt;
    }
    wrap();
    track.style.transform = `translate3d(${x.toFixed(2)}px, 0, 0)`;
    requestAnimationFrame(frame);
  }

  strip.addEventListener("pointerdown", (e) => {
    if (e.button > 0) return;
    dragging = true;
    pid = e.pointerId;
    lastX = e.clientX;
    lastT = e.timeStamp;
    moved = 0;
    v = 0;                                  // holding it still stops it
    strip.classList.add("grabbing");
  });
  addEventListener("pointermove", (e) => {
    if (!dragging || e.pointerId !== pid) return;
    const dx = e.clientX - lastX, dtm = Math.max(1, e.timeStamp - lastT);
    if (moved === 0 && Math.abs(dx) > 3) try { strip.setPointerCapture(pid); } catch (_) {}
    moved += Math.abs(dx);
    x += dx;                                // the logos follow the finger / mouse
    // Smoothed speed of the drag, used for the glide when you let go.
    v = v * 0.6 + (dx / dtm) * 1000 * 0.4;
    lastX = e.clientX;
    lastT = e.timeStamp;
  });
  function release(e) {
    if (!dragging || (e && e.pointerId !== pid)) return;
    dragging = false;
    pid = null;
    // If the finger rested before letting go, don't fling.
    if (e && e.timeStamp - lastT > 120) v = 0;
    v = Math.max(-4000, Math.min(4000, v));
    strip.classList.remove("grabbing");
  }
  addEventListener("pointerup", release);
  addEventListener("pointercancel", release);   // e.g. the phone decided to scroll the page
  strip.addEventListener("lostpointercapture", release);

  measure();
  v = auto;
  addEventListener("resize", measure);
  addEventListener("load", measure);
  if (document.fonts) document.fonts.ready.then(measure);
  requestAnimationFrame(frame);
}

// Make saving the videos a little harder (no right-click menu on them).
document.addEventListener("contextmenu", (e) => { if (e.target.closest("video, .clip")) e.preventDefault(); });

/* ===== YouTube helpers (a clip or the intro can be a YouTube link) ===== */
// Accepts youtu.be/ID, youtube.com/watch?v=ID, /shorts/ID, /embed/ID, /live/ID or a bare ID.
function ytId(v) {
  v = String(v || "").trim();
  if (/^[\w-]{11}$/.test(v)) return v;
  const m = v.match(/^https:\/\/(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([\w-]{11})/);
  return m ? m[1] : "";
}
const ytThumb = (id, big) => `https://i.ytimg.com/vi/${id}/${big ? "maxresdefault" : "hqdefault"}.jpg`;
function ytFrame(id) {
  const f = document.createElement("iframe");
  f.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1`;
  f.title = "YouTube video";
  f.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
  f.allowFullscreen = true;
  f.referrerPolicy = "strict-origin-when-cross-origin";
  return f;
}
const PLAY = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor" stroke="none"/></svg>`;

/* ===== Intro video at the top of the home page ===== */
function showIntro(intro) {
  const box = $("#intro");
  if (!box || !intro) return;
  const id = ytId(intro.youtube), file = safeUrl(intro.video);
  if (id) {
    box.innerHTML = `<button type="button" class="intro-yt" aria-label="Play my intro video">
      <img alt="" src="${ytThumb(id, true)}" /><span class="intro-play">${PLAY}</span></button>`;
    const img = $("img", box);
    // Not every video has a big thumbnail; fall back to the normal one.
    img.addEventListener("load", () => { if (img.naturalWidth < 200) img.src = ytThumb(id); });
    img.addEventListener("error", () => { img.src = ytThumb(id); }, { once: true });
    $("button", box).addEventListener("click", () => { box.innerHTML = ""; box.appendChild(ytFrame(id)); });
  } else if (file) {
    box.innerHTML = `<video controls playsinline preload="metadata" controlslist="nodownload noremoteplayback" disablepictureinpicture src="${esc(file)}#t=0.1"></video>`;
  }
}

/* ===== My Work: videos from content/clips.json ===== */
(function work() {
  const grid = $("#clips");
  if (!grid) return;
  let CLIPS = [], filter = "All", previewIO;

  function card(c, i) {
    const ratio = /16:9/.test(c.format) ? "wide" : /1:1/.test(c.format) ? "square" : "tall";
    const id = ytId(c.youtube);
    const poster = safeUrl(c.poster);
    const media = id
      ? `<img alt="" loading="lazy" src="${ytThumb(id)}" />`
      : `<video muted loop playsinline preload="metadata" ${poster ? `poster="${esc(poster)}"` : ""} src="${esc(safeUrl(c.video))}#t=0.1"></video>`;
    return `
    <button type="button" class="clip clip-${ratio} reveal" data-i="${i}" aria-label="Play ${esc(c.title)}">
      <span class="clip-media">
        ${media}
        <span class="clip-shade"></span>
        <span class="clip-cat">${esc(c.category || "Edit")}</span>
        <span class="clip-play">${PLAY}</span>
      </span>
      <span class="clip-foot"><b>${esc(c.title)}</b>${c.description ? `<small>${esc(c.description)}</small>` : ""}</span>
    </button>`;
  }
  function placeholders() {
    return ["Short-form", "Real estate", "Motion graphics"].map((t, k) => `
      <div class="clip clip-tall clip-soon reveal" style="--h:${k * 70}">
        <span class="clip-media"><span class="soon-in"><b>${t}</b><span>New edit coming soon</span></span></span>
      </div>`).join("");
  }
  function renderFilters() {
    const cats = ["All", ...new Set(CLIPS.map((c) => c.category).filter(Boolean))];
    $("#filters").innerHTML = cats.length > 2
      ? cats.map((c) => `<button type="button" role="tab" aria-selected="${c === filter}">${esc(c)}</button>`).join("")
      : "";
  }
  function render() {
    const list = CLIPS.map((c, i) => [c, i]).filter(([c]) => filter === "All" || c.category === filter);
    grid.innerHTML = list.length ? list.map(([c, i]) => card(c, i)).join("") : placeholders();
    $$(".reveal", grid).forEach((el) => io.observe(el));
    wirePreviews();
  }
  // Previews play silently: on hover with a mouse, or while on screen on phones.
  function wirePreviews() {
    if (previewIO) previewIO.disconnect();
    const vids = $$("video", grid);
    if (reduceMotion) return;
    if (canHover) {
      vids.forEach((v) => {
        const c = v.closest(".clip");
        c.addEventListener("mouseenter", () => v.play().catch(() => {}));
        c.addEventListener("mouseleave", () => v.pause());
      });
    } else {
      previewIO = new IntersectionObserver((entries) => entries.forEach((en) => {
        if (en.isIntersecting) en.target.play().catch(() => {}); else en.target.pause();
      }), { threshold: 0.7 });
      vids.forEach((v) => previewIO.observe(v));
    }
  }
  $("#filters").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    filter = b.textContent;
    renderFilters();
    render();
  });

  // Player: plays a file, or a YouTube video inside the site
  const player = $("#player"), pv = $("#playerVideo"), yt = $("#playerYT");
  let lastFocus = null;
  function open(c) {
    lastFocus = document.activeElement;
    const id = ytId(c.youtube);
    $("#playerTitle").textContent = c.title || "";
    player.classList.toggle("wide", /16:9/.test(c.format || ""));
    pv.hidden = !!id;
    yt.hidden = !id;
    if (id) {
      yt.innerHTML = "";
      yt.appendChild(ytFrame(id));
    } else {
      pv.src = safeUrl(c.video);
      pv.poster = safeUrl(c.poster) || "";
    }
    player.hidden = false;
    document.body.style.overflow = "hidden";
    if (!id) pv.play().catch(() => {});
    $("#playerClose").focus();
  }
  function close() {
    pv.pause();
    pv.removeAttribute("src");
    pv.load();
    yt.innerHTML = "";
    player.hidden = true;
    document.body.style.overflow = "";
    if (lastFocus) lastFocus.focus();
  }
  grid.addEventListener("click", (e) => {
    const b = e.target.closest("button.clip");
    if (b) open(CLIPS[+b.dataset.i]);
  });
  $("#playerClose").addEventListener("click", close);
  player.addEventListener("click", (e) => { if (e.target === player) close(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !player.hidden) close(); });

  loadJSON("/content/clips.json").then((d) => {
    showIntro(d && d.intro);
    CLIPS = ((d && d.clips) || []).filter((c) => c && !c.hidden && (ytId(c.youtube) || safeUrl(c.video)));
    renderFilters();
    render();
  });
})();

/* ===== Order page: 4-step brief sent to WhatsApp ===== */
(function brief() {
  const form = $("#brief");
  if (!form) return;
  const pages = $$(".brief-page", form);
  const stepsUi = $$(".brief-steps li", form);
  const next = $("#briefNext"), back = $("#briefBack"), err = $("#briefError");
  const STEPS = 4, SAVE = "brief-video";
  let page = 0, message = "", started = false;

  // Chip buttons behave like radio buttons or checkboxes. Every question gets
  // an "Other" choice that opens a small box to write the answer.
  $$(".chips", form).forEach((group) => {
    const multi = group.dataset.type === "checkbox";
    let other = $$("button", group).find((b) => b.textContent.trim() === "Other");
    if (!other) {
      other = document.createElement("button");
      other.type = "button";
      other.textContent = "Other";
      group.appendChild(other);
    }
    other.classList.add("chip-other");
    const box = document.createElement("input");
    box.className = "other-input";
    box.name = group.dataset.name + "_other";
    box.maxLength = 200;
    box.placeholder = "Tell me more…";
    box.hidden = true;
    group.after(box);
    group._sync = () => {
      const on = other.getAttribute("aria-pressed") === "true";
      if (on && box.hidden && started) setTimeout(() => box.focus(), 0);
      box.hidden = !on;
    };
    $$("button", group).forEach((b) => {
      b.setAttribute("aria-pressed", "false");
      b.addEventListener("click", () => {
        if (!multi) $$("button", group).forEach((x) => x.setAttribute("aria-pressed", "false"));
        b.setAttribute("aria-pressed", String(multi ? b.getAttribute("aria-pressed") !== "true" : true));
        group.classList.remove("bad");
        group._sync();
        save();
      });
    });
  });
  const syncOthers = () => $$(".chips", form).forEach((g) => g._sync());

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
    $$(".other-input", p).forEach((el) => {
      const ok = el.hidden || el.value.trim().length > 0;
      el.classList.toggle("bad", !ok);
      if (!ok) { if (!firstBad) firstBad = el; msg = "Please write your answer next to \"Other\"."; }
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
    const line = (label, v, key) => {
      if (Array.isArray(v) && key && d[key + "_other"]) v = v.map((x) => (x === "Other" ? "Other: " + d[key + "_other"] : x));
      const val = Array.isArray(v) ? v.join(", ") : v;
      return val ? `*${label}:* ${val}\n` : "";
    };
    return "🎬 *New video request*\n\n" +
      line("Name", d.name) + line("WhatsApp", d.phone) + line("Email", d.email) + line("Brand", d.brand) + "\n" +
      line("Editing", d.type, "type") + line("Videos", d.count, "count") + line("Format", d.format, "format") + line("Length", d.length, "length") +
      line("Footage", d.footage, "footage") + line("Footage link", d.link) + line("The video I want", d.idea) + "\n" +
      line("Vibe", d.vibe, "vibe") + line("Add", d.extras, "extras") + line("Captions", d.langs, "langs") + line("References", d.refs) + "\n" +
      line("Deadline", d.when, "when") + line("Notes", d.notes) +
      "\nCould you send me a price? 🙏";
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
    syncOthers();
    $("#briefCopy").textContent = "Copy my answers";
    go(0);
  });
  form.addEventListener("submit", (e) => e.preventDefault());

  restore();
  syncOthers();
  go(0);
  started = true;
})();
