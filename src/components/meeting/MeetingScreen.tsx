"use client";

// src/components/meeting/MeetingScreen.tsx — /provider/meeting/[id] (id = PlannedMeeting.id), demo steps 4–5.
// Record (mic, or the WebRTC call audio for video meetings) → on stop write meeting + usage in one go →
// transcribe → save the transcript on the meeting → extract client tasks → addTasks under this meeting.

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { toast } from "sonner";
import { useShallow } from "zustand/react/shallow";
import { ArrowRight, CircleCheck, FileText, Gauge, LoaderCircle, Mic, Phone, Sparkles, TriangleAlert, Users, Video } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { QuotaMeters } from "@/components/meters/QuotaMeters";
import { StageStatusBadge } from "@/components/stages/StageStatusBadge";
import { VideoCall } from "@/components/video/VideoCall";
import { provider } from "@/data/mockData";
import { formatDateHe, formatDuration } from "@/lib/format";
import { cn } from "@/lib/utils";
import { extractTasks, transcribeRecording, type ResultSource } from "@/lib/recording/meetingApi";
import { parseDueDateHe } from "@/lib/recording/parseDueDateHe";
import type { TranscriptLine } from "@/lib/recording/types";
import { useRecorder, type RecordingResult } from "@/lib/recording/useRecorder";
import { getMixedAudioStream, stopMixedAudioStream } from "@/lib/webrtc/useVideoCall";
import { selectMeetingForPlanned, selectTasksForMeeting } from "@/store/selectors";
import { useAppStore } from "@/store/useAppStore";
import type { Client, Contract, MeetingMode, PlannedMeeting, Stage, Task } from "@/types";
import { ExtractedTaskCard } from "./ExtractedTaskCard";
import { MeetingSteps, MeetingSummary, PortalLinkTip } from "./MeetingFlow";
import { RecordingPanel } from "./RecordingPanel";
import { SourceBadge } from "./SourceBadge";
import { TranscriptView } from "./TranscriptView";

const MODE_LABEL: Record<MeetingMode, string> = {
  in_person: "פגישה פרונטלית",
  video: "פגישת וידאו",
  phone: "שיחת טלפון",
};
const MODE_ICON: Record<MeetingMode, typeof Users> = { in_person: Users, video: Video, phone: Phone };

const NO_TASKS: Task[] = [];

const firstName = (full: string) => full.trim().split(/\s+/)[0] ?? full;

/** Minutes for usage: one decimal. DECISION: at least 1 minute, so a ~60s demo shows clearly on the meters. */
export const recordingMinutes = (seconds: number) => Math.max(1, Math.round(seconds / 6) / 10);

/** True once the persisted store has been loaded (it hydrates after mount, see StoreSync). */
function useStoreHydrated(): boolean {
  return useSyncExternalStore(
    (cb) => useAppStore.persist.onFinishHydration(cb),
    () => useAppStore.persist.hasHydrated(),
    () => false,
  );
}

export function MeetingScreen() {
  const params = useParams<{ id: string }>();
  const id = typeof params.id === "string" ? decodeURIComponent(params.id) : "";
  const hydrated = useStoreHydrated();

  const planned = useAppStore((s) => s.plannedMeetings.find((p) => p.id === id));
  const stage = useAppStore((s) => (planned ? s.stages.find((st) => st.id === planned.stageId) : undefined));
  const contract = useAppStore((s) => (stage ? s.contracts.find((c) => c.id === stage.contractId) : undefined));
  const client = useAppStore((s) => (contract ? s.clients.find((c) => c.id === contract.clientId) : undefined));

  if (!planned || !stage || !contract || !client) {
    if (!hydrated) {
      return (
        <div className="flex items-center gap-2 py-16 text-muted-foreground">
          <LoaderCircle className="size-5 animate-spin" aria-hidden />
          טוען…
        </div>
      );
    }
    return <MeetingNotFound />;
  }

  // Keyed by planned meeting: switching ids starts a fresh session.
  return <MeetingRoom key={planned.id} planned={planned} stage={stage} contract={contract} client={client} />;
}

