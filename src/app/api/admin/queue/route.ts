import { db, must } from "@/server/supabase";
import { ok, readJson, route, E } from "@/server/http";
import { requireAdmin } from "@/server/auth";
import { audit } from "@/server/audit";

/** Everything that needs a decision: "this refusal was wrong" reports and the newest shared community recipes. */
export const GET = route(async (req) => {
  await requireAdmin(req);
  const [reports, recipes] = await Promise.all([
    db().from("hl_ai_reports").select("id,created_at,username,kind,reason,text").order("created_at", { ascending: false }).limit(40),
    db().from("hl_recipes").select("id,username,title,hidden,shared_at,like_count").eq("shared", true).order("shared_at", { ascending: false }).limit(25),
  ]);
  return ok({ reports: must(reports), recipes: must(recipes) });
});

/** Close a report, or hide / show a community recipe. Audited. */
export const POST = route(async (req) => {
  const a = await requireAdmin(req);
  const { action, id } = await readJson<{ action?: string; id?: string | number }>(req);
  if (action === "dismiss_report" && typeof id === "number") {
    must(await db().from("hl_ai_reports").delete().eq("id", id));
    await audit(a.username, "report.dismiss", String(id));
    return ok({ ok: true });
  }
  if ((action === "hide_recipe" || action === "show_recipe") && typeof id === "string" && /^[0-9a-f-]{36}$/i.test(id)) {
    must(await db().from("hl_recipes").update({ hidden: action === "hide_recipe" }).eq("id", id));
    await audit(a.username, `recipe.${action === "hide_recipe" ? "hide" : "show"}`, id);
    return ok({ ok: true });
  }
  throw E.bad();
});
