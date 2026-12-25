# FitMitra — Day 1 Frontend

**Fitness that speaks your language.**

FitMitra is a multilingual fitness and nutrition companion built for the Sarvam AI Hackathon. This repository is the **Day 1 deliverable: a complete, working React frontend** with all required pages, navigation, responsive layouts, realistic demo data and functional client-side interactions.

> **Scope of Day 1:** frontend only. The FastAPI backend, PostgreSQL database, JWT authentication and Sarvam AI integration have **not** been started yet. No API calls are made anywhere in this project.

---

## 1. Run the website

Requirements: **Node.js 20+** and npm 10+.

```bash
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173**.

### Production build (optional)

```bash
cd frontend
npm run build
npm run preview
```

Open **http://localhost:4173**. A prebuilt `frontend/dist/` is included for convenience; `npm run build` recreates it from source.

### Demo account

On the landing page, click **Try demo**. Or sign in with:

| Field | Value |
|---|---|
| Email | `demo@fitmitra.app` |
| Password | `FitMitraDemo#2026` |

The demo account is rebuilt with **21 days of realistic data relative to today** every time you click **Try demo**. All data is stored only in this browser's `localStorage`.

---

## 2. What is included

### Required pages and routes

| Page | Route | Notes |
|---|---|---|
| Landing page | `/` | Hero, product preview, features, how it works, voice demo, module list, CTA |
| Registration | `/register` | Validation, password-strength meter, demo shortcut |
| Login | `/login` | Demo credentials, demo shortcut |
| Personalized onboarding | `/onboarding` | 5 steps: body, goal, schedule, kitchen, review; generates both plans |
| Dashboard | `/app` | Today's workout, meals, habits, weekly activity, weight, recovery, recommendation, quick Ask |
| Ask FitMitra | `/app/ask` | Chat, Telugu/Hindi/English, suggested prompts, browser voice input and speech |
| Workout planner | `/app/workouts` | 7-day strip, exercise details, alternatives, log workout, regenerate for home/gym |
| Nutrition planner | `/app/nutrition` | Indian meal plan, portion sizes, macros, alternatives, food estimator, log meals |
| Habit tracker | `/app/habits` | Today's habits, weekly grid, streaks, add/delete custom habits |
| Progress analytics | `/app/progress` | Weight, nutrition, workout, recovery, habit charts; weekly summary; adaptive recommendations |
| Smart Recovery Coach | `/app/recovery` | 30-second check-in, score, guidance, history and trend |
| Profile & settings | `/app/profile` | Edit profile, preferences, save, save & regenerate, reset demo, logout |
| Not found | `*` | Friendly 404 with navigation |

### Working functionality

- **Landing → demo login** works and loads the seeded account.
- **Register → onboarding → plan generation → dashboard** works end to end.
- **Onboarding** validates inputs and generates a workout plan and Indian meal plan.
- **Workout planner** shows a 7-day plan, sets/reps/rest, instructions, beginner alternatives, home and gym options. Regenerating switches between home and gym and creates a fresh exercise mix. Logging a workout updates analytics.
- **Nutrition planner** uses a structured Indian food dataset and deterministic calculations. Logging meals updates today's intake and progress. The food estimator lets you search, add foods, change grams or use household units, see calories/protein/cost, and log the plate to a meal.
- **Ask FitMitra** answers in English, Telugu and Hindi using a **clearly-labelled rule-based demo coach** with your profile, targets, today's session, weight trend, habits and recovery as context. It detects Telugu/Hindi script automatically.
- **Browser voice** uses the Web Speech API for dictation and speech synthesis. It is labelled **“Browser voice”** / **“Demo coach”** everywhere.
- **Habit tracker** lets you tick habits for today or any of the last 7 days, add custom habits and delete them.
- **Progress** computes workout consistency, weight trend from multiple weigh-ins, calorie/protein adherence, habit completion, recovery trend, weekly summary and adaptive recommendations.
- **Recovery Coach** scores sleep, soreness, energy and stress; saves/updates today's check-in; updates guidance and history.
- **Profile** edits every onboarding field, language, voice preference and can save and regenerate both plans.
- **Local persistence** keeps accounts, plans, logs and chat in `localStorage`.
- **Responsive** layouts at desktop, tablet and 390px mobile; mobile bottom navigation and slide-over menu.
- **Accessibility**: semantic landmarks, labels, focus rings, `aria-pressed`/`aria-expanded`, dialog semantics, skip link and reduced-motion support.

