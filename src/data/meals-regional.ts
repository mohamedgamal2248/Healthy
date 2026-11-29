// Regional meal packs (East Asia, USA, India, South-East Asia): original nutrition content written for Healthy.
// Every dish is bilingual (Arabic + English) in ONE place, carries its country, and uses no pork, no alcohol and no gelatin.
// Calories / protein are per one serving and approximate. Ingredient tuple: [Arabic, English, Arabic qty, English qty, key?].
import type { MealTag } from "./ingredients";
import { regionOfOrigin, type MealType, type MealSeed } from "./meal-types";

type Ing = [string, string, string, string, string?];
type Pair = [string, string];
type MealEn = { ingredients: { item: string; qty: string }[]; steps: string[] };

const SEEDS: MealSeed[] = [];
export const MEALS_EN_REGIONAL: Record<string, MealEn> = {};

function r(origin: Pair, id: string, meal_type: MealType, name: Pair, time_min: number, calories: number, protein_g: number, cost_egp: number, tags: MealTag[], why: Pair, ings: Ing[], steps: Pair[]) {
  SEEDS.push({
    cuisine: "international", region: regionOfOrigin(origin[1]), origin_ar: origin[0], origin_en: origin[1], id, meal_type, name_ar: name[0], name_en: name[1], time_min, calories, protein_g, cost_egp,
    why_ar: why[0], why_en: why[1], tags,
    ingredients: ings.map(([item, , qty, , key]) => ({ item, qty, ...(key ? { key } : {}) })),
    steps: steps.map((s) => s[0]),
  });
  MEALS_EN_REGIONAL[id] = { ingredients: ings.map(([, item, , qty]) => ({ item, qty })), steps: steps.map((s) => s[1]) };
}

const KR: Pair = ["كوريا", "Korea"], JP: Pair = ["اليابان", "Japan"], CN: Pair = ["الصين", "China"], HK: Pair = ["هونغ كونغ", "Hong Kong"], TW: Pair = ["تايوان", "Taiwan"];
const US: Pair = ["أمريكا", "USA"], IN: Pair = ["الهند", "India"];
const VN: Pair = ["فيتنام", "Vietnam"], ID: Pair = ["إندونيسيا", "Indonesia"], MY: Pair = ["ماليزيا", "Malaysia"], SG: Pair = ["سنغافورة", "Singapore"], TH: Pair = ["تايلاند", "Thailand"];

// ============================================================ EAST ASIA
r(KR, "kr-veggie-gimbap", "breakfast", ["كيمباب بالبيض والخضار", "Veggie and egg gimbap"], 25, 340, 14, 32, ["vegetarian"],
  ["أرز وبيض وخضار في لفة واحدة: طاقة وبروتين ويُحمل معك بسهولة.", "Rice, egg and vegetables in one roll: energy and protein, easy to carry."],
  [["أرز مسلوق", "Cooked rice", "٣/٤ كوب", "3/4 cup", "rice"], ["بيض", "Eggs", "٢", "2", "eggs"], ["جزر", "Carrot", "نصف حبة مبشورة", "1/2, grated", "carrot"], ["سبانخ", "Spinach", "حفنة", "a handful", "spinach"], ["خيار", "Cucumber", "نصف حبة شرائح", "1/2, in strips", "cucumber"], ["ورق نوري", "Nori sheet", "ورقة", "1 sheet"], ["زيت سمسم", "Sesame oil", "نصف ملعقة صغيرة", "1/2 teaspoon"]],
  [["اخفق البيض واطهه في طاسة كعجة رقيقة ثم قطّعها شرائح.", "Whisk the eggs, cook them as a thin omelette in a pan and cut into strips."], ["اسلق السبانخ دقيقة واعصرها، وقلّب الجزر في طاسة دقيقة واحدة.", "Blanch the spinach for a minute and squeeze it dry; toss the carrot in a pan for a minute."], ["اخلط الأرز بزيت السمسم وافرده على ورقة النوري.", "Mix the rice with sesame oil and spread it over the nori sheet."], ["ضع الحشو في الوسط ولفّ بإحكام ثم قطّعه حلقات.", "Lay the filling across the middle, roll tightly and slice into rounds."]]);

r(TW, "tw-dan-bing-egg-crepe", "breakfast", ["فطيرة البيض التايوانية (دان بينغ)", "Taiwanese egg crepe (dan bing)"], 12, 300, 15, 22, ["vegetarian", "budget"],
  ["فطيرة رقيقة محشوة بالبيض والبصل الأخضر: فطار سريع وبروتين جيد.", "A thin crepe filled with egg and spring onion: a quick breakfast with good protein."],
  [["دقيق", "Flour", "ربع كوب", "1/4 cup", "flour"], ["بيض", "Eggs", "٢", "2", "eggs"], ["بصل أخضر", "Spring onion", "عودان مفرومان", "2 stalks, chopped", "onion"], ["خيار", "Cucumber", "نصف حبة شرائح", "1/2, sliced", "cucumber"], ["زيت", "Oil", "ملعقة صغيرة", "1 teaspoon"]],
  [["اخلط الدقيق مع ٦ ملاعق ماء وقليل من الملح حتى يصبح سائلًا رقيقًا.", "Mix the flour with 6 tablespoons of water and a pinch of salt into a thin batter."], ["اسكبه في طاسة مدهونة بالزيت على نار هادئة ليشكل قرصًا رقيقًا.", "Pour it into an oiled pan on low heat to form a thin disc."], ["اكسر البيض فوقه ووزّعه ورش البصل الأخضر.", "Crack the eggs on top, spread them and sprinkle the spring onion."], ["اقلب القرص عندما يتماسك وأضف الخيار ولفّه وقدّمه.", "Flip when set, add the cucumber, roll up and serve."]]);

r(HK, "hk-chicken-congee", "breakfast", ["جوك: عصيدة الأرز بالدجاج والجنزبيل", "Chicken and ginger congee (jook)"], 30, 310, 22, 35, ["weight_loss", "low_salt", "diabetes_friendly"],
  ["شوربة أرز دافئة وخفيفة على المعدة مع بروتين الدجاج.", "A warm, gentle rice porridge with chicken protein."],
  [["أرز", "Rice", "ربع كوب", "1/4 cup", "rice"], ["صدر دجاج", "Chicken breast", "١٠٠ جم", "100 g", "chicken"], ["جنزبيل", "Ginger", "شريحتان", "2 slices", "ginger"], ["بصل أخضر", "Spring onion", "عود مفروم", "1 stalk, chopped", "onion"], ["ماء أو مرق دجاج", "Water or chicken stock", "٣ أكواب", "3 cups"]],
  [["اغسل الأرز وضعه مع الماء والجنزبيل في إناء على نار متوسطة.", "Rinse the rice and put it in a pot with the water and ginger over medium heat."], ["اتركه يغلي ثم خفّض النار واطهه ٢٠ دقيقة مع التقليب حتى يصبح كريميًا.", "Bring to a boil, lower the heat and cook 20 minutes, stirring, until creamy."], ["أضف الدجاج مقطعًا شرائح رفيعة واطهه ٥ دقائق حتى ينضج.", "Add the chicken in thin slices and cook 5 minutes until done."], ["قدّمه ساخنًا مع البصل الأخضر وقليل من الفلفل الأبيض.", "Serve hot with spring onion and a little white pepper."]]);

r(JP, "jp-oyakodon-light", "lunch", ["أوياكودون: أرز بالدجاج والبيض", "Oyakodon: chicken and egg rice bowl"], 20, 480, 34, 48, ["muscle_gain"],
  ["دجاج وبيض فوق الأرز: وجبة متوازنة بروتينها عالٍ.", "Chicken and egg over rice: a balanced, high-protein bowl."],
  [["صدر دجاج", "Chicken breast", "١٢٠ جم مقطع", "120 g, diced", "chicken"], ["بيض", "Eggs", "٢", "2", "eggs"], ["بصل", "Onion", "نصف حبة شرائح", "1/2, sliced", "onion"], ["أرز مسلوق", "Cooked rice", "١ كوب", "1 cup", "rice"], ["صويا صوص", "Soy sauce", "ملعقة صغيرة", "1 teaspoon"], ["مرق دجاج", "Chicken stock", "نصف كوب", "1/2 cup"]],
  [["اغلِ المرق مع الصويا صوص والبصل ٣ دقائق.", "Simmer the stock with the soy sauce and onion for 3 minutes."], ["أضف الدجاج واطهه ٥ دقائق حتى ينضج.", "Add the chicken and cook 5 minutes until done."], ["اخفق البيض وصبّه على الدجاج ثم غطِّ الإناء دقيقة حتى يتماسك قليلًا.", "Whisk the eggs, pour them over the chicken and cover for a minute until just set."], ["ضع الأرز في طبق وانقل الخليط فوقه وقدّمه ساخنًا.", "Put the rice in a bowl, slide the mixture on top and serve hot."]]);

