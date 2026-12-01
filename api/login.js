const L = require("./_lib");
module.exports = L.guard(async (req, res) => {
  const d = L.body(req);
  if (req.method !== "POST") return L.out(res, 405, { error: "method" });
  const t = L.throttle(req); if (t.blocked) return L.out(res, 429, { error: "Too many wrong attempts. Please wait 15 minutes and try again." });
  const u = L.findUser(d.user, d.pass);
  if (!u) { t.fail(); await new Promise(r => setTimeout(r, 800)); return L.out(res, 401, { error: "Wrong username or password" }); }
  L.out(res, 200, { ok: true, user: u.name, role: u.role }, undefined, { "Set-Cookie": `sid=${L.token(u.name, u.role)}; Path=/; HttpOnly${process.env.VERCEL ? "; Secure" : ""}; SameSite=Lax; Max-Age=604800` });
});
