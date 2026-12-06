# PixelYear

A calm, private, offline-first **year in pixels** tracker for mood and habits.
Every day is a square. Tap a square, pick a colour, and watch your year become a
picture — entirely on your own device.

- **No account, no server, no analytics.** All data lives in IndexedDB in your browser.
- **Works fully offline** once loaded (installable PWA with a service worker).
- **Unlimited logs and years.** One entry per log per day.
- **Export anything.** JSON backup, CSV per log, and PNG of a year or a review card.

---

## Preview

| Home | Insights | Logs |
| --- | --- | --- |
| ![Year grid on the home screen](public/screenshots/narrow-1.png) | ![Insights with streaks and the yearly trend](public/screenshots/narrow-2.png) | ![Logs list with Rate my day, Mood and Sleep hours](public/screenshots/narrow-3.png) |

| Insights, wide | A year at a glance, wide |
| --- | --- |
| ![Insights on a wide screen](public/screenshots/wide-1.png) | ![Year grid on a wide screen](public/screenshots/wide-2.png) |

---

## Features

| Area | What you get |
| --- | --- |
| Year grid | 12 × 31 pixel grid, calendar (month) layout, and a focused week strip |
| Logs | 14 presets plus unlimited custom logs (mood, rating, yes/no, number, text, multi-choice) |
| Customisation | Custom level labels and colours, icon, unit, goal, drag-to-reorder, archive/restore |
| Entries | Levels, numbers, text, notes, tags, compressed photos, quick-add, backfill any day |
| Find | Keyword / tag / log / date-range search across every entry |
| Insights | Streaks, coverage, averages, goal rate, level histograms, donut, month & weekday patterns |
| Compare | Two logs on shared days, with a Pearson correlation when there is enough data |
| Review | A year-in-review card you can download as PNG or share via the native share sheet |
| Backup | Versioned JSON export/import (merge or replace), CSV per log, PNG year poster, clear data |
| Privacy | Optional PBKDF2 PIN lock and WebAuthn biometric unlock (screen protection, not encryption) |
| Comfort | Light / dark / system theme, custom accent colour, reduced-motion respect, 44px targets |

---

## Tech stack