r(CN, "cn-tomato-egg-rice", "lunch", ["بيض بالطماطم على الطريقة الصينية مع أرز", "Chinese tomato and egg stir-fry with rice"], 15, 430, 17, 25, ["vegetarian", "budget"],
  ["طبق اقتصادي وسريع: بيض وطماطم مع أرز، شبع وبروتين نباتي-حيواني.", "A cheap, quick plate: eggs and tomatoes over rice for fullness and protein."],
  [["بيض", "Eggs", "٣", "3", "eggs"], ["طماطم", "Tomatoes", "٢ حبة", "2", "tomato"], ["بصل أخضر", "Spring onion", "عود", "1 stalk", "onion"], ["أرز مسلوق", "Cooked rice", "١ كوب", "1 cup", "rice"], ["زيت", "Oil", "ملعقة صغيرة", "1 teaspoon"]],
  [["اخفق البيض مع رشة ملح واطهه في الزيت دقيقة حتى يتماسك ثم أخرجه.", "Whisk the eggs with a pinch of salt, scramble them in the oil for a minute and set aside."], ["قطّع الطماطم واطهها في نفس الطاسة ٤ دقائق حتى تصير صلصة.", "Cut the tomatoes and cook them in the same pan 4 minutes until saucy."], ["أعد البيض إلى الطاسة وقلّب دقيقة وأضف البصل الأخضر.", "Return the eggs to the pan, toss for a minute and add the spring onion."], ["قدّمه فوق الأرز.", "Serve over the rice."]]);

r(KR, "kr-chicken-japchae", "lunch", ["جاب تشي: نودلز بالدجاج والخضار", "Japchae with chicken and vegetables"], 25, 470, 28, 55, ["muscle_gain"],
  ["نودلز مع خضار ودجاج: ألوان وألياف وبروتين في طبق واحد.", "Noodles with vegetables and chicken: colour, fibre and protein in one dish."],
  [["نودلز", "Noodles", "٦٠ جم (وزن جاف)", "60 g (dry)", "noodles"], ["صدر دجاج", "Chicken breast", "١٠٠ جم شرائح", "100 g, sliced", "chicken"], ["جزر", "Carrot", "نصف حبة شرائح رفيعة", "1/2, in thin strips", "carrot"], ["سبانخ", "Spinach", "حفنة", "a handful", "spinach"], ["مشروم", "Mushrooms", "٥ حبات", "5", "mushrooms"], ["زيت سمسم", "Sesame oil", "ملعقة صغيرة", "1 teaspoon"], ["ثوم", "Garlic", "فص", "1 clove", "garlic"]],
  [["اسلق النودلز حسب التعليمات ثم صفّها وانثر عليها نصف الزيت.", "Boil the noodles as directed, drain and toss with half the oil."], ["قلّب الدجاج مع الثوم في طاسة ٥ دقائق حتى ينضج وأخرجه.", "Stir-fry the chicken with the garlic 5 minutes until cooked and set aside."], ["قلّب الجزر والمشروم ٣ دقائق ثم أضف السبانخ دقيقة.", "Stir-fry the carrot and mushrooms 3 minutes, then add the spinach for a minute."], ["اخلط كل المكونات مع النودلز وباقي الزيت وقدّمه دافئًا.", "Toss everything with the noodles and remaining oil and serve warm."]]);

r(HK, "hk-steamed-ginger-chicken", "dinner", ["دجاج مبخّر بالجنزبيل مع كرنب صيني", "Steamed ginger chicken with Chinese greens"], 25, 360, 36, 50, ["weight_loss", "low_salt", "diabetes_friendly", "muscle_gain"],
  ["طهي بالبخار بدون زيت تقريبًا: بروتين عالٍ وسعرات قليلة.", "Steam cooking with almost no oil: high protein, low calories."],
  [["صدر دجاج", "Chicken breast", "١٥٠ جم", "150 g", "chicken"], ["جنزبيل", "Ginger", "ملعقة كبيرة مبشورة", "1 tablespoon, grated", "ginger"], ["كرنب", "Cabbage (or bok choy)", "٢ كوب", "2 cups", "cabbage"], ["بصل أخضر", "Spring onion", "عودان", "2 stalks", "onion"], ["زيت سمسم", "Sesame oil", "نصف ملعقة صغيرة", "1/2 teaspoon"]],
  [["افرك الدجاج بالجنزبيل ورشة ملح واتركه ١٠ دقائق.", "Rub the chicken with ginger and a pinch of salt and leave 10 minutes."], ["بخّره في طبق فوق ماء يغلي ١٥ دقيقة حتى ينضج تمامًا.", "Steam it on a plate over boiling water for 15 minutes until fully cooked."], ["اسلق الكرنب دقيقتين وصفّه.", "Blanch the greens for 2 minutes and drain."], ["قطّع الدجاج وقدّمه مع الكرنب وزيت السمسم والبصل الأخضر.", "Slice the chicken and serve with the greens, sesame oil and spring onion."]]);

r(JP, "jp-grilled-fish-rice", "dinner", ["سمك مشوي بالليمون مع أرز وسبانخ", "Japanese-style grilled fish with rice and spinach"], 20, 430, 34, 55, ["weight_loss", "diabetes_friendly", "low_salt"],
  ["سمك مشوي خفيف مع أرز وخضار: وجبة يابانية متوازنة.", "Light grilled fish with rice and greens: a balanced Japanese-style meal."],
  [["سمك فيليه", "Fish fillet", "١٥٠ جم", "150 g", "fish"], ["ليمون", "Lemon", "نصف حبة", "1/2", "lemon"], ["أرز مسلوق", "Cooked rice", "٣/٤ كوب", "3/4 cup", "rice"], ["سبانخ", "Spinach", "كوب", "1 cup", "spinach"], ["زيت سمسم", "Sesame oil", "نصف ملعقة صغيرة", "1/2 teaspoon"]],
  [["تبّل السمك بالملح وعصير نصف ليمونة ١٠ دقائق.", "Season the fish with salt and the juice of half a lemon for 10 minutes."], ["اشوِه في طاسة جريل أو الفرن ٤ دقائق لكل جانب.", "Grill it in a grill pan or the oven 4 minutes per side."], ["اسلق السبانخ دقيقة واعصرها وتبّلها بزيت السمسم.", "Blanch the spinach for a minute, squeeze it and dress with sesame oil."], ["قدّم السمك مع الأرز والسبانخ وشريحة ليمون.", "Serve the fish with rice, spinach and a lemon wedge."]]);

r(CN, "cn-corn-egg-chicken-soup", "dinner", ["شوربة الذرة والبيض بالدجاج", "Corn, egg and chicken soup"], 20, 310, 24, 35, ["weight_loss", "budget"],
  ["شوربة دافئة وخفيفة بدجاج وبيض: عشاء يشبع ولا يثقل.", "A warm, light soup with chicken and egg: a filling dinner that is not heavy."],
  [["مرق دجاج", "Chicken stock", "٢ كوب", "2 cups"], ["ذرة", "Sweet corn", "نصف كوب", "1/2 cup", "corn"], ["صدر دجاج", "Chicken breast", "١٠٠ جم مفروم", "100 g, minced", "chicken"], ["بيض", "Eggs", "١", "1", "eggs"], ["جنزبيل", "Ginger", "شريحة", "1 slice", "ginger"], ["بصل أخضر", "Spring onion", "عود مفروم", "1 stalk, chopped", "onion"]],
  [["اغلِ المرق مع الجنزبيل والذرة ٥ دقائق.", "Simmer the stock with the ginger and corn for 5 minutes."], ["أضف الدجاج المفروم وقلّب حتى ينضج، نحو ٤ دقائق.", "Add the minced chicken and stir until cooked, about 4 minutes."], ["اخفق البيض وصبّه خيطًا رفيعًا مع التقليب البطيء.", "Whisk the egg and pour it in a thin stream while stirring slowly."], ["قدّمها ساخنة مع البصل الأخضر والفلفل الأبيض.", "Serve hot with spring onion and white pepper."]]);

