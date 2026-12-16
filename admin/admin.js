/* =========================================================
   Simple admin: sign in with GitHub, post or delete videos.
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
    renderList();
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
const b64ToText = (b) => new TextDecoder().decode(Uint8Array.from(atob(b.replace(/\n/g, "")), (c) => c.charCodeAt(0)));
async function readClips() {
  const f = await gh(`/repos/${REPO}/contents/${CLIPS}?ref=${BRANCH}&t=${Date.now()}`);
  const d = JSON.parse(b64ToText(f.content));
  return Array.isArray(d.clips) ? d.clips : [];
}

// One commit that writes clips.json and adds/removes files. Retries once if
// the branch moved in the meantime.
async function commit(change, message) {
  for (let attempt = 0; attempt < 2; attempt++) {
    const ref = await gh(`/repos/${REPO}/git/ref/heads/${BRANCH}`);
    const head = await gh(`/repos/${REPO}/git/commits/${ref.object.sha}`);
    const { clips, files } = await change();
    const tree = await gh(`/repos/${REPO}/git/trees`, {
      method: "POST",
      body: JSON.stringify({
        base_tree: head.tree.sha,
        tree: [{ path: CLIPS, mode: "100644", type: "blob", content: JSON.stringify({ clips }, null, 2) + "\n" }, ...files],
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

/* ---------- Video list with Delete ---------- */
async function renderList() {
  const list = $("#list");
  try {
    const clips = await readClips();
    if (!clips.length) { list.innerHTML = `<p class="muted">No videos yet. Post your first one above.</p>`; return; }
    list.innerHTML = clips.map((c, i) => `
      <div class="item">
        <video muted preload="metadata" src="/${esc(String(c.video || "").replace(/^\//, ""))}#t=0.1"></video>
        <div><b>${esc(c.title)}</b><small>${esc(c.category)}</small></div>
        <button class="del" type="button" data-i="${i}">Delete</button>
      </div>`).join("");
  } catch (e) {
    if (e.message !== "signed out") list.innerHTML = `<p class="error">Couldn't load your videos: ${esc(e.message)}</p>`;
  }
}
$("#list").addEventListener("click", async (e) => {
  const b = e.target.closest(".del");
  if (!b) return;
  const name = b.parentElement.querySelector("b").textContent;
  if (!confirm(`Delete "${name}" from your site?`)) return;
  b.disabled = true;
  b.textContent = "Deleting…";
  try {
    const target = (await readClips())[+b.dataset.i];
    await commit(async () => {
      const clips = await readClips();
      const k = clips.findIndex((c) => c.video === target.video);
      if (k < 0) return { clips, files: [] };
      const [gone] = clips.splice(k, 1);
      const path = String(gone.video || "").replace(/^\//, "");
      const files = /^media\/[\w.\-]+$/.test(path) ? [{ path, mode: "100644", type: "blob", sha: null }] : [];
      return { clips, files };
    }, `Delete video: ${target.title}`);
    await renderList();
  } catch (err) {
    if (err.message !== "signed out") { alert("Delete failed: " + err.message); b.disabled = false; b.textContent = "Delete"; }
  }
});

/* ---------- Post a video ---------- */
let category = "", file = null, format = "Vertical 9:16";
$("#cats").addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  category = b.dataset.cat;
  document.querySelectorAll("#cats button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
});
document.querySelectorAll("#cats button").forEach((x) => x.setAttribute("aria-pressed", "false"));

const drop = $("#drop"), preview = $("#preview");
["dragenter", "dragover"].forEach((t) => drop.addEventListener(t, () => drop.classList.add("over")));
["dragleave", "drop"].forEach((t) => drop.addEventListener(t, () => drop.classList.remove("over")));
$("#file").addEventListener("change", (e) => {
  file = e.target.files[0] || null;
  if (preview.src) URL.revokeObjectURL(preview.src);
  if (!file) { preview.hidden = true; return; }
  preview.src = URL.createObjectURL(file);
  preview.hidden = false;
  drop.classList.add("has-file");
  $("#dropText").innerHTML = `<b>${esc(file.name)}</b><small>${(file.size / 1048576).toFixed(1)} MB · tap to change</small>`;
  // Read the size of the video to know if it's vertical, horizontal or square.
  preview.onloadedmetadata = () => {
    const r = preview.videoWidth / preview.videoHeight;
    format = r > 1.2 ? "Horizontal 16:9" : r < 0.85 ? "Vertical 9:16" : "Square 1:1";
  };
});

function readBase64(f, onProgress) {
  return new Promise((ok, fail) => {
    const rd = new FileReader();
    rd.onprogress = (e) => e.lengthComputable && onProgress(e.loaded / e.total);
    rd.onload = () => ok(String(rd.result).split(",")[1]);
    rd.onerror = () => fail(new Error("Couldn't read the file"));
    rd.readAsDataURL(f);
  });
}
// Upload the video to GitHub, with a progress bar.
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

$("#post").addEventListener("submit", async (e) => {
  e.preventDefault();
  const err = $("#postError"), okMsg = $("#postOk"), btn = $("#postBtn"), bar = $("#bar");
  const title = $("#title").value.trim();
  okMsg.hidden = true;
  const problem = !category ? "Pick a category." : !title ? "Write a title." : !file ? "Choose a video." :
    !/^video\//.test(file.type) ? "That file isn't a video." :
    file.size > MAX_MB * 1048576 ? `The video is too big (max ${MAX_MB} MB). Export it smaller from Premiere.` : "";
  err.hidden = !problem;
  err.textContent = problem;
  if (problem) return;

  btn.disabled = true;
  $("#progress").hidden = false;
  const set = (p, label) => { bar.style.width = Math.round(p * 100) + "%"; btn.textContent = label; };
  try {
    set(0, "Reading video…");
    const b64 = await readBase64(file, (p) => set(p * 0.1, "Reading video…"));
    set(0.1, "Uploading 0%");
    const sha = await uploadBlob(b64, (p) => set(0.1 + p * 0.8, `Uploading ${Math.round(p * 100)}%`));
    set(0.92, "Publishing…");
    const ext = (file.name.match(/\.(mp4|webm|mov)$/i) || [".mp4"])[0].toLowerCase();
    const slug = title.toLowerCase().normalize("NFKD").replace(/[^\w]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "video";
    const path = `media/${slug}-${Date.now().toString(36)}${ext}`;
    await commit(async () => {
      const clips = await readClips();
      clips.unshift({ title, category, video: "/" + path, format });
      return { clips, files: [{ path, mode: "100644", type: "blob", sha }] };
    }, `Add video: ${title}`);
    set(1, "Posted ✓");
    okMsg.textContent = "Posted! It will appear on your site in about 1 minute.";
    okMsg.hidden = false;
    // Reset the form for the next video.
    $("#post").reset();
    file = null; category = "";
    document.querySelectorAll("#cats button").forEach((x) => x.setAttribute("aria-pressed", "false"));
    preview.hidden = true; preview.removeAttribute("src"); drop.classList.remove("has-file");
    $("#dropText").innerHTML = "<b>Choose a video</b><small>MP4, under 50 MB is best</small>";
    renderList();
  } catch (x) {
    if (x.message !== "signed out") { err.textContent = "Couldn't post: " + x.message; err.hidden = false; }
  } finally {
    btn.disabled = false;
    setTimeout(() => { btn.textContent = "Post"; $("#progress").hidden = true; bar.style.width = "0"; }, 1500);
  }
});

/* ---------- Start ---------- */
token = localStorage.getItem(KEY);
if (token) enter(); else showLogin();