- [Vite 8](https://vite.dev) + React 19 + TypeScript (strict)
- [Tailwind CSS 3](https://tailwindcss.com) for the design system
- [Dexie 4](https://dexie.org) (IndexedDB) for storage
- [Recharts](https://recharts.org) for charts
- [date-fns](https://date-fns.org) for calendar math
- [vite-plugin-pwa](https://vite-pwa-org.netlify.app) for the manifest + service worker
- [Vitest](https://vitest.dev) for unit tests

---

## Getting started

You need **Node.js 20 or newer** (which includes `npm`). Check with:

```bash
node --version
npm --version
```

Install dependencies (this only needs doing once):

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Open the URL it prints (usually `http://localhost:5173`). The app hot-reloads as
you edit files.

> The PWA service worker is disabled in dev on purpose so you never chase a stale
> cache while coding. It is enabled in the production build.

### All commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the local dev server with hot reload |
| `npm run build` | Type-check, then build the production site into `dist/` |
| `npm run preview` | Serve the built `dist/` locally to test the real PWA |
| `npm run typecheck` | Type-check only, without building |
| `npm test` | Run the unit tests once |
| `npm run test:watch` | Run tests and re-run on file changes |
| `npm run icons` | Regenerate the PNG app icons in `public/icons/` |

`npm run build` runs `tsc --noEmit && vite build`; if TypeScript finds a problem
the build stops before writing `dist/`.

---

## Build and preview

```bash
npm run build
npm run preview
```

`npm run build` creates a `dist/` folder containing the whole app: HTML, CSS, JS,
icons, `manifest.webmanifest` and `sw.js`. `npm run preview` serves that folder so
you can confirm offline caching and the install prompt behave like production.

> Open the **preview** URL (not a `file://` path) to test installation. Service
> workers and PWA installs require `localhost` or HTTPS.

---

## Deploying

The app is a static site, so any static host works. Routing uses a **hash router**
(`/#/stats`), and assets use a relative base, so it also works from a sub-folder
such as GitHub Pages.

### Netlify

1. Push the project to Git.
2. New site → connect the repo.
3. Build command `npm run build`, publish directory `dist`.
4. Deploy.

### Vercel

1. Import the repo.
2. Framework preset **Vite**, build command `npm run build`, output `dist`.
3. Deploy.

### GitHub Pages

Because assets are relative and routing is hash-based, no rewrite rules are
needed:

```bash
npm run build
npx gh-pages -d dist
```

(Or upload the contents of `dist/` with any static host / drag-and-drop tool.)

**HTTPS matters.** Service workers, installation, notifications and biometrics
only work on HTTPS (or `localhost`). Most hosts provide HTTPS automatically.

---

## Install on a phone (Android / iOS)

- **Android (Chrome / Edge):** open the deployed site, tap the menu, choose
  **Install app** (or use the in-app *Settings → Install as an app* button when it
  appears). It then opens full-screen from the home screen and works offline.
- **iPhone / iPad (Safari):** open the site, tap **Share**, then **Add to Home
  Screen**. Offline caching starts after the first successful load.

---

## Build an Android APK with PWABuilder

You do **not** need Android Studio for this route.

1. Deploy the app to an HTTPS URL first (see above). PWABuilder needs a live,
   installable PWA.
2. Go to **[pwabuilder.com](https://www.pwabuilder.com)** and paste your URL.
3. Wait for the report. Fix any critical manifest/service-worker errors it lists.
4. Choose **Package for stores → Android**.
5. Pick **Signed APK** (sideloading) or **AAB** (Play Store). Keep the generated
   signing key PWABuilder gives you — you need the same key for future updates.
6. Download the ZIP, unzip it, and install the `.apk` on a device (you may need to
   allow "install from unknown sources").

The APK is a Trusted Web Activity wrapper: it opens your hosted PWA full-screen.
The app must still be reachable at least once to install/update; afterwards the
service worker keeps it usable offline.

> If you later change the site URL or signing key, rebuild the package.

---

## Where your data lives

- Everything is stored in **IndexedDB** under the database name `pixelyear`, on
  the device and browser you used.
- There is **no cloud copy**. Clearing site data, resetting the browser, or losing
  the device deletes it permanently.
- The app asks the browser to mark storage as *persistent*, but browsers may still
  evict data under pressure — **export a JSON backup regularly** from
  *Settings → Backup & export*.

### Backups and imports

- **JSON** contains logs, entries, notes, tags, photos (embedded as base64), and
  settings. It is validated in full before a single row is written; a damaged
  file leaves your current data untouched.
- **Merge** keeps existing data and adds/updates from the file. Duplicate
  log/day rows collapse to the newest copy.
- **Replace** erases current data first, inside one transaction.
- **CSV** is per log and excludes photos. It opens cleanly in Excel, Numbers and
  Google Sheets.
- **PNG** renders a year poster or review card on-device via Canvas.

---

## Privacy and security notes

- There is **no backend**, so nothing is uploaded and there is no account to
  recover.
- The optional **PIN** is stored as a PBKDF2-SHA-256 hash (150,000 iterations) and
  unlocks the UI. It is a privacy screen, **not** encryption of the IndexedDB
  file — someone with full device/browser access could still inspect the database.
- **Biometric unlock** uses WebAuthn (platform authenticator). It needs HTTPS or
  localhost and a compatible device. The PIN remains the fallback.
- **Reminders** use the browser Notification API. With no server, they can only
  fire **while the app/PWA is open** (or briefly after). Android may delay them
  and iOS is more restrictive. Treat them as a nudge, not an alarm.
- There are no third-party analytics, trackers, fonts CDNs, or paid services.

---

## Project structure

```
pixelyear/
├─ public/
│  ├─ favicon.svg
│  └─ icons/                 # generated PNG app icons (npm run icons)
├─ scripts/
│  └─ generate-icons.mjs     # dependency-free PNG icon generator
├─ src/
│  ├─ components/
│  │  ├─ charts/             # Recharts wrappers
│  │  ├─ entries/            # EntrySheet, PhotoField
│  │  ├─ grid/               # YearGrid, CalendarMonth, WeekStrip, LogLegend
│  │  ├─ layout/             # AppShell, BottomNav, PageHeader, Splash, ErrorBoundary
│  │  ├─ logs/               # log icons/chips
│  │  ├─ review/             # MiniYearGrid
│  │  ├─ stats/              # StatTile
│  │  └─ ui/                 # Button, Card, Dialog, Sheet, Field, Switch, …
│  ├─ db/                    # Dexie database and repositories
│  ├─ hooks/                 # data + platform hooks (settings, undo, lock, swipe…)
│  ├─ pages/                 # Home, Logs, LogDetail, LogEditor, Stats, Review,
│  │                         # Search, Backup, Settings, Lock, Onboarding
│  ├─ types/                 # data model, backup types, icons
│  ├─ utils/                 # dates, streaks, stats, csv, backup, crypto, images…
│  ├─ App.tsx                # routes, lock gate, lazy loading
│  ├─ main.tsx               # React root + HashRouter
│  └─ index.css              # Tailwind layers + theme variables
├─ tests/                    # Vitest tests (dates, streaks, CSV, backup)
├─ vite.config.ts            # React + PWA config
├─ vitest.config.ts
└─ tailwind.config.js
```

### Data model (short version)

- **Log** — a thing you track (name, type, icon, levels, unit, goal, order, archived).
- **Entry** — one per `logId` + `date` (enforced by a unique compound index), with
  value, note, tags and compressed photos.
- **Settings** — theme, accent, week start, defaults, reminders, PIN/WebAuthn.

---

## Testing

```bash
npm test
```

The suite runs against a real IndexedDB implementation (`fake-indexeddb`) and
covers:

- calendar math: leap years, month lengths, DST-safe day keys, week starts
- streaks: current vs longest, gaps, duplicates, year boundaries, leap day
- CSV: BOM, header, quoting/escaping, ordering, safe file names
- backup: validation, broken/newer/foreign files, duplicate ids, atomic import,
  round-trip photo restore, idempotent merge

---

## Regenerating icons

The PNG icons are produced without any image library:

```bash
npm run icons
```

This writes `public/icons/icon-192.png`, `icon-512.png`, maskable variants and
`apple-touch-icon.png`. Edit `scripts/generate-icons.mjs` to change colours or
the mark, then run the command again and rebuild.

---

## PWA checklist (what the production build provides)

- Web app manifest with name, icons (192/512 + maskable), theme colour, and app
  shortcuts.
- Precache of the app shell, JS/CSS, fonts and icons via Workbox.
- Offline navigation fallback to `index.html`.
- Install prompt handling and an "Install as an app" section in Settings.

> After deploying a new version, close and reopen the installed app (or reload
> twice) so the service worker can activate the update.

---

## Troubleshooting

| Symptom | Likely fix |
| --- | --- |
| Install button never appears | Must be HTTPS/localhost, loaded once, and not already installed. Check the browser install menu too. |
| App looks stale after deploy | Reload twice, or close/reopen the installed PWA to let the new service worker take over. |
| Reminders don't fire | They only run while the app is open; allow notifications in browser/OS settings. |
| Biometrics unavailable | Needs HTTPS/localhost and a platform authenticator; set a PIN first. |
| Lost data | Restore a JSON backup. There is no server-side copy. |

---

## License

Personal project. Add a license of your choice before distributing.
