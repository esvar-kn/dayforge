import { createContext, useContext, useEffect, useState, ReactNode, useMemo } from 'react';
import { Task, TaskStatus } from '../types';
import { format, isToday as isTodayFn, parseISO, subDays, addDays } from 'date-fns';

interface TaskStore {
  tasks: Task[];
  addTask: (task: Omit<Task, 'id' | 'createdAt' | 'status'>) => void;
  updateTask: (id: string, updates: Partial<Omit<Task, 'id' | 'createdAt'>>) => void;
  addExistingTask: (task: Task, taskHistory?: Record<string, TaskStatus>) => void;
  updateTaskStatus: (id: string, date: string, status: TaskStatus) => void;
  deleteTask: (id: string) => void;
  getTasksForDate: (date: string) => Task[];
  importTasks: (jsonStr: string) => { success: boolean; count?: number; error?: string };
  getHistoricalBacklogCount: () => number;
  getHistoricalBacklog: () => { task: Task; pastDate: string }[];
  getStreak: (id: string) => number;
  getTillDateCompliance: () => { total: number; completed: number };
  rescheduleTask: (id: string, pastDate: string, newDate: string) => void;
  exportData: () => string;
  restoreData: (jsonStr: string) => { success: boolean; taskCount?: number; error?: string };
  history: Record<string, Record<string, TaskStatus>>; // taskId -> YYYY-MM-DD -> status
}

const TaskContext = createContext<TaskStore | null>(null);

// How many days back the backlog engine scans for unresolved past habit instances.
// Configurable via localStorage 'everyday_backlog_days' (1–365); defaults to 14.
const DEFAULT_BACKLOG_WINDOW_DAYS = 14;
function getBacklogWindowDays(): number {
  try {
    const v = parseInt(localStorage.getItem('everyday_backlog_days') || '', 10);
    return Number.isFinite(v) && v > 0 && v <= 365 ? v : DEFAULT_BACKLOG_WINDOW_DAYS;
  } catch {
    return DEFAULT_BACKLOG_WINDOW_DAYS;
  }
}

function getTodayStr() {
  return format(new Date(), 'yyyy-MM-dd');
}

// Crash-proof localStorage read: a corrupt or partial entry must never brick the app on boot.
function safeParse<T>(key: string, fallback: T): T {
  try {
    const saved = localStorage.getItem(key);
    if (saved == null) return fallback;
    return JSON.parse(saved) as T;
  } catch (e) {
    console.error(`DayForge: could not parse localStorage key "${key}", using fallback.`, e);
    return fallback;
  }
}

// Crash-proof localStorage write: quota-exceeded / private-mode errors must not throw during render effects.
function safeSet(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch (e) {
    console.error(`DayForge: could not write localStorage key "${key}".`, e);
  }
}