// ============================================================ USA
r(US, "us-yogurt-oat-parfait", "breakfast", ["بارفيه الزبادي والشوفان والتفاح", "Yogurt, oat and apple parfait"], 6, 300, 17, 28, ["vegetarian", "weight_loss"],
  ["زبادي غني بالبروتين مع ألياف الشوفان والتفاح: فطار بارد وسريع.", "Protein-rich yogurt with oat and apple fibre: a quick cold breakfast."],
  [["زبادي سادة", "Plain yogurt", "١ كوب", "1 cup", "yogurt"], ["شوفان", "Oats", "٣ ملاعق كبيرة", "3 tablespoons", "oats"], ["تفاح", "Apple", "نصف حبة مقطعة", "1/2, diced", "apple"], ["قرفة", "Cinnamon", "رشة", "a pinch"]],
  [["اخلط الشوفان مع ملعقتين من الزبادي واتركه ٥ دقائق ليلين.", "Mix the oats with 2 tablespoons of yogurt and leave 5 minutes to soften."], ["ضع طبقة زبادي في كوب ثم الشوفان ثم التفاح.", "Layer yogurt in a glass, then oats, then apple."], ["كرّر الطبقات وانثر القرفة وقدّمه باردًا.", "Repeat the layers, dust with cinnamon and serve cold."]]);

r(US, "us-egg-spinach-wrap", "breakfast", ["لفّة البيض بالسبانخ والجبنة", "Egg, spinach and cheese wrap"], 10, 340, 20, 32, ["vegetarian"],
  ["لفّة دافئة بالبيض والخضار: فطار يُحمل معك وبروتين جيد.", "A warm wrap with egg and greens: a portable breakfast with good protein."],
  [["خبز تورتيلا", "Tortilla", "١", "1", "tortilla"], ["بيض", "Eggs", "٢", "2", "eggs"], ["سبانخ", "Spinach", "حفنة", "a handful", "spinach"], ["جبنة", "Cheese", "٢٠ جم مبشورة", "20 g, grated", "cheese"], ["طماطم", "Tomato", "شريحتان", "2 slices", "tomato"]],
  [["قلّب السبانخ في طاسة دقيقة حتى تذبل.", "Wilt the spinach in a pan for a minute."], ["أضف البيض المخفوق وقلّب حتى يتماسك.", "Add the whisked eggs and scramble until set."], ["سخّن التورتيلا وضع عليها البيض والجبنة والطماطم.", "Warm the tortilla and top with the eggs, cheese and tomato."], ["لفّها وقطّعها نصفين.", "Roll it up and cut in half."]]);

r(US, "us-chicken-yogurt-salad", "lunch", ["سلطة الدجاج المشوي بصلصة الزبادي", "Grilled chicken salad with yogurt dressing"], 20, 390, 38, 50, ["weight_loss", "muscle_gain", "diabetes_friendly", "low_salt"],
  ["دجاج مشوي وخضار طازجة: بروتين عالٍ وسعرات قليلة.", "Grilled chicken and fresh vegetables: high protein, low calories."],
  [["صدر دجاج", "Chicken breast", "١٥٠ جم", "150 g", "chicken"], ["خس", "Lettuce", "٢ كوب", "2 cups", "lettuce"], ["طماطم", "Tomato", "حبة", "1", "tomato"], ["خيار", "Cucumber", "نصف حبة", "1/2", "cucumber"], ["زبادي", "Yogurt", "٣ ملاعق كبيرة", "3 tablespoons", "yogurt"], ["ليمون", "Lemon", "نصف حبة", "1/2", "lemon"]],
  [["تبّل الدجاج بالملح والفلفل الأسود واشوِه ٦ دقائق لكل جانب ثم قطّعه.", "Season the chicken with salt and pepper, grill 6 minutes per side and slice."], ["اخلط الزبادي مع عصير الليمون ورشة ثوم لتصنع الصلصة.", "Mix the yogurt with lemon juice and a pinch of garlic for the dressing."], ["قطّع الخس والطماطم والخيار في طبق.", "Chop the lettuce, tomato and cucumber into a bowl."], ["ضع الدجاج فوقها وصبّ الصلصة.", "Top with the chicken and pour over the dressing."]]);

r(US, "us-chicken-veggie-wrap", "lunch", ["راب الدجاج بالخضار", "Chicken and veggie wrap"], 15, 430, 32, 45, ["muscle_gain"],
  ["دجاج وخضار في تورتيلا: غداء سريع متوازن.", "Chicken and vegetables in a tortilla: a quick balanced lunch."],
  [["خبز تورتيلا", "Tortilla", "١", "1", "tortilla"], ["صدر دجاج مطبوخ", "Cooked chicken breast", "١٠٠ جم", "100 g", "chicken"], ["خس", "Lettuce", "ورقتان", "2 leaves", "lettuce"], ["طماطم", "Tomato", "نصف حبة", "1/2", "tomato"], ["زبادي", "Yogurt", "٢ ملعقة كبيرة", "2 tablespoons", "yogurt"]],
  [["قطّع الدجاج شرائح رفيعة وتبّله بالفلفل الأسود.", "Slice the chicken thinly and season with black pepper."], ["افرد التورتيلا وادهنها بالزبادي.", "Lay out the tortilla and spread it with yogurt."], ["رتّب الخس والطماطم والدجاج في الوسط.", "Arrange the lettuce, tomato and chicken in the centre."], ["لفّها بإحكام وقطّعها نصفين.", "Roll tightly and cut in half."]]);

r(US, "us-tuna-salad-sandwich", "lunch", ["ساندويتش سلطة التونة بالزبادي", "Tuna salad sandwich with yogurt"], 8, 360, 30, 40, ["weight_loss", "muscle_gain"],
  ["تونة بالزبادي بدل المايونيز: بروتين عالٍ ودهون أقل.", "Tuna with yogurt instead of mayonnaise: high protein, less fat."],
  [["تونة معلبة", "Canned tuna", "نصف علبة مصفّاة", "1/2 can, drained", "tuna"], ["زبادي", "Yogurt", "٢ ملعقة كبيرة", "2 tablespoons", "yogurt"], ["عيش", "Bread", "شريحتان", "2 slices", "bread"], ["خس", "Lettuce", "ورقة", "1 leaf", "lettuce"], ["طماطم", "Tomato", "شريحتان", "2 slices", "tomato"], ["خيار", "Cucumber", "نصف حبة مفرومة", "1/2, chopped", "cucumber"]],
  [["فتّت التونة واخلطها مع الزبادي والخيار والفلفل الأسود.", "Flake the tuna and mix with the yogurt, cucumber and black pepper."], ["حمّص شريحتي الخبز.", "Toast the two slices of bread."], ["ضع الخس والطماطم على شريحة ثم خليط التونة.", "Put lettuce and tomato on one slice, then the tuna mix."], ["غطِّ بالشريحة الأخرى وقطّع.", "Cover with the other slice and cut."]]);

r(US, "us-beef-bean-chili", "lunch", ["تشيلي اللحمة والفاصوليا", "Beef and bean chili"], 40, 480, 34, 60, ["muscle_gain", "diabetes_friendly"],
  ["لحمة وفاصوليا وطماطم: أكلة ثقيلة الطاقة غنية بالبروتين والألياف.", "Beef, beans and tomatoes: a hearty dish rich in protein and fibre."],
  [["لحمة مفرومة", "Lean ground beef", "١٠٠ جم", "100 g", "ground_beef"], ["فاصوليا بيضاء", "White beans", "٣/٤ كوب مطبوخة", "3/4 cup, cooked", "white_beans"], ["طماطم", "Tomatoes", "٢ حبة مقطعة", "2, chopped", "tomato"], ["بصل", "Onion", "نصف حبة", "1/2", "onion"], ["كمون وبابريكا", "Cumin and paprika", "ملعقة صغيرة", "1 teaspoon"]],
  [["قلّب البصل واللحمة المفرومة في إناء حتى تتغير ألوانها.", "Brown the onion and ground beef in a pot."], ["أضف الطماطم والكمون والبابريكا واتركها ١٠ دقائق.", "Add the tomatoes, cumin and paprika and cook 10 minutes."], ["أضف الفاصوليا وكوبًا من الماء واتركها على نار هادئة ١٥ دقيقة.", "Add the beans and a cup of water and simmer 15 minutes."], ["قدّمه ساخنًا.", "Serve hot."]]);

