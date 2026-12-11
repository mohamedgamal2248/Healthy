// Regional meals for diabetes and high blood pressure: every dish carries both diabetes_friendly and low_salt and meets their rules
// in meal-validate.ts (no added sugar or sweet sauce, at most 600 kcal, 15%+ energy from protein; no soy / fish sauce, pickles or salty foods).
// Asian dishes get their flavour from ginger, garlic, lime, herbs, vinegar and spices instead of salty sauces.
// Without them a regional plan for a user with diabetes or hypertension had empty slots (no catalogue meal carried the tags).
// Same rules as the other regional packs: bilingual in one place, halal. Calories / protein are per serving and approximate.
import { regionalPack, type Pair } from "./meal-types";

const pack = regionalPack();
const r = pack.add;
export const MEALS_EN_HEALTH = pack.en;

const US: Pair = ["أمريكا", "USA"];
const KR: Pair = ["كوريا", "Korea"], JP: Pair = ["اليابان", "Japan"], CN: Pair = ["الصين", "China"];
const VN: Pair = ["فيتنام", "Vietnam"], ID: Pair = ["إندونيسيا", "Indonesia"], MY: Pair = ["ماليزيا", "Malaysia"], TH: Pair = ["تايلاند", "Thailand"];
const IN: Pair = ["الهند", "India"];
const TR: Pair = ["تركيا", "Turkey"], ES: Pair = ["إسبانيا", "Spain"], GR: Pair = ["اليونان", "Greece"], IT: Pair = ["إيطاليا", "Italy"];
const H = ["diabetes_friendly", "low_salt"] as const;

// ============================================================ USA
r(US, "us-spinach-mushroom-egg-scramble", "breakfast", ["بيض مخفوق بالسبانخ والمشروم مع توست أسمر", "Spinach and mushroom egg scramble with whole-wheat toast"], 10, 300, 20, [...H, "vegetarian", "weight_loss"],
  ["بروتين البيض مع خضار كثيرة وشريحة خبز أسمر واحدة: فطار لا يرفع السكر بسرعة.", "Egg protein with plenty of vegetables and one slice of whole-wheat bread: a breakfast that keeps blood sugar steady."],
  [["بيض", "Eggs", "٢", "2", "eggs"], ["سبانخ", "Spinach", "كوب", "1 cup", "spinach"], ["مشروم", "Mushrooms", "٥ حبات شرائح", "5, sliced", "mushrooms"], ["خبز قمح كامل", "Whole-wheat bread", "شريحة", "1 slice", "bread"], ["زيت زيتون", "Olive oil", "ملعقة صغيرة", "1 teaspoon"], ["فلفل أسود", "Black pepper", "رشة", "a pinch"]],
  [["قلّب المشروم في الزيت ٣ دقائق ثم أضف السبانخ حتى تذبل.", "Cook the mushrooms in the oil for 3 minutes, then add the spinach until wilted."], ["اخفق البيض بالفلفل الأسود وصبّه على الخضار وقلّب بهدوء حتى يتماسك.", "Beat the eggs with black pepper, pour over the vegetables and stir gently until set."], ["قدّمه مع شريحة التوست.", "Serve with the toast."]]);

r(US, "us-oatmeal-berries-walnuts", "breakfast", ["شوفان باللبن والتوت وعين الجمل بدون سكر", "Oatmeal with berries and walnuts, no added sugar"], 10, 330, 14, [...H, "vegetarian"],
  ["ألياف الشوفان والتوت ودهون عين الجمل تبطئ امتصاص السكر، والحلاوة من الفاكهة فقط.", "Fibre from oats and berries and fat from walnuts slow sugar absorption; the only sweetness is from fruit."],
  [["شوفان", "Oats", "٤٠ جم", "40 g", "oats"], ["لبن قليل الدسم", "Low-fat milk", "كوب", "1 cup", "milk"], ["توت أو فراولة", "Berries or strawberries", "نصف كوب", "1/2 cup"], ["عين الجمل", "Walnuts", "ملعقة كبيرة", "1 tablespoon"], ["قرفة", "Cinnamon", "رشة", "a pinch"]],
  [["سخّن اللبن وأضف الشوفان واطهه ٤ دقائق مع التقليب.", "Warm the milk, add the oats and cook 4 minutes, stirring."], ["أضف القرفة وانقله لطبق.", "Stir in the cinnamon and transfer to a bowl."], ["ضع التوت وعين الجمل المكسّر فوقه وقدّمه.", "Top with the berries and broken walnuts and serve."]]);

r(US, "us-turkey-veggie-egg-muffins", "breakfast", ["مافن البيض بالديك الرومي والخضار", "Turkey and vegetable egg muffins"], 25, 280, 26, [...H, "muscle_gain", "weight_loss"],
  ["أكواب بيض مخبوزة بالديك الرومي والخضار: بروتين عالٍ بدون نشويات، وتُجهَّز مسبقًا للأسبوع.", "Baked egg cups with turkey and vegetables: high protein, no starch, and easy to make ahead for the week."],
  [["بيض", "Eggs", "٣", "3", "eggs"], ["ديك رومي مفروم", "Ground turkey", "٥٠ جم", "50 g", "turkey"], ["فلفل رومي", "Bell pepper", "نصف حبة مقطعة", "1/2, diced", "pepper"], ["سبانخ", "Spinach", "نصف كوب مفروم", "1/2 cup, chopped", "spinach"], ["بصل", "Onion", "ربع حبة", "1/4", "onion"]],
  [["سخّن الفرن على ١٨٠ درجة وحمّر الديك الرومي مع البصل ٥ دقائق.", "Heat the oven to 180°C and brown the turkey with the onion for 5 minutes."], ["اخفق البيض وأضف إليه الديك الرومي والفلفل والسبانخ.", "Beat the eggs and stir in the turkey, pepper and spinach."], ["وزّع الخليط في ٤ قوالب مافن مدهونة واخبزه ١٨ دقيقة.", "Divide among 4 greased muffin cups and bake 18 minutes."]]);

r(US, "us-chicken-quinoa-salad", "lunch", ["سلطة الكينوا بالدجاج المشوي والخضار", "Grilled chicken and quinoa salad"], 25, 450, 38, [...H, "muscle_gain"],
  ["كينوا بطيئة الامتصاص مع دجاج مشوي وخضار وصلصة ليمون بدل الصلصات الجاهزة المالحة.", "Slow-release quinoa with grilled chicken, vegetables and a lemon dressing instead of salty bottled sauces."],
  [["صدر دجاج", "Chicken breast", "١٢٠ جم", "120 g", "chicken"], ["كينوا", "Quinoa", "ربع كوب (جاف)", "1/4 cup (dry)"], ["خيار", "Cucumber", "حبة", "1", "cucumber"], ["طماطم", "Tomato", "حبة", "1", "tomato"], ["ليمون", "Lemon", "نصف حبة", "1/2", "lemon"], ["زيت زيتون وبقدونس", "Olive oil and parsley", "ملعقة صغيرة وحفنة", "1 teaspoon and a handful"]],
  [["اطهِ الكينوا في نصف كوب ماء ١٥ دقيقة واتركها تبرد.", "Simmer the quinoa in half a cup of water for 15 minutes and let it cool."], ["تبّل الدجاج بالفلفل والثوم المجفف واشوِه ٥ دقائق لكل جانب ثم قطّعه.", "Season the chicken with pepper and garlic powder, grill 5 minutes per side and slice."], ["قطّع الخضار واخلطها مع الكينوا والبقدونس.", "Chop the vegetables and toss with the quinoa and parsley."], ["أضف الدجاج والليمون وزيت الزيتون وقدّمها.", "Add the chicken, lemon and olive oil and serve."]]);

