# STATUS.md

> Update at the end of every task (CLAUDE.md rule 5): what's done, which components/exports exist, what's blocked.
> Requests for `src/types.ts` / `src/data/mockData.ts` / `src/store/*` changes go under **Requests** — only Dev A edits those.

_Last updated: 2026-11-27 — Dev A (integrator). All demo slices built by parallel agents; integration QA in progress._

## Done

### Dev A — hour 1 (skeleton) ✅
- **Stack:** Next.js 16.4 (App Router, Turbopack) + TypeScript + Tailwind 4 + shadcn/ui (`base-nova`, `rtl: true`). `npm run build` and `npm run lint` pass.
- **RTL / Hebrew:** `<html lang="he" dir="rtl">`, `DirectionProvider direction="rtl"`, Heebo via `next/font/google` (`--font-sans`), `Toaster dir="rtl"`.
- **Theme** (`src/app/globals.css` `:root`): spec palette — slate neutrals, `primary` = indigo-600, `accent` = indigo-50, radius `0.75rem` (rounded-xl). Extra tokens `bg-warning` / `text-warning-foreground` (amber) for "חסום — ממתין לך".
- **Routes** (§5), all empty pages with a Hebrew title:
  | Route | Owner |
  |---|---|
  | `/` → 307 redirect to `/provider` (in `next.config.ts`) | A |
  | `/provider` | A |
  | `/provider/template` | A |
  | `/provider/clients/[id]` | A |
  | `/provider/clients/new` | A |
  | `/provider/meeting/[id]` | **B** |
  | `/portal/[token]` (seed token: `luna-2026`) | **C** |
- **Layouts:** `src/app/provider/layout.tsx` (header + provider nav), `src/app/portal/layout.tsx` (header, no provider nav).
- **RTL review** (`rtl-ui-reviewer`, layout + placeholders): 0 must-fix. All 5 should-fix items applied: active nav state with `aria-current` (`src/components/layout/AppNav.tsx`), nav fits at 390px, Toaster forced to light, amber tokens moved to amber-100/200 (`bg-warning`, `border-warning-border`, `text-warning-foreground`), `font-mono` fixed.
- **Kit:** `CLAUDE.md`, `docs/ScopeGuard-spec.html` (visual spec), `docs/product-spec-v2.he.md`, `docs/ScopeGuard-spec.he.pdf`, `.claude/agents/rtl-ui-reviewer.md`, `.env.example`.

## Exports you can use

### `src/types.ts` — exactly §4.

### `src/data/mockData.ts`
`provider` (נועה ברק), `serviceTemplate` (3 quota types, 4 stages), `clients` (`c-1` סטודיו לונה / דנה לוי, token `luna-2026`), `contracts` (`ct-1`: ₪12,000, quotas in_person 4 / video 6 / consult_hours 10), `stages` (`st-1` completed, `st-2` active, `st-3`/`st-4` upcoming), `plannedMeetings` (`pm-1`…`pm-8`, 2 per stage; **`pm-4` "הצגת מודל התמחור" (video, st-2) is the one to record live**), `meetings` (`mt-1`…`mt-3`), `tasks` (`t-1`…`t-4`, no open blocker), `usageEvents` (seed: in_person 2/4, video 1/6, hours 6/10), `reminderRules` (`r-1`…`r-4`), `swapRequests` (empty), `initialData`.
- **Extra demo clients (v2 seed):**
  - `c-2` קפה גליל בוטיק (`galil-2026`, hours at 85%, amber)
  - `c-3` טק-סולושנס (`techsol-2026`, just started)
  - `c-4` סטודיו נשימה (`neshima-2026`, stage 2 **blocked** by `t-42`)
  - All stay below every reminder threshold, so nothing fires on load or reset, and `c-1` stays first for the demo.
  - The persisted store is now `version: 2`, with `migrate` → fresh seed, so old localStorage is replaced automatically.

