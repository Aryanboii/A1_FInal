// Shared helpers for all /api functions (Vercel serverless, Node 18+). Data lives in Supabase - nothing is stored on the server disk.
const crypto = require("crypto");
const E = process.env;
const clean = v => String(v || "").trim().replace(/^["']|["']$/g, "");
const SBU = clean(E.SUPABASE_URL).replace(/\/rest\/v1\/?$/, "").replace(/\/$/, ""), SBK = clean(E.SUPABASE_SERVICE_KEY || E.SUPABASE_SERVICE_ROLE_KEY || E.SUPABASE_KEY);
const USER = E.CRM_USER || "admin", PASS = E.CRM_PASS || "a1infratech", DEFAULT_PASS = !E.CRM_PASS;
// Team logins: CRM_USERS="pallavi:pass1,sanjay:pass2,hari:pass3:admin"  (role is "agent" unless you add :admin). CRM_USER/CRM_PASS is always the admin.
const USERS = (() => {
  const a = [{ name: USER, pass: PASS, role: "admin" }];
  String(E.CRM_USERS || "").split(",").map(s => s.trim()).filter(Boolean).forEach(s => { const [n, p, r] = s.split(":").map(x => (x || "").trim()); if (n && p) a.push({ name: n, pass: p, role: r === "admin" ? "admin" : "agent" }); });
  return a;
})();
const SECRET = E.SESSION_SECRET || crypto.createHash("sha256").update(PASS + SBK + "a1").digest("hex");
const STATUSES = ["New", "Contacted", "Not Reachable", "Interested", "Follow-up", "Site Visit", "Meeting", "Interview", "Negotiation", "Won", "Lost"];
const PRIORITIES = ["Hot", "Normal", "Low"];
const TYPES = ["customer", "partner", "career"];
const TYPE_LABEL = { customer: "Property buyer", partner: "Channel partner", career: "Job applicant" };
// columns added in v3 (follow-ups, priority ...). The API keeps working if the SQL has not been re-run yet; it just skips them.
const NEW_COLS = ["priority", "followup_at", "contacted_at", "page", "campaign", "city", "lost_reason"];
const HITS = new Map(), FAILS = new Map();

const out = (res, code, body, type = "application/json", extra = {}) => {
  res.statusCode = code; res.setHeader("Content-Type", type); res.setHeader("Cache-Control", "no-store");
  for (const k in extra) res.setHeader(k, extra[k]);
  res.end(typeof body === "string" ? body : JSON.stringify(body));
};
const body = req => { const b = req.body; if (b && typeof b === "object") return b; try { return JSON.parse(b || "{}"); } catch { return {}; } };

const classify = (status, text) =>
  /PGRST204|42703|column .* does not exist|Could not find the '.*' column/i.test(text) ? "column"
  : /PGRST205|42P01|Could not find the table|relation .* does not exist/i.test(text) ? "table"
  : status === 401 || status === 403 || /JWT|apikey|permission denied|row-level security|42501/i.test(text) ? "key"
  : status === 404 ? "url" : "db";
const HINTS = {
  config: "Add SUPABASE_URL and SUPABASE_SERVICE_KEY in Vercel > Settings > Environment Variables (Production), then redeploy.",
  url: "SUPABASE_URL looks wrong. It must look like https://xxxxxxxx.supabase.co (Supabase > Project Settings > API > Project URL).",
  key: "Supabase rejected the key. Use the SECRET key (sb_secret_...) or the legacy service_role key as SUPABASE_SERVICE_KEY - not the publishable / anon key.",
  table: "The table 'leads' does not exist. Copy the SQL below, paste it in Supabase > SQL Editor and press Run.",
  column: "The table 'leads' needs the newest columns (follow-ups, priority, contacted time ...). Copy the SQL below, paste it in Supabase > SQL Editor and press Run. It is safe to run again.",
  db: "Supabase returned an unexpected error. Check Vercel > Logs for the exact message."
};
const SQL_FIX = require("fs").existsSync(require("path").join(__dirname, "..", "supabase.sql")) ? require("fs").readFileSync(require("path").join(__dirname, "..", "supabase.sql"), "utf8") : "";
async function sb(qs, o = {}) {
  const tries = o.tries || 3; o = { ...o }; delete o.tries;            // lookups pass tries:1 so an outage does not delay saving the lead itself
  if (!SBU || !SBK) { const e = new Error("SUPABASE_URL / SUPABASE_SERVICE_KEY are not set"); e.code = "config"; throw e; }
  const hd = { apikey: SBK, ...(SBK.startsWith("sb_") ? {} : { Authorization: "Bearer " + SBK }), "Content-Type": "application/json", Prefer: "return=representation" };
  let r; for (let i = 0; i < tries; i++) { try { r = await fetch(`${SBU}/rest/v1/leads${qs}`, { ...o, headers: hd }); if (r.status < 500) break; } catch (e) { if (i === tries - 1) { e.code = "url"; throw e; } } await new Promise(x => setTimeout(x, 400 * (i + 1))); }
  if (!r.ok) { const t = await r.text(), e = new Error(`Supabase ${r.status}: ${t}`); e.status = r.status; e.code = classify(r.status, t); throw e; }
  return r.status === 204 ? [] : r.json();
}
// write that survives a table which has not got the v3 columns yet (returns {rows, degraded})
async function sbWrite(qs, method, obj) {
  try { return { rows: await sb(qs, { method, body: JSON.stringify(obj) }), degraded: false }; }
  catch (e) {
    if (e.code !== "column") throw e;
    const slim = { ...obj }; NEW_COLS.forEach(k => delete slim[k]);
    return { rows: await sb(qs, { method, body: JSON.stringify(slim) }), degraded: true };
  }
}
const list = async () => { let all = [], o = 0, b; do { b = await sb(`?select=*&order=id.desc&limit=1000&offset=${o}`); all = all.concat(b); o += 1000; } while (b.length === 1000); return all; };

// stateless login: signed cookie (works across serverless instances). Carries the user name + role.
const sign = s => crypto.createHmac("sha256", SECRET).update(s).digest("base64url");
const token = (u = USER, r = "admin") => { const p = Buffer.from(JSON.stringify({ exp: Date.now() + 7 * 864e5, u, r })).toString("base64url"); return p + "." + sign(p); };
const authed = req => {                                   // returns {u,r} or false
  const m = /(?:^|;\s*)sid=([\w.-]+)/.exec(req.headers.cookie || ""); if (!m) return false;
  const [p, sig] = m[1].split("."); if (!p || !sig) return false;
  const a = Buffer.from(sign(p)), b = Buffer.from(sig); if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;
  try { const j = JSON.parse(Buffer.from(p, "base64url")); return j.exp > Date.now() ? { u: j.u || USER, r: j.r || "admin" } : false; } catch { return false; }
};
const isAdmin = req => { const a = authed(req); return !!a && a.r === "admin"; };
const hash = s => crypto.createHash("sha256").update(String(s)).digest();
const same = (a, b) => crypto.timingSafeEqual(hash(a), hash(b));
const findUser = (n, p) => { const u = USERS.find(x => String(x.name).toLowerCase() === String(n || "").trim().toLowerCase()); return u && same(p, u.pass) ? u : null; };
const throttle = req => {                                  // 8 wrong passwords / 15 min / IP
  const ip = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim() || "x", t = Date.now();
  const f = (FAILS.get(ip) || []).filter(x => t - x < 9e5); FAILS.set(ip, f); return { ip, blocked: f.length >= 8, fail() { f.push(Date.now()); FAILS.set(ip, f); } };
};
const now = () => new Date().toISOString().slice(0, 19);   // no timezone suffix: the CRM page appends "Z"
const stamp = () => new Date().toLocaleString("en-GB", { timeZone: "Asia/Kolkata", day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: false });
const digits10 = s => { const d = String(s || "").replace(/\D/g, ""); return d.length >= 10 ? d.slice(-10) : d; };
const withTimeout = (p, ms = 4000) => Promise.race([p, new Promise(r => setTimeout(r, ms))]);

// ---- instant alerts: Telegram, e-mail (Resend) and/or any webhook (Zapier / Make / Google Sheets ...) ----
const esc = s => String(s ?? "").replace(/[&<>]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));
async function notify(row, repeat) {
  const label = TYPE_LABEL[row.type] || "Lead", site = clean(E.SITE_URL) || "https://www.a1infratech.in";
  const lines = [`${repeat ? "🔁 Repeat enquiry" : "🔔 New lead"} · ${label}`, `${row.name} · ${row.phone}`];
  if (row.property) lines.push(row.property); if (row.city) lines.push("City: " + row.city);
  if (row.experience || row.profession) lines.push([row.profession, row.experience].filter(Boolean).join(" · "));
  if (row.message) lines.push(String(row.message).slice(0, 220));
  const jobs = [];
  if (E.TELEGRAM_BOT_TOKEN && E.TELEGRAM_CHAT_ID) {
    const html = lines.map((l, i) => i === 1 ? `<b>${esc(l)}</b>` : esc(l)).join("\n") + `\n\n<a href="tel:+91${digits10(row.phone)}">📞 Call</a> · <a href="https://wa.me/91${digits10(row.phone)}">💬 WhatsApp</a> · <a href="${site}/crm">Open CRM</a>`;
    jobs.push(fetch(`https://api.telegram.org/bot${clean(E.TELEGRAM_BOT_TOKEN)}/sendMessage`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ chat_id: clean(E.TELEGRAM_CHAT_ID), text: html, parse_mode: "HTML", disable_web_page_preview: true }) }));
  }
  if (E.RESEND_API_KEY && E.LEAD_EMAIL_TO) {
    jobs.push(fetch("https://api.resend.com/emails", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + clean(E.RESEND_API_KEY) },
      body: JSON.stringify({ from: clean(E.LEAD_EMAIL_FROM) || "A1 Infratech CRM <onboarding@resend.dev>", to: String(E.LEAD_EMAIL_TO).split(",").map(s => s.trim()).filter(Boolean), subject: `${repeat ? "Repeat enquiry" : "New lead"}: ${row.name} (${label})`, text: lines.join("\n") + `\n\nOpen CRM: ${site}/crm` }) }));
  }
  if (E.LEAD_WEBHOOK_URL) jobs.push(fetch(E.LEAD_WEBHOOK_URL, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...row, repeat: !!repeat, label }) }));
  if (jobs.length) { try { await withTimeout(Promise.allSettled(jobs)); } catch {} }
}

