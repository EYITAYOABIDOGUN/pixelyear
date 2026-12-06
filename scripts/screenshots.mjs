#!/usr/bin/env node
/**
 * Captures the PWA store screenshots into public/screenshots/.
 *
 * Demo data is written into a fresh, throwaway Playwright browser profile only.
 * It never touches your real browser data, and nothing in this file is imported
 * by the app bundle.
 *
 * Usage: npm run screenshots
 * If nothing is serving http://localhost:4173 it builds and starts `vite preview`
 * itself, then shuts the server down when it is done.
 */
import { spawn, spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 4173;
const BASE_URL = `http://localhost:${PORT}`;
const OUT_DIR = path.join(ROOT, 'public', 'screenshots');

const VIEWPORTS = {
  narrow: { width: 540, height: 720 },
  wide: { width: 1280, height: 720 },
};

const SHOTS = [
  {
    file: 'narrow-1.png',
    viewport: 'narrow',
    route: '/#/',
    readyText: 'Rate my day',
    note: 'Home year grid',
  },
  {
    file: 'narrow-2.png',
    viewport: 'narrow',
    route: '/#/stats',
    readyText: 'Current streak',
    note: 'Insights',
  },
  {
    file: 'narrow-3.png',
    viewport: 'narrow',
    route: '/#/logs',
    readyText: 'Preset library',
    note: 'Logs list',
  },
  {
    file: 'wide-1.png',
    viewport: 'wide',
    route: '/#/stats',
    readyText: 'Current streak',
    note: 'Insights, wide',
  },
  {
    file: 'wide-2.png',
    viewport: 'wide',
    route: '/#/',
    readyText: 'Rate my day',
    note: 'Home year grid, wide',
  },
];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function mulberry32(seed) {
  let a = seed >>> 0;
  return function random() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function localDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function buildDemoData() {
  const now = new Date();
  const year = now.getFullYear();
  const today = new Date(year, now.getMonth(), now.getDate(), 12, 0, 0, 0);

  const elapsedDays = [];
  for (let cursor = new Date(year, 0, 1, 12, 0, 0, 0); cursor <= today; cursor.setDate(cursor.getDate() + 1)) {
    elapsedDays.push(localDateKey(cursor));
  }

  // Deterministic "random" selection so reruns produce the same gallery.
  const rng = mulberry32(20261206 + year);
  const shuffled = [...elapsedDays];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(rng() * (index + 1));
    [shuffled[index], shuffled[swap]] = [shuffled[swap], shuffled[index]];
  }
  // Keep the last week logged so the streak/“today” states in the shots are real.
  const trailing = new Set(elapsedDays.slice(-7));
  const targetDays = Math.min(200, elapsedDays.length);
  const randomTarget = Math.max(0, targetDays - trailing.size);
  const dates = [
    ...trailing,
    ...shuffled.filter((date) => !trailing.has(date)).slice(0, randomTarget),
  ].sort();

  const iris = ['#C7C2FF', '#AAA2FF', '#8B84FF', '#6E63EF', '#4E45C4'];
  const meadow = ['#E89AA6', '#EDB48F', '#EBD08C', '#A9D3A0', '#7BC6A2'];
  const rateLabels = ['Rough', 'Meh', 'Okay', 'Good', 'Great'];
  const moodLabels = ['Awful', 'Low', 'Okay', 'Good', 'Great'];

  const startIso = `${year}-01-01T08:00:00.000Z`;
  const logs = [
    {
      id: 'demo-rate-day',
      name: 'Rate my day',
      type: 'rating',
      icon: 'star',
      levels: rateLabels.map((label, index) => ({ label, color: iris[index], value: index + 1 })),
      paletteId: 'iris',
      createdAt: startIso,
      archived: false,
      order: 0,
    },
    {
      id: 'demo-mood',
      name: 'Mood',
      type: 'mood',
      icon: 'smile',
      levels: moodLabels.map((label, index) => ({ label, color: meadow[index], value: index + 1 })),
      paletteId: 'mood',
      createdAt: startIso,
      archived: false,
      order: 1,
    },
    {
      id: 'demo-sleep',
      name: 'Sleep hours',
      type: 'number',
      icon: 'moon',
      levels: [],
      unit: 'h',
      goal: 8,
      paletteId: 'ocean',
      createdAt: startIso,
      archived: false,
      order: 2,
    },
  ];

  const ratingWeights = [1, 1, 17, 32, 35, 14]; // indices 1..5
  function pickRating() {
    const total = ratingWeights.reduce((sum, weight) => sum + weight, 0);
    let roll = rng() * total;
    for (let value = 1; value <= 5; value += 1) {
      roll -= ratingWeights[value];
      if (roll <= 0) return value;
    }
    return 4;
  }

  const entries = [];
  for (const date of dates) {
    const rating = pickRating();
    const createdAt = `${date}T20:15:00.000Z`;
    const updatedAt = `${date}T20:15:00.000Z`;

    entries.push({
      id: `demo-rate-day-${date}`,
      logId: 'demo-rate-day',
      date,
      value: rating,
      photos: [],
      tags: [],
      createdAt,
      updatedAt,
    });

    if (rng() > 0.04) {
      const mood = Math.min(5, Math.max(1, rating + Math.round((rng() - 0.5) * 2)));
      entries.push({
        id: `demo-mood-${date}`,
        logId: 'demo-mood',
        date,
        value: mood,
        photos: [],
        tags: [],
        createdAt,
        updatedAt,
      });
    }

    if (rng() > 0.08) {
      const base = 4.9 + rating * 0.55;
      const hours = Math.min(9.2, Math.max(4.6, base + (rng() - 0.5) * 1.6));
      entries.push({
        id: `demo-sleep-${date}`,
        logId: 'demo-sleep',
        date,
        value: Math.round(hours * 10) / 10,
        photos: [],
        tags: [],
        createdAt,
        updatedAt,
      });
    }
  }

  const settings = {
    id: 'app',
    theme: 'light',
    accent: '#6E63EF',
    weekStartsOn: 1,
    reminderTime: '20:00',
    remindersEnabled: false,
    defaultLogId: 'demo-rate-day',
    language: 'en',
    gridLayout: 'pixels',
    onboarded: true,
  };

  return { logs, entries, settings };
}

async function serverIsUp() {
  try {
    const response = await fetch(BASE_URL, { signal: AbortSignal.timeout(1500) });
    return response.ok;
  } catch {
    return false;
  }
}

async function ensurePreviewServer() {
  if (await serverIsUp()) {
    console.log(`Using the preview server already running at ${BASE_URL}`);
    return null;
  }

  console.log('No preview server found — building the production bundle…');
  const build = spawnSync('npm run build', {
    cwd: ROOT,
    stdio: 'inherit',
    shell: true,
  });
  if (build.status !== 0) {
    throw new Error('`npm run build` failed, so screenshots were not captured.');
  }

  const viteBin = path.join(ROOT, 'node_modules', 'vite', 'bin', 'vite.js');
  if (!existsSync(viteBin)) throw new Error('Vite is not installed. Run npm install first.');

  console.log(`Starting \`vite preview\` on port ${PORT}…`);
  const child = spawn(
    process.execPath,
    [viteBin, 'preview', '--port', String(PORT), '--strictPort'],
    { cwd: ROOT, stdio: 'inherit' },
  );

  for (let attempt = 0; attempt < 60; attempt += 1) {
    await sleep(500);
    if (await serverIsUp()) return child;
    if (child.exitCode !== null) break;
  }

  child.kill();
  throw new Error(`Preview server did not become reachable at ${BASE_URL}.`);
}

async function seedDemoData(page) {
  const data = buildDemoData();

  // Wait for the app to create its Dexie database before writing to it.
  await page.waitForFunction(
    async () => {
      try {
        const databases = await indexedDB.databases?.();
        if (!databases) return true;
        return databases.some((database) => database.name === 'pixelyear');
      } catch {
        return false;
      }
    },
    null,
    { timeout: 20_000 },
  );

  await page.evaluate(async (seed) => {
    const database = await new Promise((resolve, reject) => {
      const request = indexedDB.open('pixelyear');
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });

    if (!database.objectStoreNames.contains('settings')) {
      database.close();
      throw new Error('Dexie schema was not ready; the app has not opened its database yet.');
    }

    await new Promise((resolve, reject) => {
      const transaction = database.transaction(['logs', 'entries', 'settings'], 'readwrite');
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);

      const logs = transaction.objectStore('logs');
      const entries = transaction.objectStore('entries');
      const settings = transaction.objectStore('settings');

      // This browser profile is disposable; clearing keeps reruns deterministic.
      logs.clear();
      entries.clear();
      settings.clear();

      for (const log of seed.logs) logs.put(log);
      for (const entry of seed.entries) entries.put(entry);
      settings.put(seed.settings);
    });

    database.close();

    // Skip onboarding and PIN, pick the demo log, and force the light theme.
    localStorage.setItem('pixelyear:last-log', seed.settings.defaultLogId);
    localStorage.setItem('pixelyear:theme', 'light');
  }, data);

  return {
    logs: data.logs.length,
    entries: data.entries.length,
  };
}

