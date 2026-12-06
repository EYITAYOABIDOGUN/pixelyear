# PixelYear — build plan

A calm, offline-first "Year in Pixels" mood & habit tracker. Personal use, one user,
no accounts, no servers, no tracking, no paid services. All data lives in IndexedDB
on the device.

---

## 1. Brand (original)

| Token | Value | Use |
| --- | --- | --- |
| Name | **PixelYear** | Wordmark, manifest, install prompt |
| Tagline | *A calmer way to see your year.* | Onboarding, about page |
| Mark | 2×2 rounded "pixel" cluster, one pixel offset + accent fill | App icon, splash, empty states |
| Display font | Nunito (self-hosted, OFL) | Headings, numbers |
| Body font | Inter (self-hosted, OFL) | Everything else |
| Accent (default) | `#6E63EF` — "Iris" | Buttons, today ring, active nav |
| Surface light | `#F7F7FB` / cards `#FFFFFF` | Light theme |
| Surface dark | `#15161D` / cards `#1E1F29` | Dark theme |
| Pastel ramp | Blossom, Ocean, Forest, Sunset, Candy, Mono | Rating level palettes |

Icons: a small in-house SVG set (drawn for this project) for logs and UI chrome.
No third-party logos, no emoji-as-branding, no copied assets.

---

## 2. Stack decisions (and small additions)

Required stack as specified: **Vite + React + TypeScript, Tailwind, Dexie, Recharts,
date-fns, vite-plugin-pwa, Vitest**.

Additions, each earning its place:

| Package | Why (one sentence) |
| --- | --- |
| `react-router-dom` | Gives every page a real URL so the Android back button behaves. |
| `dexie-react-hooks` | Makes the UI update automatically when IndexedDB changes (`useLiveQuery`). |
| `fake-indexeddb` (dev) | Lets unit tests run the real Dexie code without a browser. |
| `idb-keyval` | **not** used — one storage layer only (Dexie) to keep backups consistent. |

Deliberately **not** used: any backend, auth provider, analytics, crash reporting,
cloud sync, paid chart lib, `html2canvas`. Grid/review PNGs are drawn with the
Canvas API directly (smaller, faster, pixel-perfect at 2× DPR).

---

## 3. Data model

```ts
type LogType = 'rating' | 'mood' | 'number' | 'yes_no' | 'text' | 'multi_choice';

interface Level { label: string; color: string; value: number | string }

interface Log {
  id: string;
  name: string;
  type: LogType;
  icon: string;              // key into the built-in icon set
  levels: Level[];
  unit?: string;             // number logs only
  goal?: number;             // optional, used by stats + rings
  paletteId?: string;        // which preset palette it came from
  createdAt: string;         // ISO
  archived: boolean;
  order: number;
}

interface Entry {
  id: string;
  logId: string;
  date: string;              // 'YYYY-MM-DD' local calendar day, never a UTC timestamp
  value: number | string | string[];
  note?: string;
  photos: Photo[];           // { id, blob, w, h, bytes, createdAt }
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

interface Settings {
  id: 'app';
  theme: 'light' | 'dark' | 'system';
  accent: string;
  weekStartsOn: 0 | 1;       // 0 = Sunday, 1 = Monday
  reminderTime: string;      // 'HH:mm'
  remindersEnabled: boolean;
  pinHash?: string;          // PBKDF2 hash only, never the PIN
  pinSalt?: string;
  biometricCredentialId?: string;
  defaultLogId?: string;
  language: 'en';
  gridLayout: 'pixels' | 'calendar';
  onboarded: boolean;
}
```

Indexes: `entries: id, logId, date, [logId+date] (unique), *tags`.
One entry per log per day is enforced by the compound unique index **and** an
upsert helper, so imports can never create duplicates.

---

## 4. Folder structure

