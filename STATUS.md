# STATUS.md

> Update at the end of every task (CLAUDE.md rule 5): what's done, which components/exports exist, what's blocked.
> Requests for `src/types.ts` / `src/data/mockData.ts` / `src/store/*` changes go under **Requests** — only Dev A edits those.

_Last updated: 2026-11-26 — Dev A (integrator), hour 1_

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

### `src/store/useAppStore.ts` — `useAppStore`, `STORE_KEY`, `newId(prefix)`, types `AppData` / `AppState` / `AppActions`
Actions: `resetStore`, `setTemplate`, `addClient`, `upsertContract`, `updateContract`, `createStagesFromTemplate`, `addCustomStage(contractId, title, afterOrder?)`, `setStageStatus`, `addPlannedMeeting`, `setPlannedMeetingDone`, `addMeeting`, `updateMeeting`, `addUsageEvents([...])`, `addTasks([...])`, `setTaskStatus`, `requestSwap`, `approveSwap(id, 'provider'|'client')`, `rejectSwap`.
- `addTasks` / `setTaskStatus` **auto-recompute stage blocking**: an open blocking client task → stage `blocked_by_client`; when it's done → back to `active`.
- `requestSwap` auto-approves for the requesting side; status becomes `approved` once both sides approve.
- Persisted to localStorage (`scopeguard-store`); synced across tabs via the `storage` event (`src/store/crossTabSync.ts`, mounted once by `src/components/StoreSync.tsx` in the root layout). Hydration happens after mount (`skipHydration`), so the first render always shows seed data.

### `src/store/selectors.ts` — pure `(state, …args)` functions
`selectClient`, `selectClientByToken`, `selectContract`, `selectContractForClient`, `selectStagesForContract` (sorted), `selectPlannedMeetingsForStage`, `selectMeetingsForStage`, `selectMeetingForPlanned`, `selectTasksForMeeting`, `selectTasksForStage(s, stageId, owner?)`, `selectOpenBlockingTasks(s, contractId?)`, `selectPendingSwaps`, `selectUsed`, `selectSwapDelta`, `selectTotal`, `selectRemaining`, `selectUsedPercent`, `selectQuotaSummary` (meter rows), `selectMissingQuotaKeys`, `selectRealHourlyRate` (**provider screens only**).
> ⚠️ Zustand v5: selectors that return arrays/objects must be wrapped: `useAppStore(useShallow((s) => selectTasksForMeeting(s, id)))` (`import { useShallow } from 'zustand/react/shallow'`). Primitive results don't need it.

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
- **Requests:** none. There are no store changes. B or C write usage from `onEnded`.

## In progress / next (Dev A)
- Template screen, contract upload + `/api/parse-contract`, client stages tab, demo control panel (`/provider?demo=1`).

## Parallel work
- **WebRTC video (P1 stretch):** merged into main (see section above). Next: Dev B mounts `<VideoCall role="provider">` in `/provider/meeting/[id]` for video meetings and records `getMixedAudioStream`; Dev C mounts the client side in the portal. **Only Dev B writes usage** (from the recording duration), so nothing is counted twice. Use headphones in the demo (echo).

## Blocked / missing
- **GitHub remote:** `gh` was not authenticated on the lead machine, so the private repo `scopeguard` is not created or pushed yet.
- **Kit files not received:** `docs/demo-dialogue.md` (needed by B for step 4), `fixtures/contract-he.pdf` (step 2). Original STATUS.md was not in the kit — this file replaces it.
- **Corporate network:** TLS interception breaks Node HTTPS (e.g. `npx shadcn add`). Workaround: `NODE_OPTIONS=--use-system-ca` (Node ≥ 22.15).

## Requests (to Dev A)
_None yet._
