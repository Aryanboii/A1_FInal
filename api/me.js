const L = require("./_lib");
module.exports = (req, res) => { const a = L.authed(req); L.out(res, 200, a ? { ok: true, user: a.u, role: a.r, defaultPass: L.DEFAULT_PASS && a.u === L.USER, team: L.USERS.map(u => u.name) } : { ok: false }); };
