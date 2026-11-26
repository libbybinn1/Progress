# ScopeGuard — Pitch Outline (10 slides)

> Pitch language: **Hebrew**. Slide text is RTL. Stage directions are in [English brackets].
> Look: Heebo, background `#f8fafc`, primary indigo-600, amber for "blocked". Same look as the product (`docs/ScopeGuard-spec.html`).
> Total time: ~5 min including the live demo. Slide 5 is the demo; all the other slides are about 20 seconds each.
> Every `[X]` is a placeholder. Do not invent numbers before the pitch.

---

## 1. כותרת

**כותרת:** ScopeGuard: החוזה הופך לחי

- שומרים על ההיקף, בשביל שני הצדדים
- ליועצות, מנטוריות ומאמנות על ריטיינר
- חוזה, פגישות ומשימות במקום אחד

**הערת דובר:** שלום, אנחנו [שם הצוות]. ScopeGuard הופכת חוזה ייעוץ ממסמך PDF סטטי ללוח בקרה חי, שהיועצת והלקוח רואים יחד. בשלוש דקות הקרובות נראה איך.

**ויזואל:** [Logo + tagline on a light background. Right side: blurred screenshot of `/provider` dashboard.]

---

## 2. הבעיה

**כותרת:** כסף נשרף בין הפגישות

- "עוד שאלה קטנה": היקף שגדל בלי תמחור
- שעות וצריכה נעלמות, אף אחד לא סופר
- ללקוח אין שקיפות: כמה נשאר? מה כלול?
- ליועצת אין הוכחה: מי עיכב את התהליך?

**הערת דובר:** יועצת עסקית עובדת מול כל לקוח שבועות וחודשים בריטיינר קבוע, והחוזה נשאר במגירה. בפועל ההיקף גדל, השעות לא נספרות, ושני הצדדים מתוסכלים בלי נתונים. [X]% מהשעות הן חריגות: להחליף במספר מאומת, או להשמיט.

**ויזואל:** [Split diagram: left "contract PDF" (static), right "what really happened" (arrows of extra calls and tasks outside the box). Optional placeholder stat: "[X] שעות לא מחויבות בחודש".]

---

## 3. למי זה מיועד

**כותרת:** נותני שירות על תהליך

- יועצים עסקיים עם לקוחות על ריטיינר
- מנטורים ומאמנים שמלווים לאורך חודשים
- הלקוחות שלהם: צד שני בכל תהליך

**הערת דובר:** המשותף לכולם הוא שהשירות הוא תהליך ולא מוצר. יש מכסת שעות או פגישות, שלבים ומשימות לשני הצדדים. אצלם הבעיה כואבת במיוחד, ולכן התחלנו מהם.

**ויזואל:** [Three icons: consultant, mentor, coach, each with a small "client" icon beside it. Connected by a line to "תהליך".]

---

## 4. הפתרון

**כותרת:** החוזה הוא מקור האמת

- כלי תמלול יודעים מה נאמר
- כלי מעקב שעות יודעים כמה זמן עבר
- אנחנו יודעים אם זה כלול בחוזה

> שורת המפתח לשופטים (מהאפיון, מילה במילה):
> **"כלי תמלול יודעים מה נאמר, וכלי מעקב שעות יודעים כמה זמן עבר. אנחנו הראשונים שיודעים אם מה שנאמר בשיחה בכלל כלול בחוזה — ומתרגמים את זה לתרשים אבני דרך חי והוגן לשני הצדדים."**

**הערת דובר:** להקריא את המשפט כמו שהוא ולעצור רגע. אחר כך: "ועכשיו נראה את זה עובד, חי." [ראו שאלת דיוק 1 בדוח: חלק "כלול בחוזה" עדיין לא ב-build.]

**ויזואל:** [Three-column diagram: "תמלול" + "מעקב שעות" = "ScopeGuard", with the contract icon in the center. Under it: a milestone flow strip stage 1 → 4, one stage in amber.]

---

## 5. [LIVE DEMO] דמו חי

**כותרת:** דמו חי: יועצת ולקוח

[Setup: two browser windows side by side. Provider on the left (`/provider`), client on the right (`/portal/luna-2026`). Backup: `DEMO_FALLBACK=1` via `/provider?demo=1`.]

1. תבנית שירות: 3 סוגי מכסה ו-4 שלבים
2. העלאת חוזה PDF (מאפיית השדה): ה-AI ממלא, שעות ייעוץ חסרות מודגשות והיועצת משלימה
3. התאמת שלבים ללקוח: מוסיפים "גיוס אשראי", התבנית לא משתנה
4. הקלטת פגישה (~60 שניות): המשך נכנס למד הצריכה
5. תמלול בעברית, ו-AI מחלץ 2 משימות לתוך הפגישה הנכונה
6. חלון הלקוח מתעדכן חי: השלב "חסום — ממתין לך"
7. הלקוח מסמן משימה חוסמת, והשלב משתחרר אצל היועצת
8. צריכה חוצה 90%: תזכורת. ב-100%: מייל "מיצוי מכסה", והלקוח מחדש
9. הלקוח מבקש להמיר פגישה פרונטלית לוידאו, היועצת מאשרת, המדים מתעדכנים

