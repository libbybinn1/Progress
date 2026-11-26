# ScopeGuard — Hackathon Build Guide for Claude Code

> This file sits at the repo root. Every Claude Code session reads it first.
> **Mode: HACKATHON.** The goal is the best possible **live demo**, built as fast as possible. There is no DB and no production concerns.
> Code, comments and commits are **English**.

> ## 🇮🇱 THE SITE IS IN HEBREW
> The entire product is **Hebrew-first and right-to-left**, for Israeli service providers and their clients.
> - Every user-facing string is Hebrew: buttons, labels, errors, toasts, emails, empty states and placeholders. There is no English UI and no i18n layer.
> - Every layout is RTL, and so is every AI output shown to users (task titles, summaries).
> - Dates are DD.MM.YYYY, currency is ₪, and the week starts on Sunday.
> - English terms appear only where they are a product name (WebRTC, PDF). Wrap them in `<bdi>`.
> - A screen with English UI text or LTR layout is **not done**.

---

## 0. Golden rules (read before every task)

1. **The live demo is the product.** If a feature isn't in the demo script (§6), don't build it.
2. **There is no DB.** All data comes from `src/data/mockData.ts`. Runtime changes live in one Zustand store (`src/store/useAppStore.ts`), persisted to `localStorage`.
3. **`src/types.ts` and `src/data/mockData.ts` are the shared contract.**
   - Only the **integrator** (Dev A / lead) changes them.
   - If you need a change, write it under "Requests" in `STATUS.md` and keep working with a local stub.
4. **Every live call has a fallback.** Every Azure call is wrapped with a cached response, and a `DEMO_FALLBACK=1` switch serves the cache instantly. On stage, a failure must never show an error.
5. **Update `STATUS.md` at the end of every task**: what's done, which components and exports exist, and what's blocked.
6. **Small commits and frequent merges.** Merge to `main` at least every 2–3 hours. Before every merge, run `npm run build`.
7. Every screen must be RTL and match the visual spec in `docs/ScopeGuard-spec.html`. Ask the `rtl-ui-reviewer` agent to check new screens.

---

## 1. Product in one paragraph

ScopeGuard is for **service providers whose service spans a process**: business consultants, mentors and coaches who accompany a client for weeks or months.
- The provider defines a **service template** once: quota types (in-person meetings, video meetings, consulting hours) and default stages.
- Each client's contract fills the template using AI.
- Each **stage** lists the provider's meetings and their mode: in-person, video or phone.
- Meetings are recorded in the app. Their duration counts toward that client's usage automatically.
- The transcript is mined for **client tasks**, which are placed **under that meeting**.
- In the client portal, the client sees their tasks grouped **stage → meeting → tasks**. Finishing a blocking task unblocks the stage live.
- Reminders fire by count or percent. At 100%, the client gets a "max reached" email with Renew / End.
- Swapping in-person for video requires both sides to approve.

---

## 2. Real vs. staged

| Feature | Demo | How |
|---|---|---|
| Contract upload → AI fills template | **REAL** | Azure OpenAI `gpt-4o`, structured JSON. Fallback: `fixtures/contract.parsed.json` |
| Record meeting (mic, audio only) → duration → usage | **REAL** | Browser `MediaRecorder`. Duration comes from the recording. |
| Transcription (Hebrew) | **REAL** | Azure AI Speech, `he-IL`, server-side. Fallback: `fixtures/meeting.transcript.json` |
| AI extracts client tasks → under that meeting | **REAL** | Azure OpenAI. Fallback: `fixtures/meeting.tasks.json` |
| Client portal updates live when the provider adds tasks / the client completes one | **REAL (same browser)** | Provider and client run in two tabs and share the Zustand store via the `storage` event (BroadcastChannel). No backend needed. |
| Blocking task → stage blocked → client completes → stage unblocks | **REAL (local)** | Store logic |
| Usage meters per quota type | **REAL (local)** | Computed from the store |
| Reminder rules (count / percent) | **STAGED-LOGIC** | Rules are evaluated in the store. The "email" is an in-app toast plus an email preview modal. Nothing is really sent. |
| Max-reached email with Renew / End | **STAGED** | Email preview modal. The buttons update the store. |
| Swap in-person → video with mutual approval | **REAL (local)** | Store logic across the 2 tabs |
| Add-on proposal | **STAGED** | Pre-written add-on, approved in one click |
| Video meeting (WebRTC) | **STRETCH (P1)** | Only if time allows: embed a prebuilt room (Daily / LiveKit). Otherwise show the "Start video meeting" button and run the same recording flow. |
| Phone calls, weekly AI summary, 10-min-before-end popup | **SLIDE ONLY** | Do not build. |