r(US, "us-lemon-dill-salmon-salad", "lunch", ["سلطة السلمون بالليمون والشبت", "Lemon-dill salmon salad"], 20, 420, 32, [...H],
  ["سلمون غني بالأوميغا ٣ فوق خضار وأفوكادو: غداء مشبع ومفيد للقلب.", "Omega-3-rich salmon over greens and avocado: a filling, heart-friendly lunch."],
  [["سلمون", "Salmon", "١١٠ جم", "110 g", "fish"], ["خس", "Lettuce", "٢ كوب", "2 cups", "lettuce"], ["خيار", "Cucumber", "حبة", "1", "cucumber"], ["أفوكادو", "Avocado", "ربع حبة", "1/4", "avocado"], ["ليمون وشبت", "Lemon and dill", "نصف ليمونة وحفنة", "1/2 lemon and a handful", "lemon"]],
  [["اشوِ السلمون في طاسة ٤ دقائق لكل جانب مع الليمون والشبت.", "Pan-cook the salmon 4 minutes per side with lemon and dill."], ["قطّع الخس والخيار والأفوكادو في طبق.", "Chop the lettuce, cucumber and avocado into a bowl."], ["فتّت السلمون فوق السلطة واعصر باقي الليمون.", "Flake the salmon over the salad and squeeze over the rest of the lemon."]]);

// ============================================================ EAST ASIA
r(CN, "cn-millet-porridge-egg", "breakfast", ["عصيدة الدخن الصينية مع بيض مسلوق", "Chinese millet porridge with a boiled egg"], 25, 300, 14, [...H, "vegetarian", "budget"],
  ["فطار صيني تقليدي: الدخن حبة كاملة غنية بالألياف، مع بيضة للبروتين.", "A traditional Chinese breakfast: millet is a fibre-rich whole grain, with an egg for protein."],
  [["دخن", "Millet", "ربع كوب", "1/4 cup"], ["بيض", "Egg", "١ مسلوق", "1, boiled", "eggs"], ["خيار", "Cucumber", "نصف حبة", "1/2", "cucumber"], ["جنزبيل", "Ginger", "شريحة", "1 slice", "ginger"], ["خل أرز", "Rice vinegar", "ملعقة صغيرة", "1 teaspoon"]],
  [["اغسل الدخن واطهه مع ٣ أكواب ماء والجنزبيل ٢٠ دقيقة حتى يصبح كريميًا.", "Rinse the millet and simmer with 3 cups of water and the ginger for 20 minutes until creamy."], ["قطّع الخيار شرائح وتبّله بخل الأرز.", "Slice the cucumber and dress it with the rice vinegar."], ["قدّم العصيدة مع البيضة والخيار.", "Serve the porridge with the egg and cucumber."]]);

r(KR, "kr-soft-tofu-egg-scramble", "breakfast", ["توفو طري مخفوق بالبيض والبصل الأخضر", "Korean-style soft tofu and egg scramble"], 10, 280, 21, [...H, "vegetarian", "weight_loss"],
  ["توفو وبيض: بروتين نباتي وحيواني بدون نشويات تقريبًا، بنكهة الثوم والسمسم.", "Tofu and egg: plant and animal protein with almost no starch, flavoured with garlic and sesame."],
  [["توفو طري", "Soft tofu", "١٥٠ جم", "150 g"], ["بيض", "Egg", "١", "1", "eggs"], ["بصل أخضر", "Spring onion", "عودان", "2 stalks", "onion"], ["ثوم", "Garlic", "فص", "1 clove", "garlic"], ["زيت سمسم وسمسم", "Sesame oil and seeds", "نصف ملعقة صغيرة", "1/2 teaspoon"], ["فلفل حار مجروش", "Chili flakes", "رشة", "a pinch", "chili"]],
  [["قلّب الثوم في زيت السمسم ٣٠ ثانية.", "Fry the garlic in the sesame oil for 30 seconds."], ["أضف التوفو وفتّته بالملعقة ٣ دقائق.", "Add the tofu and break it up with a spoon for 3 minutes."], ["اكسر البيضة وقلّب حتى تتماسك ثم أضف البصل الأخضر والسمسم والفلفل.", "Crack in the egg and stir until set, then add the spring onion, sesame and chili."]]);

r(CN, "cn-steamed-chicken-shiitake", "lunch", ["دجاج مبخّر بالشيتاكي والجنزبيل مع أرز بني", "Steamed chicken with shiitake and ginger, brown rice"], 30, 450, 36, [...H, "muscle_gain"],
  ["طهي بالبخار بدون صلصات مالحة: نكهة المشروم والجنزبيل تكفي، والأرز البني بطيء الامتصاص.", "Steamed without salty sauces: mushrooms and ginger carry the flavour, and brown rice digests slowly."],
  [["صدر دجاج شرائح", "Chicken breast, sliced", "١٢٠ جم", "120 g", "chicken"], ["مشروم شيتاكي", "Shiitake mushrooms", "٦ حبات", "6", "mushrooms"], ["جنزبيل", "Ginger", "٤ شرائح رفيعة", "4 thin slices", "ginger"], ["أرز بني مسلوق", "Cooked brown rice", "نصف كوب", "1/2 cup", "rice"], ["بروكلي", "Broccoli", "كوب", "1 cup", "broccoli"], ["زيت سمسم", "Sesame oil", "نصف ملعقة صغيرة", "1/2 teaspoon"]],
  [["اخلط الدجاج مع المشروم والجنزبيل وزيت السمسم في طبق مقاوم للحرارة.", "Mix the chicken with the mushrooms, ginger and sesame oil in a heatproof dish."], ["ضعه على البخار ١٥ دقيقة حتى ينضج الدجاج.", "Steam for 15 minutes until the chicken is cooked."], ["ضع البروكلي على البخار آخر ٤ دقائق.", "Add the broccoli to the steamer for the last 4 minutes."], ["قدّمه مع الأرز البني.", "Serve with the brown rice."]]);

r(KR, "kr-chicken-sesame-salad", "lunch", ["سلطة الدجاج الكورية بصلصة السمسم والخل", "Korean chicken salad with sesame-vinegar dressing"], 20, 380, 34, [...H, "weight_loss"],
  ["دجاج مسلوق مع كرنب وخضار مقرمشة وصلصة خل وسمسم بدل الصلصات المالحة.", "Poached chicken with cabbage and crunchy vegetables in a vinegar-sesame dressing instead of salty sauces."],
  [["صدر دجاج", "Chicken breast", "١٢٠ جم", "120 g", "chicken"], ["كرنب", "Cabbage", "كوبان مبشور", "2 cups, shredded", "cabbage"], ["جزر", "Carrot", "نصف حبة شرائح رفيعة", "1/2, in thin strips", "carrot"], ["خيار", "Cucumber", "نصف حبة", "1/2", "cucumber"], ["خل أرز", "Rice vinegar", "ملعقة كبيرة", "1 tablespoon"], ["زيت سمسم وسمسم محمص", "Sesame oil and toasted sesame", "ملعقة صغيرة", "1 teaspoon"]],
  [["اسلق الدجاج ١٥ دقيقة في ماء مع شريحة جنزبيل ثم فتّته.", "Poach the chicken for 15 minutes in water with a slice of ginger, then shred."], ["اخلط الخل وزيت السمسم ورشة فلفل حار.", "Whisk the vinegar, sesame oil and a pinch of chili."], ["اخلط الكرنب والجزر والخيار والدجاج مع الصلصة ورشّ السمسم.", "Toss the cabbage, carrot, cucumber and chicken with the dressing and sprinkle with sesame."]]);

