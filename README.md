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

- 📊 **Daily Momentum Ring**: Dynamic SVG circular gauge animating overall completion rate for the active day.
- 📈 **Dual Compliance Tracking**: Real-time dual metrics showing **Today's Compliance** vs. **Till-Date Historical Compliance**.
- 📂 **Section Heading Compliance**: Grouped progress breakdown tracking completion percentages per section (e.g., *Work*, *Fitness*, *Learning*).
- ⏳ **Historical Backlog Resolution Engine**: Automatically identifies uncompleted tasks up to 14 days in the past, allowing one-click resolution, rescheduling to today, or deferral (*On-Hold*).
- 🏷️ **Dynamic Multi-View Task Grouping**: Group schedule dynamically by **Section Heading**, **Status**, **Time Block** (*Morning*, *Afternoon*, *Evening*, *Flexible*), or **No Grouping**.
- 📅 **Mini Calendar Date Navigator**: Full calendar interface to inspect past performance or schedule upcoming tasks.
- 🔁 **Automatic Midnight Rollover**: Background interval timer resetting repetitive habits automatically at midnight without reloading.
- 📥 **JSON Routine Importer**: Bulk import structured task schedules and daily templates with full error validation.
- 💾 **Local-First Persistence**: Instant zero-latency updates saved directly to `localStorage`.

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

---

## 📁 Project Structure

```text
dayforge/
├── index.html              # HTML5 template with SEO meta tags & font imports
├── package.json            # Scripts, dependencies, and metadata
├── tsconfig.json           # TypeScript strict compiler options & path aliases (@/*)
├── vite.config.ts          # Vite build plugin config & resolve alias
├── .env.example            # Template for environment configuration
├── ARCHITECTURE.md         # Technical architecture & state management deep-dive
└── src/
    ├── main.tsx            # React application entry point
    ├── App.tsx             # Root component wrapped in TaskProvider
    ├── types.ts            # Type definitions (Task, TaskStatus, TaskType)
    ├── components/
    │   ├── Dashboard.tsx       # Main dashboard layout grid
    │   ├── HeaderGadget.tsx    # Momentum, Dual Compliance, Backlog & Group widgets
    │   ├── TaskCard.tsx        # Task item component with dropdown state controls
    │   ├── TaskForm.tsx        # Task creation input form with time & section fields
    │   ├── MiniCalendar.tsx    # Interactive calendar date navigator
    │   └── JSONImportModal.tsx # Bulk JSON task importer modal
    ├── store/
    │   └── useTaskStore.tsx    # Global TaskContext & LocalStorage sync engine
    └── utils/
        ├── dateUtils.ts        # Helper functions for dates, formatting, missed windows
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

## 📋 JSON Import Format

DayForge allows bulk task importation using standard JSON arrays.

```json
[
  {
    "title": "Morning Meditation & Planning",
    "type": "repetitive",
    "assignedTime": "07:30",
    "heading": "Health",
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

---

## 🚢 Production Deployment

### Static Hosting (Vercel / Netlify / Cloudflare Pages / GitHub Pages)

DayForge builds into standard static assets in `dist/`.

1. **Build Step:** `npm run build`
2. **Output Directory:** `dist`
3. **SPA Routing:** Redirect all traffic to `/index.html`.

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