export function TaskProvider({ children }: { children: ReactNode }) {
  const [tasks, setTasks] = useState<Task[]>(() => {
    const parsed = safeParse<Task[]>('everyday_tasks', []);
    return Array.isArray(parsed) ? parsed : [];
  });

  const [history, setHistory] = useState<Record<string, Record<string, TaskStatus>>>(() => {
    const parsed = safeParse<Record<string, Record<string, TaskStatus>>>('everyday_history', {});
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  });

  const [lastResetDate, setLastResetDate] = useState<string>(() => {
    // Stored as a raw date string (not JSON), so read it directly with a guard.
    try {
      return localStorage.getItem('everyday_last_reset') || getTodayStr();
    } catch {
      return getTodayStr();
    }
  });

  useEffect(() => {
    safeSet('everyday_tasks', JSON.stringify(tasks));
  }, [tasks]);

  useEffect(() => {
    safeSet('everyday_history', JSON.stringify(history));
  }, [history]);

  useEffect(() => {
    safeSet('everyday_last_reset', lastResetDate);
  }, [lastResetDate]);

  // Daily reset check
  useEffect(() => {
    const today = getTodayStr();
    if (lastResetDate !== today) {
      setTasks((prev) => 
        prev.map(t => t.type === 'repetitive' ? { ...t, status: 'Not-Started' } : t)
      );
      setLastResetDate(today);
    }
    
    // Set up a timer to check for midnight crossover
    const interval = setInterval(() => {
      const current = getTodayStr();
      if (lastResetDate !== current) {
        setTasks((prev) => 
          prev.map(t => t.type === 'repetitive' ? { ...t, status: 'Not-Started' } : t)
        );
        setLastResetDate(current);
      }
    }, 60000); // check every minute
    
    return () => clearInterval(interval);
  }, [lastResetDate]);

  const addTask = (taskData: Omit<Task, 'id' | 'createdAt' | 'status'>) => {
    const newTask: Task = {
      ...taskData,
      id: crypto.randomUUID(),
      status: 'Not-Started',
      createdAt: Date.now(),
    };
    setTasks(prev => [...prev, newTask]);
  };

  // Edit an existing task's fields in place (title, type, targetDate, assignedTime, heading, status).
  const updateTask = (id: string, updates: Partial<Omit<Task, 'id' | 'createdAt'>>) => {
    setTasks(prev => prev.map(t => (t.id === id ? { ...t, ...updates } : t)));
  };

  // Re-insert a previously deleted task (keeping its original id/createdAt) and its history — used by Undo.
  const addExistingTask = (task: Task, taskHistory?: Record<string, TaskStatus>) => {
    setTasks(prev => (prev.some(t => t.id === task.id) ? prev : [...prev, task]));
    if (taskHistory) {
      setHistory(prev => ({ ...prev, [task.id]: taskHistory }));
    }
  };

  const importTasks = (jsonStr: string) => {
    try {
      const parsed = JSON.parse(jsonStr);
      if (!Array.isArray(parsed)) throw new Error("Import data must be a JSON array of tasks.");
      
      const newTasks: Task[] = [];
      parsed.forEach((item: any) => {
        if (!item.title) return; // Skip invalid
        const type = item.type === 'repetitive' ? 'repetitive' : 'custom';
        const targetDate = type === 'repetitive' ? 'daily' : (item.targetDate || getTodayStr());
        
        newTasks.push({
          id: crypto.randomUUID(),
          title: String(item.title).trim(),
          type,
          targetDate,
          assignedTime: item.assignedTime ? String(item.assignedTime) : null,
          status: ['Not-Started', 'In-Progress', 'On-Hold', 'Completed'].includes(item.status) ? item.status : 'Not-Started',
          createdAt: Date.now(),
          heading: item.heading ? String(item.heading).trim() : undefined,
          notes: item.notes ? String(item.notes).trim() : undefined,
        });
      });
      
      if (newTasks.length > 0) {
        setTasks(prev => [...prev, ...newTasks]);
      }
      return { success: true, count: newTasks.length };
    } catch (e) {
      return { success: false, error: (e as Error).message };
    }
  };

  const getHistoricalBacklogCount = () => {
    const todayStr = getTodayStr();
    const todayDate = parseISO(todayStr);
    const windowDays = getBacklogWindowDays();
    let count = 0;

    tasks.forEach(t => {
      if (t.type === 'custom') {
        if (t.targetDate < todayStr && (t.status === 'Not-Started' || t.status === 'In-Progress')) {
          count++;
        }
      } else if (t.type === 'repetitive') {
        // Look back up to the configured window or since creation to find unresolved past instances
        const createdDateStr = format(new Date(t.createdAt), 'yyyy-MM-dd');
        for (let i = 1; i <= windowDays; i++) {
            const pastDate = format(subDays(todayDate, i), 'yyyy-MM-dd');
            if (pastDate < createdDateStr) break;
            const statusOnPastDate = history[t.id]?.[pastDate] || 'Not-Started';
            if (statusOnPastDate === 'Not-Started' || statusOnPastDate === 'In-Progress') {
                count++;
            }
        }
      }
    });
    return count;
  };

  const getHistoricalBacklog = () => {
    const todayStr = getTodayStr();
    const todayDate = parseISO(todayStr);
    const windowDays = getBacklogWindowDays();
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

  // Current consecutive-day completion streak for a repetitive habit (today counts if done;
  // an unfinished today doesn't break a streak that's still alive from yesterday).
  const getStreak = (id: string) => {
    const task = tasks.find(t => t.id === id);
    if (!task || task.type !== 'repetitive') return 0;

    const todayStr = getTodayStr();
    const createdDateStr = format(new Date(task.createdAt), 'yyyy-MM-dd');
    let streak = 0;

    for (let i = 0; i < 366; i++) {
      const dayStr = format(subDays(new Date(), i), 'yyyy-MM-dd');
      if (dayStr < createdDateStr) break;
      const status = dayStr === todayStr ? task.status : history[id]?.[dayStr] || 'Not-Started';
      if (status === 'Completed') {
        streak++;
      } else if (dayStr === todayStr) {
        continue; // today not done yet — keep the streak alive from prior days
      } else {
        break;
      }
    }
    return streak;
  };

  // Till-date compliance across every scheduled instance to date — custom tasks AND each
  // past day of every repetitive habit (this is what makes the "Till-Date" metric honest).
  const getTillDateCompliance = () => {
    const todayStr = getTodayStr();
    const todayDate = parseISO(todayStr);
    let total = 0;
    let completed = 0;

    tasks.forEach(t => {
      if (t.type === 'custom') {
        if (t.targetDate <= todayStr) {
          total++;
          if (t.status === 'Completed') completed++;
        }
      } else {
        const createdDateStr = format(new Date(t.createdAt), 'yyyy-MM-dd');
        let cursor = parseISO(createdDateStr);
        while (cursor <= todayDate) {
          const dayStr = format(cursor, 'yyyy-MM-dd');
          total++;
          const status = dayStr === todayStr ? t.status : history[t.id]?.[dayStr] || 'Not-Started';
          if (status === 'Completed') completed++;
          cursor = addDays(cursor, 1);
        }
      }
    });
    return { total, completed };
  };

  const rescheduleTask = (id: string, pastDate: string, newDate: string) => {
    setTasks(prev => prev.map(t => {
      if (t.id === id && t.type === 'custom') {
        return { ...t, targetDate: newDate, status: 'Not-Started' };
      }
      return t;
    }));
    
    setHistory(prev => {
        const taskHistory = prev[id] || {};
        return {
            ...prev,
            [id]: {
                ...taskHistory,
                [pastDate]: 'On-Hold' 
            }
        };
    });
  };

  const updateTaskStatus = (id: string, date: string, status: TaskStatus) => {
    const today = getTodayStr();
    
    // Update active tasks array if we're interacting with today's instances
    // or if it's a custom task (since custom tasks have a fixed targetDate)
    setTasks(prev => prev.map(t => {
      if (t.id === id) {
        if (t.type === 'custom' || date === today) {
          return { ...t, status };
        }
      }
      return t;
    }));

    // Always record history for repetitive tasks and custom tasks for robustness
    setHistory(prev => {
      const taskHistory = prev[id] || {};
      return {
        ...prev,
        [id]: {
          ...taskHistory,
          [date]: status
        }
      };
    });
  };

  const deleteTask = (id: string) => {
    setTasks(prev => prev.filter(t => t.id !== id));
    // Also drop the task's history so orphaned records don't accumulate and bloat storage.
    setHistory(prev => {
      if (!prev[id]) return prev;
      const next = { ...prev };
      delete next[id];
      return next;
    });
  };

  // Serialize the full local dataset (tasks + history) for a downloadable backup.
  const exportData = () => {
    return JSON.stringify(
      {
        app: 'DayForge',
        version: 1,
        exportedAt: new Date().toISOString(),
        tasks,
        history,
        lastResetDate,
      },
      null,
      2
    );
  };

  // Replace the entire local dataset from a previously exported backup file.
  const restoreData = (jsonStr: string) => {
    try {
      const parsed = JSON.parse(jsonStr);
      if (!parsed || typeof parsed !== 'object') {
        throw new Error('Backup file is not a valid DayForge export.');
      }
      if (!Array.isArray(parsed.tasks)) {
        throw new Error('Backup is missing a valid "tasks" array.');
      }
      const restoredHistory =
        parsed.history && typeof parsed.history === 'object' && !Array.isArray(parsed.history)
          ? parsed.history
          : {};

      setTasks(parsed.tasks);
      setHistory(restoredHistory);
      if (typeof parsed.lastResetDate === 'string') {
        setLastResetDate(parsed.lastResetDate);
      }
      return { success: true, taskCount: parsed.tasks.length };
    } catch (e) {
      return { success: false, error: (e as Error).message };
    }
  };

  const getTasksForDate = (date: string) => {
    const today = getTodayStr();
    return tasks.filter(t => {
      if (t.type === 'custom') return t.targetDate === date;
      if (t.type === 'repetitive') {
        // Repetitive tasks show on all dates starting from their creation date
        const createdDate = format(new Date(t.createdAt), 'yyyy-MM-dd');
        return date >= createdDate;
      }
      return false;
    }).map(t => {
      // If we are looking at today, use the active status
      if (date === today && t.type === 'repetitive') {
        return t;
      }
      if (t.type === 'custom') {
        return t; // Custom task status is always accurate on its target date
      }
      // For past/future dates for repetitive tasks, look up history
      const historicalStatus = history[t.id]?.[date] || 'Not-Started';
      return { ...t, status: historicalStatus };
    });
  };

  return (
    <TaskContext.Provider value={{ tasks, addTask, updateTask, addExistingTask, updateTaskStatus, deleteTask, getTasksForDate, history, importTasks, getHistoricalBacklogCount, getHistoricalBacklog, getStreak, getTillDateCompliance, rescheduleTask, exportData, restoreData }}>
      {children}
    </TaskContext.Provider>
  );
}

export const useTaskStore = () => {
  const ctx = useContext(TaskContext);
  if (!ctx) throw new Error('useTaskStore must be used within TaskProvider');
  return ctx;
};
