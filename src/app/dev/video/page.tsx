// DECISION: temporary dev page for the WebRTC stretch; Dev B mounts <VideoCall> in /provider/meeting/[id], Dev C in the portal.
import type { Metadata } from "next";
import { AppHeader } from "@/components/layout/AppHeader";
import { PageTitle } from "@/components/layout/PageTitle";
import type { CallRole } from "@/lib/webrtc/signaling";
import { DevVideoCall } from "./DevVideoCall";

export const metadata: Metadata = { title: "בדיקת שיחת וידאו" };

const ROLE_HE: Record<CallRole, string> = { provider: "יועצת", client: "לקוח" };

export default async function Page({ searchParams }: PageProps<"/dev/video">) {
  const sp = await searchParams;
  const role: CallRole = sp.role === "client" ? "client" : "provider";
  // DECISION: default room is the seeded contract "ct-1"; override with ?room=.
  const room = typeof sp.room === "string" && sp.room ? sp.room : "ct-1";
  const other: CallRole = role === "provider" ? "client" : "provider";
  const href = (r: CallRole) => `/dev/video?role=${r}&room=${encodeURIComponent(room)}`;

  return (
    <>
      <AppHeader subtitle="בדיקת שיחת וידאו" />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-6 pb-24 sm:px-6 lg:px-8">
        <PageTitle
          title={`שיחת וידאו — צד ה${ROLE_HE[role]}`}
          description={`חדר ${room}. פתחו את שני הצדדים בשתי לשוניות של אותו דפדפן ולחצו "התחל שיחת וידאו" בשתיהן.`}
        />
        <div className="mb-4 flex flex-wrap gap-x-4 gap-y-2 text-sm">
          <a className="text-primary underline-offset-4 hover:underline" href={href("provider")} target="_blank" rel="noopener">
            פתח צד יועצת בלשונית חדשה
          </a>
          <a className="text-primary underline-offset-4 hover:underline" href={href("client")} target="_blank" rel="noopener">
            פתח צד לקוח בלשונית חדשה
          </a>
          <a className="text-muted-foreground underline-offset-4 hover:underline" href={href(other)}>
            עבור לצד ה{ROLE_HE[other]} בלשונית הזו
          </a>
        </div>
        <DevVideoCall roomId={room} role={role} />
        <p className="mt-4 text-xs text-muted-foreground">
          חיבור <bdi>WebRTC</bdi> ישיר בין לשוניות, ללא שרת. מומלץ להשתמש באוזניות כדי למנוע הד.
        </p>
      </main>
    </>
  );
}
