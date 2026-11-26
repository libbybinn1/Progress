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