r(CN, "cn-garlic-tofu-bok-choy", "lunch", ["توفو بالثوم مع بوك تشوي ومشروم وأرز بني", "Garlic tofu with bok choy, mushrooms and brown rice"], 20, 420, 22, [...H, "vegetarian"],
  ["غداء نباتي صيني: توفو للبروتين وخضار كثيرة، بالثوم والجنزبيل بدل صلصة الصويا.", "A Chinese vegetarian lunch: tofu for protein and plenty of vegetables, with garlic and ginger instead of soy sauce."],
  [["توفو صلب", "Firm tofu", "١٥٠ جم مكعبات", "150 g, cubed"], ["بوك تشوي (كرنب صيني)", "Bok choy", "كوبان", "2 cups", "cabbage"], ["مشروم", "Mushrooms", "٥ حبات", "5", "mushrooms"], ["ثوم وجنزبيل", "Garlic and ginger", "ملعقة صغيرة", "1 teaspoon", "garlic"], ["أرز بني مسلوق", "Cooked brown rice", "نصف كوب", "1/2 cup", "rice"], ["خل أرز", "Rice vinegar", "ملعقة صغيرة", "1 teaspoon"]],
  [["حمّر مكعبات التوفو في ملعقة زيت صغيرة ٥ دقائق وأخرجها.", "Brown the tofu cubes in a teaspoon of oil for 5 minutes and set aside."], ["قلّب الثوم والجنزبيل ثم أضف البوك تشوي والمشروم و٣ ملاعق ماء ٣ دقائق.", "Fry the garlic and ginger, then add the bok choy, mushrooms and 3 tablespoons of water for 3 minutes."], ["أعد التوفو وأضف الخل وقلّب دقيقة.", "Return the tofu, add the vinegar and toss for a minute."], ["قدّمه مع الأرز البني.", "Serve with the brown rice."]]);

r(JP, "jp-baked-mackerel-radish", "dinner", ["ماكريل في الفرن مع فجل مبشور وسبانخ", "Baked mackerel with grated radish and spinach"], 25, 380, 30, [...H],
  ["سمك دهني غني بالأوميغا ٣، والفجل والليمون يعطيان النكهة بدون ملح.", "An oily fish rich in omega-3; radish and lemon give flavour without salt."],
  [["سمك ماكريل", "Mackerel fillet", "١٢٠ جم", "120 g", "fish"], ["فجل أبيض", "White radish (daikon)", "ربع كوب مبشور", "1/4 cup, grated"], ["سبانخ", "Spinach", "كوبان", "2 cups", "spinach"], ["ليمون", "Lemon", "نصف حبة", "1/2", "lemon"], ["سمسم", "Sesame seeds", "رشة", "a pinch"]],
  [["سخّن الفرن على ٢٠٠ درجة واخبز السمك ١٢ دقيقة.", "Heat the oven to 200°C and bake the mackerel for 12 minutes."], ["اسلق السبانخ دقيقة واعصرها ورشّ عليها السمسم.", "Blanch the spinach for a minute, squeeze it and sprinkle with sesame."], ["قدّم السمك مع الفجل المبشور والليمون والسبانخ.", "Serve the fish with the grated radish, lemon and spinach."]]);

// ============================================================ SOUTH-EAST ASIA
r(ID, "id-tempeh-egg-scramble", "breakfast", ["تمبيه مخفوق بالبيض والكركم", "Indonesian spiced tempeh and egg scramble"], 15, 330, 24, [...H, "vegetarian", "muscle_gain"],
  ["التمبيه فول صويا مخمّر غني بالبروتين والألياف: فطار إندونيسي مشبع.", "Tempeh is fermented soybean, rich in protein and fibre: a filling Indonesian breakfast."],
  [["تمبيه", "Tempeh", "٨٠ جم مكعبات", "80 g, cubed"], ["بيض", "Egg", "١", "1", "eggs"], ["بصل أحمر", "Red onion", "ربع حبة", "1/4", "onion"], ["طماطم", "Tomato", "حبة", "1", "tomato"], ["كركم وفلفل حار", "Turmeric and chili", "رشة", "a pinch", "chili"], ["زيت", "Oil", "ملعقة صغيرة", "1 teaspoon"]],
  [["حمّر التمبيه في الزيت ٥ دقائق.", "Brown the tempeh in the oil for 5 minutes."], ["أضف البصل والطماطم والكركم والفلفل ٣ دقائق.", "Add the onion, tomato, turmeric and chili for 3 minutes."], ["اكسر البيضة وقلّب حتى تتماسك وقدّمه.", "Crack in the egg, stir until set and serve."]]);

r(TH, "th-khai-toon-chicken", "breakfast", ["كاي تون: بيض تايلاندي على البخار بالدجاج المفروم", "Khai toon: Thai steamed egg with minced chicken"], 20, 260, 24, [...H, "weight_loss"],
  ["بيض ودجاج على البخار بدون زيت تقريبًا، بنكهة البصل الأخضر والكزبرة.", "Egg and chicken steamed with almost no oil, flavoured with spring onion and coriander."],
  [["بيض", "Eggs", "٢", "2", "eggs"], ["دجاج مفروم", "Minced chicken", "٥٠ جم", "50 g", "chicken"], ["بصل أخضر", "Spring onion", "عود", "1 stalk", "onion"], ["كزبرة", "Coriander", "حفنة صغيرة", "a small handful"], ["ماء", "Water", "ربع كوب", "1/4 cup"], ["فلفل أبيض", "White pepper", "رشة", "a pinch"]],
  [["اخفق البيض مع الماء والدجاج والفلفل الأبيض.", "Beat the eggs with the water, chicken and white pepper."], ["صبّه في وعاء صغير وضعه على البخار ١٢ دقيقة حتى يتماسك.", "Pour into a small bowl and steam for 12 minutes until set."], ["رشّ البصل الأخضر والكزبرة وقدّمه.", "Top with spring onion and coriander and serve."]]);

r(MY, "my-chicken-oat-porridge", "breakfast", ["بوبور الشوفان الماليزي بالدجاج والجنزبيل", "Malaysian savoury oat porridge with chicken and ginger"], 15, 320, 26, [...H],
  ["الشوفان بدل الأرز الأبيض في العصيدة المالحة: ألياف أكثر وارتفاع سكر أبطأ.", "Oats instead of white rice in a savoury porridge: more fibre and a slower rise in blood sugar."],
  [["شوفان", "Oats", "٤٠ جم", "40 g", "oats"], ["صدر دجاج مفروم", "Minced chicken breast", "٧٠ جم", "70 g", "chicken"], ["جنزبيل", "Ginger", "٣ شرائح", "3 slices", "ginger"], ["ثوم", "Garlic", "فص", "1 clove", "garlic"], ["بصل أخضر", "Spring onion", "عود", "1 stalk", "onion"]],
  [["اغلِ كوبين من الماء مع الجنزبيل والثوم ٣ دقائق.", "Simmer 2 cups of water with the ginger and garlic for 3 minutes."], ["أضف الدجاج وقلّب حتى ينضج.", "Add the chicken and stir until cooked."], ["أضف الشوفان واتركه ٥ دقائق حتى يصبح كريميًا وقدّمه بالبصل الأخضر.", "Add the oats and cook 5 minutes until creamy; serve with the spring onion."]]);

r(VN, "vn-goi-ga-chicken-salad", "lunch", ["غوي غا: سلطة الدجاج والكرنب الفيتنامية", "Goi ga: Vietnamese chicken and cabbage salad"], 20, 380, 34, [...H, "weight_loss"],
  ["دجاج وكرنب وأعشاب كثيرة بصلصة ليمون وثوم وفلفل حار بدل صلصة السمك.", "Chicken, cabbage and lots of herbs in a lime, garlic and chili dressing instead of fish sauce."],
  [["صدر دجاج", "Chicken breast", "١٢٠ جم", "120 g", "chicken"], ["كرنب", "Cabbage", "كوبان مبشور", "2 cups, shredded", "cabbage"], ["جزر", "Carrot", "نصف حبة مبشورة", "1/2, grated", "carrot"], ["نعناع وكزبرة", "Mint and coriander", "حفنة كبيرة", "a large handful"], ["ليمون وثوم وفلفل حار", "Lime, garlic and chili", "ليمونة وفص", "1 lime and 1 clove", "lemon"], ["فول سوداني محمص", "Roasted peanuts", "ملعقة صغيرة", "1 teaspoon"]],
  [["اسلق الدجاج ١٥ دقيقة ثم فتّته.", "Poach the chicken for 15 minutes, then shred it."], ["اخلط عصير الليمون مع الثوم والفلفل المفرومين.", "Mix the lime juice with the minced garlic and chili."], ["اخلط الكرنب والجزر والأعشاب والدجاج مع الصلصة.", "Toss the cabbage, carrot, herbs and chicken with the dressing."], ["رشّ الفول السوداني المجروش وقدّمها.", "Scatter the crushed peanuts on top and serve."]]);

