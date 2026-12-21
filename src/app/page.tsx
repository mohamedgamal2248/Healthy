import { Landing } from "@/components/Landing";
import { PRICING, TRIAL_CREDITS } from "@/config/pricing";
import { quoteAll } from "@/server/pi-price";
import { MEAL_SEEDS } from "@/data/meals";
import { CHALLENGE_SEEDS } from "@/data/challenges";
import { sampleWeek } from "@/server/sample-week";

export const revalidate = 60;

export default async function Home() {
  const quotes = await quoteAll();
  const items = quotes.map((q) => ({ key: q.key, kind: PRICING[q.key].kind, pricePi: q.pricePi, usd: q.usd, credits: PRICING[q.key].credits, days: PRICING[q.key].days }));
  const { name_ar, name_en, calories, protein_g } = MEAL_SEEDS.find((m) => m.id === "foul-balady")!;
  return <Landing items={items} trial={TRIAL_CREDITS} meal={{ name_ar, name_en, calories, protein_g }} challenge={CHALLENGE_SEEDS[0]} sample={sampleWeek()} mealCount={MEAL_SEEDS.length} />;
}