r(US, "us-baked-chicken-vegetables", "dinner", ["دجاج بالفرن مع خضار مشكلة", "Sheet-pan baked chicken with vegetables"], 40, 420, 38, 55, ["weight_loss", "muscle_gain", "diabetes_friendly"],
  ["صينية واحدة: دجاج وخضار بالفرن بدون عناء ولا دهون كثيرة.", "One tray: baked chicken and vegetables with no fuss and little fat."],
  [["صدر دجاج", "Chicken breast", "١٥٠ جم", "150 g", "chicken"], ["بروكلي", "Broccoli", "كوب", "1 cup", "broccoli"], ["جزر", "Carrot", "حبة مقطعة", "1, sliced", "carrot"], ["بطاطس", "Potato", "نصف حبة صغيرة", "1/2 small", "potato"], ["زيت زيتون", "Olive oil", "ملعقة صغيرة", "1 teaspoon"], ["ثوم", "Garlic", "فص", "1 clove", "garlic"]],
  [["سخّن الفرن على ٢٠٠ درجة.", "Heat the oven to 200 C."], ["قطّع الخضار وقلّبها مع الزيت والثوم والملح.", "Cut the vegetables and toss with oil, garlic and salt."], ["ضع الدجاج فوق الخضار في صينية.", "Put the chicken on top of the vegetables in a tray."], ["اخبزها ٢٥ دقيقة حتى ينضج الدجاج وتتحمر الخضار.", "Bake 25 minutes until the chicken is cooked and the vegetables browned."]]);

r(US, "us-baked-fish-broccoli", "dinner", ["سمك بالفرن بالليمون مع بروكلي", "Lemon baked fish with broccoli"], 25, 340, 34, 55, ["weight_loss", "diabetes_friendly", "low_salt"],
  ["سمك خفيف وغني بالبروتين مع خضار: عشاء قليل السعرات.", "Light, protein-rich fish with greens: a low-calorie dinner."],
  [["سمك فيليه", "Fish fillet", "١٥٠ جم", "150 g", "fish"], ["بروكلي", "Broccoli", "كوب ونصف", "1 1/2 cups", "broccoli"], ["ليمون", "Lemon", "حبة", "1", "lemon"], ["ثوم", "Garlic", "فص", "1 clove", "garlic"], ["زيت زيتون", "Olive oil", "ملعقة صغيرة", "1 teaspoon"]],
  [["سخّن الفرن على ٢٠٠ درجة وافرد السمك على ورق خبز.", "Heat the oven to 200 C and put the fish on baking paper."], ["ضع عليه الثوم والزيت وشرائح الليمون والملح.", "Top with garlic, oil, lemon slices and salt."], ["رتّب البروكلي حوله.", "Arrange the broccoli around it."], ["اخبزه ١٥ دقيقة حتى ينضج السمك.", "Bake 15 minutes until the fish is cooked."]]);

r(US, "us-beef-meatballs-zucchini", "dinner", ["كرات اللحم بالفرن مع كوسة", "Baked beef meatballs with zucchini"], 35, 400, 32, 55, ["muscle_gain", "diabetes_friendly"],
  ["كرات لحمة قليلة الدهن مع كوسة: عشاء مشبع بدون خبز.", "Lean meatballs with zucchini: a filling dinner without bread."],
  [["لحمة مفرومة", "Lean ground beef", "١٢٠ جم", "120 g", "ground_beef"], ["كوسة", "Zucchini", "٢ حبة", "2", "zucchini"], ["بيض", "Egg", "نصف بيضة", "1/2", "eggs"], ["بصل", "Onion", "ملعقة كبيرة مبشورة", "1 tablespoon, grated", "onion"], ["طماطم", "Tomato", "حبة مهروسة", "1, crushed", "tomato"]],
  [["اخلط اللحمة مع البصل والبيض والملح والفلفل وشكّل كرات صغيرة.", "Mix the beef with onion, egg, salt and pepper and shape small balls."], ["اخبزها في فرن ٢٠٠ درجة ١٥ دقيقة.", "Bake in a 200 C oven for 15 minutes."], ["قلّب الكوسة المقطعة مع الطماطم المهروسة ٨ دقائق.", "Cook the sliced zucchini with the crushed tomato for 8 minutes."], ["قدّم الكرات فوق الكوسة.", "Serve the meatballs over the zucchini."]]);

r(US, "us-stuffed-peppers-beef", "dinner", ["فلفل رومي محشو باللحمة والأرز", "Beef and rice stuffed peppers"], 45, 410, 28, 55, ["muscle_gain"],
  ["حشو لحمة وأرز داخل فلفل: وجبة كاملة بخضار.", "Beef and rice filling inside peppers: a full meal with vegetables."],
  [["فلفل رومي", "Bell peppers", "٢ حبة", "2", "pepper"], ["لحمة مفرومة", "Lean ground beef", "١٠٠ جم", "100 g", "ground_beef"], ["أرز مسلوق", "Cooked rice", "نصف كوب", "1/2 cup", "rice"], ["طماطم", "Tomato", "حبة مهروسة", "1, crushed", "tomato"], ["بصل", "Onion", "ربع حبة مفرومة", "1/4, chopped", "onion"]],
  [["اقطع أعلى الفلفل وأفرغه من البذور.", "Cut the tops off the peppers and remove the seeds."], ["قلّب اللحمة مع البصل ثم اخلطها مع الأرز والطماطم والملح.", "Brown the beef with the onion, then mix with the rice, tomato and salt."], ["احشُ الفلفل وضعه في صينية مع قليل من الماء.", "Fill the peppers and put them in a tray with a little water."], ["اخبزه ٢٥ دقيقة على ١٨٠ درجة.", "Bake 25 minutes at 180 C."]]);

r(US, "us-chicken-vegetable-soup", "dinner", ["شوربة الدجاج بالخضار والنودلز", "Chicken, vegetable and noodle soup"], 30, 330, 26, 40, ["weight_loss", "budget"],
  ["شوربة دافئة بالخضار والدجاج: خفيفة ومناسبة للمساء.", "A warm soup with vegetables and chicken: light and right for the evening."],
  [["صدر دجاج", "Chicken breast", "١٠٠ جم", "100 g", "chicken"], ["جزر", "Carrot", "حبة", "1", "carrot"], ["بصل", "Onion", "ربع حبة", "1/4", "onion"], ["نودلز", "Noodles", "٣٠ جم", "30 g", "noodles"], ["ماء أو مرق", "Water or stock", "٣ أكواب", "3 cups"]],
  [["اغلِ الدجاج مع البصل والماء ١٥ دقيقة ثم فتّته بالشوكة.", "Simmer the chicken with the onion and water 15 minutes, then shred it."], ["أضف الجزر المقطع واطهه ١٠ دقائق.", "Add the diced carrot and cook 10 minutes."], ["أضف النودلز واتركه ٥ دقائق.", "Add the noodles and cook 5 minutes."], ["أعد الدجاج وتبّل بالملح والفلفل.", "Return the chicken and season with salt and pepper."]]);

r(US, "us-sweet-potato-chicken", "lunch", ["بطاطا محشية بالدجاج والزبادي", "Sweet potato stuffed with chicken and yogurt"], 40, 450, 32, 45, ["muscle_gain", "diabetes_friendly"],
  ["نشويات بطيئة الامتصاص مع بروتين: طاقة تدوم.", "Slow-release starch with protein: lasting energy."],
  [["بطاطا", "Sweet potato", "حبة متوسطة", "1 medium", "sweet_potato"], ["صدر دجاج مطبوخ", "Cooked chicken breast", "١٢٠ جم مقطع", "120 g, shredded", "chicken"], ["زبادي", "Yogurt", "٣ ملاعق كبيرة", "3 tablespoons", "yogurt"], ["بصل أخضر", "Spring onion", "عود", "1 stalk", "onion"]],
  [["اشوِ البطاطا في فرن ٢٠٠ درجة ٣٥ دقيقة حتى تلين.", "Bake the sweet potato at 200 C for 35 minutes until soft."], ["شقّها نصفين وافتحها بالشوكة.", "Split it and fluff it with a fork."], ["احشها بالدجاج ثم الزبادي.", "Fill it with the chicken, then the yogurt."], ["انثر البصل الأخضر وقدّمها.", "Top with the spring onion and serve."]]);

