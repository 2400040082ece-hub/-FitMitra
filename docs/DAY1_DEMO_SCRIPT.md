# FitMitra Day 1 — demo script

**Setup:** `cd frontend && npm install && npm run dev` → open http://localhost:5173.

## 1. Landing page (30 seconds)

- Show the hero: “Fitness that speaks your language.”
- Point out the product preview (today's workout, protein ring, weight chart, Telugu voice bubble).
- Scroll through features, how it works, voice showcase, 10 modules and CTA.
- Press **Play demo voice** in the voice section. This uses the browser's speech engine and is labelled “Browser speech”.

## 2. Demo account (30 seconds)

- Click **Try demo** (header or hero).
- The dashboard opens with 21 days of realistic data:
  - 5-day gym plan, today's session ready to log
  - Indian meal plan with breakfast already logged
  - 5 daily habits, 2 done
  - weight trending down about 0.5 kg/week from 12 weigh-ins
  - recovery check-ins for the last 6 days

## 3. Log activity (45 seconds)

- In **Today's workout**, click **Log workout** → badge changes to **Completed today**.
- In **Today's meals**, click **Log** on lunch → calories and protein update.
- Optionally click **Log weight** and save a new weigh-in.

## 4. Ask in Telugu (60 seconds)

- Open **Ask FitMitra**.
- Choose **తెలుగు** in the language control.
- Type or use the mic: `నాకు ప్రొటీన్ ఎక్కువగా కావాలి. ఏం తినాలి?`
- Send. The answer is in Telugu with the user's protein target and meal plan.
- Press **Speak** to hear it through browser speech.
- Say clearly: “This is the labelled rule-based demo coach. Day 2 replaces it with Sarvam 105B, Saaras v4 and Bulbul v4 Flash through the FastAPI backend.”

## 5. Workout planner (45 seconds)

- Open **Workout planner**.
- Show the week strip, today's session, warm-up, exercise cards and cool-down.
- Expand an exercise to show instructions, beginner alternative, home option and gym option.
- Click **Regenerate plan** → choose **Home** → **Generate new plan**.
- Badge changes to **Home plan** and the exercises change.

## 6. Nutrition planner and estimator (60 seconds)

- Open **Nutrition planner**.
- Show plan totals vs targets, cost vs budget, meal cards, portions and alternatives.
- Log a meal.
- Switch to **Food estimator** → search `paneer` → add **Paneer bhurji**.
- Adjust grams or choose a household unit. Show protein, calories and cost updating.
- Log the plate to the diary.

## 7. Habits, progress and recovery (90 seconds)

- **Habit tracker:** tick a habit; add a custom habit “Evening stretch”; show the weekly grid.
- **Progress:** show weight trend, nutrition chart, workout minutes, recovery chart, habit heatmap, weekly summary. Click **Refresh recommendations** and read one suggestion with its evidence.
- **Recovery coach:** click **Save check-in**; show the score, status, advice and history.

## 8. New user flow (60 seconds, optional)

- Log out (bottom of sidebar) → **Create an account**.
- Fill name, email and password → **Create my account**.
- Complete the 5 onboarding steps → **Generate my plan**.
- Land on a fresh dashboard with a new 7-day workout plan and Indian meal plan.

## 9. Profile and persistence (30 seconds)

- Open **Profile & settings**.
- Change a value and click **Save & regenerate plans**.
- Refresh the browser: account, plans and logs are still there (localStorage).
- Use **Reset demo data** on the demo account to restore the seeded state.

## What to say about Day 1 scope

- “The frontend is complete and working: all 10 required pages, navigation, responsive layouts, realistic demo data and every button functional.”
- “No backend, database, JWT or Sarvam calls exist yet — that is Day 2, by instruction.”
- “The demo coach and browser voice are clearly labelled. Nothing pretends to be live AI.”
