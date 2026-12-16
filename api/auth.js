// Step 1 of "Sign in with GitHub": send the browser to GitHub's approval page.
// Needs the GITHUB_CLIENT_ID environment variable (set in Vercel).
const crypto = require("crypto");

module.exports = (req, res) => {
  const id = process.env.GITHUB_CLIENT_ID;
  if (!id) {
    res.statusCode = 302;
    res.setHeader("Location", "/admin/#error=setup");
    return res.end();
  }
  const state = crypto.randomBytes(24).toString("hex");
  const host = req.headers["x-forwarded-host"] || req.headers.host;
  const params = new URLSearchParams({
    client_id: id,
    redirect_uri: `https://${host}/api/callback`,
    scope: "public_repo",
    state,
    allow_signup: "false",
  });
  // The random "state" is checked on the way back, so nobody can fake the return trip.
  res.setHeader("Set-Cookie", `gh_state=${state}; Path=/api; Max-Age=600; HttpOnly; Secure; SameSite=Lax`);
  res.setHeader("Cache-Control", "no-store");
  res.statusCode = 302;
  res.setHeader("Location", "https://github.com/login/oauth/authorize?" + params);
  res.end();
};
