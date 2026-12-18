/* =========================================================
   Simple admin: intro video, post (file or YouTube link) or delete videos.
   Every post/delete is one commit to the GitHub repo, and
   Vercel puts the new version online about a minute later.
   ========================================================= */
const REPO = "ayoubbouzidofficial/portfolio";
const BRANCH = "main";
const CLIPS = "content/clips.json";
const MAX_MB = 95; // GitHub refuses files over 100 MB
const API = "https://api.github.com";
const KEY = "admin-gh";

const $ = (s) => document.querySelector(s);
const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
let token = null;

/* ---------- Sign in / out ---------- */
// Your key is kept only in this browser (localStorage) and is sent only to GitHub.
const OWNER = "ayoubbouzidofficial";
function showLogin(err) {
  localStorage.removeItem(KEY);
  token = null;
  $("#app").hidden = true;
  $("#login").hidden = false;
  $("#loginError").hidden = !err;
  $("#loginError").textContent = err || "";
}
$("#signOut").addEventListener("click", () => showLogin());

$("#keyForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const key = $("#keyInput").value.trim();
  if (!/^(github_pat_|ghp_)[A-Za-z0-9_]{20,}$/.test(key)) return showLogin("That doesn't look like a GitHub key. It starts with github_pat_");
  $("#keyBtn").disabled = true;
  token = key;
  const ok = await enter();
  $("#keyBtn").disabled = false;
  if (ok) { localStorage.setItem(KEY, key); $("#keyInput").value = ""; }
});

// Check the key: it must belong to Ayoub and be allowed to change the site.
async function enter() {
  try {
    const r = await fetch(API + "/user", { headers: { Authorization: "Bearer " + token, Accept: "application/vnd.github+json" } });
    if (r.status === 401) { showLogin("GitHub didn't accept this key. It may be expired or mistyped."); return false; }
    const me = await r.json();
    if (String(me.login).toLowerCase() !== OWNER) { showLogin("This key isn't from Ayoub's GitHub account."); return false; }
    const repo = await fetch(`${API}/repos/${REPO}`, { headers: { Authorization: "Bearer " + token, Accept: "application/vnd.github+json" } });
    if (!repo.ok) { showLogin("This key can't see the portfolio repository. Give it access to \"portfolio\"."); return false; }
    const info = await repo.json();
    if (info.permissions && !info.permissions.push) { showLogin("This key can only read. Set Contents to \"Read and write\"."); return false; }
    $("#userName").textContent = me.login;
    if (/^https:\/\/avatars\.githubusercontent\.com\//.test(me.avatar_url)) $("#avatar").src = me.avatar_url;
    $("#login").hidden = true;
    $("#app").hidden = false;
    refresh();
    return true;
  } catch (e) {
    showLogin("Couldn't reach GitHub. Check your connection.");
    return false;
  }
}

async function gh(path, opts = {}) {
  const r = await fetch(API + path, {
    ...opts,
    headers: { Authorization: "Bearer " + token, Accept: "application/vnd.github+json", ...(opts.body ? { "Content-Type": "application/json" } : {}) },
  });
  if (r.status === 401) { showLogin("Your session ended. Please sign in again."); throw new Error("signed out"); }
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).message || "GitHub error " + r.status);
  return r.status === 204 ? null : r.json();
}