async function create(req, d, manual) {
  if (!manual) {
    // honeypot: browser autofill can fill hidden fields, so a filled trap must NEVER drop a lead. It is saved, flagged "Low", with no alert.
    var botFlag = !!String(d.website || "").trim();
    const ip = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim() || "x", t = Date.now();
    const h = (HITS.get(ip) || []).filter(x => t - x < 36e5);
    if (h.length >= 100) return [429, { error: "Too many requests, please try again later." }];
    h.push(t); HITS.set(ip, h);
  }
  const g = (k, n = 300) => String(d[k] ?? "").trim().slice(0, n), name = g("name", 100), phone = digits10(g("phone", 20));
  if (!name || phone.replace(/\D/g, "").length < 10) return [400, { error: "Please enter your name and a valid 10-digit phone number." }];
  const type = TYPES.includes(d.type) ? d.type : "customer", ts = now();
  const refHost = (() => { try { return new URL(g("ref", 300)).hostname.replace(/^www\./, ""); } catch { return ""; } })();
  const row = { type, name, phone, email: g("email", 120), property: g("property", 120), message: g("message", 1000), experience: g("experience", 60), profession: g("profession", 100),
    source: manual ? "manual" : "website", status: "New", assigned: "", notes: "", created_at: ts, updated_at: ts,
    priority: "Normal", followup_at: "", contacted_at: "", page: g("page", 80), campaign: g("utm", 160) || (refHost && !/a1infratech/.test(refHost) ? "ref:" + refHost : ""), city: g("city", 80), lost_reason: "" };
  if (manual) { row.assigned = g("assigned", 60); }
  if (botFlag) { row.priority = "Low"; row.notes = `[${stamp()}] ⚠ Hidden spam-trap field was filled (browser autofill or a bot). Saved anyway so no real lead is lost - please check.\n`; }
  const since = new Date(Date.now() - 10 * 60 * 1000).toISOString().slice(0, 19);      // ignore double-submits / retries
  let dup = null; try { dup = (await sb(`?phone=eq.${encodeURIComponent(phone)}&type=eq.${type}&created_at=gte.${since}&select=id&limit=1`, { tries: 1 }))[0]; } catch {}
  if (dup) return [200, { ok: true, id: dup.id }];
  // same person enquiring again (within 120 days) -> keep one lead, add a note, bump priority to Hot, reopen if it was closed
  if (!manual) {
    let old = null; const from = new Date(Date.now() - 120 * 864e5).toISOString().slice(0, 19);
    try { old = (await sb(`?phone=eq.${encodeURIComponent(phone)}&type=eq.${type}&created_at=gte.${from}&select=id,status,notes&order=id.desc&limit=1`, { tries: 1 }))[0]; } catch {}
    if (old) {
      const line = `[${stamp()}] 🔁 Repeat enquiry${row.property ? " — " + row.property : ""}${row.message ? ": " + row.message.replace(/\s+/g, " ").slice(0, 160) : ""}\n`;
      const ch = { notes: (old.notes || "") + line, updated_at: ts, priority: "Hot" }; if (old.status === "Won" || old.status === "Lost") ch.status = "New";
      try { await sbWrite(`?id=eq.${old.id}`, "PATCH", ch); await notify({ ...row, id: old.id }, true); return [200, { ok: true, id: old.id, repeat: true }]; } catch {}
    }
  }
  let saved;
  try { saved = (await sbWrite("", "POST", row)).rows[0]; }
  catch (e) {
    console.error("LEAD_NOT_SAVED [" + (e.code || "?") + "] " + e.message + " | " + JSON.stringify(row));      // recoverable from Vercel > Logs
    if (E.LEAD_WEBHOOK_URL || E.TELEGRAM_BOT_TOKEN) { try { await notify({ ...row, message: "(NOT SAVED IN CRM) " + row.message }); return [200, { ok: true, queued: true }]; } catch {} }
    throw e;
  }
  if (!manual && !botFlag) await notify(saved || row);
  return [200, { ok: true, id: saved && saved.id }];
}
// safety net: a copy of every lead is sent to the backup webhook / logs before it is deleted
async function archive(rows) {
  if (!rows || !rows.length) return;
  console.log("LEAD_DELETED_BACKUP " + JSON.stringify(rows));
  if (E.LEAD_WEBHOOK_URL) { try { await withTimeout(fetch(E.LEAD_WEBHOOK_URL, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ deleted: true, rows }) })); } catch {} }
}
const guard = fn => async (req, res) => { try { await fn(req, res); } catch (e) { console.error(e); out(res, 500, { error: "Server error. Please try again." }); } };

module.exports = { archive, HINTS, SQL_FIX, SBU, SBK, out, body, sb, sbWrite, list, token, authed, isAdmin, same, findUser, throttle, now, stamp, digits10, create, guard, STATUSES, PRIORITIES, TYPES, NEW_COLS, USER, PASS, DEFAULT_PASS, USERS };
