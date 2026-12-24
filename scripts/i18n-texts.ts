// Finds every English text the app shows next to its Arabic one, so the Simplified Chinese dictionary (src/i18n/zh-ui.ts) can be checked.
// Run `npm run i18n:check` to list texts without a Chinese line. The owner-only admin pages are left out on purpose.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const load = createRequire(import.meta.url);
// Both come with packages the project already has (tsx, next): TypeScript is stripped first, then the plain JavaScript is parsed.
const { transformSync } = load("esbuild") as { transformSync: (s: string, o: object) => { code: string } };
const acorn = load("next/dist/compiled/acorn") as { parse: (s: string, o: object) => Node };
type Node = { type: string; start: number; end: number } & Record<string, unknown>;

const AR = /[؀-ۿ]/;
const SKIP = /admin|config\/egypt-foods|AdminTools|i18n|data\/meal|lib\/planner|lib\/reminder|server\/ai\/(?!safety)|sample-week|server\/seed|broadcast/i;

const files = (dir: string): string[] => readdirSync(dir).flatMap((f) => { const p = join(dir, f); return statSync(p).isDirectory() ? files(p) : /\.tsx?$/.test(f) ? [p] : []; });

/** Icon names and toast kinds that sit next to an Arabic text in the code. */
const CODE = /^(ok|err|scale|bolt|heart|u|(arrow|chevron)[LRUD])$/;

/** All the sentences an expression can produce; changing parts become {0}, {1}... */
function texts(n: Node): string[] {
  if (n.type === "Literal") return typeof n.value === "string" ? [n.value] : [];
  if (n.type === "ConditionalExpression") return [...texts(n.consequent as Node), ...texts(n.alternate as Node)];
  if (n.type === "LogicalExpression") return [...texts(n.left as Node), ...texts(n.right as Node)];
  if (n.type === "TemplateLiteral") return [(n.quasis as { value: { cooked: string } }[]).map((q, i, all) => q.value.cooked + (i < all.length - 1 ? `{${i}}` : "")).join("")];
  return [];
}

export function collectTexts(root = "src"): Map<string, string> {
  const out = new Map<string, string>();
  for (const f of files(root)) {
    if (SKIP.test(f)) continue;
    const { code } = transformSync(readFileSync(f, "utf8"), { loader: f.endsWith("x") ? "tsx" : "ts", jsx: "automatic", charset: "utf8", target: "esnext" });
    const add = (n: Node) => { for (const t of texts(n)) if (/[A-Za-z]/.test(t.replace(/\{\d\}/g, "")) && !AR.test(t) && !CODE.test(t)) out.set(t, out.get(t) ?? f); };
    const arabic = (n: Node) => AR.test(code.slice(n.start, n.end));
    const pairs = (list: (Node | null)[]) => list.forEach((x, i) => { const y = list[i + 1]; if (x && y && arabic(x) && !arabic(y)) add(y); });
    const walk = (n: Node) => {
      if (n.type === "CallExpression" || n.type === "NewExpression") {
        const args = n.arguments as Node[], callee = n.callee as Node & { name?: string };
        pairs(args);
        if (callee.name === "tr" && args.length === 2) add(args[1]);
      }
      if (n.type === "ArrayExpression") pairs(n.elements as (Node | null)[]);
      if (n.type === "Property" && /^(en|\w+_en)$/.test((n.key as { name?: string }).name ?? "")) add(n.value as Node);
      if (n.type === "VariableDeclarator" && n.init && /_EN$/.test((n.id as { name?: string }).name ?? "")) add(n.init as Node);
      for (const v of Object.values(n)) {
        if (Array.isArray(v)) { for (const x of v) if (x && typeof x === "object" && "type" in x) walk(x as Node); }
        else if (v && typeof v === "object" && "type" in v) walk(v as Node);
      }
    };
    walk(acorn.parse(code, { ecmaVersion: "latest", sourceType: "module" }));
  }
  return out;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  void (async () => {
    const { ZH_UI } = await import("../src/i18n/zh-ui");
    const { ZH_MEALS } = await import("../src/i18n/zh-meals");
    const all = collectTexts();
    const missing = [...all].filter(([t]) => !(t in ZH_UI) && !(t in ZH_MEALS));
    if (process.argv.includes("--json")) console.log(JSON.stringify(missing));
    else { missing.forEach(([t, f]) => console.log(`${f}: ${t}`)); console.log(`${all.size} texts, ${missing.length} without Chinese`); }
  })();
}
