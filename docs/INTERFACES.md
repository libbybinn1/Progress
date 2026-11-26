# Cross-slice interfaces (integrator-owned)

These are fixed signatures, so slices can build in parallel. Implement **exactly** these exports in the files you own. Import the other slices' exports by these paths even if the file doesn't exist yet: it will exist at integration.

Read first: `CLAUDE.md` (rules, §6 demo script), `STATUS.md` (store actions, selectors, seed ids), `src/types.ts`, `src/data/mockData.ts`, `src/store/useAppStore.ts`, `src/store/selectors.ts`.

## Routes & ids
- `/provider/meeting/[id]`: **`id` = `PlannedMeeting.id`** (e.g. `pm-4`). The stages tab links each not-done planned meeting to it ("הקלטת פגישה").
- `/portal/[token]`: `Client.portalToken` (seed `luna-2026`).
- `/provider/clients/[id]`: `Client.id` (seed `c-1`).

## Components (all `"use client"`, named exports)

| Path | Export | Props | Owner |
|---|---|---|---|
| `src/components/meters/QuotaMeters.tsx` | `QuotaMeters` | `{ contractId: string; audience: 'provider' \| 'client'; compact?: boolean }` | C1 |
| `src/components/stages/StageStatusBadge.tsx` | `StageStatusBadge` | `{ status: StageStatus; audience: 'provider' \| 'client' }` (client sees "חסום — ממתין לך", provider sees "חסום — ממתין ללקוח") | C1 |
| `src/components/swap/SwapRequestForm.tsx` | `SwapRequestForm` | `{ contractId: string; requestedBy: 'provider' \| 'client' }` | C2 |
| `src/components/swap/SwapApprovals.tsx` | `SwapApprovals` | `{ contractId: string; side: 'provider' \| 'client' }`: lists swaps waiting for this side, with approve/reject; renders nothing if there are none | C2 |
| `src/components/reminders/ReminderWatcher.tsx` | `ReminderWatcher` | `{ audience: 'provider' \| 'client'; contractId?: string }`: evaluates `reminderRules` on usage changes and fires a toast plus an email-preview modal. On the client side at 100%, it shows the "max reached" email with חידוש / סיום. The integrator mounts it in the provider and portal layouts. | C2 |
| `src/components/video/VideoCall.tsx` | `VideoCall` | already exists, see STATUS.md | — |

## Non-component exports
- `src/lib/reminders/state.ts` → `resetFiredReminders(): void`. This clears which reminders have already fired. The demo panel's reset calls it. (C2)
- `src/lib/demo/fallbackClient.ts` → `apiFetch(url, init)`, `isDemoFallbackOn()`, `setDemoFallback(on)`. **Use `apiFetch` for every `/api/*` call.** (exists)
- `src/lib/demo/fallbackServer.ts` → `withFallback(req, live, fixture, { requiredEnv })` → `{ data, source: 'live' | 'fallback', error? }`. **Every route handler returns this shape and never errors to the UI.** (exists)
- `src/lib/ai/azureOpenAI.ts` → `chatJSON({ system, user, schema })` and `AZURE_OPENAI_ENV`. Zod validation plus one retry. (exists)
- `src/lib/format.ts` → `formatDateHe`, `formatILS`, `formatDuration`. (exists)

## API routes
| Route | Request | `data` in response | Owner |
|---|---|---|---|
| `POST /api/parse-contract` | `multipart/form-data` with `file` (PDF or .txt) | `{ price: number \| null, quotas: { in_person, video, consult_hours: number \| null }, availability: string \| null, scopeIncluded: string[], scopeExcluded: string[] }` | A2 |
| `POST /api/transcribe` | `multipart/form-data` with `audio` (webm/opus blob), `durationSeconds` | `{ transcript: { speaker: 'provider' \| 'client'; text: string }[] }` | B |
| `POST /api/extract-tasks` | JSON `{ transcript }` | `{ tasks: { title: string; owner: 'client'; dueDateText?: string; isBlocking: boolean }[] }` | B |

## Domain rules (from STATUS.md DECISIONs)
- **Recording a meeting** is done by B, and nobody else writes usage for it. B calls:
  - `addMeeting`
  - `setPlannedMeetingDone`
  - `addUsageEvents`: `+1` on the mode quota (in_person or video), plus `durationMinutes/60` on `consult_hours`. Phone meetings write hours only.
  - then, after transcription, `updateMeeting` with the transcript, then `addTasks`. Tasks use `owner: 'client'`, `source: 'ai'`, and the meeting's `meetingId` and `stageId`.
- **Blocking** is automatic in the store (`addTasks` / `setTaskStatus`). Don't set `blocked_by_client` by hand.
- **Max reached:**
  - **Renew** (DECISION) = `updateContract` with every non-null quota increased by its original package size, so the package is bought again. Then toast "החבילה חודשה".
  - **End** = mark every non-completed stage `completed` with `setStageStatus`, then toast "ההתקשרות הסתיימה".
- **Real hourly rate** appears only under `src/app/provider/**`, never in the portal or in shared components rendered with `audience='client'`.

## Rules for parallel agents
- Edit **only** the files your slice owns. Do **not** edit:
  - `src/types.ts`, `src/data/*`, `src/store/*`
  - `src/components/ui/*`, `src/lib/demo/*`, `src/lib/ai/azureOpenAI.ts`
  - `src/app/layout.tsx`, `src/app/provider/layout.tsx`, `src/app/portal/layout.tsx`
  - `STATUS.md`, `package.json`
  If you need a change to any of these, describe it in your final report.
- **No `npm install`, no `npm run build`, no `next dev`.** Other agents share this checkout. Verify with `npx tsc --noEmit` and `npx eslint <your files>`, and fix errors only in files you own. Errors from files that other slices haven't written yet are expected.
- **No git commands.** The integrator commits.
- Hebrew UI, RTL, logical classes only (`ps/pe/ms/me/start/end`, `text-start/end`). Dates DD.MM.YYYY, ₪. Wrap English product names in `<bdi>`. Use shadcn components from `@/components/ui/*`: button, card, badge, progress, tabs, dialog, input, label, textarea, select, switch, separator, scroll-area, sonner (`import { toast } from "sonner"`).
- Store usage: `useAppStore(useShallow(s => selectX(s, id)))` for selectors that return **filtered entity arrays**. A selector that builds **new objects**, such as `selectQuotaSummary` or `.map(x => ({…}))`, loops forever under `useShallow`. For those, select `JSON.stringify(...)` and `JSON.parse` it in `useMemo`.
- Visual reference: `docs/ScopeGuard-spec.html`. Use slate neutrals, indigo-600 primary, amber for blocked (`bg-warning text-warning-foreground border-warning-border`), emerald for done, rose for over-quota, `rounded-xl` cards.
- Mark anything not specified with `// DECISION:`.
