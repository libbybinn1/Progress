// src/lib/recording/types.ts — shapes shared by the meeting screen and the /api/transcribe + /api/extract-tasks
// routes (docs/INTERFACES.md "API routes"). Plain types only: safe to import from server and client.

import type { Meeting } from '@/types';

export type TranscriptLine = NonNullable<Meeting['transcript']>[number];

export interface TranscribeData {
  transcript: TranscriptLine[];
}

export interface ExtractedTask {
  title: string;
  owner: 'client';
  dueDateText?: string;
  isBlocking: boolean;
}

export interface ExtractTasksData {
  tasks: ExtractedTask[];
}

/** Every /api/* route answers with this (src/lib/demo/fallbackServer.ts). */
export interface ApiResult<T> {
  data: T;
  source: 'live' | 'fallback';
  error?: string;
}
