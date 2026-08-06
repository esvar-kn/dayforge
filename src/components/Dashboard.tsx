import { useState, useMemo, useEffect, useRef, lazy, Suspense } from 'react';
import { useTaskStore } from '../store/useTaskStore';
import { getTodayStr } from '../utils/dateUtils';
import { TaskCard } from './TaskCard';
import { TaskForm } from './TaskForm';
import { DailyMomentum, DualCompliance, HistoricalBacklog, HeadingCompliance } from './HeaderGadget';
import { MiniCalendar } from './MiniCalendar';
// Lazy-loaded: the import modal ships in its own chunk, fetched only when first opened.
const JSONImportModal = lazy(() => import('./JSONImportModal').then(m => ({ default: m.JSONImportModal })));
import { Target, FileJson, Layers, Download, Upload, Bell, BellOff, Search, X } from 'lucide-react';
import { format, parseISO, addDays, subDays, isToday as isTodayFn } from 'date-fns';
import { AnimatePresence, motion } from 'motion/react';
import { Task } from '../types';

export function Dashboard() {
  const [currentDate, setCurrentDate] = useState<string>(getTodayStr());
  const [now, setNow] = useState(Date.now());
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [importMounted, setImportMounted] = useState(false);
  const [groupBy, setGroupBy] = useState<'none' | 'status' | 'time' | 'heading'>('heading');
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [undo, setUndo] = useState<{ task: Task; history?: Record<string, any> } | null>(null);
  const [query, setQuery] = useState('');
  const [formOpenSignal, setFormOpenSignal] = useState(0);
  const [remindersOn, setRemindersOn] = useState(() => {
    try {
      return localStorage.getItem('everyday_reminders') === 'on' && Notification?.permission === 'granted';
    } catch {
      return false;
    }
  });
  const { tasks: allTasks, getTasksForDate, updateTaskStatus, deleteTask, addExistingTask, exportData, restoreData, history } = useTaskStore();
  const restoreInputRef = useRef<HTMLInputElement>(null);
  const undoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const notifiedRef = useRef<Set<string>>(new Set());

  // Force re-render every minute to catch 6 PM escalation automatically
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(timer);
  }, []);

  // Reminders: when a scheduled task's assignedTime arrives and it isn't done, fire a browser notification.
  useEffect(() => {
    if (!remindersOn) return;
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
    const nowDate = new Date(now);
    const hhmm = `${String(nowDate.getHours()).padStart(2, '0')}:${String(nowDate.getMinutes()).padStart(2, '0')}`;
    const todayStr = getTodayStr();
    getTasksForDate(todayStr).forEach(t => {
      if (t.assignedTime === hhmm && t.status !== 'Completed') {
        const key = `${t.id}-${todayStr}-${hhmm}`;
        if (notifiedRef.current.has(key)) return;
        notifiedRef.current.add(key);
        new Notification('DayForge reminder', { body: t.title, tag: key });
      }
    });
  }, [now, remindersOn]);

  const toggleReminders = async () => {
    if (remindersOn) {
      setRemindersOn(false);
      try { localStorage.setItem('everyday_reminders', 'off'); } catch {}
      return;
    }
    if (typeof Notification === 'undefined') {
      window.alert('This browser does not support notifications.');
      return;
    }
    const perm = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
    if (perm === 'granted') {
      setRemindersOn(true);
      try { localStorage.setItem('everyday_reminders', 'on'); } catch {}
    } else {
      window.alert('Notification permission was denied. Enable it in your browser settings to use reminders.');
    }
  };

  // Global keyboard shortcuts: N = new task, T = today, ←/→ = prev/next day. Ignored while typing.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable)) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === 'n' || e.key === 'N') {
        e.preventDefault();
        setFormOpenSignal(s => s + 1);
      } else if (e.key === 't' || e.key === 'T') {
        setCurrentDate(getTodayStr());
      } else if (e.key === 'ArrowLeft') {
        setCurrentDate(d => format(subDays(parseISO(d), 1), 'yyyy-MM-dd'));
      } else if (e.key === 'ArrowRight') {
        setCurrentDate(d => format(addDays(parseISO(d), 1), 'yyyy-MM-dd'));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Delete with a 6-second Undo window instead of a permanent, unrecoverable removal.
  const handleDelete = (id: string) => {
    const snapshot = allTasks.find(t => t.id === id);
    if (!snapshot) return;
    const historySnapshot = history[id];
    deleteTask(id);
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    setUndo({ task: snapshot, history: historySnapshot });
    undoTimerRef.current = setTimeout(() => setUndo(null), 6000);
  };

  const handleUndoDelete = () => {
    if (!undo) return;
    addExistingTask(undo.task, undo.history);
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    setUndo(null);
  };

  useEffect(() => () => {
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
  }, []);

  const handleExport = () => {
    const blob = new Blob([exportData()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dayforge-backup-${getTodayStr()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleRestoreFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const confirmed = window.confirm(
        'Restore this backup? It will REPLACE all current tasks and history. Consider exporting a backup first.'
      );
      if (confirmed) {
        const result = restoreData(String(reader.result));
        window.alert(
          result.success
            ? `Restored ${result.taskCount} task(s) from backup.`
            : `Restore failed: ${result.error}`
        );
      }
      if (restoreInputRef.current) restoreInputRef.current.value = '';
    };
    reader.readAsText(file);
  };

  const allDateTasks = getTasksForDate(currentDate);
  const q = query.trim().toLowerCase();
  const tasks = q
    ? allDateTasks.filter(t =>
        t.title.toLowerCase().includes(q) ||
        (t.heading?.toLowerCase().includes(q) ?? false) ||
        (t.notes?.toLowerCase().includes(q) ?? false)
      )
    : allDateTasks;
  const isToday = isTodayFn(parseISO(currentDate));

  const goToToday = () => {
    setCurrentDate(getTodayStr());
  };

  const getTimeBlock = (timeStr: string | null) => {
    if (!timeStr || !timeStr.includes(':')) return 'Flexible / Duration';
    const hour = parseInt(timeStr.split(':')[0], 10);
    if (hour < 12) return 'Morning';
    if (hour < 17) return 'Afternoon';
    return 'Evening';
  };

  const groupedTasks = useMemo<Record<string, Task[]>>(() => {
    // Sort logic first
    const sorted = [...tasks].sort((a, b) => {
      if (a.status === 'Completed' && b.status !== 'Completed') return 1;
      if (a.status !== 'Completed' && b.status === 'Completed') return -1;
      // Sort by time if both exist
      if (a.assignedTime && b.assignedTime) {
          return a.assignedTime.localeCompare(b.assignedTime);
      }
      return 0;
    });

    if (groupBy === 'none') {
        return { 'All Tasks': sorted };
    }

    const groups: Record<string, Task[]> = {};
    sorted.forEach(t => {
        let key = 'Other';
        if (groupBy === 'status') {
            key = t.status;
        } else if (groupBy === 'time') {
            key = getTimeBlock(t.assignedTime);
        } else if (groupBy === 'heading') {
            key = t.heading || 'General';
        }
        if (!groups[key]) groups[key] = [];
        groups[key].push(t);
    });
    
    // Sort group keys if needed (e.g., Morning -> Afternoon -> Evening)
    const orderedGroups: Record<string, Task[]> = {};
    if (groupBy === 'time') {
        ['Morning', 'Afternoon', 'Evening', 'Flexible / Duration'].forEach(k => {
            if (groups[k]) orderedGroups[k] = groups[k];
        });
        return orderedGroups;
    }
    
    return groups;
  }, [tasks, groupBy]);

  return (
    <div className="min-h-screen bg-[#0A0A0B] text-slate-100 font-sans transition-colors p-4 md:p-6 flex flex-col">
      <div className="max-w-5xl mx-auto w-full flex-1 flex flex-col">
        
        {/* Top Navigation / Header */}
        <header className="flex items-center justify-between mb-6 h-12 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center font-bold text-xl shadow-lg shadow-indigo-500/20 text-white">D</div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-white leading-none">DayForge</h1>
              <p className="text-xs text-slate-500 mt-1 hidden sm:block">Hammer out habits, Forge your future</p>
            </div>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <button
                onClick={toggleReminders}
                aria-label={remindersOn ? 'Reminders on — click to disable' : 'Enable time-based reminders'}
                aria-pressed={remindersOn}
                title={remindersOn ? 'Reminders on — click to disable' : 'Enable time-based reminders'}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${remindersOn ? 'bg-indigo-600/20 text-indigo-400 hover:bg-indigo-600/30' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`}
            >
                {remindersOn ? <Bell className="w-4 h-4" aria-hidden="true" /> : <BellOff className="w-4 h-4" aria-hidden="true" />}
                <span className="hidden sm:inline">Reminders</span>
            </button>
            <button
                onClick={handleExport}
                aria-label="Download a backup of all tasks and history"
                title="Download a backup of all tasks & history"
                className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-800 text-xs font-semibold hover:bg-slate-700 transition-colors text-slate-300"
            >
                <Download className="w-4 h-4" aria-hidden="true" />
                <span className="hidden sm:inline">Backup</span>
            </button>
            <button
                onClick={() => restoreInputRef.current?.click()}
                aria-label="Restore from a backup file, replacing current data"
                title="Restore from a backup file (replaces current data)"
                className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-800 text-xs font-semibold hover:bg-slate-700 transition-colors text-slate-300"
            >
                <Upload className="w-4 h-4" aria-hidden="true" />
                <span className="hidden sm:inline">Restore</span>
            </button>
            <input
                ref={restoreInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleRestoreFile}
                className="hidden"
            />
            <button
                onClick={() => { setImportMounted(true); setIsImportOpen(true); }}
                aria-label="Bulk import tasks from JSON"
                title="Bulk import tasks from JSON"
                className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-800 text-xs font-semibold hover:bg-slate-700 transition-colors text-slate-300"
            >
                <FileJson className="w-4 h-4" aria-hidden="true" />
                <span className="hidden sm:inline">Import JSON</span>
            </button>
            <div className="text-right hidden sm:block">
              <p className="text-sm font-semibold text-slate-100">{format(now, "EEEE, MMM d, yyyy")}</p>
              <p className="text-xs text-slate-400">{format(now, "h:mm a")} (Local Time)</p>
            </div>
          </div>
        </header>

        {/* Main Content Layout */}
        <main className="flex-1 flex flex-col lg:flex-row gap-4 lg:gap-6 min-h-0 pb-6 lg:pb-0">
          
          {/* Left Column (70%) */}
          <div className="w-full lg:w-[70%] flex flex-col gap-4 lg:gap-6 lg:min-h-0 lg:overflow-hidden">
            
            {/* Top Header Block (Gadget 1, 2, 4) */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 shrink-0">
                <div className="bg-[#141417] border border-slate-800 rounded-3xl p-5 flex flex-col h-[240px]">
                    <DailyMomentum tasks={getTasksForDate(getTodayStr())} />
                </div>
                <div className="bg-[#141417] border border-slate-800 rounded-3xl p-5 flex flex-col h-[240px]">
                    <DualCompliance todayTasks={getTasksForDate(getTodayStr())} />
                </div>
                <div className="bg-[#141417] border border-slate-800 rounded-3xl p-5 flex flex-col h-[240px]">
                    <HeadingCompliance tasks={tasks} />
                </div>
            </div>

            {/* Main Body (Task Schedule) */}
            <div className="flex-1 bg-[#141417] border border-slate-800 rounded-3xl p-5 sm:p-6 flex flex-col overflow-hidden min-h-[500px] lg:min-h-0">
              <div className="flex flex-row items-center justify-between gap-3 mb-6 shrink-0">
                <div className="flex items-center gap-3">
                  <h2 className="text-xl font-bold truncate">{isToday ? "Today's Schedule" : "Schedule"}</h2>
                  {!isToday && (
                    <span className="hidden sm:inline-block px-2.5 py-1 bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 rounded-lg text-xs font-semibold whitespace-nowrap">
                      Viewing: {format(parseISO(currentDate), "MMM d, yyyy")}
                    </span>
                  )}
                </div>
                
                <div className="flex items-center gap-2 shrink-0">
                  <div className="flex items-center bg-slate-900 rounded-lg p-1 border border-slate-800">
                      <Layers className="w-3.5 h-3.5 ml-2 text-slate-500" aria-hidden="true" />
                      <select
                          value={groupBy}
                          onChange={e => setGroupBy(e.target.value as any)}
                          aria-label="Group tasks by"
                          className="bg-transparent border-none text-xs font-semibold text-slate-400 cursor-pointer focus:ring-0 outline-none px-2 py-1"
                      >
                          <option value="none">No Grouping</option>
                          <option value="status">By Status</option>
                          <option value="time">By Time Block</option>
                          <option value="heading">By Section Heading</option>
                      </select>
                  </div>
                  {!isToday && (
                    <button 
                      onClick={goToToday}
                      className="px-3 py-1.5 bg-indigo-600/20 text-indigo-400 border border-indigo-600/30 rounded-lg text-xs font-semibold hover:bg-indigo-600/30 transition-colors whitespace-nowrap"
                    >
                      Back to Today
                    </button>
                  )}
                </div>
              </div>
              
              <div className="relative mb-3 shrink-0">
                <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                <input
                  type="text"
                  value={query}
                  onChange={e => setQuery(e.target.value)}
                  aria-label="Search tasks"
                  placeholder="Search tasks by title, section, or notes…"
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-9 pr-9 py-2 text-sm text-slate-200 outline-none focus:border-indigo-500 placeholder:text-slate-500 transition-colors"
                />
                {query && (
                  <button
                    onClick={() => setQuery('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-500 hover:text-slate-300 rounded"
                    title="Clear search"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <TaskForm selectedDate={currentDate} editingTask={editingTask} onCancelEdit={() => setEditingTask(null)} openSignal={formOpenSignal} />

              <div className="flex-1 overflow-y-auto mt-4 pr-2 space-y-4 custom-scrollbar">
                <AnimatePresence mode="popLayout">
                  {Object.keys(groupedTasks).length === 0 ? (
                    <motion.div 
                      initial={{ opacity: 0 }} 
                      animate={{ opacity: 1 }}
                      className="text-center py-12 px-4 rounded-2xl border border-slate-800 border-dashed bg-slate-900/50"
                    >
                      <div className="w-12 h-12 mx-auto bg-slate-800 rounded-full flex items-center justify-center mb-3">
                        <Target className="w-6 h-6 text-slate-500" />
                      </div>
                      <h3 className="text-base font-medium text-slate-300 mb-1">{q ? 'No matching tasks' : 'No tasks for this day'}</h3>
                      <p className="text-sm text-slate-500">{q ? 'Try a different search term.' : 'Add a task above to get started.'}</p>
                    </motion.div>
                  ) : (
                    (Object.entries(groupedTasks) as [string, Task[]][]).map(([groupName, groupTasks]) => (
                      <motion.div layout key={groupName} className="space-y-2">
                          {groupBy !== 'none' && (
                              <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider pl-1 sticky top-0 bg-[#141417]/90 py-1 z-10 backdrop-blur-sm">
                                  {groupName} <span className="opacity-50 font-normal">({groupTasks.length})</span>
                              </h3>
                          )}
                          <div className="space-y-2">
                              {groupTasks.map(task => (
                                  <TaskCard
                                  key={`${task.id}-${currentDate}`}
                                  task={task}
                                  currentViewDate={currentDate}
                                  onStatusChange={updateTaskStatus}
                                  onDelete={handleDelete}
                                  onEdit={setEditingTask}
                                  />
                              ))}
                          </div>
                      </motion.div>
                    ))
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>
          
          {/* Right Column (30%) */}
          <div className="w-full lg:w-[30%] flex flex-col gap-4 lg:gap-6 lg:min-h-0 lg:overflow-hidden shrink-0 lg:shrink">
            
            {/* Top Header Block (Gadget 3) - Fixed Height */}
            <div className="bg-[#141417] border border-slate-800 rounded-3xl p-5 flex flex-col shrink-0 h-[240px]">
              <HistoricalBacklog />
            </div>

            {/* Calendar View */}
            <div className="flex-1 bg-[#141417] border border-slate-800 rounded-3xl p-6 flex flex-col overflow-hidden min-h-[400px] lg:min-h-0">
              <MiniCalendar currentDate={currentDate} onSelectDate={setCurrentDate} />
            </div>
          </div>
        </main>
      </div>
      
      {importMounted && (
        <Suspense fallback={null}>
          <JSONImportModal isOpen={isImportOpen} onClose={() => setIsImportOpen(false)} />
        </Suspense>
      )}

      {/* Undo-on-delete toast */}
      <AnimatePresence>
        {undo && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 bg-[#1c1c22] border border-slate-700 rounded-xl px-4 py-3 shadow-2xl"
          >
            <span className="text-sm text-slate-300">
              Deleted <span className="font-semibold text-slate-100">"{undo.task.title}"</span>
            </span>
            <button
              onClick={handleUndoDelete}
              className="text-sm font-bold text-indigo-400 hover:text-indigo-300 transition-colors"
            >
              Undo
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
