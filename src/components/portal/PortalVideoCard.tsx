"use client";

// src/components/portal/PortalVideoCard.tsx — collapsible "join the video meeting" card (client side).

import { useId, useState } from "react";
import { ChevronDown, Video } from "lucide-react";
import { VideoCall } from "@/components/video/VideoCall";
import { cn } from "@/lib/utils";

export function PortalVideoCard({ contractId }: { contractId: string }) {
  const [open, setOpen] = useState(false);
  const panelId = useId();

  return (
    <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center gap-3 rounded-2xl p-4 text-start transition-colors sm:p-5 outline-none hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-ring/50"
      >
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-indigo-600 text-white shadow-sm shadow-indigo-200">
          <Video className="size-4" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-base font-bold text-slate-900">פגישת וידאו</span>
          <span className="block text-xs text-slate-500">הצטרפות לפגישת וידאו שהיועצת פתחה</span>
        </span>
        <ChevronDown className={cn("size-5 shrink-0 text-slate-400 transition-transform", open && "rotate-180")} />
      </button>
      {/* DECISION: VideoCall is mounted only while open, so camera/mic are never touched until the client asks. */}
      {open && (
        <div id={panelId} className="border-t border-slate-100 p-4">
          <VideoCall roomId={contractId} role="client" />
        </div>
      )}
    </section>
  );
}
