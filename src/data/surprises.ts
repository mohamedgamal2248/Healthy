// "Today's surprise": short, safe tips, facts and 30-second mini challenges. No medical claims, no supplements, no money or credits.
export type Surprise = { kind: "fact" | "tip" | "mini"; ar: string; en: string };

export const COMMON: Surprise[] = [
  { kind: "fact", ar: "البيض من أرخص مصادر البروتين الكامل: البيضة الواحدة فيها حوالي ٦ جم.", en: "Eggs are one of the cheapest complete proteins: one egg has about 6 g." },
  { kind: "fact", ar: "العدس والفول بيجمعوا بروتين وألياف في طبق رخيص ومشبع.", en: "Lentils and foul combine protein and fibre in a cheap, filling dish." },
  { kind: "tip", ar: "كوب مياه قبل الوجبة بيساعدك تاكل على مهلك وتحس بالشبع.", en: "A glass of water before a meal helps you eat slower and feel full." },
  { kind: "tip", ar: "مشي ١٠ دقائق بعد الأكل يزوّد حركتك اليومية من غير مجهود.", en: "A 10-minute walk after a meal adds to your daily movement with little effort." },
  { kind: "mini", ar: "تحدي ٣٠ ثانية: قف، افرد ضهرك، واشرب كوب مياه دلوقتي.", en: "30-second challenge: stand up, stretch your back and drink a glass of water now." },
  { kind: "mini", ar: "جرّب النهاردة تستبدل مشروبًا سكريًا واحدًا بمياه أو شاي بدون سكر.", en: "Try swapping one sugary drink today for water or unsweetened tea." },
  { kind: "fact", ar: "تنوّع ألوان الطبق يعني تنوّع العناصر: كل خضار وفاكهة بتضيف حاجة مختلفة.", en: "Colour variety on your plate means nutrient variety: each vegetable and fruit adds something different." },
  { kind: "tip", ar: "قسّم طبقك: نصفه خضار، وربعه بروتين، وربعه نشويات.", en: "Split your plate: half vegetables, a quarter protein, a quarter starch." },
  { kind: "fact", ar: "الزبادي والجبنة القريش بروتين جاهز وسهل لفطار سريع.", en: "Yogurt and cottage cheese are ready-made proteins for a quick breakfast." },
  { kind: "mini", ar: "فكّر في أحسن وجبة أكلتها الأسبوع ده، وكررها بكرة.", en: "Think of the best meal you ate this week and repeat it tomorrow." },
  { kind: "tip", ar: "النوم الكفاية بيخلّي اختياراتك في الأكل أهدى. حاول تنام بدري النهاردة.", en: "Enough sleep makes food choices easier. Try to go to bed early today." },
  { kind: "fact", ar: "الشوفان فيه ألياف بتدّي إحساس شبع أطول.", en: "Oats contain fibre that keeps you full for longer." },
  { kind: "tip", ar: "جهّز سناك بسيط من امبارح (خيار أو ثمرة فاكهة) عشان تلاقيه جاهز.", en: "Prepare a simple snack the day before (cucumber or a fruit) so it is ready." },
  { kind: "mini", ar: "قبل أول لقمة النهاردة، خد ٣ أنفاس عميقة وكُل على مهلك.", en: "Before your first bite today, take 3 deep breaths and eat slowly." },
  { kind: "fact", ar: "تسجيل وجباتك بانتظام بيخلّيك تلاحظ عاداتك الحقيقية.", en: "Logging your meals regularly lets you notice your real habits." },
  { kind: "tip", ar: "لو متاح، جرّب العيش البلدي بدل الأبيض: ألياف أكتر.", en: "When you can, choose baladi bread over white: more fibre." },
  { kind: "fact", ar: "السمك مصدر بروتين ممتاز، وتنويعه مع الفراخ واللحوم يوازن أسبوعك.", en: "Fish is an excellent protein; mixing it with chicken and meat balances your week." },
  { kind: "mini", ar: "اشرب كوب مياه دلوقتي وسجّله في تقدّمي.", en: "Drink a glass of water now and log it in My progress." },
  { kind: "tip", ar: "ملّيت من نفس الوجبة؟ جرّب وجبة من مطبخ تاني في كتالوج Healthy.", en: "Bored of the same meal? Try a dish from another cuisine in the Healthy catalogue." },
  { kind: "fact", ar: "الخضار الورقية زي الجرجير والسبانخ مليانة مياه وألياف وسعراتها قليلة.", en: "Leafy greens like rocket and spinach are full of water and fibre and low in calories." },
  { kind: "tip", ar: "التزامك أسهل مع صديق: ادعُ حد من المجتمع لتحدي ٧ أيام.", en: "Sticking to it is easier with a friend: invite someone from the community to a 7-day challenge." },
  { kind: "mini", ar: "امشِ دقيقتين دلوقتي. أي حركة بتتحسب.", en: "Walk for two minutes now. Every bit of movement counts." },
  { kind: "fact", ar: "الليمون (فيتامين C) مع البقوليات بيساعد على امتصاص الحديد منها.", en: "Lemon (vitamin C) with beans and lentils helps you absorb their iron." },
  { kind: "tip", ar: "ابدأ يومك بكوب مياه قبل القهوة أو الشاي.", en: "Start your day with a glass of water before coffee or tea." },
];

export const RARE: Surprise[] = [
  { kind: "fact", ar: "معلومة نادرة: القرنبيط والبروكلي والكرنب من نفس العائلة النباتية.", en: "Rare find: cauliflower, broccoli and cabbage belong to the same plant family." },
  { kind: "fact", ar: "معلومة نادرة: العسل برضه بيتحسب سكر مضاف، فاستخدمه بحساب.", en: "Rare find: honey still counts as added sugar, so use it mindfully." },
  { kind: "fact", ar: "معلومة نادرة: الأرز الأسمر فيه ألياف أكتر من الأبيض.", en: "Rare find: brown rice has more fibre than white rice." },
  { kind: "tip", ar: "نصيحة نادرة: الفلفل الحار والليمون والأعشاب بتزوّد الطعم من غير ملح كتير.", en: "Rare tip: chili, lemon and herbs add flavour without much salt." },
  { kind: "fact", ar: "معلومة نادرة: الطماطم المطبوخة غنية بالليكوبين، وهو اللي بيدّيها لونها الأحمر.", en: "Rare find: cooked tomatoes are rich in lycopene, the pigment that makes them red." },
  { kind: "tip", ar: "نصيحة نادرة: النعناع والكزبرة بيضيفوا نكهة بسعرات قليلة جدًا.", en: "Rare tip: mint and coriander add flavour for very few calories." },
  { kind: "mini", ar: "تحدٍّ نادر: كُل وجبة النهاردة من غير موبايل، وركّز في كل لقمة.", en: "Rare challenge: eat one meal today without your phone and enjoy every bite." },
  { kind: "tip", ar: "نصيحة نادرة: حط كوب مياه جنب سريرك، وأول حاجة تعملها الصبح تشربه.", en: "Rare tip: keep a glass of water by your bed and drink it first thing." },
];

/** Deterministic pick for a person and day: about one day in ten is a rare find. Same answer all day, different tomorrow. */
export function pickSurprise(hash: number): { rarity: "common" | "rare"; idx: number; item: Surprise } {
  const rare = hash % 10 === 0;
  const pool = rare ? RARE : COMMON;
  const idx = Math.floor(hash / 10) % pool.length;
  return { rarity: rare ? "rare" : "common", idx, item: pool[idx] };
}