r(TH, "th-lemongrass-chicken-brown-rice", "lunch", ["دجاج مشوي بعشب الليمون مع أرز بني وخيار", "Thai lemongrass grilled chicken with brown rice"], 30, 480, 38, [...H, "muscle_gain"],
  ["تتبيلة عشب الليمون والثوم والكزبرة تعطي الدجاج نكهة قوية بدون صلصات مالحة.", "A lemongrass, garlic and coriander marinade gives the chicken bold flavour without salty sauces."],
  [["صدر دجاج", "Chicken breast", "١٣٠ جم", "130 g", "chicken"], ["عشب الليمون", "Lemongrass", "عود مفروم", "1 stalk, minced"], ["ثوم وكزبرة", "Garlic and coriander", "فصان وحفنة", "2 cloves and a handful", "garlic"], ["أرز بني مسلوق", "Cooked brown rice", "نصف كوب", "1/2 cup", "rice"], ["خيار", "Cucumber", "حبة", "1", "cucumber"], ["ليمون", "Lime", "نصف حبة", "1/2", "lemon"]],
  [["اهرس عشب الليمون والثوم والكزبرة مع الليمون وتبّل الدجاج ٢٠ دقيقة.", "Pound the lemongrass, garlic and coriander with the lime and marinate the chicken for 20 minutes."], ["اشوِ الدجاج ٦ دقائق لكل جانب.", "Grill the chicken 6 minutes per side."], ["قطّعه وقدّمه مع الأرز البني والخيار.", "Slice and serve with the brown rice and cucumber."]]);

r(ID, "id-pepes-ikan", "lunch", ["بيبيس إيكان: سمك مبخّر بالتوابل في ورق الموز", "Pepes ikan: spiced fish steamed in banana leaf"], 35, 420, 32, [...H],
  ["سمك مطهو بالبخار مع الكركم والطماطم والريحان: طريقة إندونيسية خفيفة بدون قلي.", "Fish steamed with turmeric, tomato and basil: a light Indonesian method with no frying."],
  [["فيليه سمك", "Fish fillet", "١٣٠ جم", "130 g", "fish"], ["طماطم", "Tomato", "حبة شرائح", "1, sliced", "tomato"], ["كركم وثوم وجنزبيل", "Turmeric, garlic and ginger", "ملعقة صغيرة مهروسة", "1 teaspoon, pounded", "ginger"], ["ريحان وفلفل حار", "Basil and chili", "حفنة وقطعة", "a handful and 1", "chili"], ["ورق موز أو قصدير", "Banana leaf or foil", "قطعة", "1 sheet"], ["أرز بني مسلوق", "Cooked brown rice", "نصف كوب", "1/2 cup", "rice"]],
  [["ادهن السمك بخليط الكركم والثوم والجنزبيل.", "Rub the fish with the turmeric, garlic and ginger paste."], ["ضعه على ورق الموز مع الطماطم والريحان والفلفل ولفّه بإحكام.", "Lay it on the banana leaf with the tomato, basil and chili and wrap tightly."], ["اطهه على البخار ٢٠ دقيقة.", "Steam for 20 minutes."], ["قدّمه مع الأرز البني.", "Serve with the brown rice."]]);

r(MY, "my-tofu-vegetable-curry", "dinner", ["كاري التوفو والخضار الماليزي الخفيف", "Light Malaysian tofu and vegetable curry"], 30, 360, 18, [...H, "vegetarian"],
  ["كاري بكمية قليلة من حليب جوز الهند وخضار كثيرة: دافئ وغني بالألياف.", "A curry with only a little coconut milk and lots of vegetables: warming and full of fibre."],
  [["توفو صلب", "Firm tofu", "١٢٠ جم", "120 g"], ["قرنبيط", "Cauliflower", "كوب", "1 cup", "cauliflower"], ["فاصوليا خضراء", "Green beans", "نصف كوب", "1/2 cup", "green_beans"], ["حليب جوز الهند", "Coconut milk", "٣ ملاعق كبيرة", "3 tablespoons", "coconut_milk"], ["بودرة كاري وكركم", "Curry powder and turmeric", "ملعقة صغيرة", "1 teaspoon"], ["ثوم وجنزبيل", "Garlic and ginger", "ملعقة صغيرة", "1 teaspoon", "ginger"]],
  [["قلّب الثوم والجنزبيل والتوابل في نصف ملعقة زيت دقيقة.", "Fry the garlic, ginger and spices in half a teaspoon of oil for a minute."], ["أضف القرنبيط والفاصوليا وكوبًا من الماء واتركها ١٠ دقائق.", "Add the cauliflower, beans and a cup of water and simmer 10 minutes."], ["أضف التوفو وحليب جوز الهند واتركه ٥ دقائق وقدّمه.", "Add the tofu and coconut milk, simmer 5 minutes and serve."]]);

r(VN, "vn-ginger-chicken-cabbage-soup", "dinner", ["شوربة الدجاج بالجنزبيل والكرنب الفيتنامية", "Vietnamese ginger chicken and cabbage soup"], 25, 300, 30, [...H, "weight_loss"],
  ["مرق صافٍ بالجنزبيل مع دجاج وكرنب: عشاء خفيف ودافئ بدون صلصات مالحة.", "A clear ginger broth with chicken and cabbage: a light, warm dinner without salty sauces."],
  [["صدر دجاج", "Chicken breast", "١٢٠ جم", "120 g", "chicken"], ["كرنب", "Cabbage", "كوبان", "2 cups", "cabbage"], ["جزر", "Carrot", "نصف حبة", "1/2", "carrot"], ["جنزبيل", "Ginger", "٥ شرائح", "5 slices", "ginger"], ["بصل أخضر وكزبرة", "Spring onion and coriander", "حفنة", "a handful", "onion"]],
  [["اغلِ ٣ أكواب ماء مع الجنزبيل والدجاج ١٥ دقيقة ثم أخرج الدجاج وفتّته.", "Simmer 3 cups of water with the ginger and chicken for 15 minutes, then remove and shred the chicken."], ["أضف الكرنب والجزر للمرق ٥ دقائق.", "Add the cabbage and carrot to the broth for 5 minutes."], ["أعد الدجاج وأضف الأعشاب ورشة فلفل وقدّمها.", "Return the chicken, add the herbs and a pinch of pepper and serve."]]);

// ============================================================ INDIA
r(IN, "in-sprouted-moong-salad", "breakfast", ["سلطة المونج المنبّت بالطماطم والليمون", "Sprouted moong bean salad"], 10, 260, 16, [...H, "vegetarian", "budget", "weight_loss"],
  ["حبوب المونج المنبّتة غنية بالبروتين والألياف وقليلة التأثير على السكر.", "Sprouted moong beans are rich in protein and fibre with a gentle effect on blood sugar."],
  [["مونج منبّت", "Sprouted moong beans", "كوب", "1 cup"], ["طماطم", "Tomato", "حبة", "1", "tomato"], ["بصل", "Onion", "ربع حبة", "1/4", "onion"], ["خيار", "Cucumber", "نصف حبة", "1/2", "cucumber"], ["ليمون وكزبرة", "Lemon and coriander", "نصف ليمونة وحفنة", "1/2 lemon and a handful", "lemon"], ["كمون محمص", "Roasted cumin", "رشة", "a pinch"]],
  [["اسلق المونج المنبّت دقيقتين على البخار ليطرى قليلًا.", "Steam the sprouts for 2 minutes to soften slightly."], ["قطّع الطماطم والبصل والخيار صغيرًا.", "Finely chop the tomato, onion and cucumber."], ["اخلط الكل مع الليمون والكمون والكزبرة وقدّمها.", "Toss everything with the lemon, cumin and coriander and serve."]]);

