// Open https://YOUR-DOMAIN/api/health : it says exactly what is wrong (never shows secrets).
// When you are logged in to /crm it also saves and deletes one test row, to prove the website forms can write.
const L = require("./_lib");
module.exports = async (req, res) => {
  const E = process.env;
  const env = { SUPABASE_URL: !!L.SBU, SUPABASE_SERVICE_KEY: !!L.SBK, CRM_USER: !!E.CRM_USER, CRM_PASS: !!E.CRM_PASS, TELEGRAM_ALERTS: !!(E.TELEGRAM_BOT_TOKEN && E.TELEGRAM_CHAT_ID), EMAIL_ALERTS: !!(E.RESEND_API_KEY && E.LEAD_EMAIL_TO), WEBHOOK: !!E.LEAD_WEBHOOK_URL, TEAM_LOGINS: L.USERS.length };
  let code = "", detail = "", wrote = false;
  try {
    await L.sb("?select=" + ["id", ...L.NEW_COLS].join(",") + "&limit=1");           // fails with "column" until the newest SQL has been run
    if (L.authed(req)) {
      const t = L.now(), r = (await L.sb("", { method: "POST", body: JSON.stringify({ type: "customer", name: "__health_check__", phone: "0000000000", email: "", property: "", message: "", experience: "", profession: "", source: "health", status: "New", assigned: "", notes: "", created_at: t, updated_at: t }) }))[0];
      wrote = true; if (r && r.id) await L.sb(`?id=eq.${r.id}`, { method: "DELETE" });
    }
  } catch (e) { code = e.code || "db"; detail = String(e.message).slice(0, 200); }
  const ok = !code, show = code === "table" || code === "column";
  L.out(res, ok ? 200 : 500, { ok, env, wrote, code, hint: ok ? "" : L.HINTS[code] || L.HINTS.db, detail: ok ? "" : detail, sql: show ? L.SQL_FIX : "" });
};
