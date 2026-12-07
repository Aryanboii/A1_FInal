# A1 Infratech CRM — setup guide (10 minutes, one time)

All website forms (property enquiry, channel partner, job application on /hiring) send the lead to the **CRM at `/crm`**.
Leads are stored in a **cloud database (Supabase)** — not in the browser — so they are still there after refresh, next day, or on another phone.

## 1. Create the database (free)
1. Go to supabase.com → sign up → **New project** (any name, choose a region near India, set a database password).
2. Open **SQL Editor → New query**, paste everything from the file `supabase.sql`, press **Run**. (Safe to run again later.)
3. Open **Project Settings → API**. Copy the **Project URL** and the **secret key** (`sb_secret_...`, or the legacy `service_role` key). Do **not** use the publishable/anon key.

## 2. Connect it to the website (Vercel)
Vercel → your project → **Settings → Environment Variables** (Production) and add:

| Name | Value |
|---|---|
| `SUPABASE_URL` | Project URL from step 1 |
| `SUPABASE_SERVICE_KEY` | secret key from step 1 |
| `CRM_USER` | your login name, e.g. `admin` |
| `CRM_PASS` | a strong password (**required – do not leave the default**) |
| `CRM_USERS` | optional team logins: `pallavi:pass1,sanjay:pass2,hari:pass3` |
| `SITE_URL` | `https://www.a1infratech.in` |

Then **Deployments → Redeploy**.

## 3. Check that it works
1. Open `https://YOUR-DOMAIN/crm` and sign in.
2. Tap **⋮ → Check connection**. You should see "Database connected". (Or open `/api/health` while logged in: `"ok": true, "wrote": true` means the website forms can save leads.)
3. Submit a test enquiry on the website. It must appear in the CRM within seconds (the CRM refreshes itself every 15 seconds).

## 4. Instant alerts on your phone (strongly recommended)
Telegram (free, 3 minutes):
1. In Telegram open **@BotFather** → `/newbot` → copy the **token**.
2. Make a group with your team, add the bot, send any message.
3. Open `https://api.telegram.org/bot<TOKEN>/getUpdates` and copy the `"chat":{"id": ...}` number (groups are negative, e.g. `-100123…`).
4. In Vercel add `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID`, redeploy.
Every new lead now arrives on Telegram with **Call / WhatsApp / Open CRM** links. Optional: `RESEND_API_KEY` + `LEAD_EMAIL_TO` for e-mail alerts.

## 5. Put the CRM on every phone
Open `https://YOUR-DOMAIN/crm` in Chrome (Android) or Safari (iPhone) → menu → **Add to Home screen**. It opens like an app, and shows the last saved leads even with no internet. In the CRM tap **⋮ → new-lead sound & alerts** to hear a sound when a lead arrives while the CRM is open.

## How the team uses it
* **Today** tab = your work list: overdue follow-ups, follow-ups due today, and **new leads nobody has contacted yet** (oldest first, with waiting time).
* Tabs **Buyers / Partners / Hiring** keep the three lead types separate; **All** shows everything. The number on a tab = leads not contacted yet.
* On every lead: big **Call** and **WhatsApp** buttons. After a call the CRM asks "How did the call go?" and updates the status + sets the next follow-up for you.
* Status flow — Buyers: New → Contacted → Interested → Follow-up → Site Visit → Negotiation → **Booked**. Partners: … → Meeting → **Onboarded**. Hiring: … → Interview → **Hired**. "Lost" asks for a reason.
* **✓ Contacted** badge shows who/when was contacted; **⚠ Not contacted** shows leads still waiting.
* Same person enquires again → no duplicate; the old lead gets a "🔁 Repeat enquiry" note and becomes **Hot**.
* **Insights** shows leads per day, sources (Google/Facebook ads via `utm_` links), project interest, first-response time and team performance.
* Admin (CRM_USER) can export all leads to CSV (**⋮ → Export**) and delete. Team members from `CRM_USERS` cannot delete/export.

## Keeping leads safe
* Leads live in Supabase. Export a CSV from the CRM every week and keep it in Google Drive.
* Free Supabase projects **pause after 7 days with no activity**. Using the CRM or receiving leads counts as activity; if you ever see "project paused", press *Restore* in Supabase — no data is lost.
* Extra copy of every lead: set `LEAD_WEBHOOK_URL` to a Make.com / Zapier / Google Apps Script URL that appends a row to a Google Sheet.
* If the database is ever down, the website form stores the enquiry in the visitor's phone and re-sends it automatically, and the alert (Telegram / e-mail / webhook) still reaches you.

## Run locally
`npm install` is not needed. `node dev.js` serves the site at http://localhost:3000 (set the same variables in your shell first).

## v4 update: lead safety + new CRM look
* **No lead is dropped silently.** The hidden spam-trap field no longer discards a lead: it is saved with priority *Low* and a note "Hidden spam-trap field was filled" (no Telegram alert), so real people whose browser autofilled it are never lost.
* **Offline / outage proof.** If the database or the visitor's network fails, the form shows "saved" and keeps the lead on the phone, re-sending automatically (4 s, 8 s, 12 s ... then every minute, when the tab returns, and when the phone is back online) until the server accepts it. Telegram / webhook still fire if the DB is down.
* Rate limit raised to 100 submissions / hour / IP (mobile carriers share IPs), database writes retry 3 times.
* **Deleting is backed up.** Before an admin deletes a lead, a copy is sent to `LEAD_WEBHOOK_URL` (if set) and written to the Vercel log (`LEAD_DELETED_BACKUP`).
* CRM refreshes every 6 seconds (and instantly when you open the tab or the phone reconnects). New files: `crm-v4.css`, `crm-v4.js`, `app-v3.js`, `hiring-v3.js` (new names so browsers never show stale cached versions).
* Strongly recommended: set `LEAD_WEBHOOK_URL` (Google Sheet backup) and the Telegram variables, then open `/api/health` while logged in - it must say `"ok": true, "wrote": true`.