r(IN, "in-masala-oats-vegetables", "breakfast", ["شوفان ماسالا بالخضار مع زبادي", "Masala oats with vegetables and yogurt"], 15, 330, 16, [...H, "vegetarian"],
  ["الشوفان المطبوخ بالتوابل والخضار بدل الحلو: فطار هندي بطيء الامتصاص.", "Oats cooked savoury with spices and vegetables: a slow-release Indian breakfast."],
  [["شوفان", "Oats", "٤٠ جم", "40 g", "oats"], ["بسلة وجزر", "Peas and carrot", "نصف كوب", "1/2 cup", "peas"], ["بصل وطماطم", "Onion and tomato", "ربع حبة من كل", "1/4 each", "tomato"], ["كركم وكمون وفلفل حار", "Turmeric, cumin and chili", "رشة من كل", "a pinch each", "chili"], ["زبادي سادة", "Plain yogurt", "نصف كوب", "1/2 cup", "yogurt"]],
  [["قلّب الكمون والبصل في نصف ملعقة زيت دقيقتين ثم أضف الطماطم والخضار والتوابل.", "Fry the cumin and onion in half a teaspoon of oil for 2 minutes, then add the tomato, vegetables and spices."], ["أضف الشوفان وكوبًا من الماء واطهه ٥ دقائق.", "Add the oats and a cup of water and cook 5 minutes."], ["قدّمه مع الزبادي.", "Serve with the yogurt."]]);

r(IN, "in-paneer-bhurji-roti", "breakfast", ["بانير بورجي مع خبز روتي أسمر", "Paneer bhurji with whole-wheat roti"], 15, 380, 22, [...H, "vegetarian", "muscle_gain"],
  ["جبن البانير الطازج المفتّت مع الطماطم والتوابل: بروتين عالٍ بدون بيض.", "Crumbled fresh paneer with tomato and spices: high protein, no eggs."],
  [["جبن بانير طازج", "Fresh paneer", "٨٠ جم", "80 g", "cheese"], ["طماطم", "Tomato", "حبة", "1", "tomato"], ["بصل وفلفل أخضر", "Onion and green chili", "ربع حبة وقطعة", "1/4 and 1", "onion"], ["كركم وكمون", "Turmeric and cumin", "رشة", "a pinch"], ["خبز روتي قمح كامل", "Whole-wheat roti", "رغيف صغير", "1 small", "flour"]],
  [["قلّب الكمون والبصل والفلفل في نصف ملعقة زيت دقيقتين.", "Fry the cumin, onion and chili in half a teaspoon of oil for 2 minutes."], ["أضف الطماطم والكركم ٣ دقائق.", "Add the tomato and turmeric for 3 minutes."], ["فتّت البانير وأضفه وقلّب دقيقتين وقدّمه مع الروتي.", "Crumble in the paneer, stir 2 minutes and serve with the roti."]]);

r(IN, "in-palak-chicken-brown-rice", "lunch", ["دجاج بالسبانخ (بالاك) مع أرز بني", "Palak chicken with brown rice"], 35, 470, 40, [...H, "muscle_gain"],
  ["دجاج مطبوخ في صلصة السبانخ والتوابل: بروتين عالٍ وحديد وألياف.", "Chicken cooked in a spiced spinach sauce: high protein, iron and fibre."],
  [["صدر دجاج مكعبات", "Chicken breast, cubed", "١٣٠ جم", "130 g", "chicken"], ["سبانخ", "Spinach", "٣ أكواب", "3 cups", "spinach"], ["بصل وطماطم", "Onion and tomato", "نصف حبة من كل", "1/2 each", "onion"], ["ثوم وجنزبيل", "Garlic and ginger", "ملعقة صغيرة", "1 teaspoon", "garlic"], ["جارام ماسالا وكمون", "Garam masala and cumin", "نصف ملعقة صغيرة", "1/2 teaspoon"], ["أرز بني مسلوق", "Cooked brown rice", "نصف كوب", "1/2 cup", "rice"]],
  [["اسلق السبانخ دقيقتين واهرسها في الخلاط.", "Blanch the spinach for 2 minutes and blend it."], ["قلّب البصل والثوم والجنزبيل والتوابل في ملعقة زيت صغيرة ثم أضف الطماطم.", "Fry the onion, garlic, ginger and spices in a teaspoon of oil, then add the tomato."], ["أضف الدجاج ٥ دقائق ثم السبانخ واتركه ١٠ دقائق.", "Add the chicken for 5 minutes, then the spinach, and simmer 10 minutes."], ["قدّمه مع الأرز البني.", "Serve with the brown rice."]]);

r(IN, "in-moong-dal-khichdi", "lunch", ["كيتشري المونج دال بالخضار", "Moong dal and vegetable khichdi"], 30, 420, 18, [...H, "vegetarian", "budget"],
  ["عدس أصفر وأرز بني وخضار في قدر واحد: طبق هندي مريح ومتوازن.", "Yellow lentils, brown rice and vegetables in one pot: a comforting, balanced Indian dish."],
  [["مونج دال (عدس أصفر)", "Moong dal (yellow lentils)", "ربع كوب", "1/4 cup", "lentils"], ["أرز بني", "Brown rice", "ثلاث ملاعق كبيرة", "3 tablespoons", "rice"], ["جزر وبسلة وكوسة", "Carrot, peas and zucchini", "كوب", "1 cup", "zucchini"], ["كركم وكمون وجنزبيل", "Turmeric, cumin and ginger", "رشة من كل", "a pinch each", "ginger"], ["زبادي سادة", "Plain yogurt", "نصف كوب", "1/2 cup", "yogurt"]],
  [["اغسل العدس والأرز.", "Rinse the lentils and rice."], ["قلّب الكمون والجنزبيل في نصف ملعقة زيت ثم أضف الخضار والكركم.", "Fry the cumin and ginger in half a teaspoon of oil, then add the vegetables and turmeric."], ["أضف العدس والأرز و٣ أكواب ماء واطهه ٢٥ دقيقة حتى يصبح طريًا.", "Add the lentils, rice and 3 cups of water and cook 25 minutes until soft."], ["قدّمه مع الزبادي.", "Serve with the yogurt."]]);

r(IN, "in-chickpea-kachumber-salad", "lunch", ["سلطة الحمص الكاتشومبر مع زبادي بالنعناع", "Chickpea kachumber salad with mint yogurt"], 15, 400, 19, [...H, "vegetarian"],
  ["حمص وخضار طازجة بالليمون والتوابل: غداء نباتي غني بالألياف ولا يرفع السكر بسرعة.", "Chickpeas and fresh vegetables with lemon and spices: a fibre-rich vegetarian lunch that keeps blood sugar steady."],
  [["حمص مسلوق", "Cooked chickpeas", "كوب", "1 cup", "chickpeas"], ["خيار وطماطم", "Cucumber and tomato", "حبة من كل", "1 each", "cucumber"], ["بصل أحمر", "Red onion", "ربع حبة", "1/4", "onion"], ["ليمون وكمون", "Lemon and cumin", "نصف ليمونة ورشة", "1/2 lemon and a pinch", "lemon"], ["زبادي بالنعناع", "Mint yogurt", "نصف كوب", "1/2 cup", "yogurt"]],
  [["قطّع الخيار والطماطم والبصل مكعبات صغيرة.", "Dice the cucumber, tomato and onion."], ["اخلطها مع الحمص والليمون والكمون.", "Toss with the chickpeas, lemon and cumin."], ["اخلط الزبادي بالنعناع المفروم وقدّمه بجانب السلطة.", "Mix the yogurt with chopped mint and serve alongside."]]);

