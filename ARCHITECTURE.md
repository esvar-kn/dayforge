# 🏛️ DayForge Technical Architecture & Design Document

This document describes the technical architecture, data model, state management strategy, and core algorithms of **DayForge**.

---

## 🛠️ Architecture Overview

DayForge is built around a local-first React state container (`TaskProvider`) backed by Browser `localStorage`. It provides zero-latency reactivity, instant user feedback via Motion animations, and historical compliance metrics.

```mermaid
graph TD
    A[App Root] --> B[TaskProvider Context]
    B --> C[localStorage Persistence]
    B --> D[Dashboard Layout]
    D --> E[Daily Momentum Gadget]
    D --> F[Dual Compliance Gadget]
    D --> G[Heading Compliance Gadget]
    D --> H[Pending Backlog Gadget]
    D --> I[Task Form & Filter Bar]
    D --> J[Task List & Animated Cards]
    D --> K[Mini Calendar Navigator]
    D --> L[JSON Import Modal]
```

---

## 📊 Data Models & Schema (`src/types.ts`)

### 1. Task Definition
```typescript
export type TaskStatus = 'Not-Started' | 'In-Progress' | 'On-Hold' | 'Completed';
export type TaskType = 'repetitive' | 'custom';

export interface Task {
  id: string;              // UUID v4
  title: string;           // Task description
  type: TaskType;          // 'repetitive' (daily habit) | 'custom' (one-time date bound)
  targetDate: string;      // ISO Date String ('YYYY-MM-DD') or 'daily'
  assignedTime: string | null; // e.g., "14:00" or duration string
  status: TaskStatus;      // Current execution status
  createdAt: number;       // Timestamp (epoch ms)
  heading?: string;        // Optional group heading (e.g. "Work", "Fitness")
  notes?: string;          // Optional free-form notes
}
```

### 3. Persisted Storage Keys (`localStorage`)

| Key | Contents |
| :--- | :--- |
| `everyday_tasks` | `Task[]` — the active task list |
| `everyday_history` | `Record<taskId, Record<YYYY-MM-DD, TaskStatus>>` — historical states |
| `everyday_last_reset` | Last midnight-rollover date (`YYYY-MM-DD`) |
| `everyday_reminders` | `"on"` / `"off"` — reminder opt-in preference |
| `everyday_backlog_days` | Optional backlog look-back window override (1–365; default 14) |

All reads go through a crash-safe `safeParse()` helper and all writes through `safeSet()`, so a corrupt or unwritable entry degrades gracefully instead of throwing during boot or render.

### 2. Historical Execution Record
Historical states for repetitive tasks and historical overrides are stored in a key-value record:
```typescript
history: Record<string, Record<string, TaskStatus>>
// Format: { [taskId]: { [YYYY-MM-DD]: status } }
```

---

## 🔄 Core Algorithms & State Management

### 1. Daily Midnight Rollover Check (`useTaskStore.tsx`)
DayForge automatically resets repetitive tasks back to `'Not-Started'` when midnight arrives.

```typescript
useEffect(() => {
  const today = getTodayStr();
  if (lastResetDate !== today) {
    setTasks((prev) => 
      prev.map(t => t.type === 'repetitive' ? { ...t, status: 'Not-Started' } : t)
    );
    setLastResetDate(today);
  }
  
  const interval = setInterval(() => {
    const current = getTodayStr();
    if (lastResetDate !== current) {
      setTasks((prev) => 
        prev.map(t => t.type === 'repetitive' ? { ...t, status: 'Not-Started' } : t)
      );
      setLastResetDate(current);
    }
  }, 60000); // Poll every 60 seconds
  
  return () => clearInterval(interval);
}, [lastResetDate]);
```

### 2. Historical Backlog Generator Algorithm
The backlog engine inspects past tasks within a configurable look-back window (`getBacklogWindowDays()`, default **14**, overridable via the `everyday_backlog_days` storage key):
- **Custom Tasks**: Evaluates target dates strictly earlier than today that remain in `'Not-Started'` or `'In-Progress'` status.
- **Repetitive Tasks**: Iterates the window down to the task's creation date. If no `'Completed'` or `'On-Hold'` record exists for that past date, it flags an unresolved backlog instance.