---

## 3. Stack

- **Next.js (App Router) + TypeScript + Tailwind + shadcn/ui.**
  - Set `<html lang="he" dir="rtl">`.
  - Use logical classes only: `ps-*`, `pe-*`, `ms-*`, `me-*`, `start-*`, `end-*`. Never `pl` / `pr` / `left` / `right`.
  - Font: Heebo or Assistant (`next/font/google`).
- **State:** Zustand with `persist` (localStorage), plus cross-tab sync.
- **AI and Speech:** Next.js Route Handlers under `src/app/api/*`. Keys are read server-side from `.env.local` and must never reach the client.
- **Deploy:** Vercel. Also be able to run the demo from `localhost` as a backup.

`.env.example`:
```
AZURE_OPENAI_ENDPOINT=
AZURE_OPENAI_API_KEY=
AZURE_OPENAI_DEPLOYMENT=gpt-4o
AZURE_SPEECH_KEY=
AZURE_SPEECH_REGION=
DEMO_FALLBACK=0
```

---

## 4. Shared types (integrator creates these in hour 1)

```ts
// src/types.ts
export type MeetingMode = 'in_person' | 'video' | 'phone';
export type QuotaKey = 'in_person' | 'video' | 'consult_hours';

export interface QuotaType { key: QuotaKey; labelHe: string; unit: 'meeting' | 'hour'; }
export interface TemplateStage { id: string; order: number; title: string; }
export interface ServiceTemplate { id: string; name: string; quotaTypes: QuotaType[]; stages: TemplateStage[]; }

export interface Contract {
  id: string; clientId: string; price: number;
  quotas: Record<QuotaKey, number | null>;        // null = missing → highlight for the provider
  availability: string; scopeIncluded: string[]; scopeExcluded: string[];
}

export type StageStatus = 'completed' | 'active' | 'blocked_by_client' | 'upcoming';
export interface Stage { id: string; contractId: string; order: number; title: string; status: StageStatus; isCustom: boolean; }

export interface PlannedMeeting { id: string; stageId: string; title: string; mode: MeetingMode; done: boolean; }
export interface Meeting {
  id: string; contractId: string; stageId: string; plannedMeetingId?: string;
  mode: MeetingMode; startedAt: string; durationMinutes: number;
  transcript?: { speaker: 'provider' | 'client'; text: string }[];
}

export interface Task {
  id: string; contractId: string; stageId: string; meetingId?: string;
  owner: 'provider' | 'client'; title: string; dueDate?: string;
  status: 'todo' | 'done'; isBlocking: boolean; source: 'ai' | 'manual';
}

export interface UsageEvent { id: string; contractId: string; quota: QuotaKey; amount: number; meetingId?: string; at: string; }
export interface ReminderRule { id: string; quota: QuotaKey; kind: 'count' | 'percent'; threshold: number; messageHe: string; }
export interface SwapRequest {
  id: string; contractId: string; from: QuotaKey; to: QuotaKey; amount: number;
  requestedBy: 'provider' | 'client'; providerApprovedAt?: string; clientApprovedAt?: string;
  status: 'pending' | 'approved' | 'rejected';
}
export interface Client { id: string; name: string; contactName: string; portalToken: string; }
```

Derived values live in selectors only, in `src/store/selectors.ts`. They are never stored:
- Remaining per quota = contract quota − sum of usage events, plus approved swaps.
- Real hourly rate = price / total hours. **Provider screens only.**