### `src/store/useAppStore.ts` — `useAppStore`, `STORE_KEY`, `newId(prefix)`, types `AppData` / `AppState` / `AppActions`
Actions: `resetStore`, `setTemplate`, `addClient`, `upsertContract`, `updateContract`, `createStagesFromTemplate`, `addCustomStage(contractId, title, afterOrder?)`, `setStageStatus`, `addPlannedMeeting`, `setPlannedMeetingDone`, `addMeeting`, `updateMeeting`, `addUsageEvents([...])`, `addTasks([...])`, `setTaskStatus`, `requestSwap`, `approveSwap(id, 'provider'|'client')`, `rejectSwap`.
- `addTasks` / `setTaskStatus` **auto-recompute stage blocking**: an open blocking client task → stage `blocked_by_client`; when it's done → back to `active`.
- `requestSwap` auto-approves for the requesting side; status becomes `approved` once both sides approve.
- Persisted to localStorage (`scopeguard-store`); synced across tabs via the `storage` event (`src/store/crossTabSync.ts`, mounted once by `src/components/StoreSync.tsx` in the root layout). Hydration happens after mount (`skipHydration`), so the first render always shows seed data.

### `src/store/selectors.ts` — pure `(state, …args)` functions
`selectClient`, `selectClientByToken`, `selectContract`, `selectContractForClient`, `selectStagesForContract` (sorted), `selectPlannedMeetingsForStage`, `selectMeetingsForStage`, `selectMeetingForPlanned`, `selectTasksForMeeting`, `selectTasksForStage(s, stageId, owner?)`, `selectOpenBlockingTasks(s, contractId?)`, `selectPendingSwaps`, `selectUsed`, `selectSwapDelta`, `selectTotal`, `selectRemaining`, `selectUsedPercent`, `selectQuotaSummary` (meter rows), `selectMissingQuotaKeys`, `selectRealHourlyRate` (**provider screens only**).
> ⚠️ Zustand v5:
> - **Filtered entity arrays** need `useShallow`: `useAppStore(useShallow((s) => selectTasksForMeeting(s, id)))`.
> - Selectors that **build new objects** (`selectQuotaSummary`, `.map(x => ({…}))`) **loop forever** under `useShallow`. Select `JSON.stringify(...)` instead and `JSON.parse` it in `useMemo`, as `src/components/meters/QuotaMeters.tsx` does.
> - Primitive results need nothing.

### Other
- `src/lib/format.ts`: `formatDateHe(iso)` → DD.MM.YYYY, `formatILS(n)` → ₪, `formatDuration(sec)` → mm:ss.
- `src/components/layout/PageTitle.tsx`, `src/components/layout/AppHeader.tsx`.
- shadcn UI (`src/components/ui/*`, owned by A, ask before changing): `button`, `card`, `badge`, `progress`, `tabs`, `dialog`, `sonner` (Toaster already mounted; call `toast()` from `sonner`), `direction`.

## DECISIONs taken (not defined in CLAUDE.md)
- `cacheComponents` / `partialPrefetching` **off** (`next.config.ts`): all data is client-side; avoids Suspense/params rules and `<Activity>` keeping hidden routes (and the mic) mounted.
- A recorded meeting writes **two** usage events: `+1` on its mode quota and `+durationMinutes/60` on `consult_hours` (phone → hours only).
- Reminder `kind: 'count'` = fire when **remaining ≤ threshold**; `'percent'` = fire when **used % ≥ threshold**.
- Swaps are 1:1 in units.
- Real hourly rate = price / sum of `consult_hours` usage.
- Cross-tab sync uses the native `storage` event (not BroadcastChannel).
- No `Provider` type in §4 → `MockProvider` interface lives in `mockData.ts`.
- `rtl-ui-reviewer` agent was not in the kit → written from CLAUDE.md rules.
- Dates stored as ISO strings; formatted at render.

## WebRTC (stretch) — merged from feat/webrtc-video
Native browser WebRTC between **two tabs of the same browser** (the demo setup). No Daily/LiveKit, no backend: signaling goes over `BroadcastChannel` (`scopeguard-webrtc:<roomId>`). The provider always sends the offer, and whoever starts first waits.
- **Files**
  - `src/lib/webrtc/signaling.ts`: `SignalingChannel(roomId, role)`, `CallRole`, `SignalMessage`, `randomId`, `isSignalingSupported`. Messages: join/offer/answer/ice/leave, tagged with role + a random peer id (new on every start).
  - `src/lib/webrtc/useVideoCall.ts`:
    - `useVideoCall({ roomId, role })` returns `{ status, localStream, remoteStream, start, hangUp, toggleMic, toggleCam, micOn, camOn, error, isStarting, audioOnly }`.
    - `getMixedAudioStream(local, remote)` returns one audio `MediaStream` for `MediaRecorder`. `stopMixedAudioStream(stream)` closes its AudioContext.
    - Types: `VideoCallStatus`, `CallRole`.
  - `src/components/video/VideoCall.tsx`: `<VideoCall roomId role onStreamsReady? onEnded? />`. The remote video is large and the local preview small. Controls: התחל שיחת וידאו / השתק / כבה מצלמה / סיים שיחה. The UI shows the Hebrew status and a live timer.
  - `src/app/dev/video/page.tsx` + `DevVideoCall.tsx`: a temporary test page.
