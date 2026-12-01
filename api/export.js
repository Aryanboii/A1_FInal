const L = require("./_lib");
const cols = ["id", "type", "name", "phone", "email", "property", "city", "message", "experience", "profession", "source", "page", "campaign", "status", "priority", "assigned", "followup_at", "contacted_at", "lost_reason", "notes", "created_at", "updated_at"];
const cell = v => { let s = String(v ?? ""); if (/^[=+\-@]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
module.exports = L.guard(async (req, res) => {
  if (!L.authed(req)) return L.out(res, 401, { error: "auth" });
  if (!L.isAdmin(req)) return L.out(res, 403, { error: "Only an admin can export" });
  const rows = await L.list();
  L.out(res, 200, "\ufeff" + [cols.join(","), ...rows.map(r => cols.map(c => cell(r[c])).join(","))].join("\n"), "text/csv; charset=utf-8", { "Content-Disposition": "attachment; filename=a1-leads.csv" });
});
