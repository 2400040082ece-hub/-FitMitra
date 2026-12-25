import type { Analytics } from './analytics';
import type { Habit, Language, NutritionPlan, Profile, RecoveryLog, WorkoutDay, WorkoutPlan } from '../types';
import { formatNumber, formatINR } from './utils';

export interface CoachContext {
  profile: Profile;
  firstName: string;
  targets: NutritionPlan['targets'];
  nutritionPlan: NutritionPlan | null;
  workoutPlan: WorkoutPlan | null;
  todayDay: WorkoutDay | null;
  analytics: Analytics;
  habits: Habit[];
  habitsDoneToday: number;
  recovery: RecoveryLog | null;
}

type Intent = 'safety' | 'greeting' | 'protein' | 'weight' | 'muscle' | 'workout' | 'recovery' | 'habits' | 'food' | 'water' | 'fallback';

const SAFETY_WORDS = [
  'chest pain',
  'chest tightness',
  'fainting',
  'passed out',
  'severe breath',
  "can't breathe",
  'cannot breathe',
  'injury',
  'sprain',
  'fracture',
  'pregnant',
  'pregnancy',
  'diabetes',
  'thyroid',
  'blood pressure',
  'medicine',
  'medication',
  'dizzy',
  'suicid',
  'self harm',
  'depress',
  'ఛాతీ నొప్పి',
  'గాయం',
  'మందులు',
  'డయాబెటిస్',
  'గర్భం',
  'सीने में दर्द',
  'चोट',
  'दवा',
  'डायबिटीज',
  'गर्भ',
];

const INTENT_WORDS: Record<Exclude<Intent, 'safety' | 'fallback' | 'greeting'>, string[]> = {
  protein: ['protein', 'paneer', 'dal', 'egg', 'chicken', 'fish', 'soya', 'tofu', 'प्रोटीन', 'दाल', 'अंडा', 'पनीर', 'ప్రోటీన్', 'ప్రొటీన్', 'ప్రొటీన్', 'ప్రొటీన్', 'పప్పు', 'గుడ్డు', 'పనీర్', 'పెరుగు'],
  weight: ['weight', 'lose', 'fat loss', 'belly', 'tummy', 'slim', 'kg', 'वजन', 'मोटापा', 'पेट', 'कम', 'బరువు', 'ఫ్యాట్', 'కడుపు', 'తగ్గ'],
  muscle: ['muscle', 'biceps', 'chest', 'bulk', 'gain', 'mass', 'मसल', 'मांसपेशी', 'बल्क', 'कंडరాలు', 'కండరాలు', 'మసల్', 'బల్క్'],
  workout: ['workout', 'exercise', 'today', 'gym', 'training', 'routine', 'वर्कआउट', 'कसरत', 'व्यायाम', 'आज', 'जिम', 'వర్కవుట్', 'వ్యాయామం', 'ఈరోజు', 'జిమ్'],
  recovery: ['sleep', 'tired', 'sore', 'recovery', 'rest', 'stretch', 'stress', 'नींद', 'थकान', 'दर्द', 'आराम', 'तनाव', 'నిద్ర', 'అలసట', 'నొప్పి', 'రికవరీ', 'విశ్రాంతి'],
  habits: ['habit', 'consistent', 'consistency', 'motivat', 'discipline', 'आदत', 'निरंतर', 'प्रेरणा', 'అలవాటు', 'అలవాట్ల', 'కొనసాగించ', 'స్థిరత్వం'],
  food: ['diet', 'food', 'meal', 'breakfast', 'lunch', 'dinner', 'rice', 'roti', 'idli', 'dosa', 'खाना', 'भोजन', 'नाश्ता', 'रोटी', 'चावल', 'आहार', 'భోజనం', 'టిఫిన్', 'అన్నం', 'రోటీ', 'ఆహారం'],
  water: ['water', 'hydrat', 'पानी', 'न hydration', 'నీరు', 'నీళ్లు'],
};

const GREETINGS = ['hi', 'hello', 'hey', 'namaste', 'namaskaram', 'नमस्ते', 'नमस्कार', 'నమస్తే', 'నమస్కారం'];

