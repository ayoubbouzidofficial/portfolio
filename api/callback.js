// Step 2 of "Sign in with GitHub": GitHub sends the browser back here with a code.
// We swap the code for a key, check it belongs to the allowed account, and
// hand it to the admin page in the URL fragment (never sent to any server).
// Needs GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET; ADMIN_LOGIN is optional.

const ALLOWED = (process.env.ADMIN_LOGIN || "ayoubbouzidofficial").toLowerCase();

function back(res, hash) {
  res.setHeader("Set-Cookie", "gh_state=; Path=/api; Max-Age=0; HttpOnly; Secure; SameSite=Lax");
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.statusCode = 302;
  res.setHeader("Location", "/admin/#" + hash);
  res.end();
}

module.exports = async (req, res) => {
  try {
    const url = new URL(req.url, "https://x");
    const code = url.searchParams.get("code");
    const state = url.searchParams.get("state");
    const cookie = (req.headers.cookie || "").match(/(?:^|;\s*)gh_state=([a-f0-9]+)/);
    if (!code || !state || !cookie || cookie[1] !== state) return back(res, "error=state");

    const r = await fetch("https://github.com/login/oauth/access_token", {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify({
        client_id: process.env.GITHUB_CLIENT_ID,
        client_secret: process.env.GITHUB_CLIENT_SECRET,
        code,
      }),
    });
    const data = await r.json();
    if (!data.access_token) return back(res, "error=github");

    const u = await fetch("https://api.github.com/user", {
      headers: { Authorization: "Bearer " + data.access_token, "User-Agent": "portfolio-admin" },
    });
    const user = await u.json();
    if (!user.login || user.login.toLowerCase() !== ALLOWED) {
      // Not the owner: throw the key away right now.
      await fetch(`https://api.github.com/applications/${process.env.GITHUB_CLIENT_ID}/token`, {
        method: "DELETE",
        headers: {
          Authorization: "Basic " + Buffer.from(process.env.GITHUB_CLIENT_ID + ":" + process.env.GITHUB_CLIENT_SECRET).toString("base64"),
          Accept: "application/vnd.github+json",
          "User-Agent": "portfolio-admin",
        },
        body: JSON.stringify({ access_token: data.access_token }),
      }).catch(() => {});
      return back(res, "error=denied");
    }
    back(res, "token=" + encodeURIComponent(data.access_token));
  } catch (e) {
    back(res, "error=github");
  }
};