```
pixelyear/
├─ public/
│  ├─ icons/                  icon-192.png, icon-512.png, maskable-512.png, apple-touch-icon.png
│  ├─ fonts/                  self-hosted woff2 (Nunito, Inter)
│  └─ favicon.svg
├─ src/
│  ├─ main.tsx                bootstrap, theme paint, router
│  ├─ App.tsx                 AppShell + routes + lock gate
│  ├─ index.css               Tailwind layers + CSS variables (themes)
│  ├─ routes.tsx
│  ├─ theme.ts                design tokens -> CSS vars, accent -> contrast text
│  ├─ i18n/en.ts              all user-facing strings in one file
│  ├─ types/
│  │  ├─ models.ts            Log, Entry, Settings, Level, Photo
│  │  ├─ backup.ts            versioned backup file schema
│  │  └─ index.ts
│  ├─ db/
│  │  ├─ db.ts                Dexie schema + version upgrades
│  │  ├─ seed.ts              presets + starter "Rate my day"
│  │  ├─ logs.repo.ts         CRUD, reorder, archive
│  │  ├─ entries.repo.ts      upsert, query by day/range/tag, undo-safe delete
│  │  ├─ settings.repo.ts
│  │  └─ backup.repo.ts       export/import/validate/merge
│  ├─ hooks/
│  │  ├─ useSettings.ts       useLiveQuery wrapper + updater
│  │  ├─ useTheme.ts          light/dark/system + accent
│  │  ├─ useLogs.ts / useEntries.ts / useYearData.ts
│  │  ├─ useUndo.tsx          snackbar queue with timed undo actions
│  │  ├─ useInstallPrompt.ts  beforeinstallprompt + iOS hint
│  │  ├─ useReminder.ts       Notification API + in-app fallback
│  │  ├─ useLock.ts           PIN + WebAuthn gates
│  │  └─ useSwipe.ts          month/year swipe navigation
│  ├─ utils/
│  │  ├─ dates.ts             grid math, leap years, week start, DST-safe day keys
│  │  ├─ streaks.ts           current + longest streak
│  │  ├─ stats.ts             averages, best/worst, weekday patterns, month compare
│  │  ├─ images.ts            EXIF-safe compress + thumbnail (max ~1600px, ~250 KB)
│  │  ├─ csv.ts               per-log CSV with quoting/BOM
│  │  ├─ backup.ts            JSON serialize/parse + corruption checks
│  │  ├─ exportImage.ts       canvas renderers for year grid + review card
│  │  ├─ palette.ts           preset palettes, color validation, contrast
│  │  ├─ crypto.ts            PBKDF2 PIN hashing via WebCrypto
│  │  ├─ id.ts, cn.ts, format.ts
│  ├─ components/
│  │  ├─ ui/                  Button, IconButton, Sheet, Dialog, ConfirmDialog,
│  │  │                       Snackbar, Field, Input, Select, Switch, Slider,
│  │  │                       Tabs, Chip, Badge, EmptyState, Spinner, ErrorBoundary,
│  │  │                       ColorPicker, Segmented, PageHeader
│  │  ├─ layout/              AppShell, BottomNav, SafeArea
│  │  ├─ grid/                YearGrid, PixelCell, MonthColumns, DayRows, Legend,
│  │  │                       CalendarMonth, MonthPager
│  │  ├─ logs/                LogTile, LogIcon, LogForm, LevelEditor,
│  │  │                       PresetPicker, ReorderList, ArchiveList
│  │  ├─ entries/             EntrySheet, ValuePicker, NoteField, TagField,
│  │  │                       PhotoField, PhotoViewer, DaySummary
│  │  ├─ stats/               StatCard, LevelBars, WeekdayChart, MonthCompare,
│  │  │                       StreakCard, LogPicker
│  │  ├─ charts/              ChartFrame, TrendLine, LevelBarsChart, DonutChart,
│  │  │                       CompareChart
│  │  ├─ review/              YearReview, ReviewStat, ReviewHeatStrip
│  │  └─ onboarding/          Slides, Dots
│  ├─ pages/
│  │  ├─ HomePage.tsx         year grid, layout switch, swipe, quick-add FAB
│  │  ├─ LogsPage.tsx         list, create, reorder
│  │  ├─ LogEditorPage.tsx    name/type/icon/levels/colors/unit/goal
│  │  ├─ LogDetailPage.tsx    this log's grid + month view + entry list
│  │  ├─ StatsPage.tsx        per-log stats + charts + compare
│  │  ├─ SearchPage.tsx       filter by log/tag/date/keyword
│  │  ├─ ReviewPage.tsx       yearly review + share PNG
│  │  ├─ SettingsPage.tsx     theme, accent, week start, PIN, reminders, install
│  │  ├─ BackupPage.tsx       JSON export/import, CSV, PNG, warning
│  │  ├─ OnboardingPage.tsx
│  │  └─ LockPage.tsx
│  └─ test/
│     ├─ setup.ts             fake-indexeddb + jsdom shims
│     └─ factories.ts
├─ tests/                     dates.test.ts, streaks.test.ts, backup.test.ts,
│                             csv.test.ts, images.test.ts
├─ index.html
├─ package.json
├─ tsconfig.json / tsconfig.node.json
├─ vite.config.ts             PWA plugin, manifest, workbox config
├─ vitest.config.ts
├─ tailwind.config.ts / postcss.config.js
├─ eslint.config.js / .prettierrc
├─ README.md
└─ PLAN.md
```

