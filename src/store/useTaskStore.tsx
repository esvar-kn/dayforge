import { createContext, useContext, useEffect, useState, ReactNode, useMemo } from 'react';
import { Task, TaskStatus } from '../types';
import { format, isToday as isTodayFn, parseISO, subDays } from 'date-fns';

interface TaskStore {
  tasks: Task[];
  addTask: (task: Omit<Task, 'id' | 'createdAt' | 'status'>) => void;
  updateTaskStatus: (id: string, date: string, status: TaskStatus) => void;
  deleteTask: (id: string) => void;
  getTasksForDate: (date: string) => Task[];
  importTasks: (jsonStr: string) => { success: boolean; count?: number; error?: string };
  getHistoricalBacklogCount: () => number;
  getHistoricalBacklog: () => { task: Task; pastDate: string }[];
  rescheduleTask: (id: string, pastDate: string, newDate: string) => void;
  history: Record<string, Record<string, TaskStatus>>; // taskId -> YYYY-MM-DD -> status
}

const TaskContext = createContext<TaskStore | null>(null);

function getTodayStr() {
  return format(new Date(), 'yyyy-MM-dd');
}

export function TaskProvider({ children }: { children: ReactNode }) {
  const [tasks, setTasks] = useState<Task[]>(() => {
    const saved = localStorage.getItem('everyday_tasks');
    return saved ? JSON.parse(saved) : [];
  });
  
  const [history, setHistory] = useState<Record<string, Record<string, TaskStatus>>>(() => {
    const saved = localStorage.getItem('everyday_history');
    return saved ? JSON.parse(saved) : {};
  });

  const [lastResetDate, setLastResetDate] = useState<string>(() => {
    return localStorage.getItem('everyday_last_reset') || getTodayStr();
  });

  useEffect(() => {
    localStorage.setItem('everyday_tasks', JSON.stringify(tasks));
  }, [tasks]);

  useEffect(() => {
    localStorage.setItem('everyday_history', JSON.stringify(history));
  }, [history]);

  useEffect(() => {
    localStorage.setItem('everyday_last_reset', lastResetDate);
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
    let count = 0;
    
    tasks.forEach(t => {
      if (t.type === 'custom') {
        if (t.targetDate < todayStr && (t.status === 'Not-Started' || t.status === 'In-Progress')) {
          count++;
        }
      } else if (t.type === 'repetitive') {
        // Look back up to 14 days or since creation to find unresolved past instances
        const createdDateStr = format(new Date(t.createdAt), 'yyyy-MM-dd');
        for (let i = 1; i <= 14; i++) {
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
    <TaskContext.Provider value={{ tasks, addTask, updateTaskStatus, deleteTask, getTasksForDate, history, importTasks, getHistoricalBacklogCount, getHistoricalBacklog, rescheduleTask }}>
      {children}
    </TaskContext.Provider>
  );
}

export const useTaskStore = () => {
  const ctx = useContext(TaskContext);
  if (!ctx) throw new Error('useTaskStore must be used within TaskProvider');
  return ctx;
};