function hasAny(text: string, words: string[]): boolean {
  return words.some((word) => text.includes(word));
}

export function detectLanguage(text: string, fallback: Language): Language {
  if (/[\u0C00-\u0C7F]/.test(text)) return 'te';
  if (/[\u0900-\u097F]/.test(text)) return 'hi';
  return fallback;
}

function detectIntent(text: string): Intent {
  const low = text.toLowerCase().trim();
  if (!low) return 'fallback';
  if (hasAny(low, SAFETY_WORDS)) return 'safety';
  if (GREETINGS.some((g) => low === g || low.startsWith(`${g} `) || low.startsWith(`${g}!`))) return 'greeting';
  const order: Exclude<Intent, 'safety' | 'fallback' | 'greeting'>[] = ['protein', 'weight', 'muscle', 'workout', 'recovery', 'habits', 'food', 'water'];
  for (const intent of order) {
    if (hasAny(low, INTENT_WORDS[intent])) return intent;
  }
  return 'fallback';
}

export function followUpsFor(language: Language): string[] {
  if (language === 'te') return ['ప్రోటీన్ కోసం ఏం తినాలి?', 'ఈరోజు వర్కవుట్ ఏమిటి?', 'అలవాట్లను ఎలా కొనసాగించాలి?'];
  if (language === 'hi') return ['प्रोटीन के लिए क्या खाऊँ?', 'आज का वर्कआउट क्या है?', 'आदतें कैसे बनाए रखूँ?'];
  return ['What should I eat for protein?', 'Show my workout for today', 'How do I stay consistent?'];
}

function trendText(ctx: CoachContext, language: Language): string {
  const { weight } = ctx.analytics;
  if (!weight.sufficient || weight.trendKgPerWeek === null) {
    if (language === 'te') return 'ఇంకా సరిపడా వెయిట్ రీడింగ్‌లు లేవు';
    if (language === 'hi') return 'अभी पर्याप्त वज़न रीडिंग नहीं हैं';
    return 'not enough weigh-ins for a trend yet';
  }
  const value = `${weight.trendKgPerWeek > 0 ? '+' : ''}${weight.trendKgPerWeek.toFixed(1)} kg/week`;
  if (language === 'te') return `${value} (${weight.measurements} రీడింగ్‌లు)`;
  if (language === 'hi') return `${value} (${weight.measurements} रीडिंग)`;
  return `${value} from ${weight.measurements} weigh-ins`;
}

function missedHabit(ctx: CoachContext): string {
  return ctx.analytics.habits.missed[0]?.name ?? 'your sleep habit';
}

function safetyAnswer(language: Language): string {
  if (language === 'te') {
    return 'నేను వైద్యుడిని కాదు, వ్యాధి నిర్ధారణ లేదా చికిత్స చేయలేను. ఛాతీ నొప్పి, మూర్ఛ, తీవ్రమైన శ్వాస ఇబ్బంది లేదా అకస్మాత్తుగా కీలు వాచడం ఉంటే వెంటనే వైద్య సహాయం తీసుకోండి. ఏదైనా వ్యాధి లేదా మందుల కోసం ఈ ప్లాన్‌ను మీ డాక్టర్‌తో సమీక్షించండి. నొప్పి లేదా అసౌకర్యం ఉన్న వ్యాయామాన్ని ఆపండి.';
  }
  if (language === 'hi') {
    return 'मैं डॉक्टर नहीं हूँ और निदान या इलाज नहीं कर सकता। सीने में दर्द, बेहोशी, साँस लेने में गंभीर तकलीफ़ या अचानक जोड़ में सूजन हो तो तुरंत डॉक्टरी मदद लें। किसी बीमारी या दवा के साथ इस प्लान को अपने डॉक्टर से ज़रूर जाँचें। दर्द या असहजता होने पर व्यायाम रोक दें।';
  }
  return "I'm not a doctor and can't diagnose or treat a condition. If you have chest pain, fainting, severe breathlessness or sudden joint swelling, seek medical care right away. For any diagnosed condition, pregnancy or medication, please review this plan with your clinician. Stop any exercise that causes pain or unusual discomfort.";
}