```typescript
const getHistoricalBacklog = () => {
  const todayStr = getTodayStr();
  const todayDate = parseISO(todayStr);
  const windowDays = getBacklogWindowDays(); // default 14
  const backlog: { task: Task, pastDate: string }[] = [];

  tasks.forEach(t => {
    if (t.type === 'custom') {
      if (t.targetDate < todayStr && (t.status === 'Not-Started' || t.status === 'In-Progress')) {
        backlog.push({ task: t, pastDate: t.targetDate });
      }
    } else if (t.type === 'repetitive') {
      const createdDateStr = format(new Date(t.createdAt), 'yyyy-MM-dd');
      for (let i = 1; i <= windowDays; i++) {
        const pastDate = format(subDays(todayDate, i), 'yyyy-MM-dd');
        if (pastDate < createdDateStr) break;
        const statusOnPastDate = history[t.id]?.[pastDate] || 'Not-Started';
        if (statusOnPastDate === 'Not-Started' || statusOnPastDate === 'In-Progress') {
          backlog.push({ task: t, pastDate });
        }
      }
    }
  });
  return backlog.sort((a, b) => b.pastDate.localeCompare(a.pastDate));
};
```

### 3. Habit Streaks (`getStreak`)
For a repetitive task, walks backwards day-by-day counting consecutive `'Completed'` days. Today's *active* status is used for today; past days read from `history`. An unfinished **today** does not break a streak that is still alive from prior days (it is skipped, not counted).

### 4. Till-Date Compliance (`getTillDateCompliance`)
Aggregates completion across **every scheduled instance to date** — each custom task with `targetDate <= today`, plus **each past day of every repetitive habit** from its creation date to today. This makes the "Till-Date" metric reflect habits, not just one-off tasks.

### 5. Per-Task Overdue (`isTaskOverdue`)
A today instance is *overdue* when its status is `Not-Started` / `In-Progress` and either its `assignedTime` has passed, or — for tasks with no scheduled time — the end-of-day (18:00) fallback has passed.

### 6. Backup / Restore (`exportData` / `restoreData`)
`exportData()` serializes `{ app, version, exportedAt, tasks, history, lastResetDate }` to a JSON string (downloaded as a file). `restoreData()` validates the shape and replaces the entire in-memory dataset, which then persists via the normal effects. Deleting a task also prunes its `history[id]` to avoid orphaned records; **Undo** re-inserts a snapshot via `addExistingTask`.

### 7. Reminders
When enabled (and notification permission granted), a per-minute effect compares each today task's `assignedTime` to the current `HH:MM` and fires a de-duplicated `Notification` for any incomplete match. Reminders are client-side and fire only while a DayForge tab is open.

### 8. PWA / Offline
A hand-rolled service worker (`public/sw.js`) precaches the app shell and serves navigations network-first (falling back to the cached shell) and static assets stale-while-revalidate. It is registered from `main.tsx` **only in production** (`import.meta.env.PROD`).

---

## 🎨 Component Breakdown

| Component | Responsibility |
| :--- | :--- |
| **`Dashboard.tsx`** | Top-level grid, state handlers, minute ticker, grouping, **search**, **keyboard shortcuts**, **reminders**, **backup/restore**, and the **undo-delete** toast. |
| **`HeaderGadget.tsx`** | Renders **DailyMomentum** (SVG ring), **DualCompliance** (today vs. till-date incl. habits), **HeadingCompliance** (section progress), and **HistoricalBacklog** (quick action queue). |
| **`TaskCard.tsx`** | Task item with status menu (Edit/Delete, Escape-dismiss), completion checkbox, **streak badge**, **notes**, and non-color-only overdue cue. |
| **`TaskForm.tsx`** | Create **and edit** interface for title, type toggle, date, time, section heading, and **notes**; opens on the `N` shortcut. |
| **`MiniCalendar.tsx`** | Keyboard-accessible month datepicker with density indicators for scheduled days. |
| **`JSONImportModal.tsx`** | Lazy-loaded modal for pasting and validating structured JSON arrays (incl. `notes`). |

---

## 🔒 Security & Performance Considerations

1. **Input Sanitization**: JSON importer validates type, title strings, and enumeration bounds before mutating state.
2. **Crash-Safe Storage**: All `localStorage` access is wrapped (`safeParse` / `safeSet`) so corrupt or unwritable data never bricks boot or render.
3. **Local Storage Efficiency**: Uses normalized JSON serialization with minimal payload overhead (`< 100 KB` typical storage footprint).
4. **Render Optimization**: Task filtering and grouping use React `useMemo` to avoid redundant sorting on layout updates.
5. **Bundle Splitting**: `react`, `motion`, and `date-fns` are emitted as separately-cached vendor chunks; the import modal is `React.lazy`-loaded on first use.
6. **Privacy**: No backend and no telemetry — data stays in the browser unless the user explicitly exports a backup.