r(IN, "in-tandoori-chicken-vegetables", "dinner", ["دجاج تندوري في الفرن مع خضار مشوية", "Oven tandoori chicken with roasted vegetables"], 40, 380, 40, [...H, "muscle_gain", "weight_loss"],
  ["تتبيلة الزبادي والتوابل تطرّي الدجاج بدون زيت كثير، مع خضار مشوية بدل الخبز.", "A yogurt-spice marinade keeps the chicken tender with little oil, served with roasted vegetables instead of bread."],
  [["صدر دجاج", "Chicken breast", "١٣٠ جم", "130 g", "chicken"], ["زبادي سادة", "Plain yogurt", "ثلاث ملاعق كبيرة", "3 tablespoons", "yogurt"], ["توابل تندوري (بابريكا وكمون وكركم وجارام ماسالا)", "Tandoori spices (paprika, cumin, turmeric, garam masala)", "ملعقة صغيرة", "1 teaspoon"], ["قرنبيط", "Cauliflower", "كوب", "1 cup", "cauliflower"], ["فلفل رومي وبصل", "Bell pepper and onion", "نصف حبة من كل", "1/2 each", "pepper"], ["ليمون", "Lemon", "نصف حبة", "1/2", "lemon"]],
  [["اخلط الزبادي والتوابل والليمون وتبّل الدجاج ٣٠ دقيقة.", "Mix the yogurt, spices and lemon and marinate the chicken for 30 minutes."], ["سخّن الفرن على ٢٢٠ درجة وضع الدجاج والخضار على صينية.", "Heat the oven to 220°C and lay the chicken and vegetables on a tray."], ["اخبزه ٢٠ دقيقة حتى ينضج الدجاج وتتحمر الخضار وقدّمه.", "Roast 20 minutes until the chicken is cooked and the vegetables are browned, then serve."]]);

// ============================================================ EUROPE AND THE WORLD
r(TR, "tr-cilbir", "breakfast", ["تشيلبر: بيض بوشيه على زبادي بالثوم", "Cilbir: Turkish poached eggs on garlic yogurt"], 15, 330, 22, [...H, "vegetarian"],
  ["بيض وزبادي: بروتين عالٍ ونشويات قليلة، مع شريحة خبز أسمر واحدة.", "Eggs and yogurt: high protein and little starch, with one slice of whole-wheat bread."],
  [["بيض", "Eggs", "٢", "2", "eggs"], ["زبادي سادة", "Plain yogurt", "نصف كوب", "1/2 cup", "yogurt"], ["ثوم", "Garlic", "نصف فص مبشور", "1/2 clove, grated", "garlic"], ["بابريكا أو فلفل حلبي", "Paprika or Aleppo pepper", "رشة", "a pinch"], ["زيت زيتون", "Olive oil", "ملعقة صغيرة", "1 teaspoon"], ["خبز قمح كامل", "Whole-wheat bread", "شريحة", "1 slice", "bread"]],
  [["اخلط الزبادي مع الثوم وافرده في طبق.", "Mix the yogurt with the garlic and spread it on a plate."], ["اسلق البيض بوشيه في ماء يغلي بهدوء ٣ دقائق.", "Poach the eggs in gently simmering water for 3 minutes."], ["ضع البيض فوق الزبادي وأضف زيت الزيتون المخلوط بالبابريكا وقدّمه مع الخبز.", "Set the eggs on the yogurt, drizzle with the paprika oil and serve with the bread."]]);

r(ES, "es-baked-vegetable-tortilla", "breakfast", ["تورتيلا إسبانية بالخضار في الفرن", "Baked Spanish vegetable tortilla"], 30, 320, 20, [...H, "vegetarian"],
  ["عجة إسبانية في الفرن بكمية بطاطس قليلة وخضار أكثر: بروتين وألياف بدون قلي.", "A Spanish omelette baked with less potato and more vegetables: protein and fibre without frying."],
  [["بيض", "Eggs", "٣", "3", "eggs"], ["بطاطس", "Potato", "حبة صغيرة شرائح رفيعة", "1 small, thinly sliced", "potato"], ["كوسة", "Zucchini", "نصف حبة", "1/2", "zucchini"], ["فلفل رومي وبصل", "Bell pepper and onion", "ربع حبة من كل", "1/4 each", "pepper"], ["زيت زيتون", "Olive oil", "ملعقة صغيرة", "1 teaspoon"]],
  [["سخّن الفرن على ١٨٠ درجة وقلّب البطاطس والخضار في الزيت ٨ دقائق.", "Heat the oven to 180°C and soften the potato and vegetables in the oil for 8 minutes."], ["اخفق البيض بالفلفل الأسود وأضف الخضار.", "Beat the eggs with black pepper and add the vegetables."], ["صبّه في طبق صغير مدهون واخبزه ١٥ دقيقة وقطّعه.", "Pour into a small greased dish, bake 15 minutes and cut into wedges."]]);

r(GR, "gr-yogurt-walnuts-berries", "breakfast", ["زبادي يوناني بعين الجمل والتوت بدون عسل", "Greek yogurt with walnuts and berries, no honey"], 5, 300, 20, [...H, "vegetarian", "weight_loss"],
  ["الزبادي اليوناني غني بالبروتين، والتوت والجوز يضيفان الألياف بدون سكر مضاف.", "Greek yogurt is high in protein; berries and walnuts add fibre with no added sugar."],
  [["زبادي يوناني سادة", "Plain Greek yogurt", "كوب (٢٠٠ جم)", "1 cup (200 g)", "yogurt"], ["توت أو فراولة", "Berries or strawberries", "نصف كوب", "1/2 cup"], ["عين الجمل", "Walnuts", "ملعقة كبيرة", "1 tablespoon"], ["قرفة", "Cinnamon", "رشة", "a pinch"]],
  [["ضع الزبادي في وعاء.", "Spoon the yogurt into a bowl."], ["أضف التوت وعين الجمل المكسّر.", "Add the berries and broken walnuts."], ["رشّ القرفة وقدّمه.", "Dust with cinnamon and serve."]]);

r(GR, "gr-chicken-souvlaki-salad", "lunch", ["سلطة سوفلاكي الدجاج بالتزاتزيكي", "Chicken souvlaki salad with tzatziki"], 30, 420, 40, [...H, "muscle_gain"],
  ["دجاج متبّل بالليمون والزعتر مع سلطة وصلصة زبادي بالخيار بدل الجبنة المالحة.", "Lemon-oregano chicken with salad and a cucumber-yogurt sauce in place of salty cheese."],
  [["صدر دجاج مكعبات", "Chicken breast, cubed", "١٣٠ جم", "130 g", "chicken"], ["ليمون وزعتر", "Lemon and oregano", "نصف ليمونة ورشة", "1/2 lemon and a pinch", "lemon"], ["خس وطماطم وبصل أحمر", "Lettuce, tomato and red onion", "كوبان", "2 cups", "lettuce"], ["خيار", "Cucumber", "حبة", "1", "cucumber"], ["زبادي سادة", "Plain yogurt", "نصف كوب", "1/2 cup", "yogurt"], ["ثوم", "Garlic", "فص", "1 clove", "garlic"]],
  [["تبّل الدجاج بالليمون والزعتر ونصف الثوم ١٥ دقيقة ثم اشوِه في أسياخ أو طاسة ٨ دقائق.", "Marinate the chicken in lemon, oregano and half the garlic for 15 minutes, then grill on skewers or in a pan for 8 minutes."], ["ابشر نصف الخيار واعصره واخلطه مع الزبادي وباقي الثوم.", "Grate half the cucumber, squeeze it and mix with the yogurt and remaining garlic."], ["قطّع باقي الخضار في طبق وضع فوقها الدجاج والتزاتزيكي.", "Chop the rest of the vegetables into a bowl and top with the chicken and tzatziki."]]);

r(IT, "it-lentil-vegetable-soup", "lunch", ["شوربة العدس والخضار الإيطالية", "Italian lentil and vegetable soup"], 40, 380, 20, [...H, "vegetarian", "budget"],
  ["عدس بني وخضار في مرق بالأعشاب: ألياف وبروتين نباتي بدون مكعبات مرق مالحة.", "Brown lentils and vegetables in a herb broth: fibre and plant protein without salty stock cubes."],
  [["عدس بني", "Brown lentils", "ثلث كوب", "1/3 cup", "lentils"], ["جزر", "Carrot", "حبة", "1", "carrot"], ["كرفس وبصل", "Celery and onion", "عود ونصف حبة", "1 stalk and 1/2", "onion"], ["طماطم مفرومة", "Chopped tomatoes", "كوب", "1 cup", "tomato"], ["ثوم وروزماري", "Garlic and rosemary", "فص وعود", "1 clove and 1 sprig", "garlic"], ["زيت زيتون", "Olive oil", "ملعقة صغيرة", "1 teaspoon"]],
  [["قلّب البصل والجزر والكرفس والثوم في الزيت ٥ دقائق.", "Soften the onion, carrot, celery and garlic in the oil for 5 minutes."], ["أضف العدس والطماطم والروزماري و٣ أكواب ماء.", "Add the lentils, tomatoes, rosemary and 3 cups of water."], ["اتركها ٣٠ دقيقة على نار هادئة حتى ينضج العدس وقدّمها.", "Simmer 30 minutes until the lentils are tender, then serve."]]);

