# ScopeGuard — Live Demo Runbook

Target: **under 5:00**. Two windows, same browser profile. **L** = provider (left), **R** = client portal (right).
All UI labels are quoted in exact Hebrew from the code. Where the code differs from CLAUDE.md §6 there is a **⚠️ Note**.
**AI and transcription are LIVE** (gpt-4o, gpt-4o-transcribe with a speaker split). Speak the dialogue slowly and clearly.

---

## 0. Before going on stage (T-15 min)

- [ ] **Run it:** `npm run build && npm run demo` (production server with `--use-system-ca`, http://localhost:3000), or open the Vercel URL. Test the exact URL you will present.
- [ ] **Keys:** `.env.local` has `AZURE_OPENAI_ENDPOINT`, `AZURE_OPENAI_API_KEY`, `AZURE_OPENAI_DEPLOYMENT=gpt-4o`, `AZURE_SPEECH_KEY`, `AZURE_SPEECH_REGION`. No keys, or no network: `DEMO_FALLBACK=1`, or the **"מצב גיבוי (DEMO_FALLBACK)"** switch in the demo panel.
- [ ] **Corporate proxy blocks Azure** (TLS interception): use `npm run demo` (or set `NODE_OPTIONS=--use-system-ca`, Node >= 22.15). If Azure is still unreachable, use fallback mode.
- [ ] **Windows:** L = `/provider?demo=1`, R = `/portal/luna-2026` (or click **"פורטל הלקוח"** in the L header, which opens the portal in a new tab). **Same browser, same profile and origin**: the windows sync through localStorage. Demo mode is sticky (`?demo=1` once; `?demo=0` turns it off).
- [ ] **Mic and camera:** grant permission once beforehand (open any meeting page and allow the prompt). **Wear headphones**, because two tabs on one machine echo.
- [ ] **Reset:** in the L panel **"לוח בקרת דמו"** click **"איפוס נתוני הדמו"** (toast "נתוני הדמו אופסו"). Reload R.
- [ ] **Contract:** the wizard has **"השתמש בחוזה לדוגמה"**, so no file hunting. As a backup keep `fixtures/contract-he.pdf` in a known folder.
- [ ] **Zoom:** 100%, or 110–125% for a big room. The panel (bottom end corner of L) can be collapsed by clicking its header.
- [ ] **Guide:** every provider page has **"מסלול ההדגמה"** (9 steps, "X מתוך 9 שלבים בוצעו", **"הבא:"** with the next step). It is your on-screen cue card. Open it with its header. The header button **"איך זה עובד?"** is the 4-step explainer.
- [ ] **Dialogue:** `docs/demo-dialogue.md` on a third screen or printed. Do one dry read-through.
- [ ] Silence notification sounds, because the mic is live.

---

## 1. Steps

### Step 1 — Service template (20s)
- **Say:** "The provider defines the service once: what is counted and the default stages. Every new client starts from this."
- **Do** (L): nav **"תבנית שירות"** (or the guide button **"לתבנית השירות"**). Point at the quotas (**"פגישות פרונטליות"**, **"פגישות וידאו"**, **"שעות ייעוץ"**) and the stages (**"אבחון ואיסוף נתונים"**, **"בניית מודל תמחור"**, **"תוכנית תזרים"**, **"הטמעה ובקרה"**). Don't save.
- **Audience sees:** **"עריכת התבנית"**, **"שלבי ברירת מחדל"**, and the note that changes apply to new clients only.
- **If it fails:** reload. If the template looks edited, click **"ביטול"**, or reset from the panel.

### Step 2 — New client, AI reads the contract (45s)
- **Say:** "Upload the contract and the AI fills the template. What the contract doesn't state is left empty. It never guesses."
- **Do** (L): the dashboard greeting is **"שלום נועה 👋"**. Click **"לקוח חדש"** (also in the nav). It is a 3-step wizard (**"פרטי הלקוח"**, **"העלאת חוזה"**, **"בדיקה והשלמה"**).
  1. **"שם העסק / הלקוח"** = `מאפיית השדה בע"מ`, **"איש קשר"** = `רון אלון`, then **"המשך להעלאת חוזה"**. Both fields are required and not prefilled.
  2. Click **"השתמש בחוזה לדוגמה"** (it loads `contract-he.pdf` and runs the live AI). Or drop the file onto **"גררי לכאן את קובץ החוזה או לחצי לבחירה"** or click **"העלאת חוזה"**. A spinner says **"ה-AI קורא את החוזה…"**.
  3. In **"שלב 3 · בדיקה והשלמה"** the banner reads **"ניתוח AI חי — מתוך הקובץ שהועלה"**. The values are:

     | Field | Value from the contract |
     |---|---|
     | **"מחיר החבילה (₪)"** | **9,500** |
     | **"פגישות פרונטליות (פגישות)"** | **3** |
     | **"פגישות וידאו (פגישות)"** | **5** |
     | **"שעות ייעוץ (שעות)"** | **MISSING.** Marked **"חסר בחוזה — יש להשלים"**; the summary says "שדה אחד חסר — יש להשלים אותו." |
     | **"זמינות"** | א׳–ה׳ 09:00–17:00, response by WhatsApp or email within one business day |
     | **"כלול בשירות"** | 4 items (diagnosis, pricing model, cash-flow plan, rollout) |
     | **"לא כלול בשירות (גבולות גזרה)"** | 4 items (bookkeeping, social media, legal, packaging design) |

  4. Type `12` in **"שעות ייעוץ (שעות)"**. The note becomes **"הושלם ידנית"**. Click **"צור לקוח"**.
- **Audience sees:** toast "החוזה נותח — שדה אחד חסר", then `תיק הלקוח "מאפיית השדה בע"מ" נוצר`, then the client file.
- **If it fails:** the wizard falls back to the cached parse, with no error. The banner then reads **"תוצאה לדוגמה — לא מהקובץ שהועלה"**, so say "cached result" and carry on. Retry with **"העלאת חוזה אחר"**, or switch **"מצב גיבוי (DEMO_FALLBACK)"** on. If **"צור לקוח"** is disabled or errors, a name, contact or hours is empty (**"יש להשלים את השדות המסומנים"**).
- ⚠️ Note: live AI wording of the availability and scope lines may differ slightly from the fixture. The numbers (9,500 / 3 / 5 / hours missing) should match.

### Step 3 — Customize stages for this client only (20s)
- **Say:** "This client needs a credit-raising stage. I add it for them only. The template doesn't change."
- **Do** (L, tab **"שלבים ופגישות"** of the new client): click **"הוספת שלב ללקוח זה"**. **"שם השלב"** = `גיוס אשראי`, **"מיקום"** = any value (e.g. **"בסוף התהליך"**), then **"הוספה"**.
- **Audience sees:** toast `השלב "גיוס אשראי" נוסף ללקוח זה בלבד` / "תבנית השירות לא השתנתה.", and the stage with a **"מותאם ללקוח"** badge. Optional: open **"תבנית שירות"** and show it is unchanged.
- **If it fails:** retype and retry, or skip it. It is not needed later.

> ⚠️ Note (flow): the fixture contract creates a **new client** (מאפיית השדה). The seed client **סטודיו לונה** (token `luna-2026`, planned meeting `pm-4`) has the meeting to record and the portal on the right. **Steps 4–9 run on סטודיו לונה.** Go back via **"לוח בקרה"** and the Luna card button **"פתח תיק לקוח"**. CLAUDE.md §6 implies one client throughout.

### Step 4 — Record a meeting (~70s, ~60s of it reading aloud)
- **Say:** "Noa meets Dana. The recording duration goes straight into usage. Nobody types hours."
- **BEFORE recording, in the L panel click "ניצול ל-89%".** Check the panel's **"לקוח"** dropdown (shown once there are 2 clients) is on **סטודיו לונה**. Toast "הניצול הוקפץ ל-89%". It sets only **שעות ייעוץ** to 89.9%, so the recording crosses 90% and the step-8 reminder fires. Forgot? See step 8.
- **Do** (L): on Luna's file, tab **"שלבים ופגישות"**, card **"שלב 2: בניית מודל תמחור"**, section **"פגישות היועצת בשלב"**, row **"הצגת מודל התמחור"**: click **"התחל פגישת וידאו"**. (Shortcuts: the dashboard **"התחל פגישה"**, check it names סטודיו לונה, or the panel link **"להקלטת הפגישה הבאה"**.) The page shows the 3-step strip **"מה יקרה בפגישה"** and a tip with **"העתקת הקישור"** / **"פתיחת הפורטל"**.
  - **Path A, video (the wow):** click **"התחל שיחת וידאו"** on L. R shows the green card **"היועצת מחכה לך בפגישת וידאו"**, and the presenter clicks **"הצטרפות לפגישה"**. Recording starts automatically when R joins (**"מקליט את השיחה"**).
  - **Path B, safest (mic only):** click **"הקלטה ללא וידאו"** and allow the mic.
  - Then **read `docs/demo-dialogue.md` aloud, about 60s.** Noa speaks first. The first speaker is labeled the provider. Clear turns, no talking over each other. Click **"עצור"**.
- **Audience sees:** a red timer, then the toast **"השימוש עודכן"**, then **"תמלול"** and the card **"ניצול החבילה"** (פגישות וידאו +1, שעות ייעוץ + minutes).
- **If it fails:** mic error: **"נסה שוב"**, or **"המשך בלי מיקרופון"** (simulated recording, the timer still counts, so talk anyway for about 60s). R doesn't join: use Path B. Page says **"הפגישה כבר הוקלטה"**: reset (section 4).

> ⚠️ Note: CLAUDE.md says "התחל הקלטה", but `pm-4` is a **video** meeting, so the start button is **"התחל פגישת וידאו"**. **"התחל הקלטה"** is shown for in-person meetings (and **"התחל הקלטת שיחה"** for phone). The minimum recording counted is 1 minute.

### Step 5 — Transcript and AI tasks (25s)
- **Say:** "Live Hebrew transcript, and the AI pulls out only the client's explicit commitments, under this meeting."
- **Do** (L): wait. **"מתמלל…"** then **"מחלץ משימות…"**.
- **Audience sees:** **"תמלול"** with Noa / Dana bubbles, then **"משימות שחולצו"** with 2 tasks (**"באחריות הלקוח"**), badge **"מקור: AI חי"**:
  1. about **"לשלוח את נתוני העלויות של חומרי הגלם"**, due Sunday, **"חוסם את השלב"**.
  2. about **"לבחור שלוש סדנאות לפיילוט"**, due Thursday, not blocking.
  Then the summary **"הפגישה נשמרה בתיק הלקוח"** (usage line, "משימה חוסמת — השלב ממתין עכשיו ללקוח") with **"חזרה לתיק הלקוח"**. Toast "2 משימות נוספו לפורטל הלקוח". In the client file the tasks appear under **"משימות שנגזרו ללקוח"** with **"נגזר מ:"** the meeting.
- ⚠️ Note: with live AI, the exact task titles may differ from `fixtures/meeting.tasks.json` (the fixture is the fallback wording).
- **If it fails:** an amber banner **"התמלול החי לא זמין כרגע — מוצג תמלול לדוגמה, לא השיחה שהוקלטה."** means the cached transcript and tasks are shown (source **"מקור: מטמון"**). It is still the same 2 tasks, so say "cached" and carry on. If it hangs more than 10s, turn the fallback switch on and re-record.

### Step 6 — The client window updates live (20s)
- **Say:** "The client sees it right away: what's waiting for her, then stage, meeting and tasks. No refresh."
- **Do** (R, **"האזור האישי שלך"**): look. If R did not update, click the window once and wait 1–2s.
- **Audience sees:** the top card **"ממתין לך"** with the blocking task and the buttons **"ביצעתי"** / **"העלאת קובץ"**; the banner "משימה אחת ממתינה לך"; under **"המשימות שלי"** stage 2 **"בניית מודל תמחור"** with **"חסום — ממתין לך"**, and the new tasks (**"חדש"**, **"חוסמת את השלב"**) under **"הצגת מודל התמחור"**.
- **If it fails:** reload R (state is in localStorage). Check the same browser profile and origin (`localhost` and `127.0.0.1` are different origins).

### Step 7 — Client completes the blocking task (15s)
- **Say:** "The client ticks it and the provider's stage unblocks, live."
- **Do** (R): in the top card **"ממתין לך"** click **"ביצעתי"** on the blocking task. Then look at L (Luna's file, or the dashboard card).
- **Audience sees:** R toast **"מעולה! השלב שוחרר"**. L: the stage badge moves from **"חסום — ממתין ללקוח"** to **"בתהליך"**.
- **If it fails:** the button toggles, so check it didn't flip back (**"המשימה חזרה לרשימת הפתוחות"**). Reload L if it lags.

### Step 8 — Usage crosses 90%, then 100% (40s)
- **Say:** "At 90% a reminder and an email. At 100%, 'max reached' with Renew or End."
- **Do:**
  1. 90%: the toast already fired when the recording stopped (the 89% button was clicked in step 4). Message **"ניצלת 90% מבנק שעות הייעוץ"**. Click **"צפייה במייל"** in the toast and show **"תצוגה מקדימה של מייל"** (not really sent).
  2. 100%: in the L panel click **"ניצול ל-100%"** (toast "הניצול הוקפץ ל-100%", שעות ייעוץ only).
  3. R opens the max-reached email modal. Click **"חידוש החבילה"** (toast **"החבילה חודשה"**). L shows the error toast "סטודיו לונה הגיע/ה למכסה המלאה" with **"צפייה במייל"**.
- **Audience sees:** the hours meter goes full, then drops after renewal.
- **If it fails:**
  - **No 90% toast** (89% skipped, or a toast missed): click **"ניצול ל-90%"** in the panel (it fires the reminder directly when the recording already happened), or say "fired the same way" and go to 100%.
  - **No modal in R:** reload R. Reminders fire once per reset.
  - **Do not click "סיום ההתקשרות"** on stage (it completes every stage).

### Step 9 — Swap in-person to video with mutual approval (35s)
- **Say:** "The client asks to swap a unit, and it applies only after both sides approve."
- **Do:**
  1. (R) section **"שינוי אופן השירות"**, form **"בקשת החלפה בין מכסות"**: **"מ־"** = **"פגישות פרונטליות"**, **"ל־"** = **"פגישות וידאו"**, **"כמות"** = 1 (all preset). Click **"שליחת בקשה"** (toast "בקשת ההחלפה נשלחה ליועצת").
  2. (L) **"לוח בקרה"**, under **"בקשות החלפה ממתינות לאישורך"** click **"אישור"** (toast "ההחלפה אושרה — המכסות עודכנו"). The guide step button reads **"לאישור הבקשה"**.
- **Audience sees:** R shows "ממתין לאישור היועצת", then the meters on both windows update (in-person -1 remaining, video +1).
- **If it fails:** an error "נותרו רק N ב…" means in-person is used up. Check the balance; **"חידוש החבילה"** adds the package back. Reload R if the request doesn't appear on L.

> ⚠️ Note: the 100% button now touches **שעות ייעוץ** only, so the swap works with or without Renew. The 90% reminder fires at the end of step 4/5 (the recording crosses it), not in step 8 as such. Show the email then, or use **"ניצול ל-90%"**.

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

Tight. If late, **cut the dialogue to the first 40s** (both commitments are needed: raw-material costs by Sunday, three pilot workshops by Thursday) and skip step 3.

---

## 3. Panic buttons

| Failure | Fix |
|---|---|
| Any Azure call slow or failing | Panel switch **"מצב גיבוי (DEMO_FALLBACK)"** on. Cached results come back instantly. |
| Amber banner "התמלול החי לא זמין כרגע — מוצג תמלול לדוגמה" | Expected fallback: the sample transcript and the same 2 tasks are shown. Say "cached" and carry on. |
| Contract parse hangs | **"העלאת חוזה אחר"**, then **"השתמש בחוזה לדוגמה"**. |
| Mic blocked or no mic | **"נסה שוב"**, otherwise **"המשך בלי מיקרופון"**. |
| R doesn't join the video call | Stop, and use **"הקלטה ללא וידאו"** instead. |
| Transcript or tasks missing | Fallback switch on, reset (section 4), re-record. |
| R doesn't update | Reload R, and confirm the same browser profile and origin. |
| No 90% reminder | Panel **"ניצול ל-90%"**. Next time click **"ניצול ל-89%"** before recording. |
| Usage already too high | **"איפוס נתוני הדמו"**. The buttons only move usage up. |
| Swap rejected "נותרו רק N" | **"חידוש החבילה"**, then request again. |
| Panel not visible | Demo mode is off. Open `/provider?demo=1`. |
| Total meltdown | Reset, fallback on, jump to a step you can still show, narrate the rest from `fixtures/*`. |

---

## 4. Reset between rehearsals

1. L: panel **"איפוס נתוני הדמו"** (toast "נתוני הדמו אופסו"). It clears the store and the "already fired" reminders, and removes the client created in step 2.
2. Reload both L and R.
3. Check: the dashboard has only **סטודיו לונה**, `pm-4` is not recorded, no pending swaps, and **"מסלול ההדגמה"** progress is back to 0 (the guide derives it from the data).
4. Click **"ניצול ל-89%"** again only right before step 4.
5. Re-set **"מצב גיבוי (DEMO_FALLBACK)"** to what you want, because the switch persists in the browser.
6. Last resort: clear site data for localhost (`scopeguard-store` and `scopeguard-package-baseline` in localStorage) and reload.
