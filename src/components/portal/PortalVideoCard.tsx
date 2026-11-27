"use client";

// src/components/portal/PortalVideoCard.tsx — the client's way into a video meeting:
// - PortalCallBanner: loud banner while the provider is waiting in the call (detected by useProviderInCall).
// - PortalVideoPanel: the live call itself (VideoCall, role client), shown near the top of the portal.
// - PortalVideoFallback: a quiet card to open the call manually (e.g. the portal opened after she started).
// DECISION: only one VideoCall is ever mounted — the panel — and it mounts only after the client asks,
// so the camera/mic are never touched before that.

import { useEffect, useRef } from "react";
import { Video, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { VideoCall } from "@/components/video/VideoCall";
import { cn } from "@/lib/utils";

/** Text of VideoCall's own start button — the panel clicks it so "הצטרפות" is a single click. */
const START_LABEL = "התחל שיחת וידאו";

export function PortalCallBanner({ onJoin }: { onJoin: () => void }) {
  return (
    <section
      role="status"
      aria-live="polite"
      className="flex flex-col gap-4 rounded-2xl bg-emerald-600 p-4 text-white shadow-lg shadow-emerald-200 animate-in fade-in slide-in-from-top-2 duration-500 sm:flex-row sm:items-center sm:p-5"
    >
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <span className="relative grid size-12 shrink-0 place-items-center rounded-full bg-white/20" aria-hidden>
          <span className="absolute inset-0 animate-ping rounded-full bg-white/30" />
          <Video className="relative size-6" />
        </span>
        <div className="min-w-0">
          <h2 className="text-lg font-extrabold leading-snug sm:text-xl">היועצת מחכה לך בפגישת וידאו</h2>
          <p className="text-sm text-emerald-50">לחיצה אחת — והמצלמה והמיקרופון יופעלו.</p>
        </div>
      </div>
      <Button
        onClick={onJoin}
        className="h-12 w-full bg-white px-6 text-base font-bold text-emerald-700 hover:bg-emerald-50 sm:w-auto"
      >
        <Video className="size-5" aria-hidden />
        הצטרפות לפגישה
      </Button>
    </section>
  );
}

export function PortalVideoPanel({
  contractId,
  providerInCall,
  onClose,
}: {
  contractId: string;
  providerInCall: boolean;
  onClose: () => void;
}) {
  const ref = useRef<HTMLElement>(null);
  const startedRef = useRef(false);

  // Bring the call into view and press VideoCall's start button once.
  useEffect(() => {
    ref.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    const id = window.requestAnimationFrame(() => {
      if (startedRef.current) return;
      const start = Array.from(ref.current?.querySelectorAll("button") ?? []).find((b) =>
        b.textContent?.includes(START_LABEL),
      );
      if (!start) return;
      startedRef.current = true;
      start.click();
    });
    return () => window.cancelAnimationFrame(id);
  }, []);

  return (
    <section
      ref={ref}
      aria-label="פגישת וידאו"
      className="scroll-mt-4 rounded-2xl border-2 border-emerald-300 bg-white p-3 shadow-lg shadow-emerald-100 sm:p-4"
    >
      <div className="mb-3 flex items-center gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-emerald-600 text-white" aria-hidden>
          <Video className="size-4" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-base font-bold text-slate-900">פגישת וידאו עם היועצת</h2>
          <p className="flex items-center gap-1.5 text-xs text-slate-500">
            <span
              className={cn("size-2 rounded-full", providerInCall ? "bg-emerald-500" : "bg-slate-300")}
              aria-hidden
            />
            {providerInCall ? "היועצת בפגישה" : "אם היועצת עוד לא נכנסה — היא תצטרף בקרוב"}
          </p>
        </div>
        <Button variant="ghost" size="sm" onClick={onClose} aria-label="סגירת הפגישה">
          <X aria-hidden />
          סגירה
        </Button>
      </div>
      <VideoCall roomId={contractId} role="client" />
    </section>
  );
}

export function PortalVideoFallback({ onOpen }: { onOpen: () => void }) {
  return (
    <section className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-indigo-50 text-indigo-600" aria-hidden>
        <Video className="size-5" />
      </span>
      <div className="min-w-0 flex-1 basis-48">
        <h2 className="text-base font-bold text-slate-900">פגישת וידאו</h2>
        <p className="text-xs leading-relaxed text-slate-500">
          כשהיועצת פותחת פגישה תופיע כאן הודעה. אפשר גם להצטרף בעצמך.
        </p>
      </div>
      <Button variant="outline" size="lg" onClick={onOpen} className="w-full sm:w-auto">
        <Video aria-hidden />
        הצטרפות לפגישה
      </Button>
    </section>
  );
}