// ============================================================ INDIA
r(IN, "in-vegetable-poha", "breakfast", ["بوها: أرز مفلطح بالخضار", "Vegetable poha (flattened rice)"], 15, 300, 8, 20, ["vegetarian", "budget"],
  ["فطار هندي خفيف: أرز مفلطح مع خضار وكركم.", "A light Indian breakfast: flattened rice with vegetables and turmeric."],
  [["أرز مفلطح (بوها)", "Flattened rice (poha)", "٦٠ جم", "60 g", "rice"], ["بصل", "Onion", "نصف حبة", "1/2", "onion"], ["بسلة", "Peas", "٣ ملاعق كبيرة", "3 tablespoons", "peas"], ["جزر", "Carrot", "ملعقة كبيرة مبشورة", "1 tablespoon, grated", "carrot"], ["كركم", "Turmeric", "رشة", "a pinch"], ["ليمون", "Lemon", "نصف حبة", "1/2", "lemon"]],
  [["اغسل البوها بالماء واتركه يلين ٥ دقائق.", "Rinse the poha with water and let it soften 5 minutes."], ["قلّب البصل والبسلة والجزر في زيت قليل ٥ دقائق.", "Stir-fry the onion, peas and carrot in a little oil for 5 minutes."], ["أضف الكركم والبوها وقلّب دقيقتين.", "Add the turmeric and poha and toss 2 minutes."], ["اعصر الليمون وقدّمه.", "Squeeze over the lemon and serve."]]);

r(IN, "in-semolina-upma", "breakfast", ["أوبما: سميد بالخضار", "Vegetable upma (semolina)"], 15, 290, 8, 18, ["vegetarian", "budget"],
  ["سميد مطبوخ مع خضار: فطار دافئ وسريع.", "Cooked semolina with vegetables: a warm, quick breakfast."],
  [["سميد", "Semolina", "٥٠ جم", "50 g", "flour"], ["بصل", "Onion", "نصف حبة", "1/2", "onion"], ["جزر", "Carrot", "ملعقة كبيرة مبشورة", "1 tablespoon, grated", "carrot"], ["بسلة", "Peas", "٣ ملاعق كبيرة", "3 tablespoons", "peas"], ["زبادي", "Yogurt", "ملعقتان كبيرتان", "2 tablespoons", "yogurt"]],
  [["حمّص السميد في طاسة جافة ٣ دقائق وأخرجه.", "Dry-roast the semolina in a pan 3 minutes and set aside."], ["قلّب البصل والجزر والبسلة ٥ دقائق.", "Stir-fry the onion, carrot and peas 5 minutes."], ["أضف كوبًا من الماء المغلي ثم السميد مع التقليب حتى يتماسك.", "Add a cup of boiling water, then the semolina, stirring until thick."], ["قدّمه مع الزبادي.", "Serve with the yogurt."]]);

r(IN, "in-egg-bhurji-toast", "breakfast", ["بيض بهورجي مع توست", "Egg bhurji with toast"], 12, 340, 19, 25, ["vegetarian"],
  ["بيض مخفوق بالبصل والطماطم والتوابل: بروتين ونكهة.", "Scrambled eggs with onion, tomato and spices: protein and flavour."],
  [["بيض", "Eggs", "٢", "2", "eggs"], ["بصل", "Onion", "ربع حبة", "1/4", "onion"], ["طماطم", "Tomato", "نصف حبة", "1/2", "tomato"], ["كركم وكمون", "Turmeric and cumin", "رشة", "a pinch"], ["عيش", "Bread", "شريحة", "1 slice", "bread"]],
  [["قلّب البصل في قليل من الزيت ٣ دقائق.", "Sauté the onion in a little oil 3 minutes."], ["أضف الطماطم والتوابل واتركها حتى تلين.", "Add the tomato and spices and cook until soft."], ["أضف البيض وقلّب حتى يتماسك.", "Add the eggs and scramble until set."], ["قدّمه مع الخبز المحمّص.", "Serve with the toast."]]);

r(IN, "in-dal-tadka-rice", "lunch", ["دال تادكا: عدس بالتوابل مع أرز", "Dal tadka: spiced lentils with rice"], 30, 450, 20, 25, ["vegetarian", "budget", "diabetes_friendly"],
  ["عدس بالتوابل مع الأرز: بروتين نباتي وألياف وشبع.", "Spiced lentils with rice: plant protein, fibre and fullness."],
  [["عدس", "Lentils", "نصف كوب", "1/2 cup", "lentils"], ["أرز مسلوق", "Cooked rice", "٣/٤ كوب", "3/4 cup", "rice"], ["بصل", "Onion", "نصف حبة", "1/2", "onion"], ["طماطم", "Tomato", "حبة", "1", "tomato"], ["ثوم", "Garlic", "فصان", "2 cloves", "garlic"], ["كركم وكمون", "Turmeric and cumin", "ملعقة صغيرة", "1 teaspoon"]],
  [["اسلق العدس مع الكركم والماء ٢٠ دقيقة حتى يتهرأ.", "Boil the lentils with turmeric and water 20 minutes until soft."], ["قلّب الثوم والبصل والكمون في زيت قليل حتى يتحمر.", "Fry the garlic, onion and cumin in a little oil until golden."], ["أضف الطماطم واتركها ٥ دقائق ثم اسكب الخليط على العدس.", "Add the tomato, cook 5 minutes and pour it over the lentils."], ["قدّمه مع الأرز.", "Serve with the rice."]]);

r(IN, "in-chicken-curry-light", "lunch", ["دجاج بالكاري الخفيف مع أرز", "Light chicken curry with rice"], 35, 500, 38, 55, ["muscle_gain"],
  ["كاري بالزبادي بدل الكريمة: نكهة غنية بدهون أقل.", "A yogurt-based curry instead of cream: rich flavour with less fat."],
  [["صدر دجاج", "Chicken breast", "١٥٠ جم مكعبات", "150 g, cubed", "chicken"], ["زبادي", "Yogurt", "٣ ملاعق كبيرة", "3 tablespoons", "yogurt"], ["بصل", "Onion", "نصف حبة", "1/2", "onion"], ["طماطم", "Tomato", "حبة", "1", "tomato"], ["كاري", "Curry powder", "ملعقة صغيرة", "1 teaspoon"], ["أرز مسلوق", "Cooked rice", "٣/٤ كوب", "3/4 cup", "rice"]],
  [["تبّل الدجاج بالزبادي والكاري نصف ساعة.", "Marinate the chicken in yogurt and curry powder for half an hour."], ["قلّب البصل في قليل من الزيت ثم أضف الطماطم.", "Sauté the onion in a little oil, then add the tomato."], ["أضف الدجاج وكوبًا من الماء واطهه ١٥ دقيقة.", "Add the chicken and a cup of water and cook 15 minutes."], ["قدّمه مع الأرز.", "Serve with the rice."]]);

r(IN, "in-rajma-rice", "lunch", ["راجما: فاصوليا حمراء بالصلصة مع أرز", "Rajma: kidney bean curry with rice"], 35, 460, 18, 28, ["vegetarian", "budget", "diabetes_friendly"],
  ["فاصوليا بالطماطم والتوابل: بروتين وألياف بسعر قليل.", "Beans in a spiced tomato sauce: protein and fibre at a low price."],
  [["فاصوليا حمراء مطبوخة", "Cooked kidney beans", "٣/٤ كوب", "3/4 cup", "white_beans"], ["طماطم", "Tomatoes", "٢ حبة", "2", "tomato"], ["بصل", "Onion", "نصف حبة", "1/2", "onion"], ["ثوم وجنزبيل", "Garlic and ginger", "ملعقة صغيرة", "1 teaspoon", "garlic"], ["أرز مسلوق", "Cooked rice", "٣/٤ كوب", "3/4 cup", "rice"]],
  [["قلّب البصل والثوم والجنزبيل حتى يتحمر.", "Fry the onion, garlic and ginger until golden."], ["أضف الطماطم المهروسة والتوابل واتركها ١٠ دقائق.", "Add the crushed tomato and spices and cook 10 minutes."], ["أضف الفاصوليا ونصف كوب ماء واتركها ١٥ دقيقة.", "Add the beans and half a cup of water and simmer 15 minutes."], ["قدّمه مع الأرز.", "Serve with the rice."]]);