r(ES, "es-grilled-fish-pisto", "lunch", ["سمك مشوي مع بيستو: خضار إسبانية مطهوة", "Grilled fish with pisto (Spanish stewed vegetables)"], 35, 400, 34, [...H],
  ["سمك أبيض خفيف مع خضار مطهوة بزيت الزيتون والطماطم: غداء متوسطي متوازن.", "Light white fish with vegetables stewed in olive oil and tomato: a balanced Mediterranean lunch."],
  [["فيليه سمك أبيض", "White fish fillet", "١٥٠ جم", "150 g", "fish"], ["كوسة", "Zucchini", "حبة", "1", "zucchini"], ["فلفل رومي", "Bell pepper", "حبة", "1", "pepper"], ["طماطم", "Tomatoes", "٢ حبة", "2", "tomato"], ["بصل وثوم", "Onion and garlic", "نصف حبة وفص", "1/2 and 1 clove", "onion"], ["زيت زيتون", "Olive oil", "ملعقة صغيرة", "1 teaspoon"]],
  [["قطّع الخضار مكعبات وقلّب البصل والثوم في الزيت ٣ دقائق.", "Dice the vegetables and soften the onion and garlic in the oil for 3 minutes."], ["أضف الفلفل والكوسة ثم الطماطم واتركها ٢٠ دقيقة على نار هادئة.", "Add the pepper and zucchini, then the tomatoes, and simmer 20 minutes."], ["اشوِ السمك في طاسة ٣ دقائق لكل جانب.", "Grill the fish in a pan 3 minutes per side."], ["قدّم السمك فوق الخضار.", "Serve the fish on the vegetables."]]);

// ============================================================ Gaps found by the plan simulation (one allergy + diabetes / hypertension)
// USA dinner without seafood
r(US, "us-roast-turkey-cauliflower", "dinner", ["صدر ديك رومي مشوي بالأعشاب مع قرنبيط وبروكلي", "Herb-roasted turkey breast with cauliflower and broccoli"], 40, 420, 40, [...H, "muscle_gain"],
  ["لحم أبيض قليل الدهن بالأعشاب والليمون بدل الملح، مع خضار مشوية بدل النشويات.", "Lean white meat flavoured with herbs and lemon instead of salt, with roasted vegetables in place of starch."],
  [["صدر ديك رومي", "Turkey breast", "١٣٠ جم", "130 g", "turkey"], ["قرنبيط", "Cauliflower", "كوب", "1 cup", "cauliflower"], ["بروكلي", "Broccoli", "كوب", "1 cup", "broccoli"], ["ثوم وزعتر وروزماري", "Garlic, thyme and rosemary", "فصان ورشة", "2 cloves and a pinch", "garlic"], ["ليمون", "Lemon", "نصف حبة", "1/2", "lemon"], ["زيت زيتون", "Olive oil", "ملعقة صغيرة", "1 teaspoon"]],
  [["تبّل الديك الرومي بالثوم والأعشاب والليمون والزيت.", "Rub the turkey with the garlic, herbs, lemon and oil."], ["اخبزه على ٢٠٠ درجة مع القرنبيط ٢٥ دقيقة.", "Roast at 200°C with the cauliflower for 25 minutes."], ["أضف البروكلي للصينية آخر ١٠ دقائق.", "Add the broccoli to the tray for the last 10 minutes."], ["اترك الديك الرومي ٥ دقائق ثم قطّعه وقدّمه.", "Rest the turkey 5 minutes, slice and serve."]]);

// East Asia dinner without sesame
r(KR, "kr-chicken-radish-soup", "dinner", ["شوربة الدجاج والفجل الكورية", "Korean chicken and radish soup"], 35, 300, 32, [...H, "weight_loss"],
  ["مرق صافٍ بالفجل والثوم: عشاء كوري دافئ وخفيف، نكهته من الخضار لا من الملح.", "A clear broth with radish and garlic: a warm, light Korean dinner flavoured by vegetables, not salt."],
  [["صدر دجاج", "Chicken breast", "١٣٠ جم", "130 g", "chicken"], ["فجل أبيض", "White radish (daikon)", "كوب شرائح", "1 cup, sliced"], ["ثوم", "Garlic", "٣ فصوص", "3 cloves", "garlic"], ["بصل أخضر", "Spring onion", "عودان", "2 stalks", "onion"], ["فلفل أسود", "Black pepper", "رشة", "a pinch"]],
  [["اغلِ الدجاج والثوم في ٤ أكواب ماء ١٥ دقيقة ثم أخرج الدجاج وفتّته.", "Simmer the chicken and garlic in 4 cups of water for 15 minutes, then remove and shred the chicken."], ["أضف الفجل للمرق ١٠ دقائق حتى يصبح شفافًا.", "Add the radish to the broth for 10 minutes until translucent."], ["أعد الدجاج وأضف البصل الأخضر والفلفل وقدّمها.", "Return the chicken, add the spring onion and pepper and serve."]]);

// India dinner without dairy
r(IN, "in-kerala-chicken-stew-light", "dinner", ["ستو الدجاج الخفيف على طريقة كيرالا", "Light Kerala chicken stew"], 35, 380, 34, [...H],
  ["ستو هندي جنوبي بحليب جوز الهند بدل الزبادي والكريمة: مناسب لمن يتجنب الألبان.", "A South Indian stew made with coconut milk instead of yogurt or cream: suitable for anyone avoiding dairy."],
  [["صدر دجاج مكعبات", "Chicken breast, cubed", "١٢٠ جم", "120 g", "chicken"], ["حليب جوز الهند", "Coconut milk", "ربع كوب", "1/4 cup", "coconut_milk"], ["جزر وفاصوليا خضراء", "Carrot and green beans", "كوب", "1 cup", "green_beans"], ["بطاطس", "Potato", "نصف حبة صغيرة", "1/2 small", "potato"], ["جنزبيل وفلفل أخضر", "Ginger and green chili", "ملعقة صغيرة وقطعة", "1 teaspoon and 1", "ginger"], ["قرفة وحبهان وفلفل أسود", "Cinnamon, cardamom and black pepper", "رشة", "a pinch"]],
  [["قلّب التوابل الكاملة والجنزبيل والفلفل في نصف ملعقة زيت دقيقة.", "Fry the whole spices, ginger and chili in half a teaspoon of oil for a minute."], ["أضف الدجاج والخضار وكوبًا من الماء واتركه ١٥ دقيقة.", "Add the chicken, vegetables and a cup of water and simmer 15 minutes."], ["أضف حليب جوز الهند ٥ دقائق دون غليان شديد وقدّمه.", "Stir in the coconut milk for 5 minutes without boiling hard and serve."]]);

