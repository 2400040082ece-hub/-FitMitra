/* Day 1 browser verification: landing, demo login, core interactions, onboarding, mobile. */
const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');

const BASE = process.env.BASE_URL || 'http://127.0.0.1:4173';
const OUT = process.env.SHOT_DIR || '/scratch/work/fitmitra/docs/screenshots';
fs.mkdirSync(OUT, { recursive: true });

const errors = [];
const results = [];

function log(step, ok, detail = '') {
  results.push({ step, ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${step}${detail ? ` — ${detail}` : ''}`);
  if (!ok) throw new Error(`Step failed: ${step} ${detail}`);
}

async function waitForServer() {
  for (let i = 0; i < 40; i += 1) {
    try {
      const response = await fetch(BASE);
      if (response.ok) return;
    } catch (_) {
      // server still starting
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error('Preview server did not start');
}

async function clickByText(page, text, { exact = false, selector = 'button, a' } = {}) {
  const handles = await page.$$(selector);
  for (const handle of handles) {
    const info = await handle.evaluate((el) => ({
      text: (el.textContent || '').replace(/\s+/g, ' ').trim(),
      disabled: Boolean(el.disabled),
      visible: Boolean(el.offsetParent || el.getClientRects().length),
    }));
    const matches = exact ? info.text === text : info.text.includes(text);
    if (matches && !info.disabled && info.visible) {
      await handle.click();
      return true;
    }
  }
  return false;
}

async function fillByLabel(page, labelText, value) {
  const id = await page.evaluate((label) => {
    const labels = Array.from(document.querySelectorAll('label'));
    const match = labels.find((el) => (el.textContent || '').trim().toLowerCase().includes(label.toLowerCase()));
    return match ? match.getAttribute('for') : null;
  }, labelText);
  if (!id) throw new Error(`Label not found: ${labelText}`);
  const selector = `[id="${id}"]`;
  await page.click(selector, { clickCount: 3 });
  await page.keyboard.press('Backspace');
  await page.keyboard.type(value);
}

async function shot(page, name, fullPage = true) {
  await page.screenshot({ path: path.join(OUT, name), fullPage });
}

async function waitPath(page, expected) {
  const deadline = Date.now() + 10000;
  while (Date.now() < deadline) {
    try {
      if (new URL(page.url()).pathname === expected) return;
    } catch (_) {
      // URL can be briefly unavailable while navigating
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error(`Path did not become ${expected}; current URL is ${page.url()}`);
}

async function waitText(page, text, timeout = 10000) {
  await page.waitForFunction((t) => document.body.innerText.toLowerCase().includes(t.toLowerCase()), { timeout, polling: 100 }, text);
}

(async () => {
  await waitForServer();
  const browser = await puppeteer.launch({
    executablePath: process.env.PUPPETEER_EXECUTABLE_PATH || '/usr/local/bin/chromium',
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage', '--font-render-hinting=none'],
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 1000, deviceScaleFactor: 1 });
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`console: ${message.text()}`);
  });
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));

  // 1. Landing
  await page.goto(BASE, { waitUntil: 'networkidle0' });
  await waitText(page, 'Fitness that speaks');
  log('Landing page renders', true);
  await shot(page, '01-landing-desktop.png');
  const landingOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  log('Landing has no horizontal overflow (1440px)', !landingOverflow);

  // 2. Demo login from landing
  const demoClicked = await clickByText(page, 'Try demo');
  log('Landing “Try demo” button found', demoClicked);
  await new Promise((resolve) => setTimeout(resolve, 1200));
  console.log('URL after demo click:', page.url());
  await waitPath(page, '/app');
  await waitText(page, 'Calories today');
  log('Demo account opens dashboard', true);
  await shot(page, '02-dashboard-desktop.png');

  // 3. Dashboard interactions
  const loggedWorkout = await clickByText(page, 'Log workout');
  log('Dashboard log-workout button clicked', loggedWorkout);
  await waitText(page, 'Completed today');
  log('Dashboard shows workout as completed', true);

  const logButtons = await page.$$('button');
  let loggedLunch = false;
  for (const button of logButtons) {
    const text = await button.evaluate((el) => (el.textContent || '').trim());
    const disabled = await button.evaluate((el) => Boolean(el.disabled));
    if (text === 'Log' && !disabled) {
      await button.click();
      loggedLunch = true;
      break;
    }
  }
  log('Dashboard quick-log a remaining meal', loggedLunch);
  await new Promise((resolve) => setTimeout(resolve, 600));
  await shot(page, '03-dashboard-after-log.png');

  // 4. Ask FitMitra in Telugu
  await clickByText(page, 'Ask FitMitra');
  await waitPath(page, '/app/ask');
  await waitText(page, 'Ask FitMitra');
  const teluguSelected = await clickByText(page, 'తెలుగు', { exact: true, selector: 'button' });
  log('Ask page Telugu language button', teluguSelected);
  await page.click('#ask-input');
  await page.keyboard.type('నాకు ప్రొటీన్ ఎక్కువగా కావాలి. ఏం తినాలి?');
  await page.click('form button[type="submit"]');
  await page.waitForFunction(() => document.querySelectorAll('[aria-label="Chat messages"] .whitespace-pre-wrap').length >= 3, { timeout: 12000, polling: 100 });
  const chatText = await page.$eval('[aria-label="Chat messages"]', (el) => el.innerText);
  log('Telugu question gets a Telugu answer', chatText.includes('ప్రోటీన్') || chatText.includes('గ్రా'), chatText.slice(-180).replace(/\n/g, ' '));
  await shot(page, '04-ask-telugu-desktop.png');
  const backToEnglish = await clickByText(page, 'English', { exact: true, selector: 'button' });
  log('Ask page switches back to English', backToEnglish);
  await new Promise((resolve) => setTimeout(resolve, 500));

  // 5. Workout planner + regenerate
  await page.goto(`${BASE}/app/workouts`, { waitUntil: 'networkidle0' });
  await waitText(page, 'Workout planner');
  log('Workout planner renders', true);
  await shot(page, '05-workout-desktop.png');
  const openRegen = await clickByText(page, 'Regenerate plan');
  log('Workout regenerate modal opens', openRegen);
  await waitText(page, 'Regenerate your workout week');
  const chooseHome = await clickByText(page, 'Home', { exact: true, selector: 'button' });
  log('Home option selected in regenerate modal', chooseHome);
  const generateNew = await clickByText(page, 'Generate new plan');
  log('Generate new plan clicked', generateNew);
  await waitText(page, 'Home plan', 12000);
  log('Regenerated plan switches to home', true);

  // 6. Nutrition planner + estimator
  await page.goto(`${BASE}/app/nutrition`, { waitUntil: 'networkidle0' });
  await waitText(page, 'Nutrition planner');
  log('Nutrition planner renders', true);
  await shot(page, '06-nutrition-desktop.png');
  const estimatorTab = await clickByText(page, 'Food estimator', { selector: 'button' });
  log('Food estimator tab opens', estimatorTab);
  await waitText(page, 'Food calorie & protein estimator');
  await page.type('input[aria-label="Search foods"]', 'paneer');
  await new Promise((resolve) => setTimeout(resolve, 400));
  const paneerAdded = await clickByText(page, 'Paneer bhurji', { selector: 'button' });
  log('Estimator adds Paneer bhurji to plate', paneerAdded);
  await waitText(page, 'Your plate');
  const plateText = await page.evaluate(() => document.body.innerText);
  log('Plate shows estimated protein', plateText.includes('Protein') && plateText.includes('g'));
  await shot(page, '07-estimator-desktop.png');

  // 7. Habits
  await page.goto(`${BASE}/app/habits`, { waitUntil: 'networkidle0' });
  await waitText(page, 'Habit tracker');
  log('Habit tracker renders', true);
  await shot(page, '08-habits-desktop.png');
  const addHabit = await clickByText(page, 'Add a habit');
  log('Add-habit modal opens', addHabit);
  await fillByLabel(page, 'Habit name', 'Evening stretch');
  await clickByText(page, 'Add habit', { exact: true });
  await waitText(page, 'Evening stretch');
  log('Custom habit added', true);

  // 8. Progress
  await page.goto(`${BASE}/app/progress`, { waitUntil: 'networkidle0' });
  await waitText(page, 'Progress analytics');
  log('Progress analytics renders', true);
  await shot(page, '09-progress-desktop.png');
  const refresh = await clickByText(page, 'Refresh recommendations');
  log('Refresh recommendations clicked', refresh);
  await new Promise((resolve) => setTimeout(resolve, 900));
  await shot(page, '10-progress-refreshed.png');

  // 9. Recovery
  await page.goto(`${BASE}/app/recovery`, { waitUntil: 'networkidle0' });
  await waitText(page, 'Smart Recovery Coach');
  log('Recovery coach renders', true);
  const saveCheckin = await clickByText(page, 'Save check-in');
  log('Save recovery check-in clicked', saveCheckin);
  await waitText(page, 'Today’s check-in saved');
  log('Recovery check-in saved', true);
  await shot(page, '11-recovery-desktop.png');

  // 10. Profile
  await page.goto(`${BASE}/app/profile`, { waitUntil: 'networkidle0' });
  await waitText(page, 'Profile & settings');
  log('Profile page renders', true);
  await shot(page, '12-profile-desktop.png');

  // 11. Register + onboarding in a fresh browser context
  const context = await browser.createBrowserContext();
  const fresh = await context.newPage();
  await fresh.setViewport({ width: 1440, height: 1000 });
  fresh.on('console', (message) => {
    if (message.type() === 'error') errors.push(`fresh console: ${message.text()}`);
  });
  fresh.on('pageerror', (error) => errors.push(`fresh pageerror: ${error.message}`));
  await fresh.goto(`${BASE}/register`, { waitUntil: 'networkidle0' });
  await waitText(fresh, 'Create your FitMitra account');
  await fillByLabel(fresh, 'Full name', 'Meera Iyer');
  await fillByLabel(fresh, 'Email address', 'meera@example.com');
  await fillByLabel(fresh, 'Password', 'FitMitra123');
  await fillByLabel(fresh, 'Confirm password', 'FitMitra123');
  await clickByText(fresh, 'Create my account');
  await waitPath(fresh, '/onboarding');
  await waitText(fresh, 'Let’s build your week');
  log('Registration creates a new account and opens onboarding', true);
  await shot(fresh, '13-onboarding-desktop.png');
  for (let step = 0; step < 4; step += 1) {
    const advanced = await clickByText(fresh, 'Continue', { exact: true });
    if (!advanced) throw new Error(`Continue not found on onboarding step ${step + 1}`);
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  await waitText(fresh, 'Review & build');
  await shot(fresh, '14-onboarding-review.png');
  const generate = await clickByText(fresh, 'Generate my plan');
  log('Onboarding “Generate my plan” clicked', generate);
  await waitPath(fresh, '/app');
  await waitText(fresh, 'Calories today', 12000);
  log('New user lands on a personalised dashboard', true);
  await shot(fresh, '15-new-user-dashboard.png');
  await context.close();

  // 12. Mobile landing + demo + dashboard + ask
  const mobileContext = await browser.createBrowserContext();
  const mobile = await mobileContext.newPage();
  await mobile.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  mobile.on('console', (message) => {
    if (message.type() === 'error') errors.push(`mobile console: ${message.text()}`);
  });
  mobile.on('pageerror', (error) => errors.push(`mobile pageerror: ${error.message}`));
  await mobile.goto(BASE, { waitUntil: 'networkidle0' });
  await waitText(mobile, 'Fitness that speaks');
  await shot(mobile, '16-landing-mobile.png');
  const mobileOverflow = await mobile.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  log('Landing has no horizontal overflow (390px)', !mobileOverflow);
  const mobileDemo = await clickByText(mobile, 'Try demo');
  log('Mobile demo button works', mobileDemo);
  await waitPath(mobile, '/app');
  await waitText(mobile, 'Calories today');
  await shot(mobile, '17-dashboard-mobile.png');
  const mobileDashboardOverflow = await mobile.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  log('Dashboard has no horizontal overflow (390px)', !mobileDashboardOverflow);
  await mobile.goto(`${BASE}/app/ask`, { waitUntil: 'networkidle0' });
  await waitText(mobile, 'Ask FitMitra');
  await shot(mobile, '18-ask-mobile.png');
  const mobileAskOverflow = await mobile.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  log('Ask page has no horizontal overflow (390px)', !mobileAskOverflow);
  await mobile.goto(`${BASE}/app/nutrition`, { waitUntil: 'networkidle0' });
  await waitText(mobile, 'Nutrition planner');
  await shot(mobile, '19-nutrition-mobile.png');
  const mobileNutritionOverflow = await mobile.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  log('Nutrition page has no horizontal overflow (390px)', !mobileNutritionOverflow);
  await mobileContext.close();

  await browser.close();

  const dedupedErrors = [...new Set(errors)];
  if (dedupedErrors.length) {
    console.log('\nBROWSER ERRORS:');
    dedupedErrors.forEach((error) => console.log(' -', error));
  } else {
    console.log('\nNo browser console or page errors.');
  }
  const report = { base: BASE, results, errors: dedupedErrors, finishedAt: new Date().toISOString() };
  fs.writeFileSync(path.join(OUT, '..', 'e2e-report.json'), JSON.stringify(report, null, 2));
  if (dedupedErrors.length) process.exitCode = 2;
})().catch((error) => {
  console.error('E2E FAILED:', error.message);
  const report = { base: BASE, results, errors, failedAt: new Date().toISOString(), failure: error.message };
  fs.writeFileSync(path.join(OUT, '..', 'e2e-report.json'), JSON.stringify(report, null, 2));
  process.exit(1);
});