r(IN, "in-chicken-biryani-light", "lunch", ["برياني الدجاج الخفيف", "Light chicken biryani"], 45, 520, 36, 60, ["muscle_gain"],
  ["أرز بالتوابل مع دجاج وزبادي: وجبة كاملة بنكهة هندية.", "Spiced rice with chicken and yogurt: a complete meal with Indian flavour."],
  [["صدر دجاج", "Chicken breast", "١٢٠ جم", "120 g", "chicken"], ["أرز", "Rice", "ثلث كوب (نيء)", "1/3 cup (raw)", "rice"], ["زبادي", "Yogurt", "ملعقتان كبيرتان", "2 tablespoons", "yogurt"], ["بصل", "Onion", "نصف حبة شرائح", "1/2, sliced", "onion"], ["بهارات برياني", "Biryani spices", "ملعقة صغيرة", "1 teaspoon"]],
  [["تبّل الدجاج بالزبادي والبهارات ٣٠ دقيقة.", "Marinate the chicken in yogurt and spices 30 minutes."], ["حمّر البصل في قليل من الزيت وأضف الدجاج واطهه ١٠ دقائق.", "Brown the onion in a little oil, add the chicken and cook 10 minutes."], ["أضف الأرز المغسول وكوبًا من الماء.", "Add the rinsed rice and a cup of water."], ["غطِّه على نار هادئة ١٥ دقيقة ثم اتركه يرتاح.", "Cover on low heat 15 minutes, then let it rest."]]);

r(IN, "in-tandoori-style-fish", "dinner", ["سمك بالتتبيلة التندورية", "Tandoori-style baked fish"], 25, 330, 32, 55, ["weight_loss", "diabetes_friendly", "low_salt"],
  ["سمك متبّل بالزبادي والتوابل ومخبوز: خفيف وغني بالبروتين.", "Fish marinated in yogurt and spices and baked: light and high in protein."],
  [["سمك فيليه", "Fish fillet", "١٥٠ جم", "150 g", "fish"], ["زبادي", "Yogurt", "ملعقتان كبيرتان", "2 tablespoons", "yogurt"], ["ليمون", "Lemon", "نصف حبة", "1/2", "lemon"], ["ثوم وجنزبيل", "Garlic and ginger", "ملعقة صغيرة", "1 teaspoon", "garlic"], ["بابريكا وكمون", "Paprika and cumin", "ملعقة صغيرة", "1 teaspoon"]],
  [["اخلط الزبادي مع الليمون والثوم والجنزبيل والتوابل.", "Mix the yogurt with lemon, garlic, ginger and spices."], ["غطِّ السمك بالتتبيلة واتركه ٢٠ دقيقة.", "Coat the fish and leave 20 minutes."], ["اخبزه في فرن ٢٢٠ درجة ١٢ دقيقة.", "Bake in a 220 C oven for 12 minutes."], ["قدّمه مع الليمون وسلطة خيار.", "Serve with lemon and a cucumber salad."]]);

r(IN, "in-aloo-gobi", "dinner", ["ألو جوبي: بطاطس وقرنبيط بالتوابل", "Aloo gobi: potato and cauliflower"], 30, 300, 9, 25, ["vegetarian", "budget"],
  ["خضار بالتوابل الهندية: ألياف وشبع بسعرات معتدلة.", "Vegetables in Indian spices: fibre and fullness at moderate calories."],
  [["قرنبيط", "Cauliflower", "٢ كوب", "2 cups", "cauliflower"], ["بطاطس", "Potato", "حبة صغيرة", "1 small", "potato"], ["بصل", "Onion", "نصف حبة", "1/2", "onion"], ["طماطم", "Tomato", "حبة", "1", "tomato"], ["كركم وكمون", "Turmeric and cumin", "ملعقة صغيرة", "1 teaspoon"]],
  [["قطّع القرنبيط والبطاطس قطعًا صغيرة.", "Cut the cauliflower and potato into small pieces."], ["قلّب البصل والتوابل في قليل من الزيت.", "Sauté the onion and spices in a little oil."], ["أضف الطماطم والخضار ونصف كوب ماء.", "Add the tomato, vegetables and half a cup of water."], ["غطِّه ٢٠ دقيقة حتى تنضج.", "Cover and cook 20 minutes until tender."]]);

r(IN, "in-vegetable-sambar", "dinner", ["سامبار: شوربة عدس بالخضار", "Vegetable sambar (lentil stew)"], 35, 320, 16, 25, ["vegetarian", "budget", "diabetes_friendly", "weight_loss"],
  ["شوربة عدس غنية بالخضار والتوابل: خفيفة ومشبعة.", "A lentil stew rich in vegetables and spices: light but filling."],
  [["عدس", "Lentils", "نصف كوب", "1/2 cup", "lentils"], ["جزر", "Carrot", "حبة", "1", "carrot"], ["باذنجان", "Eggplant", "نصف حبة", "1/2", "eggplant"], ["طماطم", "Tomato", "حبة", "1", "tomato"], ["بصل", "Onion", "نصف حبة", "1/2", "onion"], ["كركم", "Turmeric", "رشة", "a pinch"]],
  [["اسلق العدس مع الكركم ٢٠ دقيقة.", "Boil the lentils with turmeric 20 minutes."], ["قطّع الخضار واسلقها في ماء قليل ١٠ دقائق.", "Cut the vegetables and cook them in a little water 10 minutes."], ["اخلط الخضار مع العدس وأضف الطماطم والتوابل.", "Combine the vegetables with the lentils and add the tomato and spices."], ["اتركه على نار هادئة ٥ دقائق وقدّمه.", "Simmer 5 minutes and serve."]]);

// ============================================================ SOUTH-EAST ASIA
r(VN, "vn-egg-banh-mi", "breakfast", ["بان مي بالبيض والخضار", "Egg banh mi sandwich"], 12, 350, 17, 28, ["vegetarian"],
  ["ساندويتش فيتنامي بالبيض والخضار المقرمشة: فطار سريع.", "A Vietnamese sandwich with egg and crunchy vegetables: a quick breakfast."],
  [["عيش", "Bread", "رغيف صغير", "1 small loaf", "bread"], ["بيض", "Eggs", "٢", "2", "eggs"], ["خيار", "Cucumber", "نصف حبة شرائح", "1/2, sliced", "cucumber"], ["جزر", "Carrot", "ملعقة كبيرة مبشورة", "1 tablespoon, grated", "carrot"], ["كزبرة", "Coriander", "ورقات", "a few leaves"]],
  [["اطهُ البيض عيون أو كعجة في طاسة بقليل من الزيت.", "Cook the eggs as fried or omelette in a pan with a little oil."], ["افتح الرغيف وحمّصه قليلًا.", "Split the bread and toast it lightly."], ["ضع البيض والخيار والجزر والكزبرة.", "Add the egg, cucumber, carrot and coriander."], ["أغلق الساندويتش وقدّمه.", "Close the sandwich and serve."]]);

r(ID, "id-bubur-ayam", "breakfast", ["عصيدة الأرز الإندونيسية بالدجاج والبيض (بوبور)", "Bubur ayam: chicken and egg rice porridge"], 30, 340, 24, 35, ["weight_loss", "low_salt"],
  ["عصيدة أرز إندونيسية بالدجاج: دافئة وخفيفة.", "An Indonesian rice porridge with chicken: warm and light."],
  [["أرز", "Rice", "ربع كوب", "1/4 cup", "rice"], ["صدر دجاج", "Chicken breast", "١٠٠ جم", "100 g", "chicken"], ["بيض", "Egg", "١ مسلوق", "1, boiled", "eggs"], ["بصل أخضر", "Spring onion", "عود", "1 stalk", "onion"], ["كركم وثوم", "Turmeric and garlic", "رشة وفص", "a pinch and 1 clove", "garlic"]],
  [["اسلق الدجاج مع الكركم والثوم ١٥ دقيقة ثم فتّته.", "Boil the chicken with turmeric and garlic 15 minutes and shred it."], ["اطهُ الأرز في ٣ أكواب من مرق الدجاج ٢٥ دقيقة حتى يصير عصيدة.", "Cook the rice in 3 cups of the chicken stock 25 minutes until porridge-like."], ["ضع العصيدة في طبق وأضف الدجاج والبيض المسلوق.", "Put the porridge in a bowl and add the chicken and boiled egg."], ["انثر البصل الأخضر وقدّمه.", "Sprinkle with spring onion and serve."]]);

r(TH, "th-omelette-rice", "breakfast", ["أومليت تايلاندي مع أرز وخيار", "Thai omelette with rice and cucumber"], 12, 360, 16, 25, ["vegetarian", "budget"],
  ["أومليت منفوخ مقرمش الأطراف مع أرز: فطار بسيط من تايلاند.", "A puffy, crisp-edged omelette with rice: a simple Thai breakfast."],
  [["بيض", "Eggs", "٢", "2", "eggs"], ["أرز مسلوق", "Cooked rice", "٣/٤ كوب", "3/4 cup", "rice"], ["بصل أخضر", "Spring onion", "عود مفروم", "1 stalk, chopped", "onion"], ["خيار", "Cucumber", "نصف حبة", "1/2", "cucumber"], ["ليمون", "Lemon", "قطرات", "a few drops", "lemon"]],
  [["اخفق البيض بقوة مع البصل الأخضر وقطرات الليمون.", "Whisk the eggs hard with the spring onion and lemon drops."], ["صبّه في طاسة بقليل من الزيت الساخن.", "Pour into a pan with a little hot oil."], ["اتركه ينتفخ ثم اقلبه ٣٠ ثانية.", "Let it puff, then flip for 30 seconds."], ["قدّمه مع الأرز والخيار.", "Serve with the rice and cucumber."]]);