- **Integration (B: `/provider/meeting/[id]` with role `provider`; C: portal with role `client`)**
  - Use the **contract id** as `roomId` (e.g. `ct-1`) so both sides meet.
  - `onStreamsReady({ local, remote })` fires when the call connects. To record it, call `const mixed = getMixedAudioStream(local, remote); new MediaRecorder(mixed)`, and when recording stops, call `stopMixedAudioStream(mixed)`.
  - `onEnded(durationSeconds)` fires on hang-up, and on unmount after a connected call. The duration counts connected time only and can be 0. Feed it into usage the same way as a recorded meeting.
  - If the camera is denied, the call falls back to audio only and shows a notice. If the mic fails too, the component shows a Hebrew error.
- **Test:** run `npm run dev`. Open `/dev/video?role=provider` and `/dev/video?role=client` in **two tabs of the same browser**, then click "התחל שיחת וידאו" in both, in either order. Use headphones, because two tabs on one machine echo. `?room=` overrides the default `ct-1`.
- **Usage:** only the meeting recorder (B) writes usage, never `onEnded`.

## Demo slices (built 2026-11-27, in parallel against `docs/INTERFACES.md`)
| Slice | Route / files | Notes |
|---|---|---|
| A1 dashboard | `/provider`; `src/components/dashboard/*` | KPIs (real hourly rate "🔒 פרטי"), client cards with meters + current stage, open blockers, provider swap approvals |
| A1 demo panel | `/provider?demo=1`; `src/components/demo/*` | reset (store + fired reminders), **89.9% on consult_hours** (so the live 1-min recording crosses 90% → r-1), 100% on all quotas, `DEMO_FALLBACK` switch, portal link, next-recording link |
| A2 template | `/provider/template`; `src/components/template/*` | edit quota labels, stages (rename, add, delete, reorder) → `setTemplate` |
| A2 new client | `/provider/clients/new`; `src/components/contract/*`; `POST /api/parse-contract`; `src/lib/ai/prompts/parseContract.ts` | PDF/TXT → `unpdf` → gpt-4o → Zod; null fields highlighted amber. Fixtures: `fixtures/contract-he.{txt,pdf}` (מאפיית השדה / רון אלון, ₪9,500, 3 in-person, 5 video, **consult hours missing**), `contract.parsed.json` |
| A3 client file | `/provider/clients/[id]`; `src/components/client-file/*` | tabs שלבים ופגישות / חוזה / ניצול ותזכורות; add custom stage (template untouched), record links, tasks under meetings, null-quota inline edit, usage log, swaps |
| B meeting | `/provider/meeting/[id]` (id = planned meeting); `src/components/meeting/*`, `src/lib/recording/*`; `POST /api/transcribe` (Azure fast transcription he-IL + diarization), `POST /api/extract-tasks` | Mic recording, or video via `<VideoCall>` + mixed audio. On stop: meeting + usage (`+1` mode, `min/60` hours, min 1 min), then transcript, then AI tasks auto-added → stage blocks. `docs/demo-dialogue.md` + `fixtures/meeting.{transcript,tasks}.json` |
| C1 portal | `/portal/[token]`; `src/components/portal/*`; `src/components/meters/QuotaMeters.tsx`; `src/components/stages/StageStatusBadge.tsx` | stage → meeting → tasks, live highlight of new tasks, complete → "מעולה! השלב שוחרר", swap section, collapsible video card. No price/hourly data |
| C2 engagement | `src/lib/reminders/*`, `src/components/reminders/ReminderWatcher.tsx`, `src/components/email/*`, `src/components/swap/*` | rules engine + fired-state (`scopeguard-reminders-fired`), toasts + email preview, client max-reached modal: **חידוש** (adds the package again) / **סיום** (completes stages), add-on card, swap request/approve. Watchers mounted in provider + portal layouts |

