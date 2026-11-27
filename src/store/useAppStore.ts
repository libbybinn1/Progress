// src/store/useAppStore.ts
// The single runtime store. Seeded from mockData, persisted to localStorage, synced across tabs
// (see crossTabSync.ts). Shared contract — owned by the integrator (Dev A).
//
// Rules:
//  - Store only raw entities. Derived values (remaining, %, hourly rate…) live in selectors.ts.
//  - Never put functions/Dates/class instances in state — it must survive JSON round-trips.

import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { initialData, type InitialData } from '@/data/mockData';
import type {
  Client,
  Contract,
  Meeting,
  PlannedMeeting,
  ReminderRule,
  ServiceTemplate,
  Stage,
  StageStatus,
  SwapRequest,
  Task,
  UsageEvent,
} from '@/types';

export const STORE_KEY = 'scopeguard-store';

export type AppData = InitialData;

export interface AppActions {
  /** Restore the seed data (demo control panel). */
  resetStore: () => void;

  // Template
  setTemplate: (template: ServiceTemplate) => void;

  // Clients & contracts
  addClient: (client: Client) => void;
  upsertContract: (contract: Contract) => void;
  updateContract: (contractId: string, patch: Partial<Omit<Contract, 'id'>>) => void;
  /** Copy the template's default stages onto a contract (new-client flow). Returns the created stages. */
  createStagesFromTemplate: (contractId: string) => Stage[];

  // Stages
  /** Add a client-specific stage. Inserted after `afterOrder` (default: at the end). The template is untouched. */
  addCustomStage: (contractId: string, title: string, afterOrder?: number) => Stage;
  setStageStatus: (stageId: string, status: StageStatus) => void;

  // Meetings
  addPlannedMeeting: (pm: Omit<PlannedMeeting, 'id'> & { id?: string }) => PlannedMeeting;
  setPlannedMeetingDone: (plannedMeetingId: string, done: boolean) => void;
  addMeeting: (meeting: Omit<Meeting, 'id'> & { id?: string }) => Meeting;
  updateMeeting: (meetingId: string, patch: Partial<Omit<Meeting, 'id'>>) => void;

  // Usage
  addUsageEvents: (events: (Omit<UsageEvent, 'id' | 'at'> & { id?: string; at?: string })[]) => void;

  // Tasks (stage blocking is recomputed automatically)
  addTasks: (tasks: (Omit<Task, 'id'> & { id?: string })[]) => Task[];
  setTaskStatus: (taskId: string, status: Task['status']) => void;
  /** Edit a task (title, dueDate, isBlocking, owner…). Stage blocking is recomputed. */
  updateTask: (taskId: string, patch: Partial<Omit<Task, 'id' | 'contractId'>>) => void;
  /** Delete a task. Stage blocking is recomputed. */
  deleteTask: (taskId: string) => void;

  // Reminder rules (the provider defines her own — spec p.10)
  setReminderRules: (rules: ReminderRule[]) => void;

  // Swaps (in-person → video etc., needs both sides)
  requestSwap: (req: Pick<SwapRequest, 'contractId' | 'from' | 'to' | 'amount' | 'requestedBy'>) => SwapRequest;
  approveSwap: (swapId: string, side: 'provider' | 'client') => void;
  rejectSwap: (swapId: string) => void;
}

export type AppState = AppData & AppActions;

