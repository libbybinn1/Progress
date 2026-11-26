"use client";

// Dev-only wrapper: server pages can't pass callbacks, so the toasts live here.
import { toast } from "sonner";
import { VideoCall } from "@/components/video/VideoCall";
import { formatDuration } from "@/lib/format";
import type { CallRole } from "@/lib/webrtc/signaling";

export function DevVideoCall({ roomId, role }: { roomId: string; role: CallRole }) {
  return (
    <VideoCall
      roomId={roomId}
      role={role}
      onStreamsReady={({ local, remote }) => {
        console.info("[dev/video] streams ready", { local: local.getTracks(), remote: remote.getTracks() });
        toast.success("השיחה מחוברת");
      }}
      onEnded={(seconds) => toast(`השיחה הסתיימה · משך ${formatDuration(seconds)}`)}
    />
  );
}