function MeetingNotFound() {
  return (
    <Card className="mx-auto mt-8 max-w-lg text-center">
      <CardHeader>
        <CardTitle className="text-xl">הפגישה לא נמצאה</CardTitle>
        <CardDescription>ייתכן שהקישור שגוי או שהפגישה הוסרה מהתוכנית.</CardDescription>
      </CardHeader>
      <CardContent>
        <Link href="/provider" className={buttonVariants({ variant: "outline" })}>
          <ArrowRight aria-hidden />
          חזרה ללוח הבקרה
        </Link>
      </CardContent>
    </Card>
  );
}

type Phase = "transcribing" | "extracting" | "done";

interface Session {
  meetingId: string;
  durationSeconds: number;
  minutes: number;
  phase: Phase;
  transcript?: TranscriptLine[];
  transcriptSource?: ResultSource;
  transcriptError?: string;
  tasksSource?: ResultSource;
  /** Original due-date text per created task id (shown when it could not be parsed). */
  dueTexts: Record<string, string>;
}

function MeetingRoom({
  planned,
  stage,
  contract,
  client,
}: {
  planned: PlannedMeeting;
  stage: Stage;
  contract: Contract;
  client: Client;
}) {
  const [session, setSession] = useState<Session | null>(null);
  const providerName = firstName(provider.name);
  const clientName = firstName(client.contactName);

  // A meeting recorded earlier (pm.done) is shown read-only, without a record button.
  const previous = useAppStore((s) => (session ? undefined : selectMeetingForPlanned(s, planned.id)));
  const meetingId = session?.meetingId ?? (planned.done ? previous?.id : undefined);
  const tasks = useAppStore(
    useShallow((s) =>
      meetingId ? selectTasksForMeeting(s, meetingId).filter((t) => t.owner === "client") : NO_TASKS,
    ),
  );
  const quotaLabels = useAppStore(useShallow((s) => s.serviceTemplate.quotaTypes));

  const labelOf = (key: string, fallback: string) => quotaLabels.find((q) => q.key === key)?.labelHe ?? fallback;

  async function runPipeline(id: string, result: RecordingResult) {
    const { transcript, source: transcriptSource, error: transcriptError } = await transcribeRecording(
      result.blob,
      result.durationSeconds,
    );
    if (transcriptError) console.warn('[meeting] live transcription unavailable:', transcriptError);
    useAppStore.getState().updateMeeting(id, { transcript });
    setSession((s) => (s ? { ...s, phase: "extracting", transcript, transcriptSource, transcriptError } : s));

    const { tasks: extracted, source: tasksSource } = await extractTasks(transcript);
    // DECISION: tasks are added immediately (no review step) so the client window updates live on stage.
    const created = useAppStore.getState().addTasks(
      extracted.map((t) => ({
        contractId: contract.id,
        stageId: stage.id,
        meetingId: id,
        owner: "client" as const,
        title: t.title,
        dueDate: parseDueDateHe(t.dueDateText),
        status: "todo" as const,
        isBlocking: t.isBlocking,
        source: "ai" as const,
      })),
    );
    const dueTexts: Record<string, string> = {};
    created.forEach((task, i) => {
      const text = extracted[i]?.dueDateText;
      if (text) dueTexts[task.id] = text;
    });
    setSession((s) => (s ? { ...s, phase: "done", tasksSource, dueTexts } : s));

    if (created.length > 0) {
      const blocking = created.some((t) => t.isBlocking);
      toast.success(created.length === 1 ? "משימה אחת נוספה לפורטל הלקוח" : `${created.length} משימות נוספו לפורטל הלקוח`, {
        description: blocking ? "השלב ממתין עכשיו ללקוח" : undefined,
      });
    }
  }

  function handleComplete(result: RecordingResult) {
    if (session) return;
    const minutes = recordingMinutes(result.durationSeconds);
    const st = useAppStore.getState();

    // One synchronous block: meeting, planned-meeting done, and usage (INTERFACES.md "Recording a meeting").
    const meeting = st.addMeeting({
      contractId: contract.id,
      stageId: stage.id,
      plannedMeetingId: planned.id,
      mode: planned.mode,
      startedAt: result.startedAt,
      durationMinutes: minutes,
    });
    st.setPlannedMeetingDone(planned.id, true);
    st.addUsageEvents([
      ...(planned.mode !== "phone" ? [{ contractId: contract.id, quota: planned.mode, amount: 1, meetingId: meeting.id }] : []),
      { contractId: contract.id, quota: "consult_hours" as const, amount: minutes / 60, meetingId: meeting.id },
    ]);

    const parts = [
      ...(planned.mode !== "phone" ? [`${labelOf(planned.mode, MODE_LABEL[planned.mode])} ⁦+1⁩`] : []),
      `${labelOf("consult_hours", "שעות ייעוץ")} ⁦+${minutes}⁩ דק׳`,
    ];
    toast.success("השימוש עודכן", { description: parts.join(" · ") });

    setSession({
      meetingId: meeting.id,
      durationSeconds: result.durationSeconds,
      minutes,
      phase: "transcribing",
      dueTexts: {},
    });
    void runPipeline(meeting.id, result);
  }

  const recorder = useRecorder(handleComplete);
  const recording = recorder.status === "recording";

  const handleStreamsReady = ({ local, remote }: { local: MediaStream; remote: MediaStream }) => {
    if (session || recorder.status === "recording" || recorder.status === "requesting") return;
    const mixed = getMixedAudioStream(local, remote);
    recorder.startStream(mixed, () => stopMixedAudioStream(mixed));
  };

  const handleCallEnded = () => {
    if (recorder.source === "call") recorder.stop();
  };

  const ModeIcon = MODE_ICON[planned.mode];
  const showCall = planned.mode === "video" && !session && recorder.source !== "mic" && recorder.source !== "simulated";
  const alreadyRecorded = !session && planned.done;
  // Presentation only: which step of the "what will happen" strip is current.
  const step: 0 | 1 | 2 | 3 = session ? (session.phase === "done" ? 3 : 2) : recording ? 1 : 0;
  const usageSummary = session
    ? `נספרו ${session.minutes} דק׳ לשעות הייעוץ${planned.mode !== "phone" ? ` ופגישה אחת ל${labelOf(planned.mode, MODE_LABEL[planned.mode])}` : ""}`
    : "";

  return (
    <div className="space-y-6">
      <Link href={`/provider/clients/${client.id}`} className={buttonVariants({ variant: "ghost", size: "sm", className: "-ms-2" })}>
        <ArrowRight aria-hidden />
        חזרה לתיק הלקוח
      </Link>

      <header className="flex items-start gap-4">
        <span
          className={cn(
            "hidden size-14 shrink-0 place-items-center rounded-2xl shadow-md transition-colors duration-500 sm:grid",
            recording ? "bg-rose-600 text-white shadow-rose-200" : "bg-indigo-600 text-white shadow-indigo-200",
          )}
          aria-hidden
        >
          <ModeIcon className="size-7" />
        </span>
        <div className="min-w-0 space-y-2">
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">{planned.title}</h1>
        <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <span className="font-medium text-slate-700">{client.name}</span>
          <span aria-hidden>·</span>
          <span>{client.contactName}</span>
          <span aria-hidden>·</span>
          <span>
            שלב {stage.order}: {stage.title}
          </span>
          <StageStatusBadge status={stage.status} audience="provider" />
          <Badge variant="outline" className="gap-1">
            <ModeIcon aria-hidden />
            {MODE_LABEL[planned.mode]}
          </Badge>
        </div>
        </div>
      </header>

      {!alreadyRecorded && <MeetingSteps current={step} />}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {alreadyRecorded ? (
            <Card>
              <CardHeader>
                <CardTitle>הפגישה כבר הוקלטה</CardTitle>
                <CardDescription>
                  {previous
                    ? `הוקלטה ב־${formatDateHe(previous.startedAt)} · ${previous.durationMinutes} דק׳. השימוש כבר נספר.`
                    : "הפגישה סומנה כבוצעה. השימוש כבר נספר."}
                  {!previous?.transcript && " אין תמלול שמור לפגישה הזו."}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Link href={`/provider/clients/${client.id}`} className={buttonVariants({ variant: "outline" })}>
                  <ArrowRight aria-hidden />
                  חזרה לתיק הלקוח
                </Link>
              </CardContent>
            </Card>
          ) : session?.phase === "done" ? (
            <MeetingSummary
              clientId={client.id}
              durationText={
                <bdi dir="ltr" className="tabular-nums">
                  {formatDuration(session.durationSeconds)}
                </bdi>
              }
              usageText={usageSummary}
              taskCount={tasks.length}
              blocking={tasks.some((t) => t.isBlocking)}
            />
          ) : session ? (
            <Card className="border-emerald-200 bg-gradient-to-b from-emerald-50/70 to-white animate-in fade-in duration-500">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CircleCheck className="size-5 text-emerald-600" aria-hidden />
                  ההקלטה נשמרה
                </CardTitle>
                <CardDescription>
                  משך ההקלטה{" "}
                  <bdi dir="ltr" className="tabular-nums">
                    {formatDuration(session.durationSeconds)}
                  </bdi>{" "}
                  · נספרו {session.minutes} דק׳ לשעות הייעוץ
                  {planned.mode !== "phone" && ` ופגישה אחת ל${labelOf(planned.mode, MODE_LABEL[planned.mode])}`}.
                </CardDescription>
              </CardHeader>
            </Card>
          ) : (
            <Card className={cn("transition-shadow duration-500", recording && "shadow-lg shadow-rose-100 ring-2 ring-rose-200")}>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Mic className={cn("size-5", recording ? "text-rose-600" : "text-primary")} aria-hidden />
                  הקלטת הפגישה
                </CardTitle>
                <CardDescription>
                  {planned.mode === "video"
                    ? "ההקלטה מתחילה אוטומטית כשהלקוח מצטרף לשיחה. משך ההקלטה נספר בשימוש."
                    : "הקלטת שמע בלבד מהמיקרופון. משך ההקלטה נספר בשימוש."}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {planned.mode === "video" && !recording && <PortalLinkTip portalToken={client.portalToken} />}

                {showCall && (
                  <VideoCall
                    roomId={contract.id}
                    role="provider"
                    onStreamsReady={handleStreamsReady}
                    onEnded={handleCallEnded}
                  />
                )}

                {recording && (
                  <RecordingPanel
                    elapsedSeconds={recorder.elapsedSeconds}
                    onStop={recorder.stop}
                    label={
                      recorder.source === "call"
                        ? "מקליט את השיחה"
                        : recorder.source === "simulated"
                          ? "הקלטת הדגמה"
                          : "מקליט"
                    }
                  />
                )}

                {!recording && recorder.status !== "error" && (
                  planned.mode === "video" ? (
                    <div className="flex flex-wrap items-center gap-3 border-t pt-4">
                      <Button
                        variant="outline"
                        size="lg"
                        onClick={() => void recorder.startMic()}
                        disabled={recorder.status === "requesting"}
                      >
                        {recorder.status === "requesting" ? (
                          <LoaderCircle className="animate-spin" aria-hidden />
                        ) : (
                          <Mic aria-hidden />
                        )}
                        הקלטה ללא וידאו
                      </Button>
                      <span className="text-sm text-muted-foreground">מקליט מהמיקרופון בלבד, בלי שיחת וידאו.</span>
                    </div>
                  ) : (
                    <Button
                      size="lg"
                      onClick={() => void recorder.startMic()}
                      disabled={recorder.status === "requesting"}
                      className="h-16 w-full text-lg sm:w-auto sm:px-10"
                    >
                      {recorder.status === "requesting" ? (
                        <LoaderCircle className="size-5 animate-spin" aria-hidden />
                      ) : (
                        <Mic className="size-5" aria-hidden />
                      )}
                      {recorder.status === "requesting" ? "מבקש גישה למיקרופון…" : "התחל הקלטה"}
                    </Button>
                  )
                )}

                {recorder.status === "error" && (
                  <div className="space-y-3 rounded-xl border border-warning-border bg-warning p-4 text-warning-foreground">
                    <p className="flex items-start gap-2 text-sm">
                      <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
                      {recorder.error ?? "לא ניתן להתחיל הקלטה."}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <Button variant="outline" onClick={() => void recorder.startMic()}>
                        נסה שוב
                      </Button>
                      {/* DECISION: no-mic fallback so the demo can go on; the timer still feeds usage. */}
                      <Button variant="ghost" onClick={recorder.startSimulated}>
                        המשך בלי מיקרופון
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {(session || (alreadyRecorded && previous?.transcript)) && (
            <Card>
              <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
                <CardTitle className="flex items-center gap-2">
                  <FileText className="size-5 text-primary" aria-hidden />
                  תמלול
                </CardTitle>
                {session?.transcriptSource && <SourceBadge source={session.transcriptSource} />}
              </CardHeader>
              <CardContent>
                {session?.phase === "transcribing" ? (
                  <PendingLine text="מתמלל…" />
                ) : (
                  <>
                  {session?.transcriptSource === "fallback" && (
                    // Never pass the sample off as the real conversation.
                    <div
                      role="status"
                      className="mb-4 flex items-start gap-2 rounded-xl border border-warning-border bg-warning p-3 text-sm text-warning-foreground"
                    >
                      <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
                      <span>
                        <strong>התמלול החי לא זמין כרגע — מוצג תמלול לדוגמה, לא השיחה שהוקלטה.</strong>{" "}
                        המשימות שלהלן חולצו מהתמלול לדוגמה.
                      </span>
                    </div>
                  )}
                  <TranscriptView
                    transcript={session?.transcript ?? previous?.transcript ?? []}
                    providerName={providerName}
                    clientName={clientName}
                  />
                  </>
                )}
              </CardContent>
            </Card>
          )}
        </div>

        <aside className="space-y-6">
          {(session || alreadyRecorded) && (
            <Card>
              <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
                <CardTitle className="flex items-center gap-2">
                  <Sparkles className="size-5 text-primary" aria-hidden />
                  משימות שחולצו
                </CardTitle>
                {session?.tasksSource && <SourceBadge source={session.tasksSource} />}
              </CardHeader>
              <CardContent>
                {session?.phase === "transcribing" ? (
                  <p className="text-sm text-muted-foreground">המשימות יחולצו אחרי התמלול.</p>
                ) : session?.phase === "extracting" ? (
                  <PendingLine text="מחלץ משימות…" />
                ) : tasks.length === 0 ? (
                  <p className="text-sm text-muted-foreground">לא נמצאו התחייבויות של הלקוח בפגישה הזו.</p>
                ) : (
                  <div className="space-y-3">
                    <ul className="space-y-3">
                      {tasks.map((t) => (
                        <ExtractedTaskCard key={t.id} task={t} dueDateText={session?.dueTexts[t.id]} />
                      ))}
                    </ul>
                    {session && (
                      <p className="text-xs text-muted-foreground">המשימות נוספו לפורטל הלקוח, תחת הפגישה הזו.</p>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Gauge className="size-5 text-primary" aria-hidden />
                ניצול החבילה
              </CardTitle>
              <CardDescription>מתעדכן ברגע שההקלטה נעצרת</CardDescription>
            </CardHeader>
            <CardContent>
              <QuotaMeters contractId={contract.id} audience="provider" compact />
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}

function PendingLine({ text }: { text: string }) {
  return (
    <div className="space-y-4 py-2" role="status">
      <p className="flex items-center gap-2 text-sm font-medium text-primary">
        <LoaderCircle className="size-4 animate-spin" aria-hidden />
        {text}
      </p>
      <div className="space-y-2.5" aria-hidden>
        <div className="h-3 w-4/5 animate-pulse rounded-full bg-indigo-100" />
        <div className="ms-auto h-3 w-3/5 animate-pulse rounded-full bg-slate-100 [animation-delay:150ms]" />
        <div className="h-3 w-2/3 animate-pulse rounded-full bg-indigo-100 [animation-delay:300ms]" />
      </div>
    </div>
  );
}