function answerInEnglish(intent: Intent, ctx: CoachContext): string {
  const { targets, todayDay, analytics, firstName, nutritionPlan } = ctx;
  const planProtein = nutritionPlan?.totals.protein_g ?? targets.protein_g;
  const trend = trendText(ctx, 'en');
  switch (intent) {
    case 'greeting':
      return `Namaste ${firstName}! I'm FitMitra, your demo coach. Today's focus is ${todayDay?.title ?? 'recovery'} (${todayDay?.estimated_minutes ?? 20} min). Your daily target is about ${formatNumber(targets.target_calories)} kcal and ${targets.protein_g} g protein. Ask me about workouts, protein, weight, sleep or habits.`;
    case 'protein':
      return `For your goal, aim for about ${targets.protein_g} g of protein a day. Spread it across meals: curd, eggs or paneer at breakfast; dal, chicken or fish at lunch; paneer, dal or eggs at dinner. Your current meal plan provides about ${Math.round(planProtein)} g. A simple rule: put one protein portion on every plate.`;
    case 'weight':
      return `A healthy pace is 0.3–0.6 kg a week. Your estimated target is about ${formatNumber(targets.target_calories)} kcal and ${targets.protein_g} g protein a day. Don't undereat; keep protein, vegetables and daily steps steady. Your weight trend is ${trend}. We don't change the plan from one reading — weigh 2–3 times a week and look at the trend.`;
    case 'muscle':
      return `To build muscle, pair a small calorie surplus (about ${formatNumber(targets.target_calories)} kcal for you) with ${targets.protein_g} g protein a day and progressive overload. Today's session is ${todayDay?.title ?? 'your planned workout'} (${todayDay?.estimated_minutes ?? 30} min). Try one more rep or a little more load on the first exercise, only if every set felt controlled. Sleep 7–9 hours.`;
    case 'workout':
      return `Today is ${todayDay?.weekday ?? 'your recovery day'}: ${todayDay?.title ?? 'Active recovery'} — ${todayDay?.focus ?? 'easy movement'}. It takes about ${todayDay?.estimated_minutes ?? 20} minutes with ${todayDay?.exercises.length ?? 0} movements. If you're short on time, do the first three exercises and the cooldown. Stop if you feel sharp pain; every exercise has a beginner alternative.`;
    case 'recovery': {
      const score = ctx.recovery?.score ?? analytics.recovery.latestScore;
      if (score === null || score === undefined) {
        return "I don't have a recovery check-in from you yet. Open the Recovery page and rate last night's sleep, soreness, energy and stress. If your score is 80+ you're ready for the planned session; 60–79 means train but keep it controlled; below 45 means an easy walk or mobility only.";
      }
      const guidance = score >= 80 ? 'You are ready for the planned session.' : score >= 60 ? 'Train as planned but keep the effort controlled.' : score >= 45 ? 'Choose the lighter option: a shorter session or mobility.' : 'Take an easy walk or mobility day and prioritise sleep.';
      return `Your latest recovery score is ${score}/100. ${guidance} Sleep 7–9 hours, drink water through the day, and re-check tomorrow before adding load.`;
    }
    case 'habits':
      return `You've completed ${ctx.habitsDoneToday} of ${ctx.habits.length} habits today. The habit that slips most in your recent data is "${missedHabit(ctx)}". Shrink it to a two-minute version and attach it to something you already do — for example, walk for 10 minutes right after lunch. Small and repeatable beats big and occasional.`;
    case 'food':
      return `Your meal plan is "${nutritionPlan?.title ?? 'an Indian plan tailored to you'}": about ${formatNumber(nutritionPlan?.totals.kcal ?? targets.target_calories)} kcal, ${Math.round(nutritionPlan?.totals.protein_g ?? planProtein)} g protein and an estimated ${formatINR(nutritionPlan?.totals.cost_per_day_inr ?? targets.daily_budget_inr)} per day. Use the alternatives on each meal card when you want variety; keep the portion roughly similar so calories stay on track.`;
    case 'water':
      return `A simple target is about ${targets.water_liters} litres of water a day, a little more on workout days. Keep a bottle where you can see it and drink a glass before each meal. Urine that is pale yellow is a practical sign you're hydrated.`;
    default:
      return `I can help with workouts, Indian meals, protein, weight, sleep and habits. For your profile, today's most useful step is ${todayDay?.title ?? 'an easy recovery walk'} (${todayDay?.estimated_minutes ?? 20} min). Try asking "What should I eat for protein?" or "Show my workout for today".`;
  }
}

