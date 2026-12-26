import { ok, readJson, route } from "@/server/http";
import { clientIp, rateLimit } from "@/server/ratelimit";
import { markInviteOpened } from "@/server/duo";

/** A friend opened an invite link. Stores only the first time it happened, never who opened it. */
export const POST = route(async (req) => {
  await rateLimit("invite-open", clientIp(req), 30, 3600);
  const { code } = await readJson<{ code?: string }>(req);
  if (typeof code === "string") await markInviteOpened(code);
  return ok({ ok: true });
});
