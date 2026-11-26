import type { Metadata } from "next";
import { MeetingScreen } from "@/components/meeting/MeetingScreen";

// Owner: Dev B. id = PlannedMeeting.id (e.g. pm-4).
// DECISION: the page stays a server component only to export metadata; everything else is the client
// component MeetingScreen, which reads the id with useParams.
export const metadata: Metadata = { title: "הקלטת פגישה" };

export default function Page() {
  return <MeetingScreen />;
}