r(SG, "sg-soft-egg-toast", "breakfast", ["توست بالبيض نصف المسلوق", "Soft-boiled eggs on toast"], 10, 300, 17, 22, ["vegetarian", "budget"],
  ["فطار سنغافوري كلاسيكي: بيض طري مع توست.", "A classic Singapore breakfast: soft eggs with toast."],
  [["بيض", "Eggs", "٢", "2", "eggs"], ["عيش", "Bread", "شريحتان", "2 slices", "bread"], ["خيار", "Cucumber", "نصف حبة", "1/2", "cucumber"], ["فلفل أبيض", "White pepper", "رشة", "a pinch"]],
  [["ضع البيض في ماء يغلي ٦ دقائق ثم بدّله بماء بارد.", "Boil the eggs 6 minutes, then move to cold water."], ["حمّص شريحتي الخبز.", "Toast the two slices of bread."], ["اكسر البيض في طبق ورش الفلفل الأبيض.", "Crack the eggs into a dish and sprinkle white pepper."], ["قدّمه مع الخبز والخيار.", "Serve with the toast and cucumber."]]);

r(ID, "id-gado-gado", "lunch", ["غادو غادو: سلطة خضار وبيض بصلصة الفول السوداني", "Gado-gado: vegetable and egg salad with peanut sauce"], 25, 430, 20, 40, ["vegetarian"],
  ["خضار مسلوقة وبيض بصلصة مكسرات خفيفة: طبق إندونيسي غني بالألياف.", "Boiled vegetables and egg with a light nut sauce: a fibre-rich Indonesian plate."],
  [["بيض", "Egg", "٢ مسلوقان", "2, boiled", "eggs"], ["فاصوليا خضراء", "Green beans", "نصف كوب", "1/2 cup", "green_beans"], ["كرنب", "Cabbage", "كوب", "1 cup", "cabbage"], ["بطاطس", "Potato", "حبة صغيرة مسلوقة", "1 small, boiled", "potato"], ["فول سوداني مطحون", "Ground peanuts", "ملعقتان كبيرتان", "2 tablespoons"], ["ليمون", "Lemon", "نصف حبة", "1/2", "lemon"]],
  [["اسلق الفاصوليا والكرنب دقيقتين وصفّهما.", "Blanch the beans and cabbage 2 minutes and drain."], ["اخلط الفول السوداني المطحون مع الليمون وملعقتين ماء ورشة ثوم.", "Mix the ground peanuts with lemon, 2 tablespoons of water and a pinch of garlic."], ["رتّب الخضار والبطاطس والبيض في طبق.", "Arrange the vegetables, potato and egg on a plate."], ["صبّ الصلصة فوقها وقدّمها.", "Pour the sauce over and serve."]]);

r(MY, "my-nasi-lemak-light", "lunch", ["ناسي ليماك خفيف: أرز بجوز الهند مع دجاج", "Light nasi lemak: coconut rice with chicken"], 35, 520, 32, 55, ["muscle_gain"],
  ["الطبق الوطني الماليزي بنسخة أخف: أرز بحليب جوز الهند مع دجاج وبيض.", "Malaysia's national dish, lighter: coconut rice with chicken and egg."],
  [["أرز", "Rice", "ثلث كوب (نيء)", "1/3 cup (raw)", "rice"], ["حليب جوز الهند", "Coconut milk", "ربع كوب", "1/4 cup", "coconut_milk"], ["صدر دجاج", "Chicken breast", "١٠٠ جم", "100 g", "chicken"], ["بيض", "Egg", "١ مسلوق", "1, boiled", "eggs"], ["خيار", "Cucumber", "نصف حبة", "1/2", "cucumber"], ["فلفل حار", "Chili", "قطعة صغيرة", "1 small piece", "chili"]],
  [["اطهُ الأرز مع حليب جوز الهند ونصف كوب ماء حتى ينضج.", "Cook the rice with the coconut milk and half a cup of water until done."], ["تبّل الدجاج بالفلفل الحار والملح واشوِه ٦ دقائق لكل جانب.", "Season the chicken with chili and salt and grill 6 minutes per side."], ["قطّع الخيار والبيض المسلوق.", "Slice the cucumber and boiled egg."], ["قدّم الأرز مع الدجاج والبيض والخيار.", "Serve the rice with the chicken, egg and cucumber."]]);

r(ID, "id-chicken-satay-bowl", "lunch", ["طبق ساتيه الدجاج مع أرز وخيار", "Chicken satay bowl with rice and cucumber"], 30, 510, 40, 55, ["muscle_gain"],
  ["دجاج مشوي بالتتبيلة الإندونيسية: بروتين عالٍ مع أرز وخضار.", "Chicken grilled in an Indonesian marinade: high protein with rice and vegetables."],
  [["صدر دجاج", "Chicken breast", "١٥٠ جم", "150 g", "chicken"], ["أرز مسلوق", "Cooked rice", "٣/٤ كوب", "3/4 cup", "rice"], ["خيار", "Cucumber", "نصف حبة", "1/2", "cucumber"], ["زبادي", "Yogurt", "٢ ملعقة كبيرة", "2 tablespoons", "yogurt"], ["كركم وكزبرة وثوم", "Turmeric, coriander and garlic", "ملعقة صغيرة", "1 teaspoon", "garlic"]],
  [["قطّع الدجاج مكعبات وتبّله بالزبادي والتوابل ٢٠ دقيقة.", "Cube the chicken and marinate in yogurt and spices 20 minutes."], ["ضعه على أسياخ واشوِه ٤ دقائق لكل جانب.", "Thread onto skewers and grill 4 minutes per side."], ["قطّع الخيار.", "Slice the cucumber."], ["قدّم الأسياخ مع الأرز والخيار.", "Serve the skewers with rice and cucumber."]]);

r(TH, "th-basil-chicken-rice", "lunch", ["دجاج بالريحان التايلاندي مع أرز", "Thai basil chicken with rice"], 20, 480, 34, 48, ["muscle_gain"],
  ["دجاج مفروم بالريحان والثوم والفلفل: غداء سريع بنكهة تايلاندية.", "Minced chicken with basil, garlic and chili: a quick Thai-flavoured lunch."],
  [["صدر دجاج مفروم", "Minced chicken breast", "١٥٠ جم", "150 g", "chicken"], ["ثوم", "Garlic", "٣ فصوص", "3 cloves", "garlic"], ["فلفل حار", "Chili", "قطعة", "1", "chili"], ["ريحان", "Basil", "حفنة", "a handful"], ["فاصوليا خضراء", "Green beans", "نصف كوب", "1/2 cup", "green_beans"], ["أرز مسلوق", "Cooked rice", "٣/٤ كوب", "3/4 cup", "rice"]],
  [["اهرس الثوم والفلفل وقلّبهما في قليل من الزيت ٣٠ ثانية.", "Crush the garlic and chili and fry in a little oil 30 seconds."], ["أضف الدجاج المفروم وقلّب ٥ دقائق حتى ينضج.", "Add the minced chicken and stir 5 minutes until cooked."], ["أضف الفاصوليا وقليلًا من الماء ٣ دقائق ثم الريحان.", "Add the green beans and a splash of water 3 minutes, then the basil."], ["قدّمه فوق الأرز.", "Serve over the rice."]]);

