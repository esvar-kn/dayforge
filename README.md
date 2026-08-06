# ⚡ DayForge

<p align="center">
  <img src="https://img.shields.io/badge/React-19.0-61DAFB?style=for-the-badge&logo=react" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-5.8-3178C6?style=for-the-badge&logo=typescript" alt="TypeScript 5.8" />
  <img src="https://img.shields.io/badge/Vite-6.2-646CFF?style=for-the-badge&logo=vite" alt="Vite 6" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-v4.0-06B6D4?style=for-the-badge&logo=tailwindcss" alt="Tailwind CSS v4" />
  <img src="https://img.shields.io/badge/License-Apache_2.0-blue?style=for-the-badge" alt="Apache 2.0" />
</p>

> **"Hammer out habits, forge your future."**
> DayForge is a high-performance, dark-mode daily task, habit tracking, and workflow management web application built with React 19, TypeScript, Vite, and Motion.

---

## 🌟 Core Features

### Tracking & insights
- 📊 **Daily Momentum Ring**: Dynamic SVG circular gauge animating overall completion rate for the active day.
- 📈 **Dual Compliance Tracking**: Real-time metrics showing **Today's Compliance** vs. **Till-Date Historical Compliance** — the till-date figure spans both one-off tasks *and* every past day of every repetitive habit.
- 🔥 **Habit Streaks**: Consecutive-day completion streaks for repetitive habits, shown inline on each task card.
- 📂 **Section Heading Compliance**: Grouped progress breakdown tracking completion percentages per section (e.g., *Work*, *Fitness*, *Learning*).
- ⏳ **Historical Backlog Resolution Engine**: Automatically identifies uncompleted tasks in a configurable look-back window (default 14 days), allowing one-click resolution, rescheduling to today, or deferral (*On-Hold*).
- ⚠️ **Per-Task Overdue Detection**: A task is flagged *Missed Window* once its own scheduled time passes; timeless tasks fall back to an end-of-day rule.

### Managing tasks
- ✏️ **Full Task Editing**: Edit a task's title, type, date, time, section, and notes in place.
- 📝 **Per-Task Notes**: Attach free-form notes to any task.
- ↩️ **Undo Delete**: Deletions surface a 6-second Undo toast instead of being permanent.
- 🏷️ **Dynamic Multi-View Task Grouping**: Group schedule dynamically by **Section Heading**, **Status**, **Time Block** (*Morning*, *Afternoon*, *Evening*, *Flexible*), or **No Grouping**.
- 🔎 **Search**: Filter the day's tasks by title, section, or notes.
- ⌨️ **Keyboard Shortcuts**: `N` new task · `T` jump to today · `←` / `→` previous / next day.
- 📅 **Mini Calendar Date Navigator**: Full, keyboard-accessible calendar to inspect past performance or schedule upcoming tasks.
- 🔁 **Automatic Midnight Rollover**: Background interval timer resetting repetitive habits automatically at midnight without reloading.

### Data & platform
- 💾 **Local-First Persistence**: Instant zero-latency updates saved directly to `localStorage`, with crash-safe (guarded) reads/writes.
- 💿 **Backup & Restore**: Export your full dataset (tasks + history) to a JSON file and restore it on any device or browser.
- 📥 **JSON Routine Importer**: Bulk import structured task schedules and daily templates with full error validation.
- 🔔 **Time-Based Reminders**: Opt-in browser notifications fire when a scheduled task's time arrives (while DayForge is open).
- 📲 **Installable PWA / Offline**: Install to your dock or home screen; works offline via a service worker.
- ♿ **Accessible**: Labeled controls, keyboard-navigable menus and calendar, and non-color-only status cues.

---