// India dinner without any milk (the allergy matcher also treats coconut milk as dairy)
r(IN, "in-dal-palak", "dinner", ["دال بالاك: عدس بالسبانخ", "Dal palak: lentils with spinach"], 30, 340, 19, [...H, "vegetarian", "budget"],
  ["عدس أحمر مع سبانخ وتوابل: عشاء نباتي غني بالبروتين والحديد، بدون ألبان وبدون جوز هند.", "Red lentils with spinach and spices: a vegetarian dinner rich in protein and iron, with no dairy and no coconut."],
  [["عدس أحمر", "Red lentils", "ثلث كوب", "1/3 cup", "lentils"], ["سبانخ", "Spinach", "كوبان", "2 cups", "spinach"], ["بصل وطماطم", "Onion and tomato", "نصف حبة من كل", "1/2 each", "onion"], ["ثوم وجنزبيل", "Garlic and ginger", "ملعقة صغيرة", "1 teaspoon", "garlic"], ["كمون وكركم", "Cumin and turmeric", "رشة من كل", "a pinch each"], ["زيت", "Oil", "ملعقة صغيرة", "1 teaspoon"]],
  [["اسلق العدس في كوبين ماء مع الكركم ١٥ دقيقة حتى يطرى.", "Simmer the lentils in 2 cups of water with the turmeric for 15 minutes until soft."], ["قلّب الكمون والبصل والثوم والجنزبيل في الزيت ثم أضف الطماطم ٣ دقائق.", "Fry the cumin, onion, garlic and ginger in the oil, then add the tomato for 3 minutes."], ["أضف السبانخ حتى تذبل ثم اخلطها مع العدس واتركه ٥ دقائق وقدّمه.", "Add the spinach until wilted, stir into the lentils, simmer 5 minutes and serve."]]);

// Egg-free breakfasts (USA, East Asia, South-East Asia, Europe and the world) and a dairy-free one (India)
r(US, "us-cottage-tomato-toast", "breakfast", ["توست أسمر بالجبنة القريش والطماطم", "Cottage cheese and tomato whole-wheat toast"], 5, 300, 22, [...H, "vegetarian", "weight_loss"],
  ["بروتين القريش مع خبز أسمر وطماطم: فطار سريع بدون بيض.", "Cottage cheese protein with whole-wheat bread and tomato: a quick breakfast without eggs."],
  [["خبز قمح كامل", "Whole-wheat bread", "شريحتان", "2 slices", "bread"], ["جبنة قريش", "Cottage cheese", "نصف كوب", "1/2 cup", "cottage"], ["طماطم", "Tomato", "حبة شرائح", "1, sliced", "tomato"], ["فلفل أسود وريحان", "Black pepper and basil", "رشة", "a pinch"]],
  [["حمّص الخبز.", "Toast the bread."], ["افرد الجبنة القريش على الشريحتين.", "Spread the cottage cheese over both slices."], ["رتّب الطماطم ورشّ الفلفل والريحان وقدّمه.", "Lay on the tomato, season with pepper and basil and serve."]]);

r(JP, "jp-salmon-brown-rice-onigiri", "breakfast", ["أونيغيري الأرز البني بالسلمون والخيار", "Brown rice onigiri with salmon and cucumber"], 20, 340, 20, [...H],
  ["كرات أرز بني محشوة بسلمون مشوي: فطار بدون بيض وبدون صلصات مالحة.", "Brown rice balls filled with grilled salmon: a breakfast with no eggs and no salty sauces."],
  [["أرز بني مسلوق", "Cooked brown rice", "٣/٤ كوب", "3/4 cup", "rice"], ["سلمون مشوي", "Grilled salmon", "٦٠ جم", "60 g", "fish"], ["ورق نوري", "Nori sheet", "ورقة", "1 sheet"], ["خيار", "Cucumber", "نصف حبة", "1/2", "cucumber"], ["ليمون", "Lemon", "رشة عصير", "a squeeze", "lemon"]],
  [["فتّت السلمون واخلطه بعصير الليمون.", "Flake the salmon and mix with a squeeze of lemon."], ["بلّل يديك بالماء وشكّل الأرز مثلثين مع السلمون في الوسط.", "Wet your hands and shape the rice into two triangles with the salmon in the middle."], ["لفّ كل واحدة بشريط نوري وقدّمها مع الخيار.", "Wrap each in a strip of nori and serve with the cucumber."]]);

r(TH, "th-brown-rice-jok-chicken", "breakfast", ["جوك تايلاندي بالأرز البني والدجاج والجنزبيل", "Thai brown rice jok with chicken and ginger"], 35, 330, 26, [...H],
  ["عصيدة أرز بني دافئة مع دجاج مفروم: فطار تايلاندي بدون بيض، والأرز البني أبطأ في رفع السكر.", "A warm brown rice porridge with minced chicken: a Thai breakfast without eggs; brown rice raises blood sugar more slowly."],
  [["أرز بني", "Brown rice", "ربع كوب", "1/4 cup", "rice"], ["دجاج مفروم", "Minced chicken", "٨٠ جم", "80 g", "chicken"], ["جنزبيل", "Ginger", "٤ شرائح رفيعة", "4 thin slices", "ginger"], ["ثوم", "Garlic", "فصان", "2 cloves", "garlic"], ["كزبرة وبصل أخضر", "Coriander and spring onion", "حفنة", "a handful", "onion"]],
  [["اطهِ الأرز البني في ٤ أكواب ماء مع الجنزبيل ٢٥ دقيقة حتى يتفتح.", "Simmer the brown rice in 4 cups of water with the ginger for 25 minutes until it breaks down."], ["شكّل الدجاج كرات صغيرة وأضفها للعصيدة ٥ دقائق.", "Roll the chicken into small balls and cook them in the porridge for 5 minutes."], ["حمّر الثوم في قطرات زيت ورشّه مع الأعشاب وقدّمها.", "Fry the garlic in a few drops of oil, scatter over with the herbs and serve."]]);

r(ES, "es-white-bean-tomato-toast", "breakfast", ["توست أسمر بالفاصوليا البيضاء والطماطم", "Whole-wheat toast with white beans and tomato"], 10, 320, 15, [...H, "vegetarian", "budget"],
  ["على طريقة الخبز بالطماطم الإسباني، مع فاصوليا للبروتين والألياف: بدون بيض وبدون ألبان.", "In the style of Spanish tomato bread, with beans for protein and fibre: no eggs and no dairy."],
  [["خبز قمح كامل", "Whole-wheat bread", "شريحتان", "2 slices", "bread"], ["فاصوليا بيضاء مسلوقة", "Cooked white beans", "نصف كوب", "1/2 cup", "white_beans"], ["طماطم ناضجة", "Ripe tomato", "حبة", "1", "tomato"], ["ثوم", "Garlic", "فص", "1 clove", "garlic"], ["زيت زيتون", "Olive oil", "ملعقة صغيرة", "1 teaspoon"]],
  [["حمّص الخبز وادعكه بفص الثوم.", "Toast the bread and rub it with the garlic."], ["ابشر الطماطم وافردها على الخبز.", "Grate the tomato and spread it on the toast."], ["اهرس الفاصوليا قليلًا بزيت الزيتون والفلفل وضعها فوقها وقدّمه.", "Lightly mash the beans with the olive oil and pepper, spoon on top and serve."]]);

r(IN, "in-eggless-besan-omelette", "breakfast", ["أومليت دقيق الحمص بدون بيض بالخضار", "Eggless chickpea-flour omelette with vegetables"], 15, 300, 15, [...H, "vegetarian", "budget"],
  ["دقيق الحمص غني بالبروتين والألياف: أومليت هندي بدون بيض وبدون ألبان.", "Chickpea flour is rich in protein and fibre: an Indian omelette with no eggs and no dairy."],
  [["دقيق حمص (بيسان)", "Chickpea flour (besan)", "نصف كوب", "1/2 cup", "chickpeas"], ["طماطم وبصل", "Tomato and onion", "ربع حبة من كل", "1/4 each", "tomato"], ["سبانخ مفرومة", "Chopped spinach", "حفنة", "a handful", "spinach"], ["كركم وكمون وفلفل أخضر", "Turmeric, cumin and green chili", "رشة من كل", "a pinch each", "chili"], ["زيت", "Oil", "ملعقة صغيرة", "1 teaspoon"]],
  [["اخلط دقيق الحمص مع نصف كوب ماء حتى يصبح سائلًا ناعمًا.", "Whisk the chickpea flour with half a cup of water into a smooth batter."], ["أضف الخضار والتوابل.", "Stir in the vegetables and spices."], ["صبّه في طاسة مدهونة على نار متوسطة واطهه ٣ دقائق لكل جانب وقدّمه.", "Pour into an oiled pan over medium heat, cook 3 minutes per side and serve."]]);

export const HEALTH = pack.seeds;