**הערת דובר:** לא להסביר תוך כדי, רק להצביע על המסך. אם משהו נתקע: לעבור ל-fallback בלי לומר דבר, הנתונים נטענים מהמטמון.

**ויזואל:** [Full-slide "LIVE DEMO" marker with a large play icon. Behind it, a faded screenshot of both windows. Small beat checklist in a corner for the presenter only.]

---

## 6. מה אמיתי בדמו

**כותרת:** כל מה שרואים עובד באמת

- פענוח חוזה ב-AI: Azure OpenAI gpt-4o
- תמלול בעברית: Azure AI Speech he-IL
- משימות מחולצות אל הפגישה הנכונה
- סנכרון חי דו-צדדי ושלבים חוסמים

**הערת דובר:** ההקלטה מהמיקרופון, התמלול, החילוץ והשחרור של שלב חסום הם לוגיקה אמיתית ולא תמונות. את מה שלא נבנה עדיין נציג בשקף הבא, וברור מה הוא. [דיוק: הסנכרון החי הוא בין שני חלונות באותו דפדפן, בלי שרת.]

**ויזואל:** [Pipeline diagram: PDF → gpt-4o → template; mic → Speech he-IL → gpt-4o → tasks under meeting → portal. Green "real" badges. Screenshots: `/provider/clients/new` and `/portal/[token]`.]

---

## 7. מפת דרכים

**כותרת:** מה בא אחרי האקתון

- קליטת שיחות טלפון, ישירות לתמלול
- סיכום שבועי חכם ב-AI ללקוח וליועצת
- חלון קופץ "10 דקות לסיום" בפגישה
- פגישות וידאו WebRTC: עובדות בדמו, כאב-טיפוס

> [Visual cue: first three items labelled "בדרך" (roadmap). The fourth labelled "אב-טיפוס עובד". Do not present the first three as done.]

**הערת דובר:** שלוש היכולות הראשונות הן תכנון ולא קוד, ואנחנו אומרים את זה במפורש. פגישות הווידאו כבר עובדות בדמו כאב-טיפוס בין שני חלונות באותו דפדפן, והשמע המעורב מוקלט ונספר בצריכה.

**ויזואל:** [Horizontal timeline: "היום" (prototype) → "הבא" → "אחר כך". Icons: phone, calendar/summary, bell/timer, video camera. Optional screenshot: `/provider/meeting/[id]` of a video meeting, or the collapsible video card in `/portal/luna-2026`.]

---

## 8. טכנולוגיה

**כותרת:** מהיר, עברי, ועמיד בתקלות

- Next.js, TypeScript ו-Tailwind, RTL מלא
- Azure OpenAI gpt-4o: חוזים ומשימות
- Azure AI Speech he-IL: תמלול והפרדת שני דוברים
- כל קריאה חיה עם גיבוי מוכן

> [Callout]: **"כשל על הבמה אף פעם לא מציג שגיאה"**

**הערת דובר:** כל קריאה ל-Azure עטופה בתשובה שמורה. אם הרשת נופלת, מתג אחד מגיש את המטמון מיידית והמשתמש לא רואה שגיאה. המפתחות נשארים בצד השרת בלבד.

**ויזואל:** [Architecture diagram: Browser (Next.js, Zustand + localStorage) → Route Handlers → Azure OpenAI / Azure Speech. A dashed arrow from each to "fallback fixtures" with a switch labelled `DEMO_FALLBACK`.]

---

## 9. מודל עסקי ושוק

**כותרת:** SaaS חודשי לנותני שירות

- מנוי חודשי לכל יועצת: [X] ₪
- שוק יעד בישראל: [X] נותני שירות
- הרחבה: תוספות (Add-on) כעמלת הכנסה
- אסטרטגיה: מיועצים לכל עסק מבוסס ריטיינר

**הערת דובר:** התמחור הוא [X] ₪ לחודש, והוא מכוסה מתוספת אחת שנתפסת במקום שעות חינם. גודל השוק הוא [X] נותני שירות בישראל, ולא נציג מספר שלא בדקנו. [להשלים לפני הפיץ' או להשמיט.]

**ויזואל:** [Simple 3-step funnel icon: "יועצת" → "לקוחות" → "תוספות". Empty placeholder boxes with `[X]`. Do not insert real figures without a source.]

---

## 10. בקשה, צוות ותודה

**כותרת:** מצטרפים אלינו?

- בקשה: [פיילוט עם X יועצות / חונכות / משאבים]
- צוות: [שמות ותפקידים]
- QR לדמו החי ולקוד
- תודה!

**הערת דובר:** לסיים בבקשה אחת ברורה, ואחר כך תודה. להשאיר את ה-QR על המסך בזמן השאלות.

**ויזואל:** [Team photo or four avatars, QR code to the Vercel demo, logo. Closing line: "ScopeGuard — כל שעה נספרת, לשני הצדדים."]