## 🛠️ Tech Stack & Architecture

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **Framework** | [React 19](https://react.dev/) | Component architecture & modern hooks |
| **Language** | [TypeScript 5.8](https://www.typescriptlang.org/) | Strict type safety and state contracts |
| **Build Tool** | [Vite 6](https://vitejs.dev/) | Superfast HMR development server & production bundler |
| **Styling** | [Tailwind CSS v4](https://tailwindcss.com/) | Modern utility-first CSS design system |
| **Animations** | [Motion](https://motion.dev/) | Smooth layout transitions & micro-interactions |
| **Icons** | [Lucide React](https://lucide.dev/) | Clean, consistent vector iconography |
| **Dates** | [date-fns v4](https://date-fns.org/) | Functional ISO date utilities and calculations |
| **PWA** | Web App Manifest + Service Worker | Installable, offline-capable app shell (no framework) |

---

## 📁 Project Structure

```text
dayforge/
├── index.html              # HTML5 template with SEO/PWA meta tags & manifest link
├── package.json            # Scripts, dependencies, and metadata
├── tsconfig.json           # TypeScript strict compiler options & path aliases (@/*)
├── vite.config.ts          # Vite build config, vendor chunk splitting & resolve alias
├── .env.example            # Env notes (client-only app needs no runtime env vars)
├── LICENSE                 # Apache-2.0 license text
├── ARCHITECTURE.md         # Technical architecture & state management deep-dive
├── public/
│   ├── manifest.webmanifest # PWA manifest (name, icons, theme, display)
│   ├── sw.js                # Service worker: offline app-shell caching
│   └── icon.svg             # App / install icon
└── src/
    ├── main.tsx            # React entry point + service-worker registration
    ├── App.tsx             # Root component wrapped in TaskProvider
    ├── types.ts            # Type definitions (Task, TaskStatus, TaskType)
    ├── vite-env.d.ts       # Vite client type reference (import.meta.env)
    ├── components/
    │   ├── Dashboard.tsx       # Layout grid, search, shortcuts, reminders, backup/restore, undo
    │   ├── HeaderGadget.tsx    # Momentum, Dual Compliance, Backlog & Group widgets
    │   ├── TaskCard.tsx        # Task item with status menu, streak badge, notes & overdue cue
    │   ├── TaskForm.tsx        # Create/edit form with time, section & notes fields
    │   ├── MiniCalendar.tsx    # Keyboard-accessible calendar date navigator
    │   └── JSONImportModal.tsx # Bulk JSON task importer modal (lazy-loaded)
    ├── store/
    │   └── useTaskStore.tsx    # Global TaskContext & localStorage sync engine
    └── utils/
        ├── dateUtils.ts        # Helpers for dates, formatting, per-task overdue windows
        └── cn.ts               # Classname helper combining clsx and tailwind-merge
```

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** `>= 18.0.0`
- **npm** `>= 9.0.0` or **bun** / **pnpm**

### Installation

1. **Clone the repository:**
   ```bash
   git clone https://github.com/your-username/dayforge.git
   cd dayforge
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Configure Environment Variables (Optional):**
   ```bash
   cp .env.example .env
   ```

4. **Start the Development Server:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 📜 NPM Scripts

| Script | Command | Description |
| :--- | :--- | :--- |
| `npm run dev` | `vite --port=3000 --host=0.0.0.0` | Launch local development server with HMR |
| `npm run build` | `vite build` | Compile optimized production build into `dist/` |
| `npm run preview` | `vite preview` | Serve the production build locally for verification |
| `npm run typecheck` | `tsc --noEmit` | Execute TypeScript strict type-checking |
| `npm run lint` | `tsc --noEmit` | Alias for type checking |
| `npm run clean` | `rm -rf dist` | Remove built artifacts |

---

## ⌨️ Keyboard Shortcuts

| Key | Action |
| :--- | :--- |
| `N` | Open the Quick Add task form |
| `T` | Jump back to today |
| `←` / `→` | View the previous / next day |

Shortcuts are ignored while typing in an input, textarea, or select.

---

## 💿 Backup, Restore & Data Ownership

DayForge is **local-first** — all data lives in your browser's `localStorage`, so it never leaves your device.

- **Backup** downloads a `dayforge-backup-YYYY-MM-DD.json` file containing all tasks and history.
- **Restore** replaces your current data from a backup file (use it to move data between devices or browsers).
- Reads/writes are guarded, so a corrupt entry can't white-screen the app.

Because there is no server, clearing site data removes everything — export a backup periodically.

---

## 📋 JSON Import Format

DayForge allows bulk task importation using standard JSON arrays. Every field except `title` is optional.

| Field | Type | Notes |
| :--- | :--- | :--- |
| `title` | string | **Required.** |
| `type` | `"repetitive"` \| `"custom"` | Defaults to `custom`. |
| `targetDate` | `YYYY-MM-DD` | Custom tasks only; defaults to today. Ignored for repetitive. |
| `assignedTime` | `HH:MM` | Optional scheduled time (drives ordering & overdue detection). |
| `heading` | string | Optional section grouping. |
| `notes` | string | Optional free-form notes. |
| `status` | `Not-Started` \| `In-Progress` \| `On-Hold` \| `Completed` | Defaults to `Not-Started`. |

```json
[
  {
    "title": "Morning Meditation & Planning",
    "type": "repetitive",
    "assignedTime": "07:30",
    "heading": "Health",
    "notes": "10 minutes, no phone",
    "status": "Not-Started"
  },
  {
    "title": "Review Q3 Roadmap & Technical Specs",
    "type": "custom",
    "targetDate": "2026-08-05",
    "assignedTime": "10:00",
    "heading": "Work",
    "status": "Not-Started"
  }
]
```

> **Note:** `Backup`/`Restore` (full dataset incl. history) is different from `Import JSON` (which *appends* new tasks).

---

## 🚢 Production Deployment

### Static Hosting (Vercel / Netlify / Cloudflare Pages / GitHub Pages)

DayForge builds into standard static assets in `dist/`.

1. **Build Step:** `npm run build`
2. **Output Directory:** `dist`
3. **SPA Routing:** Redirect all traffic to `/index.html`.

> **PWA / offline:** the service worker registers **only in production builds**, and installability/offline require the app to be served over **HTTPS** (or `http://localhost`). To try it locally, run `npm run build && npm run preview` — a dev server (`npm run dev`) does not register it.

### Docker Deployment

```dockerfile
# Production Dockerfile
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:alpine
COPY --from=builder /app/dist /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

---

## 📄 License

Licensed under the [Apache-2.0 License](LICENSE).