Shared helpers (integrator): `src/lib/demo/fallbackClient.ts` (`apiFetch`, switch), `src/lib/demo/fallbackServer.ts` (`withFallback`; every route returns `{ data, source, error? }` with status 200), `src/lib/ai/azureOpenAI.ts` (`chatJSON`, Zod + 1 retry).

Declutter pass 2026-11-27 (user feedback: "very packed"):
- **Dashboard:** a clean client list; the demo guide is one slim line, shown only in demo mode; demo controls in one dropdown.
- **Client file:** only the current stage expanded, simple rows.
- **Portal:** greeting → "ממתין לך" → my stage → compact balance.
- **Template and wizard:** lighter.
- **Video:** when the provider ends the call, the client's call ends too.
- D2 and D3 were stopped at the user's request ("finish") during their last screenshot round. Their work builds, lints and renders with no console errors; the full browser QA was not rerun after this pass.

Verified 2026-11-27:
- `tsc`, `lint` and `build` pass.
- **§6 steps 1–9 PASS** in headless Edge driven over CDP. Provider and client tabs share one profile, with a fake mic and camera, running on fixtures. A regression pass after the fixes also passed.
- No console errors or hydration warnings on any page. No horizontal scroll at 390px.
- Reviews done: `rtl-ui-reviewer` (all findings fixed) and a cross-slice logic review (all demo-relevant findings fixed).

Demo docs: `docs/DEMO-RUNBOOK.md` (presenter script, panic buttons), `docs/pitch-outline.md` (10-slide Hebrew pitch).
- Demo-panel order: press **89%** *before* recording, or **90%** after it.
- The 100% button and Renew affect consult hours only. Renew re-buys the whole package, by design.

Open:
- **Azure OpenAI is live (2026-11-27):** resource `contractpulse-openai-atara`, deployment `gpt-4o`, key in `.env.local` (gitignored).
  - `/api/parse-contract` on `fixtures/contract-he.pdf` → `source: live`, ₪9,500 / 3 in-person / 5 video, **consult_hours null** (correct), availability and scope correct, about 3.5s.
  - `/api/extract-tasks` on the demo transcript → `source: live`, the same 2 tasks, blocking flag correct.
  - **On the corporate network, start with `npm run demo` (prod) or `npm run dev:corp`.** These add `--use-system-ca`; without it Azure calls fail silently and the routes serve fixtures.
- **Live transcription (2026-11-27):** `/api/transcribe` → `gpt-4o-transcribe` on a separate resource (`AZURE_STT_ENDPOINT` / `AZURE_STT_API_KEY`, East US 2, `language=he`), then gpt-4o splits the text into provider/client turns (`src/lib/speech/azureOpenAITranscribe.ts`).
  - Verified with real Hebrew audio (Windows TTS voice "Asaf", 22s): `source: live` in 7.5s, speakers split correctly. `/api/extract-tasks` on that transcript is also live and returns the 2 tasks with the blocking flag correct.
  - Azure AI Speech (`AZURE_SPEECH_KEY/REGION`) is still supported as the second engine.
  - **If transcription fails, the meeting screen shows an amber "מוצג תמלול לדוגמה" warning.** The sample is never presented as the real conversation.
- The pitch judge line claims scope detection the demo doesn't show (team decision).
- Two edge cases are documented in the runbook: a WebRTC reconnect mid-recording loses the client's audio, and near-simultaneous writes in both tabs mean the last writer wins.

## Blocked / missing
- **GitHub remote:** `gh` was not authenticated on the lead machine, so the private repo `scopeguard` is not created or pushed yet.
- **Transcription from the browser recorder** (webm/opus from MediaRecorder) has not yet been tested end to end with a real mic. The WAV path is verified.
- **Corporate network:** TLS interception breaks Node HTTPS (e.g. `npx shadcn add`). Workaround: `NODE_OPTIONS=--use-system-ca` (Node ≥ 22.15).

## Requests (to Dev A)
_None yet._