---

## 5. Phases (each ends with a stop + test checklist)

**Phase 1 — Foundation**
Scaffold, Tailwind + tokens, Dexie schema v1, presets, 3-screen onboarding,
bottom nav shell, year grid (pixels + calendar layouts), create a rating log,
tap a pixel → log/edit an entry, today highlight, invalid dates greyed, undo for
entry delete. *Success: tap today, pick a level, square turns that color.*

**Phase 2 — Logs & finding things**
All 14 presets, custom logs (all 6 types), palette + per-level label/color editor,
notes and tags, multi-choice/number/yes-no/text pickers, month view + week view,
swipe navigation, search/filter page, log reorder/rename/archive/delete.

**Phase 3 — Insight**
Per-log stats (avg, best/worst, mode, current/longest streak, level counts,
month-by-month, weekday pattern), Recharts line/bar/donut, two-log compare,
yearly review page + PNG share card.

**Phase 4 — Daily life**
Photo attach with compression + viewer, daily reminder + honest PWA limits notice,
PIN lock (PBKDF2) + WebAuthn biometrics when available, themes + accent picker,
quick-add FAB (two taps), backfill helper.

**Phase 5 — Safety & install**
JSON backup/restore with validation + merge/replace + corruption handling,
CSV per log, PNG export of any grid, manifest/icons/service worker, install button,
full offline test (DevTools offline + airplane mode), update prompt.

**Phase 6 — Quality**
Vitest suites for dates/streaks/import-export/CSV, edge-case sweep, Lighthouse,
bundle + render performance, README with run/build/deploy/PWABuilder APK steps.

---

## 6. Edge cases we plan for from day one

- Leap years (Feb 29) and 31st-of-short-month cells.
- Day keys are **local calendar strings** (`YYYY-MM-DD`), never UTC timestamps,
  so a 23:00 entry doesn't jump a day; `parseDate` uses local noon internally.
- Week start 0/1 changes column order without moving data.
- Duplicate log/day entries blocked by unique compound index + upsert.
- Corrupt/partial JSON import rejected atomically with a readable error.
- Photos: downscale before storing, hard byte cap, separate blob per photo,
  revoke object URLs on unmount.
- Huge tag lists, 5+ years of data: virtualized month list where needed,
  memoized grid cells.
- Storage pressure: `navigator.storage.estimate()` shown in Settings,
  `persist()` requested on first write.
- Import while locked, import of logs that were deleted (re-created), archived logs.
- Reduced motion + keyboard nav (arrow keys move a grid cursor, Enter opens).

## 7. Honest limitations we will state in the UI

- Notifications: no push server, so reminders fire when the app/PWA is opened or
  running; Android may delay or suppress them, iOS PWAs are more restricted.
- PIN lock protects the UI, not the raw IndexedDB file; it is a privacy screen,
  not encryption. Biometrics need HTTPS/localhost and a compatible device.
- Clearing browser/site data deletes everything — backups are mandatory.

---

## 8. Commands we'll use (explained when we run them)

```bash
npm create vite@latest . -- --template react-ts   # scaffold React + TS in this folder
npm install                                      # install declared packages
npm run dev                                      # local dev server
npm run build                                    # production build into dist/
npm run preview                                  # serve the built app locally
npm test                                         # Vitest unit tests
```

Environment check: Node v26.14.0, npm 11.21.3 — fine for Vite 7.
Git is not installed on this machine; we can deploy by uploading `dist/` to Netlify
drop, or install Git later for GitHub Pages.
