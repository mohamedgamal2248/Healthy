import { db, must } from "@/server/supabase";
import { ok, readJson, route, E } from "@/server/http";
import { requireAdmin } from "@/server/auth";
import { audit } from "@/server/audit";
import { FLAG_KEYS, getFlags, invalidateFlags, type FlagKey } from "@/server/flags";
import { forget } from "@/server/memo";

export const GET = route(async (req) => { await requireAdmin(req); return ok({ flags: await getFlags() }); });

/** Turn a switch on / off (booleans) or set the maintenance message (text). Every change is written to the audit log. */
export const POST = route(async (req) => {
  const a = await requireAdmin(req);
  const { key, value } = await readJson<{ key?: string; value?: unknown }>(req);
  if (!key || !(FLAG_KEYS as readonly string[]).includes(key)) throw E.bad();
  const isText = key.startsWith("maintenance_");
  if (isText ? typeof value !== "string" || value.length > 200 : typeof value !== "boolean") throw E.bad();
  if (isText && !(value as string).trim()) must(await db().from("hl_flags").delete().eq("key", key));
  else must(await db().from("hl_flags").upsert({ key, value, updated_at: new Date().toISOString(), updated_by: a.username }, { onConflict: "key" }));
  invalidateFlags(); forget("admin-today");
  await audit(a.username, "flag.set", key, { value: isText ? String(value).slice(0, 60) : value });
  return ok({ flags: await getFlags() });
});