/* ---------- Reading and writing clips.json ---------- */
// clips.json holds { clips: [...], intro: { video } or { youtube } or null }
const b64ToText = (b) => new TextDecoder().decode(Uint8Array.from(atob(b.replace(/\n/g, "")), (c) => c.charCodeAt(0)));
async function readData() {
  const f = await gh(`/repos/${REPO}/contents/${CLIPS}?ref=${BRANCH}&t=${Date.now()}`);
  const d = JSON.parse(b64ToText(f.content));
  return { clips: Array.isArray(d.clips) ? d.clips : [], intro: d.intro || null };
}
const mediaPath = (v) => { const p = String(v || "").replace(/^\//, ""); return /^media\/[\w.\-]+$/.test(p) ? p : ""; };
const removeFile = (path) => ({ path, mode: "100644", type: "blob", sha: null });

// One commit that writes clips.json and adds/removes files. Retries once if
// the branch moved in the meantime.
async function commit(change, message) {
  for (let attempt = 0; attempt < 2; attempt++) {
    const ref = await gh(`/repos/${REPO}/git/ref/heads/${BRANCH}`);
    const head = await gh(`/repos/${REPO}/git/commits/${ref.object.sha}`);
    const { data, files } = await change(await readData());
    const tree = await gh(`/repos/${REPO}/git/trees`, {
      method: "POST",
      body: JSON.stringify({
        base_tree: head.tree.sha,
        tree: [{ path: CLIPS, mode: "100644", type: "blob", content: JSON.stringify(data, null, 2) + "\n" }, ...files],
      }),
    });
    const c = await gh(`/repos/${REPO}/git/commits`, {
      method: "POST",
      body: JSON.stringify({ message, tree: tree.sha, parents: [head.sha] }),
    });
    try {
      await gh(`/repos/${REPO}/git/refs/heads/${BRANCH}`, { method: "PATCH", body: JSON.stringify({ sha: c.sha }) });
      return;
    } catch (e) {
      if (attempt === 1 || e.message === "signed out") throw e;
    }
  }
}

/* ---------- YouTube links ---------- */
// Accepts youtu.be/ID, youtube.com/watch?v=ID, /shorts/ID, /embed/ID, /live/ID
function ytId(v) {
  v = String(v || "").trim();
  const m = v.match(/^(?:https?:\/\/)?(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([\w-]{11})/);
  return m ? m[1] : "";
}
const ytThumb = (id) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;

/* ---------- Upload a file to GitHub, with progress ---------- */
function readBase64(f, onProgress) {
  return new Promise((ok, fail) => {
    const rd = new FileReader();
    rd.onprogress = (e) => e.lengthComputable && onProgress(e.loaded / e.total);
    rd.onload = () => ok(String(rd.result).split(",")[1]);
    rd.onerror = () => fail(new Error("Couldn't read the file"));
    rd.readAsDataURL(f);
  });
}
function uploadBlob(b64, onProgress) {
  return new Promise((ok, fail) => {
    const x = new XMLHttpRequest();
    x.open("POST", `${API}/repos/${REPO}/git/blobs`);
    x.setRequestHeader("Authorization", "Bearer " + token);
    x.setRequestHeader("Accept", "application/vnd.github+json");
    x.setRequestHeader("Content-Type", "application/json");
    x.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded / e.total);
    x.onload = () => {
      if (x.status === 401) { showLogin("Your session ended. Please sign in again."); return fail(new Error("signed out")); }
      if (x.status >= 300) return fail(new Error("Upload failed (" + x.status + ")"));
      ok(JSON.parse(x.responseText).sha);
    };
    x.onerror = () => fail(new Error("Network problem during upload"));
    x.send(JSON.stringify({ content: b64, encoding: "base64" }));
  });
}
async function uploadFile(file, name, set) {
  set(0, "Reading video…");
  const b64 = await readBase64(file, (p) => set(p * 0.1, "Reading video…"));
  const sha = await uploadBlob(b64, (p) => set(0.1 + p * 0.8, `Uploading ${Math.round(p * 100)}%`));
  const ext = (file.name.match(/\.(mp4|webm|mov)$/i) || [".mp4"])[0].toLowerCase();
  const slug = String(name).toLowerCase().normalize("NFKD").replace(/[^\w]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "video";
  return { path: `media/${slug}-${Date.now().toString(36)}${ext}`, sha };
}

/* ---------- "Upload a file" or "YouTube link" picker ---------- */
function makeSource(root) {
  root.innerHTML = `
    <div class="tabs" role="tablist">
      <button type="button" class="on" data-mode="file">Upload a file</button>
      <button type="button" data-mode="yt">YouTube link</button>
    </div>
    <label class="drop">
      <input type="file" accept="video/mp4,video/webm,video/quicktime" />
      <span class="drop-in"><b>Choose a video</b><small>MP4, under 50 MB is best</small></span>
      <video muted playsinline hidden></video>
    </label>
    <div class="yt" hidden>
      <input class="text" type="url" placeholder="https://youtu.be/…  or  https://youtube.com/shorts/…" autocomplete="off" spellcheck="false" />
      <p class="hint-sm">On YouTube, set the video to <b>Unlisted</b>. Private videos can't be played by visitors.</p>
      <img class="yt-thumb" alt="" hidden />
    </div>`;
  const tabs = root.querySelectorAll(".tabs button"), drop = root.querySelector(".drop"), ytBox = root.querySelector(".yt");
  const input = root.querySelector('input[type="file"]'), preview = root.querySelector("video"), dropText = root.querySelector(".drop-in");
  const link = root.querySelector(".yt input"), thumb = root.querySelector(".yt-thumb");
  let mode = "file", file = null, format = "Vertical 9:16";

  tabs.forEach((t) => t.addEventListener("click", () => {
    mode = t.dataset.mode;
    tabs.forEach((x) => x.classList.toggle("on", x === t));
    drop.hidden = mode !== "file";
    ytBox.hidden = mode !== "yt";
  }));
  ["dragenter", "dragover"].forEach((t) => drop.addEventListener(t, () => drop.classList.add("over")));
  ["dragleave", "drop"].forEach((t) => drop.addEventListener(t, () => drop.classList.remove("over")));
  input.addEventListener("change", () => {
    file = input.files[0] || null;
    if (preview.src) URL.revokeObjectURL(preview.src);
    if (!file) { preview.hidden = true; return; }
    preview.src = URL.createObjectURL(file);
    preview.hidden = false;
    drop.classList.add("has-file");
    dropText.innerHTML = `<b>${esc(file.name)}</b><small>${(file.size / 1048576).toFixed(1)} MB · tap to change</small>`;
    // Read the size of the video to know if it's vertical, horizontal or square.
    preview.onloadedmetadata = () => {
      const r = preview.videoWidth / preview.videoHeight;
      format = r > 1.2 ? "Horizontal 16:9" : r < 0.85 ? "Vertical 9:16" : "Square 1:1";
    };
  });
  link.addEventListener("input", () => {
    const id = ytId(link.value);
    thumb.hidden = !id;
    if (id) thumb.src = ytThumb(id);
  });

  return {
    // Returns what was chosen, or a message saying what's missing.
    value() {
      if (mode === "yt") {
        const id = ytId(link.value);
        if (!id) return { problem: "Paste a YouTube link (youtu.be/… or youtube.com/…)." };
        return { youtube: id, format: /\/shorts\//.test(link.value) ? "Vertical 9:16" : "Horizontal 16:9" };
      }
      if (!file) return { problem: "Choose a video." };
      if (!/^video\//.test(file.type)) return { problem: "That file isn't a video." };
      if (file.size > MAX_MB * 1048576) return { problem: `The video is too big (max ${MAX_MB} MB). Export it smaller, or use a YouTube link.` };
      return { file, format };
    },
    reset() {
      input.value = ""; file = null; link.value = ""; thumb.hidden = true;
      preview.hidden = true; preview.removeAttribute("src"); drop.classList.remove("has-file");
      dropText.innerHTML = "<b>Choose a video</b><small>MP4, under 50 MB is best</small>";
    },
  };
}

// Small helper for a form's error, progress bar, success line and button.
function formUi(prefix, label) {
  const err = $(`#${prefix}Error`), ok = $(`#${prefix}Ok`), btn = $(`#${prefix}Btn`), prog = $(`#${prefix}Progress`), bar = prog.firstElementChild;
  return {
    fail(msg) { err.textContent = msg; err.hidden = !msg; },
    start() { err.hidden = true; ok.hidden = true; btn.disabled = true; prog.hidden = false; },
    set(p, text) { bar.style.width = Math.round(p * 100) + "%"; btn.textContent = text; },
    done(msg) { ok.textContent = msg; ok.hidden = false; },
    end() { btn.disabled = false; setTimeout(() => { btn.textContent = label; prog.hidden = true; bar.style.width = "0"; }, 1500); },
  };
}

/* ---------- Intro video ---------- */
const introSource = makeSource($("#introSource"));
const introUi = formUi("intro", "Save intro video");
function renderIntro(intro) {
  const box = $("#introNow");
  const id = intro && ytId("https://youtu.be/" + (intro.youtube || "")), file = intro && mediaPath(intro.video);
  if (!id && !file) { box.innerHTML = `<p class="muted">No intro video yet. Your site shows "Intro video, coming soon".</p>`; return; }
  box.innerHTML = `
    <div class="item">
      ${id ? `<img alt="" src="${ytThumb(id)}" />` : `<video muted preload="metadata" src="/${esc(file)}#t=0.1"></video>`}
      <div><b>Current intro</b><small>${id ? "YouTube" : "Uploaded file"}</small></div>
      <button class="del" type="button" id="introRemove">Remove</button>
    </div>`;
  $("#introRemove").addEventListener("click", async (e) => {
    if (!confirm("Remove the intro video from your site?")) return;
    e.target.disabled = true;
    e.target.textContent = "Removing…";
    try {
      await commit(async (d) => {
        const old = d.intro && mediaPath(d.intro.video);
        return { data: { ...d, intro: null }, files: old ? [removeFile(old)] : [] };
      }, "Remove intro video");
      refresh();
    } catch (x) {
      if (x.message !== "signed out") { alert("Remove failed: " + x.message); e.target.disabled = false; e.target.textContent = "Remove"; }
    }
  });
}
$("#introForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const v = introSource.value();
  introUi.fail(v.problem || "");
  if (v.problem) return;
  introUi.start();
  try {
    let intro, files = [];
    if (v.youtube) intro = { youtube: v.youtube };
    else {
      const up = await uploadFile(v.file, "intro", introUi.set);
      intro = { video: "/" + up.path };
      files.push({ path: up.path, mode: "100644", type: "blob", sha: up.sha });
    }
    introUi.set(0.92, "Publishing…");
    await commit(async (d) => {
      const old = d.intro && mediaPath(d.intro.video);
      return { data: { ...d, intro }, files: old ? [...files, removeFile(old)] : files };
    }, "Update intro video");
    introUi.set(1, "Saved ✓");
    introUi.done("Saved! It will be on your site in about 1 minute.");
    introSource.reset();
    refresh();
  } catch (x) {
    if (x.message !== "signed out") introUi.fail("Couldn't save: " + x.message);
  } finally {
    introUi.end();
  }
});

/* ---------- Post a video ---------- */
const postSource = makeSource($("#postSource"));
const postUi = formUi("post", "Post");
let category = "";
document.querySelectorAll("#cats button").forEach((x) => x.setAttribute("aria-pressed", "false"));
$("#cats").addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  category = b.dataset.cat;
  document.querySelectorAll("#cats button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
});
$("#post").addEventListener("submit", async (e) => {
  e.preventDefault();
  const title = $("#title").value.trim();
  const v = postSource.value();
  const problem = !category ? "Pick a category." : !title ? "Write a title." : v.problem || "";
  postUi.fail(problem);
  if (problem) return;
  postUi.start();
  try {
    const clip = { title, category, format: v.format };
    const files = [];
    if (v.youtube) clip.youtube = v.youtube;
    else {
      const up = await uploadFile(v.file, title, postUi.set);
      clip.video = "/" + up.path;
      files.push({ path: up.path, mode: "100644", type: "blob", sha: up.sha });
    }
    postUi.set(0.92, "Publishing…");
    await commit(async (d) => ({ data: { ...d, clips: [clip, ...d.clips] }, files }), `Add video: ${title}`);
    postUi.set(1, "Posted ✓");
    postUi.done("Posted! It will appear on your site in about 1 minute.");
    $("#post").reset();
    category = "";
    document.querySelectorAll("#cats button").forEach((x) => x.setAttribute("aria-pressed", "false"));
    postSource.reset();
    refresh();
  } catch (x) {
    if (x.message !== "signed out") postUi.fail("Couldn't post: " + x.message);
  } finally {
    postUi.end();
  }
});

/* ---------- Video list with Delete ---------- */
let current = { clips: [], intro: null };
function renderList() {
  const list = $("#list");
  const clips = current.clips;
  if (!clips.length) { list.innerHTML = `<p class="muted">No videos yet. Post your first one above.</p>`; return; }
  list.innerHTML = clips.map((c, i) => {
    const id = c.youtube && ytId("https://youtu.be/" + c.youtube), file = mediaPath(c.video);
    const media = id ? `<img alt="" src="${ytThumb(id)}" />` : `<video muted preload="metadata" src="/${esc(file)}#t=0.1"></video>`;
    return `
      <div class="item">
        ${media}
        <div><b>${esc(c.title)}</b><small>${esc(c.category)}${id ? " · YouTube" : ""}</small></div>
        <button class="del" type="button" data-i="${i}">Delete</button>
      </div>`;
  }).join("");
}
$("#list").addEventListener("click", async (e) => {
  const b = e.target.closest(".del");
  if (!b) return;
  const target = current.clips[+b.dataset.i];
  if (!target || !confirm(`Delete "${target.title}" from your site?`)) return;
  b.disabled = true;
  b.textContent = "Deleting…";
  const same = (c) => c.title === target.title && c.video === target.video && c.youtube === target.youtube;
  try {
    await commit(async (d) => {
      const k = d.clips.findIndex(same);
      if (k < 0) return { data: d, files: [] };
      const clips = d.clips.slice();
      const [gone] = clips.splice(k, 1);
      const path = mediaPath(gone.video);
      return { data: { ...d, clips }, files: path ? [removeFile(path)] : [] };
    }, `Delete video: ${target.title}`);
    refresh();
  } catch (err) {
    if (err.message !== "signed out") { alert("Delete failed: " + err.message); b.disabled = false; b.textContent = "Delete"; }
  }
});

async function refresh() {
  try {
    current = await readData();
    renderIntro(current.intro);
    renderList();
  } catch (e) {
    if (e.message !== "signed out") $("#list").innerHTML = `<p class="error">Couldn't load your videos: ${esc(e.message)}</p>`;
  }
}

/* ---------- Start ---------- */
token = localStorage.getItem(KEY);
if (token) enter(); else showLogin();
