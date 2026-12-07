const L = require("../_lib");
const DT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;
module.exports = L.guard(async (req, res) => {
  const me = L.authed(req); if (!me) return L.out(res, 401, { error: "auth" });
  const id = parseInt(req.query.id, 10); if (!Number.isInteger(id)) return L.out(res, 400, { error: "bad id" });
  if (req.method === "DELETE") { if (!L.isAdmin(req)) return L.out(res, 403, { error: "Only an admin can delete leads" }); await L.archive(await L.sb(`?id=eq.${id}&select=*`)); await L.sb(`?id=eq.${id}`, { method: "DELETE" }); return L.out(res, 200, { ok: true }); }
  if (req.method !== "PATCH") return L.out(res, 405, { error: "method" });
  const d = L.body(req), ch = {};
  const r = (await L.sb(`?id=eq.${id}&select=*`))[0];
  if (!r) return L.out(res, 404, { error: "not found" });
  const log = [], t = L.now(), who = me.u;
  for (const [k, n] of [["assigned", 60], ["name", 100], ["phone", 20], ["email", 120], ["property", 120], ["city", 80]]) {
    if (!(k in d)) continue; let v = String(d[k]).trim().slice(0, n); if (k === "phone") v = L.digits10(v);
    if (v === String(r[k] ?? "")) continue; ch[k] = v;
    if (k === "assigned") log.push(v ? `Assigned to ${v}` : "Unassigned");
  }
  if ("status" in d && L.STATUSES.includes(String(d.status)) && d.status !== r.status) {
    ch.status = d.status; log.push(`Status: ${r.status || "New"} → ${d.status}`);
    if ((r.status || "New") === "New" && !r.contacted_at) ch.contacted_at = t;                 // first touch = "contacted"
    if (d.status === "Won" || d.status === "Lost") ch.followup_at = "";
  }
  if ("priority" in d && L.PRIORITIES.includes(String(d.priority)) && d.priority !== (r.priority || "Normal")) { ch.priority = d.priority; log.push(`Priority: ${d.priority}`); }
  if ("followup_at" in d) { const v = String(d.followup_at || "").trim(); if ((v === "" || DT.test(v)) && v !== (r.followup_at || "")) { ch.followup_at = v; log.push(v ? `Follow-up set for ${v.replace("T", " ")}` : "Follow-up cleared"); } }
  if ("lost_reason" in d) { const v = String(d.lost_reason || "").trim().slice(0, 80); if (v !== (r.lost_reason || "")) { ch.lost_reason = v; if (v) log.push(`Reason: ${v}`); } }
  if (d.event === "call" || d.event === "whatsapp") { log.push(d.event === "call" ? "Call placed" : "WhatsApp opened"); if (!r.contacted_at) ch.contacted_at = t; }
  const note = String(d.note || "").trim().slice(0, 1000);
  const lines = log.map(x => `[${L.stamp()}] • ${x} (${who})\n`).join("") + (note ? `[${L.stamp()}] ${note} — ${who}\n` : "");
  if (lines) ch.notes = (r.notes || "") + lines;
  if (!Object.keys(ch).length) return L.out(res, 400, { error: "nothing to update" });
  ch.updated_at = t;
  const w = await L.sbWrite(`?id=eq.${id}`, "PATCH", ch);
  L.out(res, 200, { ok: true, degraded: w.degraded, lead: (w.rows && w.rows[0]) || null });
});