async function pngDimensions(filePath) {
  const buffer = await readFile(filePath);
  const signature = buffer.subarray(0, 8).toString('hex');
  if (signature !== '89504e470d0a1a0a') {
    throw new Error(`${filePath} is not a PNG screenshot.`);
  }
  return {
    width: buffer.readUInt32BE(16),
    height: buffer.readUInt32BE(20),
  };
}

async function main() {
  await mkdir(OUT_DIR, { recursive: true });
  const preview = await ensurePreviewServer();

  const browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: VIEWPORTS.narrow,
    colorScheme: 'light',
    deviceScaleFactor: 1,
    serviceWorkers: 'block', // no stale PWA cache or update banner in the shots
  });
  const page = await context.newPage();
  page.on('pageerror', (error) => console.error('Page error:', error.message));

  try {
    console.log('Opening the app and seeding demo data…');
    await page.goto(`${BASE_URL}/`, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => (document.querySelector('#root')?.childElementCount ?? 0) > 0);
    await sleep(500);

    const seeded = await seedDemoData(page);
    console.log(`Seeded ${seeded.logs} logs and ${seeded.entries} entries (screenshot profile only).`);

    await page.reload({ waitUntil: 'networkidle' });

    for (const shot of SHOTS) {
      const viewport = VIEWPORTS[shot.viewport];
      await page.setViewportSize(viewport);
      await page.goto(`${BASE_URL}${shot.route}`, { waitUntil: 'networkidle' });
      await page.getByText(shot.readyText, { exact: false }).first().waitFor({ state: 'visible', timeout: 20_000 });
      await page.evaluate(() => document.fonts.ready);
      // Recharts and grid transitions animate; give them time to settle.
      await sleep(2_000);

      const filePath = path.join(OUT_DIR, shot.file);
      await page.screenshot({
        path: filePath,
        animations: 'disabled',
        fullPage: false,
      });

      const { width, height } = await pngDimensions(filePath);
      if (width !== viewport.width || height !== viewport.height) {
        throw new Error(
          `${shot.file} is ${width}x${height}, expected ${viewport.width}x${viewport.height}.`,
        );
      }
      const size = (await stat(filePath)).size;
      console.log(`  ${shot.file}  ${width}x${height}  ${(size / 1024).toFixed(0)} KB  (${shot.note})`);
    }

    console.log(`\nAll ${SHOTS.length} screenshots written to public/screenshots/.`);
  } finally {
    await context.close();
    await browser.close();
    if (preview) {
      preview.kill();
      console.log('Stopped the preview server started by this script.');
    }
  }
}

main().catch((error) => {
  console.error(`\nScreenshot capture failed: ${error.message}`);
  process.exitCode = 1;
});
