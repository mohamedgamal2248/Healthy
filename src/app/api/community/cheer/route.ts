import { ok, readJson, route, E } from "@/server/http";
import { requireVerified } from "@/server/auth";
import { rateLimit } from "@/server/ratelimit";
import { sendCheer } from "@/server/cheer";

export const POST = route(async (req) => {
  const a = await requireVerified(req);
  await rateLimit("cheer", a.username, 40, 3600);
  const { to } = await readJson<{ to?: string }>(req);
  if (typeof to !== "string") throw E.bad();
  await sendCheer(a, to);
  return ok({ ok: true });
});
