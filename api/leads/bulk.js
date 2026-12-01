const L = require("../_lib");
module.exports = L.guard(async (req, res) => {          // bulk status / assignment (CRM only)
  if (req.method !== "POST") return L.out(res, 405, { error: "method" });
  const me = L.authed(req); if (!me) return L.out(res, 401, { error: "auth" });
  const d = L.body(req), ids = (Array.isArray(d.ids) ? d.ids : []).map(Number).filter(Number.isInteger).slice(0, 200), ch = {};
  if (!ids.length) return L.out(res, 400, { error: "no leads selected" });
  if (L.STATUSES.includes(d.status)) ch.status = d.status;
  if ("assigned" in d) ch.assigned = String(d.assigned || "").trim().slice(0, 60);
  if (L.PRIORITIES.includes(d.priority)) ch.priority = d.priority;
  if (!Object.keys(ch).length) return L.out(res, 400, { error: "nothing to update" });
  ch.updated_at = L.now();
  await L.sbWrite(`?id=in.(${ids.join(",")})`, "PATCH", ch);
  L.out(res, 200, { ok: true, updated: ids.length });
});
