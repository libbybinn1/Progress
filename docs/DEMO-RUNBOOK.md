# ScopeGuard — Live Demo Runbook

Target: **under 5:00**. Two windows, same browser profile. **L** = provider (left), **R** = client portal (right).
All UI labels are quoted in exact Hebrew from the code. Where the code differs from CLAUDE.md §6 there is a **⚠️ Note**.

---

## 0. Before going on stage (T-15 min)

- [ ] **Run it:** `npm run build && npm run demo` (http://localhost:3000). `demo` adds `--use-system-ca`, which the AudioCodes network needs for live Azure calls, or open the Vercel URL. Test the exact URL you will present.
- [ ] **Keys:** `.env.local` has `AZURE_OPENAI_ENDPOINT`, `AZURE_OPENAI_API_KEY`, `AZURE_OPENAI_DEPLOYMENT=gpt-4o`, `AZURE_SPEECH_KEY`, `AZURE_SPEECH_REGION`. Without keys, set `DEMO_FALLBACK=1`, or flip the **"מצב גיבוי (DEMO_FALLBACK)"** switch in the demo panel.
- [ ] **Corporate proxy blocks Azure** (TLS interception): start the server with `NODE_OPTIONS=--use-system-ca` (Node >= 22.15). If Azure is still unreachable, use fallback mode. The AI badge will then read **"מקור: מטמון"** instead of **"מקור: AI חי"**, and that is fine.
- [ ] **Windows:** L = `/provider?demo=1`, R = `/portal/luna-2026`. **Same browser, same profile**, because the two windows sync through localStorage and the `storage` event. Incognito or a second profile will not sync.
- [ ] **Mic and camera:** grant permission once beforehand (open `/provider/meeting/pm-4`, allow the prompt). **Wear headphones**, because two tabs on one machine cause WebRTC echo.
- [ ] **Reset:** in the L demo panel click **"איפוס נתוני הדמו"** (toast "נתוני הדמו אופסו"). Reload R after it.
- [ ] **PDF ready:** `fixtures/contract-he.pdf` in a known folder (the repo's `fixtures/`). Open the file dialog once so it remembers the folder. `contract-he.txt` also works.
- [ ] **Zoom:** 100% on L and R. Use 110–125% if the room is large, and check that the demo panel (bottom end corner of L) does not cover content. It collapses by clicking its header **"לוח בקרת דמו"**.
- [ ] **Demo script:** `docs/demo-dialogue.md` open on a third screen or printed. Do one dry read-through of the dialogue.
- [ ] **Do not enable** "do not disturb" exceptions for Teams or Slack. Close notification sounds, because the mic is live.

> Note: demo mode is sticky. Opening `/provider?demo=1` once turns the panel on, and it stays on across all provider screens. `?demo=0` turns it off.

---

## 1. Steps

### Step 1 — Service template (20s)
- **Say:** "The provider defines the service once: what is counted and the default stages. Every new client starts from this."
- **Do** (L): nav **"תבנית שירות"**. Point at the 3 quotas (**"פגישות פרונטליות"**, **"פגישות וידאו"**, **"שעות ייעוץ"**) and the 4 stages (**"אבחון ואיסוף נתונים"**, **"בניית מודל תמחור"**, **"תוכנית תזרים"**, **"הטמעה ובקרה"**). Don't save.
- **Audience sees:** "שלבי ברירת מחדל" with 4 rows, and the note that changes apply to new clients only.
- **If it fails:** reload. If the template looks edited, click **"ביטול שינויים"**, or reset from the panel.

### Step 2 — New client, AI reads the contract (45s)
- **Say:** "Upload the contract and the AI fills the template. What the contract doesn't state is left empty. It never guesses."
- **Do** (L): nav **"לקוח חדש"**.
  1. Fill **"שם העסק / הלקוח"** = `מאפיית השדה בע"מ` and **"איש קשר"** = `רון אלון`. They are not prefilled and are required.
  2. Drop `fixtures/contract-he.pdf` onto **"גררי לכאן את קובץ החוזה או לחצי לבחירה"**, or click **"העלאת חוזה"** and pick it. A spinner shows **"מנתח את החוזה…"**.
  3. In **"בדיקת הנתונים שחולצו"** the values are:

     | Field | Value from the contract |
     |---|---|
     | **"מחיר החבילה (₪)"** | **9,500** |
     | **"פגישות פרונטליות (פגישות)"** | **3** |
     | **"פגישות וידאו (פגישות)"** | **5** |
     | **"שעות ייעוץ (שעות)"** | **MISSING.** Highlighted **"חסר בחוזה — יש להשלים"** |
     | **"זמינות"** | א׳–ה׳ 09:00–17:00, response by WhatsApp or email within one business day |
     | **"כלול בשירות"** | 4 items (diagnosis, pricing model, cash-flow plan, rollout) |
     | **"לא כלול בשירות (גבולות גזרה)"** | 4 items (bookkeeping, social media, legal, packaging design) |

  4. Type `12` in **"שעות ייעוץ (שעות)"**. The note becomes **"הושלם ידנית"**. Click **"צור לקוח"**.
- **Audience sees:** toast "החוזה נותח — שדה אחד חסר", then toast `תיק הלקוח "מאפיית השדה בע"מ" נוצר`, then the client file opens.
- **If it fails:** the wizard falls back to `fixtures/contract.parsed.json` automatically, with no error shown. Otherwise turn on **"מצב גיבוי (DEMO_FALLBACK)"** and click **"העלאת חוזה אחר"** to retry. If the file dialog misbehaves, use `fixtures/contract-he.txt`. If **"צור לקוח"** is disabled, the name, contact or hours is empty (**"יש למלא שם לקוח ואיש קשר"**).

### Step 3 — Customize stages for this client only (20s)
- **Say:** "This client needs a credit-raising stage. I add it for them only. The template doesn't change."
- **Do** (L, tab **"שלבים ופגישות"** of the new client): click **"הוספת שלב ללקוח זה"**. **"שם השלב"** = `גיוס אשראי`, **"מיקום"** = any value (e.g. **"בסוף התהליך"**), then **"הוספה"**.
- **Audience sees:** toast `השלב "גיוס אשראי" נוסף ללקוח זה בלבד` / "תבנית השירות לא השתנתה.", and the stage with a **"מותאם ללקוח"** badge. Optional: open **"תבנית שירות"** and show it is still 4 stages.
- **If it fails:** retype the name. If the stage didn't save, reload and retry. It is not needed for the later steps.

> ⚠️ Note (flow): the fixture contract creates a **new client** (מאפיית השדה). The seed client **סטודיו לונה** (token `luna-2026`, planned meeting `pm-4`) is the one that has the meeting to record and the portal on the right. **Steps 4–9 run on סטודיו לונה.** Go back to it via **"לוח בקרה"** > **"לתיק הלקוח"** on the Luna card, or via the panel link **"להקלטת הפגישה הבאה"** (see Step 4). This is not in CLAUDE.md §6, which implies one client throughout.

### Step 4 — Record a meeting (~70s, of which about 60s is reading aloud)
- **Say:** "Noa meets Dana. The recording duration goes straight into usage. Nobody types hours."
- **BEFORE recording, in the L panel click "ניצול ל-89%".** Make sure the panel's **"לקוח"** dropdown (shown once there are 2 clients) is on **סטודיו לונה**, then click it. Toast "הניצול הוקפץ ל-89%". This sets only **שעות ייעוץ** to 89.9% (8.99 of 10 h), so a ~1-minute recording crosses 90% in step 8. If you forget it, the step-8 90% reminder will not fire. Use **"ניצול ל-89%"** again. It only moves up, and if usage is already past that it shows "הניצול כבר ב-89% או מעל".
- **Do** (L): panel link **"להקלטת הפגישה הבאה"** (opens `/provider/meeting/pm-4`, **"הצגת מודל התמחור"**, a video meeting). Click **"הקלטה ללא וידאו"** and allow the mic. **Read `docs/demo-dialogue.md` aloud, about 60s.** Noa speaks first, and the first speaker is labeled as the provider. Presenter plays both roles with clear turns. Click **"עצור"**.
- **Audience sees:** a red recording timer, then after stop the toast **"השימוש עודכן"** and the card **"ניצול החבילה"** (פגישות וידאו +1, שעות ייעוץ + minutes).
- **If it fails:** mic denied or an error: click **"נסה שוב"**, or **"המשך בלי מיקרופון"** (simulated recording, the timer still counts. Let it run about 60s and talk anyway). If the meeting says **"הפגישה כבר הוקלטה"**, reset (section 5) and start again.

> ⚠️ Note: CLAUDE.md says "התחל הקלטה", but `pm-4` is a **video** meeting, so the UI shows **"הקלטה ללא וידאו"** instead. **"התחל הקלטה"** appears only for in-person and phone meetings. The recording is mic-only here. The WebRTC call card (**"התחל שיחת וידאו"**) is optional, so ignore it unless you rehearsed it. Minimum recording counted is 1 minute.

### Step 5 — Transcript and AI tasks (25s)
- **Say:** "Hebrew transcript, and the AI pulls out only the client's explicit commitments, under this meeting."
- **Do** (L): wait, no click. **"מתמלל…"** then **"מחלץ משימות…"**.
- **Audience sees:** card **"תמלול"** with Noa / Dana bubbles, then **"משימות שחולצו"**, 2 tasks, badge **"באחריות הלקוח"**:
  1. **"לשלוח את נתוני העלויות של חומרי הגלם"** — עד יום ראשון — **"חוסם את השלב"**.
  2. **"לבחור שלוש סדנאות לפיילוט"** — עד יום חמישי — not blocking.
  Toast "2 משימות נוספו לפורטל הלקוח", "השלב ממתין עכשיו ללקוח". A badge shows **"מקור: AI חי"** or **"מקור: מטמון"**.
- **If it fails:** the system serves `fixtures/meeting.transcript.json` and `fixtures/meeting.tasks.json` by itself. If it hangs more than 10s, turn on **"מצב גיבוי (DEMO_FALLBACK)"** and re-record, or move on and say "cached result".

### Step 6 — The client window updates live (20s)
- **Say:** "The client sees it right away: stage, then meeting, then the tasks. No refresh."
- **Do** (R): look at `/portal/luna-2026`. No click needed. If R did not update, click the window once and wait 1-2s.
- **Audience sees:** banner **"משימה אחת ממתינה לך"**, **"שלבי הליווי"** stage 2 **"בניית מודל תמחור"** with **"חסום — ממתין לך"** and the message **"השלב ממתין להשלמת המשימה שלך"**. Under **"הצגת מודל התמחור"** are the 2 new tasks (**"חדש"** badge), and the blocking one has **"⏸️ חוסם את השלב"**.
- **If it fails:** reload R (the state is in localStorage). Check R and L are in the same browser profile and the same origin (`localhost` vs `127.0.0.1` are different origins).

### Step 7 — Client completes the blocking task (15s)
- **Say:** "The client ticks it and the provider's stage unblocks, live."
- **Do** (R): click the checkbox row **"לשלוח את נתוני העלויות של חומרי הגלם"**. Then look at L, tab **"שלבים ופגישות"** (or the dashboard card).
- **Audience sees:** R toast **"מעולה! השלב שוחרר"**, the badge turns **"שחרר את השלב"**. L: the stage moves from **"חסום — ממתין ללקוח"** to **"בתהליך"**.
- **If it fails:** the row toggles both ways, so click it again if it flipped back. Reload L if it lags.

### Step 8 — Usage crosses 90%, then 100% (40s)
- **Say:** "At 90% a reminder and an email. At 100%, 'max reached' with Renew or End."
- **Do:** (the 89% button was already clicked in step 4, and the recording pushed hours past 90%.)
  1. 90%: the toast fires **right after the recording stops in step 4/5**, on both L and R. Click **"צפייה במייל"** in the toast, or recall it. The message is **"ניצלת 90% מבנק שעות הייעוץ"**. Show the **"תצוגה מקדימה של מייל"** modal ("המייל לא נשלח בפועל").
  2. 100%: in L panel click **"ניצול ל-100%"** (toast "הניצול הוקפץ ל-100%", שעות ייעוץ only).
  3. In R the **max-reached** email modal opens. Click **"חידוש החבילה"** (toast **"החבילה חודשה"**). L shows an error toast "סטודיו לונה הגיע/ה למכסה המלאה" with **"צפייה במייל"**.
- **Audience sees:** the meters go full, then fall back after renewal (the package size is added again).
- **If it fails:**
  - **No 90% toast:** the 89% button was skipped or a toast was missed. Click **"ניצול ל-90%"**: it fires the 90% reminder right away, with no re-recording needed.
  - **No modal in R:** reload R. Reminders fire once per reset.
  - **Do not click "סיום ההתקשרות"** on stage (it completes every stage).

> ⚠️ Note: the 90% toast fires during step 4/5, not in step 8 as such, because the recording is what crosses 90%. Mention "reminder at 90%" while showing the email right after step 5 if you want a clean story, or show it with its toast action in step 8. The two meeting quotas stay low until the **100%** button, because the 89% button only touches **שעות ייעוץ**.

### Step 9 — Swap in-person to video with mutual approval (35s)
- **Say:** "The client asks to swap a unit, and it applies only after both sides approve."
- **Do:**
  1. (R) in **"החלפת סוג פגישה"** the form **"בקשת החלפה בין מכסות"** is preset: **"מ־"** = **"פגישות פרונטליות"**, **"ל־"** = **"פגישות וידאו"**, **"כמות"** = 1. Click **"שליחת בקשה"** (toast "בקשת ההחלפה נשלחה ליועצת").
  2. (L) go to **"לוח בקרה"**. Under **"בקשות החלפה ממתינות לאישורך"** click **"אישור"** (toast "ההחלפה אושרה — המכסות עודכנו").
- **Audience sees:** R shows the pending line "ממתין לאישור היועצת"; after approval the meters on both windows update (in-person -1 remaining, video +1).
- **If it fails:** the error **"נותרו רק 0 ב…"** should not occur now (the 100% button touches שעות ייעוץ only). If it does, reset and redo from step 4, or click **"חידוש החבילה"** and request again.

> Note: the 100% button applies to שעות ייעוץ only, so in-person is not exhausted and the swap works with or without **"חידוש החבילה"** (Renew is optional for step 9). The panel caption reads "שעות ייעוץ בלבד · 89% לפני ההקלטה, 90% אחריה".

---

## 2. Timing (target < 5:00)

| # | Step | Seconds | Running |
|---|---|---|---|
| 1 | Template | 20 | 0:20 |
| 2 | New client + AI contract | 45 | 1:05 |
| 3 | Custom stage | 20 | 1:25 |
| 4 | Record (reading aloud ~60s) | 70 | 2:35 |
| 5 | Transcript + tasks | 25 | 3:00 |
| 6 | Client window live | 20 | 3:20 |
| 7 | Client completes the task | 15 | 3:35 |
| 8 | 90% / 100% / Renew | 40 | 4:15 |
| 9 | Swap + approval | 35 | 4:50 |

Tight. If late, **cut the dialogue to the first 40s** (at least both commitments are needed: raw-material costs by Sunday, three pilot workshops by Thursday), and skip the optional template walk-through in step 3.

---

## 3. Panic buttons

| Failure | Fix |
|---|---|
| Any Azure call is slow or fails | Panel switch **"מצב גיבוי (DEMO_FALLBACK)"** on. It serves the cached fixtures instantly. |
| Contract parse hangs | Click **"העלאת חוזה אחר"** and re-upload, or use `fixtures/contract-he.txt`. |
| Mic blocked or no mic | **"נסה שוב"**, otherwise **"המשך בלי מיקרופון"**. |
| Transcript or tasks missing | Fallback switch on, then reset (section 4) and re-record. |
| R does not update | Reload R, and confirm the same browser profile and origin. |
| No 90% reminder | Click **"ניצול ל-90%"**. It fires immediately. |
| Client still shows the call after you stop recording | Expected: the provider side ends the call when recording stops. The client clicks **"סיים שיחה"**. |
| Video call dropped mid-recording | Don't reconnect. Press **"עצור"** and continue; the fixtures cover the transcript and tasks. |
| Usage already at 100%, a mistake | **"איפוס נתוני הדמו"**. The buttons only move usage up. |
| Swap rejected "נותרו רק N" | Check the in-person balance; **"חידוש החבילה"** adds the package back, then request again. |
| Panel not visible | Demo mode is off. Open `/provider?demo=1` (`?demo=0` turns it off). |
| Total meltdown | Reset, turn on fallback, jump to the step you can still show, and narrate the rest from `fixtures/*`. |

---

## 4. Reset between rehearsals

1. L: open `/provider?demo=1`, click **"איפוס נתוני הדמו"** (toast "נתוני הדמו אופסו"). This clears the store and the "already fired" reminders. It also removes the client created in step 2.
2. Reload both L and R (R: `/portal/luna-2026`).
3. Check: the dashboard has only **סטודיו לונה**, `pm-4` is not recorded, and no pending swaps.
4. Click **"ניצול ל-89%"** again only right before step 4, not during reset.
5. Re-set **"מצב גיבוי (DEMO_FALLBACK)"** to what you want, because the switch persists in the browser.
6. Last resort: clear site data for localhost (`scopeguard-store` and `scopeguard-package-baseline` in localStorage), and reload.