function answerInTelugu(intent: Intent, ctx: CoachContext): string {
  const { targets, todayDay, analytics, firstName, nutritionPlan } = ctx;
  const planProtein = nutritionPlan?.totals.protein_g ?? targets.protein_g;
  const trend = trendText(ctx, 'te');
  switch (intent) {
    case 'greeting':
      return `నమస్తే ${firstName}! నేను ఫిట్‌మిత్ర డెమో కోచ్. ఈరోజు మీ ఫోకస్: ${todayDay?.title ?? 'రికవరీ'} (${todayDay?.estimated_minutes ?? 20} నిమిషాలు). మీ రోజువారీ లక్ష్యం సుమారు ${formatNumber(targets.target_calories)} కేలరీలు, ${targets.protein_g} గ్రా ప్రోటీన్. వర్కౌట్, ప్రోటీన్, బరువు, నిద్ర లేదా అలవాట్ల గురించి అడగండి.`;
    case 'protein':
      return `మీ లక్ష్యానికి రోజుకు సుమారు ${targets.protein_g} గ్రా ప్రోటీన్ కావాలి. దీన్ని భోజనాల్లో పంచండి: ఉదయం పెరుగు, గుడ్లు లేదా పనీర్; మధ్యాహ్నం పప్పు, చికెన్ లేదా చేపలు; రాత్రి పనీర్, పప్పు లేదా గుడ్లు. మీ ప్రస్తుత భోజన ప్లాన్‌లో సుమారు ${Math.round(planProtein)} గ్రా ప్రోటీన్ ఉంది. ప్రతి ప్లేట్‌లో ఒక ప్రోటీన్ వంతు ఉంచడం సులభమైన నియమం.`;
    case 'weight':
      return `ఆరోగ్యకరమైన బరువు తగ్గే వేగం వారానికి 0.3–0.6 కిలో. మీ అంచనా లక్ష్యం రోజుకు సుమారు ${formatNumber(targets.target_calories)} కేలరీలు, ${targets.protein_g} గ్రా ప్రోటీన్. చాలా తక్కువ తినకండి; ప్రోటీన్, కూరగాయలు, రోజువారీ నడకను కొనసాగించండి. మీ బరువు ట్రెండ్: ${trend}. ఒక్క రీడింగ్‌తో ప్లాన్ మార్చకండి — వారానికి 2–3 సార్లు కొలిచి ట్రెండ్ చూడండి.`;
    case 'muscle':
      return `కండరాలు పెంచాలంటే స్వల్ప కేలరీల అదనం (మీకు సుమారు ${formatNumber(targets.target_calories)} కేలరీలు), రోజుకు ${targets.protein_g} గ్రా ప్రోటీన్, ప్రతి వారం కొంచెం ఎక్కువ రెప్స్ లేదా బరువు అవసరం. ఈరోజు ${todayDay?.title ?? 'మీ వర్కౌట్'} (${todayDay?.estimated_minutes ?? 30} నిమిషాలు) చేయండి. మొదటి వ్యాయామంలో 1–2 రెప్స్ ఎక్కువ చేయడానికి ప్రయత్నించండి; సెట్లు నియంత్రణలో ఉన్నప్పుడే. నిద్ర 7–9 గంటలు తీసుకోండి.`;
    case 'workout':
      return `ఈరోజు ${todayDay?.weekday ?? 'మీ రికవరీ రోజు'}: ${todayDay?.title ?? 'యాక్టివ్ రికవరీ'} — ${todayDay?.focus ?? 'తేలికపాటి కదలిక'}. సుమారు ${todayDay?.estimated_minutes ?? 20} నిమిషాలు, ${todayDay?.exercises.length ?? 0} వ్యాయామాలు. సమయం తక్కువైతే మొదటి మూడు వ్యాయామాలు చేసి కూల్‌డౌన్ చేయండి. తీవ్రమైన నొప్పి వస్తే ఆపండి; ప్రతి వ్యాయామానికి బిగినర్ ప్రత్యామ్నాయం ఉంది.`;
    case 'recovery': {
      const score = ctx.recovery?.score ?? analytics.recovery.latestScore;
      if (score === null || score === undefined) {
        return 'మీ రికవరీ చెక్-ఇన్ ఇంకా లేదు. రికవరీ పేజీలో నిన్నటి నిద్ర, నొప్పి, శక్తి, ఒత్తిడిని నమోదు చేయండి. స్కోరు 80+ అంటే ప్లాన్ ప్రకారం చేయవచ్చు; 60–79 అంటే నియంత్రితంగా చేయండి; 45 కంటే తక్కువైతే నడక లేదా స్ట్రెచింగ్ మాత్రమే చేయండి.';
      }
      const guidance = score >= 80 ? 'మీరు ప్లాన్ ప్రకారం వర్కౌట్ చేయవచ్చు.' : score >= 60 ? 'ప్లాన్ ప్రకారం చేయండి కానీ శ్రమను నియంత్రణలో ఉంచండి.' : score >= 45 ? 'తేలికైన ఎంపిక — తక్కువ సమయం లేదా మొబిలిటీ చేయండి.' : 'ఈరోజు నడక లేదా మొబిలిటీకి పరిమితం చేసి నిద్రకు ప్రాధాన్యం ఇవ్వండి.';
      return `మీ తాజా రికవరీ స్కోరు ${score}/100. ${guidance} నిద్ర 7–9 గంటలు తీసుకోండి, రోజంతా నీరు తాగండి, రేపు మళ్లీ చెక్-ఇన్ చేయండి.`;
    }
    case 'habits':
      return `ఈరోజు ${ctx.habitsDoneToday}/${ctx.habits.length} అలవాట్లు పూర్తయ్యాయి. మీ ఇటీవలి డేటాలో ఎక్కువగా మిస్ అయ్యేది: "${missedHabit(ctx)}". దాన్ని రెండు నిమిషాల సంస్కరణగా చిన్నగా చేయండి, ఇప్పటికే రోజూ చేసే పనికి జోడించండి — ఉదాహరణకు భోజనం తర్వాత 10 నిమిషాల నడక. చిన్నగా, రోజూ చేయడం పెద్దగా, అప్పుడప్పుడు చేయడం కంటే ముఖ్యం.`;
    case 'food':
      return `మీ భోజన ప్లాన్ "${nutritionPlan?.title ?? 'మీకు సరిపోయే భారతీయ ప్లాన్'}": సుమారు ${formatNumber(nutritionPlan?.totals.kcal ?? targets.target_calories)} కేలరీలు, ${Math.round(nutritionPlan?.totals.protein_g ?? planProtein)} గ్రా ప్రోటీన్, రోజుకు అంచనా ఖర్చు ${formatINR(nutritionPlan?.totals.cost_per_day_inr ?? targets.daily_budget_inr)}. వైవిధ్యం కోసం ప్రతి భోజనంలోని ప్రత్యామ్నాయాలను వాడండి; కేలరీలు మారకుండా పరిమాణాన్ని దాదాపు అలాగే ఉంచండి.`;
    case 'water':
      return `రోజుకు సుమారు ${targets.water_liters} లీటర్ల నీరు తాగండి; వర్కౌట్ రోజుల్లో కొంచెం ఎక్కువ. బాటిల్ కంటికి కనిపించే చోట ఉంచండి, ప్రతి భోజనానికి ముందు ఒక గ్లాసు తాగండి. మూత్రం లేత పసుపు రంగులో ఉంటే తగినంత నీరు తాగుతున్నారని అర్థం.`;
    default:
      return `నేను వర్కౌట్లు, భారతీయ భోజనాలు, ప్రోటీన్, బరువు, నిద్ర, అలవాట్ల గురించి సహాయం చేయగలను. మీ ప్రొఫైల్ ప్రకారం ఈరోజు ఉత్తమ అడుగు: ${todayDay?.title ?? 'తేలికపాటి నడక'} (${todayDay?.estimated_minutes ?? 20} నిమిషాలు). "ప్రోటీన్ కోసం ఏం తినాలి?" లేదా "ఈరోజు వర్కవుట్ ఏమిటి?" అని అడగండి.`;
  }
}