### Demo vs real — read this before judging

| Area | Day 1 status |
|---|---|
| UI, navigation, forms, state, charts | Real, working frontend |
| Accounts and login | **Local prototype only** — stored in `localStorage` with a non-cryptographic local hash. Not production auth. |
| Workout / nutrition generation | Real deterministic **rules engines** running in the browser. Not an LLM. |
| Nutrition numbers | Structured dataset derived from IFCT 2017 and USDA FoodData Central; composite dishes are documented estimates. |
| Ask FitMitra | **Rule-based demo coach**, not Sarvam 105B. It is labelled “Demo coach” in the UI. |
| Voice | Browser `SpeechRecognition` + `speechSynthesis`, labelled “Browser voice”. Not Saaras v4 / Bulbul v4 Flash. |
| Backend / database | **Not started** (by instruction for Day 1). No FastAPI, PostgreSQL, JWT or API calls exist in this package. |

---

## 3. Suggested demo walkthrough (5 minutes)

1. Open `/` and click **Try demo**.
2. On the dashboard, click **Log workout**; watch “Completed today” appear.
3. In **Today's meals**, click **Log** for lunch; watch calories and protein update.
4. Open **Ask FitMitra**, choose **తెలుగు**, and ask:
   `నాకు ప్రొటీన్ ఎక్కువగా కావాలి. ఏం తినాలి?`
   You get a Telugu answer with your protein target and meal plan. Press **Speak** to hear it through the browser's speech engine.
5. Open **Workout planner** → **Regenerate plan** → choose **Home** → **Generate new plan**.
6. Open **Nutrition planner** → **Food estimator** → search `paneer` → add **Paneer bhurji** → adjust grams/unit → **Log to diary**.
7. Open **Habit tracker** → tick a habit → **Add a habit**.
8. Open **Progress** → **Refresh recommendations**; see charts, weekly summary and evidence-based suggestions.
9. Open **Recovery coach** → **Save check-in**; see the score, guidance and trend.
10. Open **Profile & settings** → change a value → **Save & regenerate plans**.
11. Log out and create a new account to see the full **Register → Onboarding → Dashboard** flow.

A shorter version is in [`docs/DAY1_DEMO_SCRIPT.md`](docs/DAY1_DEMO_SCRIPT.md).

---

## 4. Project structure

```text
FitMitra-Day1/
├── README.md
├── .gitignore
├── docs/
│   ├── DAY1_DEMO_SCRIPT.md
│   ├── e2e-report.json
│   └── screenshots/                 # 19 desktop + mobile screenshots
├── scripts/
│   └── e2e-frontend.cjs             # optional browser verification script
└── frontend/
    ├── README.md
    ├── index.html
    ├── package.json
    ├── package-lock.json
    ├── vite.config.ts
    ├── tsconfig.json / tsconfig.app.json / tsconfig.node.json
    ├── tailwind.config.js
    ├── postcss.config.js
    ├── public/
    │   └── favicon.svg
    ├── dist/                        # prebuilt production preview
    └── src/
        ├── main.tsx
        ├── App.tsx                  # routes
        ├── index.css                # Tailwind layers + design tokens
        ├── types.ts                 # domain types
        ├── vite-env.d.ts
        ├── data/
        │   ├── exercises.json       # 43 exercises with instructions + alternatives
        │   ├── nutrition.json       # 35 Indian foods + 12 meal templates
        │   └── seed.ts              # demo profile, built-in habits, 21-day history
        ├── lib/
        │   ├── dates.ts
        │   ├── utils.ts
        │   ├── engines.ts           # targets, workout + nutrition rules engines
        │   ├── analytics.ts         # progress metrics + adaptive recommendations
        │   ├── recovery.ts          # recovery scoring
        │   ├── demoCoach.ts         # English / Telugu / Hindi demo coach
        │   ├── voice.ts             # browser speech wrappers
        │   └── i18n.ts              # English / Telugu / Hindi UI strings
        ├── context/
        │   ├── AppContext.tsx       # auth, profile, plans, logs, chat, localStorage
        │   └── ToastContext.tsx
        ├── components/
        │   ├── AppShell.tsx         # sidebar, top bar, mobile drawer + bottom nav
        │   ├── AuthLayout.tsx
        │   ├── RouteGuards.tsx
        │   ├── Logo.tsx
        │   ├── UI.tsx               # Button, Card, Input, Modal, ProgressRing, etc.
        │   └── Charts.tsx           # Recharts: weight, nutrition, workout, recovery, heatmap
        └── pages/
            ├── Landing.tsx
            ├── Login.tsx
            ├── Register.tsx
            ├── Onboarding.tsx
            ├── Dashboard.tsx
            ├── AskFitMitra.tsx
            ├── WorkoutPlanner.tsx
            ├── NutritionPlanner.tsx
            ├── HabitTracker.tsx
            ├── Progress.tsx
            ├── Recovery.tsx
            ├── Profile.tsx
            └── NotFound.tsx
```

