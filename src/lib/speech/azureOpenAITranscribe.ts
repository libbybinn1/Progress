// src/lib/speech/azureOpenAITranscribe.ts — REAL speech-to-text on the Azure OpenAI resource (server-only).
//
// Step 1: the recording goes to a transcription deployment on the same endpoint + key as gpt-4o
//         (`gpt-4o-transcribe`, `gpt-4o-mini-transcribe` or `whisper`), language he.
// Step 2: those models return plain text without speakers, so gpt-4o splits it into consultant/client
//         turns WITHOUT changing the words (text-based diarization).
//
// DECISION: chosen over Azure AI Speech because it needs no extra Azure resource — just one more
// deployment on the existing Azure OpenAI resource. Azure Speech stays supported in azureFastTranscribe.ts.

import { z } from "zod";
import { chatJSON } from "@/lib/ai/azureOpenAI";
import type { TranscriptLine } from "@/lib/recording/types";

// The transcription deployment may live on its own resource (AZURE_STT_ENDPOINT / AZURE_STT_API_KEY);
// otherwise the gpt-4o resource is used.
const sttEndpoint = () => process.env.AZURE_STT_ENDPOINT || process.env.AZURE_OPENAI_ENDPOINT;
const sttKey = () => process.env.AZURE_STT_API_KEY || process.env.AZURE_OPENAI_API_KEY;

/** True when a transcription deployment and its endpoint + key are configured. */
export const isAzureOpenAISttConfigured = () =>
  !!(process.env.AZURE_OPENAI_TRANSCRIBE_DEPLOYMENT && sttEndpoint() && sttKey());

// DECISION: 2025-03-01-preview is the first api-version that serves gpt-4o-transcribe; whisper works on it too.
const STT_API_VERSION = "2025-03-01-preview";

export async function transcribeTextAzureOpenAI(audio: Blob, filename: string): Promise<string> {
  const endpoint = sttEndpoint()?.replace(/\/+$/, "");
  const key = sttKey();
  const deployment = process.env.AZURE_OPENAI_TRANSCRIBE_DEPLOYMENT;
  if (!endpoint || !key || !deployment) throw new Error("Azure OpenAI transcription is not configured");
  if (audio.size < 1000) throw new Error("empty audio");

  const form = new FormData();
  form.append("file", audio, filename);
  form.append("language", "he");
  form.append("response_format", "json");

  const res = await fetch(
    `${endpoint}/openai/deployments/${deployment}/audio/transcriptions?api-version=${STT_API_VERSION}`,
    { method: "POST", headers: { "api-key": key }, body: form },
  );
  if (!res.ok) throw new Error(`Azure OpenAI STT ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const body = (await res.json()) as { text?: string };
  const text = body.text?.trim() ?? "";
  if (!text) throw new Error("no speech recognized");
  return text;
}

const turnsSchema = z.object({
  transcript: z
    .array(z.object({ speaker: z.enum(["provider", "client"]), text: z.string().min(1) }))
    .min(1),
});

const DIARIZE_SYSTEM = `You split a Hebrew business-meeting transcript into speaker turns.
There are exactly two speakers: the consultant ("provider", usually leads, presents, asks for data)
and the client ("client", the business owner, usually answers and commits to tasks).
Rules:
- Keep the original Hebrew words exactly. Do not translate, summarize, fix or add anything.
- Split only at sentence boundaries; merge consecutive sentences of the same speaker into one turn.
- If unsure, alternate speakers at question/answer boundaries. The first speaker is the provider.
Return JSON: {"transcript":[{"speaker":"provider"|"client","text":"..."}]}`;

/** Plain transcript text → speaker turns (gpt-4o). Falls back to one provider turn if the split fails. */
export async function splitSpeakers(text: string): Promise<TranscriptLine[]> {
  try {
    const { transcript } = await chatJSON({ system: DIARIZE_SYSTEM, user: text, schema: turnsSchema });
    return transcript;
  } catch (err) {
    console.error("[stt] speaker split failed, returning a single turn:", err);
    return [{ speaker: "provider", text }];
  }
}

export async function transcribeAzureOpenAI(audio: Blob, filename: string): Promise<TranscriptLine[]> {
  return splitSpeakers(await transcribeTextAzureOpenAI(audio, filename));
}