---

## 5. Routes

```
/                         → redirect to /provider
/provider                 dashboard: clients, meters, open blocking tasks
/provider/template        service template (quota types + default stages)
/provider/clients/[id]    tabs: Stages & meetings | Contract | Usage & reminders
/provider/clients/new     upload contract → AI fill → review missing fields
/provider/meeting/[id]    live recording screen (timer, stop, then transcript + extracted tasks)
/portal/[token]           client portal: balance, stages → meetings → tasks, swap requests, max-reached modal
```

---

## 6. Live demo script (the definition of done)

Run it in two browser windows side by side: provider on the left, client on the right.

1. **Template:** 3 quota types and 4 default stages.
2. **New client:** upload `fixtures/contract-he.pdf`. The AI fills the template. One field is highlighted as missing, and the provider fills it in.
3. **Customize stages:** add "גיוס אשראי" for this client only. The template is unchanged.
4. **Record a meeting** (~60s, a real conversation from `docs/demo-dialogue.md`). Stop. The timer value goes into usage, and the video/in-person meter rises.
5. **Transcript appears.** The AI extracts 2 client tasks and places them **under this meeting**. One of them is blocking.
6. **Client window updates live:** stage → meeting → the 2 new tasks. The stage shows "חסום — ממתין לך".
7. **The client marks the blocking task done.** The stage unblocks on the provider screen.
8. **Usage crosses 90%** → a reminder toast and an email preview. Push to 100% (seed button) → "max reached" email with Renew / End. The client clicks Renew.
9. **Swap:** the client requests in-person → video. The provider approves. The meters update.

A hidden **demo control panel** at `/provider?demo=1` can: reset the store, jump usage to 89% or 100%, and toggle `DEMO_FALLBACK`.

---

## 7. Split for 3 devs + integrator

| Who | Slice | Files owned |
|---|---|---|
| **A: Lead / Integrator** (the "mega-brain" session) | Hour 1: skeleton, `types.ts`, `mockData.ts`, store and selectors, routing, layout, theme. Then: template screen, contract upload + AI parse, stages tab, merges, demo control panel | `src/types.ts`, `src/data/*`, `src/store/*`, `src/app/provider/template`, `src/app/provider/clients/new`, `src/app/api/parse-contract` |
| **B: Meetings & AI** | Recording screen (MediaRecorder + timer), `/api/transcribe` (Azure Speech he-IL), `/api/extract-tasks`, writing usage events + tasks to the store, all fallbacks and fixtures | `src/app/provider/meeting/*`, `src/app/api/transcribe`, `src/app/api/extract-tasks`, `src/lib/recording/*`, `fixtures/*` |
| **C: Client & Engagement** | Client portal (stage → meeting → tasks, complete/unblock), meters component, reminder engine + toasts + email preview modals, swap request/approve on both sides | `src/app/portal/*`, `src/components/meters/*`, `src/lib/reminders/*`, `src/components/swap/*` |

Shared UI primitives (`src/components/ui/*`, generated by shadcn) belong to A. Ask before changing them.

---

## 8. AI prompts (keep each in its own file)

- `src/lib/ai/prompts/parseContract.ts`: given the template's quota keys + contract text → JSON `{ price, quotas: {in_person, video, consult_hours}, availability, scopeIncluded[], scopeExcluded[] }`. **Return `null` for anything not explicitly stated. Never guess.**
- `src/lib/ai/prompts/extractTasks.ts`: given a diarized Hebrew transcript → JSON `[{ title, owner:'client', dueDateText?, isBlocking }]`. Include only explicit client commitments, phrased as short Hebrew imperatives.
- Validate every response with Zod. On failure: retry once, then serve the fallback fixture.

---

## 9. Definition of done for any task
- `npm run build` passes, and the page works RTL at 1280px and 390px.
- The relevant step of the demo script (§6) works with `DEMO_FALLBACK=0` **and** `=1`.
- `STATUS.md` is updated.
