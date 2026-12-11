// Checks the meal catalogue before it ships. Usage: npm run validate:meals
// Exits with code 1 if any meal fails (non-halal ingredient, odd numbers, duplicate, missing translation).
import { MEAL_SEEDS } from "../src/data/meals";
import { MEALS_EN } from "../src/data/meals-en";
import { coverage, validateCatalogue, validateSnacks } from "../src/data/meal-validate";
import { SNACKS } from "../src/lib/planner";

const issues = [...validateCatalogue(MEAL_SEEDS, MEALS_EN), ...validateSnacks(SNACKS)];

console.log(`Catalogue: ${MEAL_SEEDS.length} meals, ${SNACKS.length} snacks\n`);
console.table(coverage(MEAL_SEEDS));

if (issues.length === 0) {
  console.log("\nAll checks passed: halal, numbers, duplicates, translations, structure.");
} else {
  console.log(`\n${issues.length} problem(s):`);
  for (const i of issues) console.log(`  [${i.check}] ${i.id}: ${i.message}`);
  process.exit(1);
}