// DECISION: simple non-crypto ids (crypto.randomUUID needs a secure context).
export const newId = (prefix: string) =>
  `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

const nowIso = () => new Date().toISOString();

const noopStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };

/** Deep-ish clone so resetting never shares references with the seed module. */
const seed = (): AppData => structuredClone(initialData);

/**
 * A stage with an open blocking client task is `blocked_by_client`.
 * When the last one is done, a blocked stage returns to `active`. Completed stages are left alone.
 */
function syncStageBlocking(stages: Stage[], tasks: Task[], stageIds: string[]): Stage[] {
  const ids = new Set(stageIds);
  // Unblocked stages go back to 'upcoming' if an earlier stage of the same contract isn't done yet,
  // so a contract never ends up with two active stages.
  const unblockedStatus = (s: Stage): StageStatus =>
    stages.some((o) => o.contractId === s.contractId && o.order < s.order && o.status !== 'completed')
      ? 'upcoming'
      : 'active';
  return stages.map((s) => {
    if (!ids.has(s.id) || s.status === 'completed') return s;
    const hasOpenBlocker = tasks.some(
      (t) => t.stageId === s.id && t.owner === 'client' && t.isBlocking && t.status === 'todo',
    );
    if (hasOpenBlocker && s.status !== 'blocked_by_client') return { ...s, status: 'blocked_by_client' };
    if (!hasOpenBlocker && s.status === 'blocked_by_client') return { ...s, status: unblockedStatus(s) };
    return s;
  });
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      ...seed(),

      resetStore: () => set(seed()),

      setTemplate: (template) => set({ serviceTemplate: template }),

      addClient: (client) => set((s) => ({ clients: [...s.clients, client] })),

      upsertContract: (contract) =>
        set((s) => ({
          contracts: s.contracts.some((c) => c.id === contract.id)
            ? s.contracts.map((c) => (c.id === contract.id ? contract : c))
            : [...s.contracts, contract],
        })),

      updateContract: (contractId, patch) =>
        set((s) => ({
          contracts: s.contracts.map((c) => (c.id === contractId ? { ...c, ...patch } : c)),
        })),

      createStagesFromTemplate: (contractId) => {
        const created: Stage[] = get().serviceTemplate.stages.map((ts, i) => ({
          id: newId('st'),
          contractId,
          order: ts.order,
          title: ts.title,
          status: i === 0 ? 'active' : 'upcoming',
          isCustom: false,
        }));
        set((s) => ({ stages: [...s.stages, ...created] }));
        return created;
      },

      addCustomStage: (contractId, title, afterOrder) => {
        const own = get().stages.filter((st) => st.contractId === contractId);
        const maxOrder = own.reduce((m, st) => Math.max(m, st.order), 0);
        const order = afterOrder === undefined ? maxOrder + 1 : afterOrder + 1;
        const stage: Stage = { id: newId('st'), contractId, order, title, status: 'upcoming', isCustom: true };
        set((s) => ({
          stages: [
            ...s.stages.map((st) =>
              st.contractId === contractId && st.order >= order ? { ...st, order: st.order + 1 } : st,
            ),
            stage,
          ],
        }));
        return stage;
      },

      setStageStatus: (stageId, status) =>
        set((s) => ({ stages: s.stages.map((st) => (st.id === stageId ? { ...st, status } : st)) })),

      addPlannedMeeting: (pm) => {
        const created: PlannedMeeting = { ...pm, id: pm.id ?? newId('pm') };
        set((s) => ({ plannedMeetings: [...s.plannedMeetings, created] }));
        return created;
      },

      setPlannedMeetingDone: (plannedMeetingId, done) =>
        set((s) => ({
          plannedMeetings: s.plannedMeetings.map((pm) => (pm.id === plannedMeetingId ? { ...pm, done } : pm)),
        })),

      addMeeting: (meeting) => {
        const created: Meeting = { ...meeting, id: meeting.id ?? newId('mt') };
        set((s) => ({ meetings: [...s.meetings, created] }));
        return created;
      },

      updateMeeting: (meetingId, patch) =>
        set((s) => ({ meetings: s.meetings.map((m) => (m.id === meetingId ? { ...m, ...patch } : m)) })),

      addUsageEvents: (events) =>
        set((s) => ({
          usageEvents: [
            ...s.usageEvents,
            ...events.map((e) => ({ ...e, id: e.id ?? newId('u'), at: e.at ?? nowIso() })),
          ],
        })),

      addTasks: (input) => {
        const created: Task[] = input.map((t) => ({ ...t, id: t.id ?? newId('t') }));
        set((s) => {
          const tasks = [...s.tasks, ...created];
          return { tasks, stages: syncStageBlocking(s.stages, tasks, created.map((t) => t.stageId)) };
        });
        return created;
      },

      updateTask: (taskId, patch) =>
        set((s) => {
          const task = s.tasks.find((t) => t.id === taskId);
          if (!task) return {};
          const tasks = s.tasks.map((t) => (t.id === taskId ? { ...t, ...patch } : t));
          const stageIds = [task.stageId, ...(patch.stageId ? [patch.stageId] : [])];
          return { tasks, stages: syncStageBlocking(s.stages, tasks, stageIds) };
        }),

      deleteTask: (taskId) =>
        set((s) => {
          const task = s.tasks.find((t) => t.id === taskId);
          if (!task) return {};
          const tasks = s.tasks.filter((t) => t.id !== taskId);
          return { tasks, stages: syncStageBlocking(s.stages, tasks, [task.stageId]) };
        }),

      setReminderRules: (rules) => set({ reminderRules: rules }),

      setTaskStatus: (taskId, status) =>
        set((s) => {
          const task = s.tasks.find((t) => t.id === taskId);
          if (!task) return {};
          const tasks = s.tasks.map((t) => (t.id === taskId ? { ...t, status } : t));
          return { tasks, stages: syncStageBlocking(s.stages, tasks, [task.stageId]) };
        }),

      requestSwap: (req) => {
        const at = nowIso();
        const swap: SwapRequest = {
          ...req,
          id: newId('sw'),
          status: 'pending',
          // The requesting side has implicitly approved.
          ...(req.requestedBy === 'provider' ? { providerApprovedAt: at } : { clientApprovedAt: at }),
        };
        set((s) => ({ swapRequests: [...s.swapRequests, swap] }));
        return swap;
      },

      approveSwap: (swapId, side) =>
        set((s) => ({
          swapRequests: s.swapRequests.map((sw) => {
            if (sw.id !== swapId || sw.status !== 'pending') return sw;
            const next: SwapRequest = {
              ...sw,
              ...(side === 'provider' ? { providerApprovedAt: nowIso() } : { clientApprovedAt: nowIso() }),
            };
            if (next.providerApprovedAt && next.clientApprovedAt) next.status = 'approved';
            return next;
          }),
        })),

      rejectSwap: (swapId) =>
        set((s) => ({
          swapRequests: s.swapRequests.map((sw) =>
            sw.id === swapId && sw.status === 'pending' ? { ...sw, status: 'rejected' } : sw,
          ),
        })),
    }),
    {
      name: STORE_KEY,
      // v2: more demo clients. Any older persisted state is replaced by the fresh seed.
      version: 2,
      migrate: () => seed(),
      // On the server (prerender) use a no-op storage; Node 22+ exposes a half-working global localStorage.
      storage: createJSONStorage(() => (typeof window === 'undefined' ? noopStorage : window.localStorage)),
      // Persist data only, never actions.
      partialize: (s): AppData => ({
        serviceTemplate: s.serviceTemplate,
        clients: s.clients,
        contracts: s.contracts,
        stages: s.stages,
        plannedMeetings: s.plannedMeetings,
        meetings: s.meetings,
        tasks: s.tasks,
        usageEvents: s.usageEvents,
        reminderRules: s.reminderRules,
        swapRequests: s.swapRequests,
      }),
      // DECISION: hydrate manually after mount (StoreSync) so server HTML and the first client
      // render both use seed data — no hydration mismatch.
      skipHydration: true,
    },
  ),
);
