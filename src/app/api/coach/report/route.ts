import { z } from "zod";
import { db, must } from "@/server/supabase";
import { E, ok, readJson, route } from "@/server/http";
import { requireUser } from "@/server/auth";
import { rateLimit } from "@/server/ratelimit";

const Body = z.object({
  kind: z.enum(["recipe", "workout", "challenge", "scan", "fridge", "chat"]),
  reason: z.string().max(40),
  text: z.string().max(400).optional(),
});

/** "This refusal was wrong": stores the declined text and reason (no credit involved, refusals are never charged) for the owner to review. */
export const POST = route(async (req) => {
  const a = await requireUser(req);
  await rateLimit("ai-report", a.username, 5, 3600);
  const parsed = Body.safeParse(await readJson(req));
  if (!parsed.success) throw E.bad();
  must(await db().from("hl_ai_reports").insert({ username: a.username, kind: parsed.data.kind, reason: parsed.data.reason.replace(/[^a-z_]/g, "").slice(0, 40) || "refused", text: (parsed.data.text ?? "").trim().slice(0, 300) }));
  return ok({ ok: true });
});
