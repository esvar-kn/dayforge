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
}
```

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
The backlog engine inspects past tasks up to 14 days in the past:
- **Custom Tasks**: Evaluates target dates strictly earlier than today that remain in `'Not-Started'` or `'In-Progress'` status.
- **Repetitive Tasks**: Iterates over the last 14 days down to the task's creation date. If no `'Completed'` or `'On-Hold'` record exists for that past date, it flags an unresolved backlog instance.

```typescript
const getHistoricalBacklog = () => {
  const todayStr = getTodayStr();
  const todayDate = parseISO(todayStr);
  const backlog: { task: Task, pastDate: string }[] = [];
  
  tasks.forEach(t => {
    if (t.type === 'custom') {
      if (t.targetDate < todayStr && (t.status === 'Not-Started' || t.status === 'In-Progress')) {
        backlog.push({ task: t, pastDate: t.targetDate });
      }
    } else if (t.type === 'repetitive') {
      const createdDateStr = format(new Date(t.createdAt), 'yyyy-MM-dd');
      for (let i = 1; i <= 14; i++) {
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

---

## 🎨 Component Breakdown

| Component | Responsibility |
| :--- | :--- |
| **`Dashboard.tsx`** | Top-level grid container, state handlers, time interval ticker, and view filter dropdowns. |
| **`HeaderGadget.tsx`** | Renders **DailyMomentum** (SVG ring), **DualCompliance** (today vs. history bar gauges), **HeadingCompliance** (section progress), and **HistoricalBacklog** (quick action queue). |
| **`TaskCard.tsx`** | Task item renderer with status dropdown, strike-through completion styling, missed window alerts, and motion transitions. |
| **`TaskForm.tsx`** | Creation interface for title, task type toggle, target date picker, time input, and section heading assignment. |
| **`MiniCalendar.tsx`** | Month view datepicker with indicators highlighting days with scheduled tasks. |
| **`JSONImportModal.tsx`** | Modal layer for pasting and validating structured JSON arrays. |

---

## 🔒 Security & Performance Considerations

1. **Input Sanitization**: JSON importer validates type, title strings, and enumeration bounds before mutating state.
2. **Local Storage Efficiency**: Uses normalized JSON serialization with minimal payload overhead (`< 100 KB` typical storage footprint).
3. **Render Optimization**: Task filtering and grouping operations use React `useMemo` hooks to eliminate redundant sorting on layout updates.