r(SG, "sg-hainanese-chicken-rice", "lunch", ["أرز الدجاج بطريقة هاينان", "Hainanese chicken rice"], 45, 500, 38, 50, ["muscle_gain", "low_salt"],
  ["دجاج مسلوق طري مع أرز بنكهة مرقه: طبق سنغافوري شهير بنسخة خفيفة.", "Tender poached chicken with rice cooked in its broth: Singapore's famous dish, made light."],
  [["صدر دجاج", "Chicken breast", "١٥٠ جم", "150 g", "chicken"], ["أرز", "Rice", "ثلث كوب (نيء)", "1/3 cup (raw)", "rice"], ["جنزبيل", "Ginger", "شريحتان", "2 slices", "ginger"], ["ثوم", "Garlic", "فصان", "2 cloves", "garlic"], ["خيار", "Cucumber", "نصف حبة", "1/2", "cucumber"]],
  [["اسلق الدجاج مع الجنزبيل والثوم في ماء على نار هادئة ٢٠ دقيقة.", "Poach the chicken with the ginger and garlic in water over low heat 20 minutes."], ["أخرج الدجاج واتركه يرتاح وقطّعه.", "Remove the chicken, let it rest and slice it."], ["اطهُ الأرز في مرق الدجاج حتى ينضج.", "Cook the rice in the chicken broth until done."], ["قدّم الدجاج مع الأرز والخيار.", "Serve the chicken with the rice and cucumber."]]);

r(VN, "vn-chicken-pho", "dinner", ["فو بالدجاج: شوربة النودلز الفيتنامية", "Chicken pho: Vietnamese noodle soup"], 35, 400, 30, 45, ["weight_loss", "low_salt"],
  ["مرق عطري بالجنزبيل مع نودلز ودجاج: عشاء دافئ ومتوازن.", "A fragrant ginger broth with noodles and chicken: a warm, balanced dinner."],
  [["صدر دجاج", "Chicken breast", "١٠٠ جم", "100 g", "chicken"], ["نودلز أرز", "Rice noodles", "٥٠ جم (جاف)", "50 g (dry)", "noodles"], ["جنزبيل", "Ginger", "٣ شرائح", "3 slices", "ginger"], ["بصل", "Onion", "نصف حبة", "1/2", "onion"], ["ليمون", "Lemon", "نصف حبة", "1/2", "lemon"], ["كزبرة وريحان", "Coriander and basil", "حفنة", "a handful"]],
  [["اغلِ الماء مع الجنزبيل والبصل وقرفة صغيرة ٢٠ دقيقة.", "Simmer the water with ginger, onion and a small cinnamon stick 20 minutes."], ["أضف الدجاج واطهه ١٥ دقيقة ثم قطّعه شرائح.", "Add the chicken and cook 15 minutes, then slice it."], ["اسلق النودلز ووزّعها في طبق.", "Boil the noodles and put them in a bowl."], ["صبّ المرق الساخن وأضف الدجاج والأعشاب والليمون.", "Pour in the hot broth and add the chicken, herbs and lemon."]]);

r(MY, "my-chicken-laksa-light", "dinner", ["لاكسا الدجاج الخفيفة", "Light chicken laksa"], 30, 450, 30, 50, ["muscle_gain"],
  ["شوربة نودلز بحليب جوز الهند والتوابل: دافئة وغنية بالنكهة.", "A noodle soup with coconut milk and spices: warm and full of flavour."],
  [["صدر دجاج", "Chicken breast", "١٠٠ جم", "100 g", "chicken"], ["نودلز أرز", "Rice noodles", "٥٠ جم (جاف)", "50 g (dry)", "noodles"], ["حليب جوز الهند", "Coconut milk", "ربع كوب", "1/4 cup", "coconut_milk"], ["ثوم وجنزبيل", "Garlic and ginger", "ملعقة صغيرة", "1 teaspoon", "ginger"], ["كركم وفلفل حار", "Turmeric and chili", "رشة", "a pinch", "chili"], ["بيض", "Egg", "١ مسلوق", "1, boiled", "eggs"]],
  [["قلّب الثوم والجنزبيل والتوابل دقيقة في قليل من الزيت.", "Fry the garlic, ginger and spices 1 minute in a little oil."], ["أضف كوبين من الماء وحليب جوز الهند والدجاج واطهه ١٥ دقيقة.", "Add 2 cups of water, the coconut milk and chicken and cook 15 minutes."], ["اسلق النودلز وضعها في طبق.", "Boil the noodles and put them in a bowl."], ["صبّ الشوربة وأضف الدجاج المقطع والبيض.", "Pour in the soup and add the sliced chicken and egg."]]);

r(TH, "th-tom-kha-chicken", "dinner", ["شوربة توم كا بالدجاج وحليب جوز الهند", "Tom kha chicken coconut soup"], 25, 380, 28, 48, ["muscle_gain"],
  ["شوربة تايلاندية كريمية بالدجاج والمشروم: دسمة بدون ثقل.", "A creamy Thai soup with chicken and mushrooms: rich but not heavy."],
  [["صدر دجاج", "Chicken breast", "١٠٠ جم", "100 g", "chicken"], ["حليب جوز الهند", "Coconut milk", "ربع كوب", "1/4 cup", "coconut_milk"], ["مشروم", "Mushrooms", "٦ حبات", "6", "mushrooms"], ["جنزبيل", "Ginger", "٣ شرائح", "3 slices", "ginger"], ["ليمون", "Lemon", "نصف حبة", "1/2", "lemon"], ["فلفل حار", "Chili", "قطعة", "1", "chili"]],
  [["اغلِ كوبين من الماء مع الجنزبيل والفلفل ٥ دقائق.", "Simmer 2 cups of water with the ginger and chili 5 minutes."], ["أضف الدجاج والمشروم واطهه ١٠ دقائق.", "Add the chicken and mushrooms and cook 10 minutes."], ["أضف حليب جوز الهند واتركه ٣ دقائق دون غليان شديد.", "Add the coconut milk and warm 3 minutes without hard boiling."], ["اعصر الليمون وقدّمها ساخنة.", "Squeeze in the lemon and serve hot."]]);

r(ID, "id-soto-ayam", "dinner", ["سوتو: شوربة الدجاج الإندونيسية بالكركم", "Soto ayam: Indonesian turmeric chicken soup"], 35, 360, 30, 42, ["weight_loss", "low_salt"],
  ["شوربة صفراء بالكركم والدجاج والبيض: مغذية وخفيفة.", "A golden turmeric soup with chicken and egg: nourishing and light."],
  [["صدر دجاج", "Chicken breast", "١٠٠ جم", "100 g", "chicken"], ["كركم", "Turmeric", "ملعقة صغيرة", "1 teaspoon"], ["ثوم وجنزبيل", "Garlic and ginger", "ملعقة صغيرة", "1 teaspoon", "garlic"], ["بطاطس", "Potato", "نصف حبة مقطعة", "1/2, diced", "potato"], ["بيض", "Egg", "١ مسلوق", "1, boiled", "eggs"], ["ليمون", "Lemon", "نصف حبة", "1/2", "lemon"]],
  [["اغلِ الدجاج مع الكركم والثوم والجنزبيل في ٣ أكواب ماء ١٥ دقيقة.", "Simmer the chicken with turmeric, garlic and ginger in 3 cups of water 15 minutes."], ["أخرج الدجاج وفتّته وأضف البطاطس للمرق ١٠ دقائق.", "Remove and shred the chicken and add the potato to the broth for 10 minutes."], ["أعد الدجاج للمرق.", "Return the chicken to the broth."], ["قدّمها مع البيض المسلوق وعصير الليمون.", "Serve with the boiled egg and lemon juice."]]);

r(VN, "vn-lemongrass-beef-salad", "dinner", ["سلطة اللحمة المشوية بالأعشاب الفيتنامية", "Vietnamese grilled beef herb salad"], 25, 390, 33, 58, ["muscle_gain", "diabetes_friendly"],
  ["لحمة مشوية قليلة الدهن مع أعشاب وخضار منعشة.", "Lean grilled beef with fresh herbs and vegetables."],
  [["لحمة بقري شرائح", "Lean beef slices", "١٢٠ جم", "120 g", "beef"], ["خس", "Lettuce", "٢ كوب", "2 cups", "lettuce"], ["خيار", "Cucumber", "نصف حبة", "1/2", "cucumber"], ["نعناع وكزبرة", "Mint and coriander", "حفنة", "a handful"], ["ليمون", "Lemon", "حبة", "1", "lemon"], ["ثوم", "Garlic", "فص", "1 clove", "garlic"]],
  [["تبّل اللحمة بالثوم وقليل من الملح والفلفل ١٥ دقيقة.", "Season the beef with garlic, a little salt and pepper 15 minutes."], ["اشوِها في طاسة ساخنة ٢ دقيقة لكل جانب.", "Sear in a hot pan 2 minutes per side."], ["قطّع الخس والخيار وضع الأعشاب في طبق.", "Chop the lettuce and cucumber and put in a bowl with the herbs."], ["ضع اللحمة فوقها واعصر الليمون.", "Top with the beef and squeeze over the lemon."]]);

export const REGIONAL: MealSeed[] = SEEDS;
