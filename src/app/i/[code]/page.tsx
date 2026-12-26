import type { Metadata } from "next";
import { InviteView } from "@/components/InviteView";
import { inviteInfo } from "@/server/duo";

export const metadata: Metadata = {
  title: "Join me for a 7-day challenge on Healthy",
  description: "One small healthy challenge a day, together with a friend. Free, for Pi Pioneers.",
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";

/** Where an invite link lands: who invited you, what it is, and one button. Shows only the inviter's username. */
export default async function InvitePage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return <InviteView code={code.toUpperCase()} info={await inviteInfo(code)} />;
}