---

## 5. Design system

- **Identity:** dark navy (`#07111F` family) with emerald/green (`#10B981`, `#34D399`), mint highlights and amber accents.
- **Typography:** Plus Jakarta Sans (display) + Inter (body), bundled locally through `@fontsource-variable` so no runtime font network request is needed.
- **Components:** rounded 2xl/3xl cards, subtle glass borders, soft glows, accessible focus rings, consistent badges and segmented controls.
- **Charts:** Recharts area, composed bar/line, bar and line charts, plus a custom habit heatmap.
- **Motion:** fade-up, float, waveform and pulse-ring animations, with `prefers-reduced-motion` support.
- **Mobile:** slide-over navigation, bottom tab bar, stacked cards, horizontally scrollable week strip, responsive charts and forms.

---

## 6. Verification

The following checks were run in this environment:

| Check | Result |
|---|---|
| `npx tsc -b` | Pass, no type errors |
| `npm run build` | Pass, Vite production build |
| Browser E2E (Puppeteer + Chromium) | **36 / 36 checks passed** |
| Console / page errors during E2E | **0** |
| Desktop overflow check (1440px) | Pass |
| Mobile overflow check (390px) | Pass on landing, dashboard, Ask and Nutrition |

The E2E script covers: landing render, demo login, logging a workout and a meal, a Telugu question and Telugu answer, switching back to English, workout regeneration to home, nutrition estimator, adding a habit, progress refresh, recovery check-in, profile render, registration → onboarding → generated dashboard, and mobile landing/demo/dashboard/Ask/Nutrition.

Full report: [`docs/e2e-report.json`](docs/e2e-report.json).

To rerun it (optional; requires a Chromium binary and `puppeteer-core` available):

```bash
cd frontend && npm run preview -- --port 4173
# in another terminal, from the repository root:
BASE_URL=http://127.0.0.1:4173 node scripts/e2e-frontend.cjs
```

---

## 7. Known Day 1 limitations

- **No backend, database, JWT or Sarvam AI integration** — intentionally deferred to Day 2.
- **Auth is a local prototype.** Do not use real passwords; accounts and data live in this browser only.
- **The demo coach is rule-based.** It handles greetings, protein, weight, muscle building, today's workout, recovery, habits, food and water, and safety escalation. It is not an open-ended LLM and will not answer every possible question.
- **Voice is browser-dependent.** Telugu/Hindi speech quality depends on voices installed on the device. Headless test browsers cannot produce audio, so audio output was not listened to here; the buttons and graceful fallback were tested.
- **Demo login resets the demo account** to a fresh 21-day history each time it is clicked, so judges always see current dates.
- **Nutrition values are estimates.** Composite dishes are derived from IFCT/USDA ingredient values with documented yields. Costs are indicative Indian retail estimates for 2026.
- **Not medical advice.** The app shows safety flags for BMI, target weight, medical notes and recovery; it does not diagnose or treat conditions.
- **Bundle size:** the single JS chunk is about 975 kB (268 kB gzipped) because Recharts is bundled. Code-splitting is a Day 2 optimisation.
- **Browser storage** can be cleared by the user, which removes local accounts, logs and plans.

---

## 8. Day 2 (not started)

Waiting for the next instruction before starting:

1. FastAPI backend, PostgreSQL, SQLAlchemy models and JWT auth.
2. Moving onboarding, plans, logs, habits, analytics and chat to real APIs.
3. Sarvam 105B chat completions, Saaras v4 speech-to-text, Bulbul v4 Flash text-to-speech with server-side credentials.
4. Replacing the demo coach and browser voice with clearly-labelled live/demo modes.
5. Backend tests, deployment and the final judge demo flow.

---

Built with React 18, Vite 5, TypeScript 5, Tailwind CSS 3 and Recharts 2.  
**Day 1 · v0.1.0 · 25 Dec 2026**