function answerInHindi(intent: Intent, ctx: CoachContext): string {
  const { targets, todayDay, analytics, firstName, nutritionPlan } = ctx;
  const planProtein = nutritionPlan?.totals.protein_g ?? targets.protein_g;
  const trend = trendText(ctx, 'hi');
  switch (intent) {
    case 'greeting':
      return `नमस्ते ${firstName}! मैं फिटमित्र डेमो कोच हूँ। आज आपका फोकस: ${todayDay?.title ?? 'रिकवरी'} (${todayDay?.estimated_minutes ?? 20} मिनट)। आपका रोज़ का लक्ष्य लगभग ${formatNumber(targets.target_calories)} कैलोरी और ${targets.protein_g} ग्राम प्रोटीन है। वर्कआउट, प्रोटीन, वज़न, नींद या आदतों के बारे में पूछें।`;
    case 'protein':
      return `आपके लक्ष्य के लिए रोज़ लगभग ${targets.protein_g} ग्राम प्रोटीन चाहिए। इसे भोजन में बाँटें: नाश्ते में दही, अंडे या पनीर; दोपहर में दाल, चिकन या मछली; रात में पनीर, दाल या अंडे। आपके मौजूदा मील प्लान में लगभग ${Math.round(planProtein)} ग्राम प्रोटीन है। आसान नियम: हर प्लेट में प्रोटीन का एक हिस्सा रखें।`;
    case 'weight':
      return `सेहतमंद वज़न घटने की रफ़्तार हफ़्ते में 0.3–0.6 किलो है। आपका अनुमानित लक्ष्य रोज़ लगभग ${formatNumber(targets.target_calories)} कैलोरी और ${targets.protein_g} ग्राम प्रोटीन है। बहुत कम न खाएँ; प्रोटीन, सब्ज़ियाँ और रोज़ की वॉक बनाए रखें। आपका वज़न ट्रेंड: ${trend}। एक रीडिंग से प्लान न बदलें — हफ़्ते में 2–3 बार तौलें और ट्रेंड देखें।`;
    case 'muscle':
      return `मसल बनाने के लिए थोड़ी अतिरिक्त कैलोरी (आपके लिए लगभग ${formatNumber(targets.target_calories)} कैलोरी), रोज़ ${targets.protein_g} ग्राम प्रोटीन और हर हफ़्ते थोड़ा ज़्यादा रेप या वज़न चाहिए। आज का सेशन: ${todayDay?.title ?? 'आपका वर्कआउट'} (${todayDay?.estimated_minutes ?? 30} मिनट)। पहले व्यायाम में 1–2 रेप ज़्यादा करने की कोशिश करें, बस तब जब सारे सेट नियंत्रण में हों। 7–9 घंटे नींद लें।`;
    case 'workout':
      return `आज ${todayDay?.weekday ?? 'आपका रिकवरी दिन'} है: ${todayDay?.title ?? 'एक्टिव रिकवरी'} — ${todayDay?.focus ?? 'हल्की गतिविधि'}। इसमें लगभग ${todayDay?.estimated_minutes ?? 20} मिनट और ${todayDay?.exercises.length ?? 0} मूवमेंट हैं। समय कम हो तो पहले तीन व्यायाम और कूल-डाउन करें। तेज़ दर्द हो तो रुकें; हर व्यायाम का बिगिनर विकल्प मौजूद है।`;
    case 'recovery': {
      const score = ctx.recovery?.score ?? analytics.recovery.latestScore;
      if (score === null || score === undefined) {
        return 'आपका रिकवरी चेक-इन अभी दर्ज नहीं है। रिकवरी पेज पर कल की नींद, दर्द, ऊर्जा और तनाव भरें। स्कोर 80+ हो तो प्लान के अनुसार करें; 60–79 हो तो नियंत्रित रहें; 45 से कम हो तो वॉक या मोबिलिटी ही करें।';
      }
      const guidance = score >= 80 ? 'आप प्लान के अनुसार वर्कआउट कर सकते हैं।' : score >= 60 ? 'प्लान के अनुसार करें, पर मेहनत नियंत्रित रखें।' : score >= 45 ? 'हल्का विकल्प चुनें — छोटा सेशन या मोबिलिटी।' : 'आज वॉक या मोबिलिटी तक सीमित रहें और नींद को प्राथमिकता दें।';
      return `आपका ताज़ा रिकवरी स्कोर ${score}/100 है। ${guidance} 7–9 घंटे की नींद लें, दिन भर पानी पिएँ और कल फिर चेक-इन करें।`;
    }
    case 'habits':
      return `आज आपके ${ctx.habits.length} में से ${ctx.habitsDoneToday} आदतें पूरी हुई हैं। हाल के डेटा में सबसे ज़्यादा छूटने वाली आदत: "${missedHabit(ctx)}"। उसे दो मिनट का छोटा संस्करण बनाएँ और रोज़ के किसी काम से जोड़ें — जैसे दोपहर के खाने के बाद 10 मिनट की वॉक। छोटा और रोज़ का काम बड़े और कभी-कभार से बेहतर है।`;
    case 'food':
      return `आपका मील प्लान "${nutritionPlan?.title ?? 'आपके लिए भारतीय प्लान'}" है: लगभग ${formatNumber(nutritionPlan?.totals.kcal ?? targets.target_calories)} कैलोरी, ${Math.round(nutritionPlan?.totals.protein_g ?? planProtein)} ग्राम प्रोटीन और रोज़ का अनुमानित ख़र्च ${formatINR(nutritionPlan?.totals.cost_per_day_inr ?? targets.daily_budget_inr)}। विविधता के लिए हर मील कार्ड के विकल्प इस्तेमाल करें; कैलोरी बनाए रखने के लिए मात्रा लगभग वही रखें।`;
    case 'water':
      return `रोज़ लगभग ${targets.water_liters} लीटर पानी पिएँ; वर्कआउट वाले दिन थोड़ा ज़्यादा। बोतल आँखों के सामने रखें और हर भोजन से पहले एक गिलास पानी पिएँ। हल्का पीला यूरिन इस बात का अच्छा संकेत है कि आप पर्याप्त पानी पी रहे हैं।`;
    default:
      return `मैं वर्कआउट, भारतीय भोजन, प्रोटीन, वज़न, नींद और आदतों में मदद कर सकता हूँ। आपकी प्रोफ़ाइल के हिसाब से आज का सबसे उपयोगी कदम: ${todayDay?.title ?? 'हल्की वॉक'} (${todayDay?.estimated_minutes ?? 20} मिनट)। पूछें: "प्रोटीन के लिए क्या खाऊँ?" या "आज का वर्कआउट क्या है?"`;
  }
}

export function answerQuestion(question: string, preferredLanguage: Language, ctx: CoachContext): { content: string; language: Language; follow_ups: string[] } {
  const language = detectLanguage(question, preferredLanguage);
  const intent = detectIntent(question);
  let content: string;
  if (intent === 'safety') content = safetyAnswer(language);
  else if (language === 'te') content = answerInTelugu(intent, ctx);
  else if (language === 'hi') content = answerInHindi(intent, ctx);
  else content = answerInEnglish(intent, ctx);
  return { content, language, follow_ups: followUpsFor(language) };
}
