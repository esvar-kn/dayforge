import { Check, CalendarDays, TrendingUp, BarChart3, Activity } from 'lucide-react';
import { motion } from 'motion/react';
import { useTaskStore } from '../store/useTaskStore';
import { getTodayStr } from '../utils/dateUtils';
import { format, parseISO } from 'date-fns';
import { Task } from '../types';

export function DailyMomentum({ tasks }: { tasks: Task[] }) {
  const completedCount = tasks.filter(t => t.status === 'Completed').length;
  const totalCount = tasks.length;
  const percentage = totalCount === 0 ? 0 : Math.round((completedCount / totalCount) * 100);

  const radius = 36;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (percentage / 100) * circumference;

  return (
    <div className="flex flex-col h-full items-center justify-center relative">
      <div className="absolute top-0 left-0 w-full flex items-center gap-2">
        <Activity className="w-4 h-4 text-indigo-400" />
        <h3 className="text-slate-400 text-xs font-bold uppercase tracking-wider">Today's Momentum</h3>
      </div>
      <div className="relative flex items-center justify-center w-28 h-28 mt-4">
        <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
          <circle className="text-slate-800" strokeWidth="8" stroke="currentColor" fill="transparent" r={radius} cx="50" cy="50" />
          <motion.circle className="text-indigo-500" strokeWidth="8" strokeDasharray={circumference} strokeLinecap="round" stroke="currentColor" fill="transparent" r={radius} cx="50" cy="50"
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset }}
            transition={{ duration: 1, ease: "easeOut" }}
          />
        </svg>
        <div className="absolute flex flex-col items-center justify-center text-center">
          <span className="text-2xl font-bold text-slate-100">{percentage}%</span>
        </div>
      </div>
      <div className="mt-3 text-center">
        <p className="text-slate-400 text-xs font-medium">{completedCount} of {totalCount} Completed</p>
      </div>
    </div>
  );
}

export function DualCompliance({ allTasks, todayTasks }: { allTasks: Task[], todayTasks: Task[] }) {
  const today = getTodayStr();
  
  const todayTotal = todayTasks.length;
  const todayCompleted = todayTasks.filter(t => t.status === 'Completed').length;
  const todayPercentage = todayTotal === 0 ? 0 : Math.round((todayCompleted / todayTotal) * 100);

  const customTasksToDate = allTasks.filter(t => t.type === 'custom' && t.targetDate <= today);
  const histTotal = customTasksToDate.length;
  const histCompleted = customTasksToDate.filter(t => t.status === 'Completed').length;
  const histPercentage = histTotal === 0 ? 0 : Math.round((histCompleted / histTotal) * 100);

  return (
    <div className="flex flex-col h-full relative">
      <div className="flex items-center gap-2 mb-3 shrink-0">
        <TrendingUp className="w-4 h-4 text-green-400" />
        <h3 className="text-slate-400 text-xs font-bold uppercase tracking-wider">Compliance</h3>
      </div>
      
      <div className="flex-1 flex flex-col justify-center gap-2 min-h-0">
        <div className="bg-slate-900/40 rounded-xl p-2.5 sm:p-3 border border-slate-800/50 flex flex-col justify-center flex-1 min-h-0 overflow-hidden">
          <div className="flex justify-between items-center mb-1 shrink-0">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Today</span>
              <span className="text-xs font-bold text-slate-200">{todayCompleted}/{todayTotal}</span>
          </div>
          <div className="flex items-end gap-2 mb-1.5 shrink-0">
              <span className="text-lg sm:text-xl font-bold text-indigo-400 leading-none">{todayPercentage}%</span>
          </div>
          <div className="h-1 w-full bg-slate-800 rounded-full overflow-hidden shrink-0">
            <motion.div className="h-full bg-indigo-500 rounded-full" initial={{ width: 0 }} animate={{ width: `${todayPercentage}%` }} transition={{ duration: 1, ease: "easeOut" }} />
          </div>
        </div>
        
        <div className="bg-slate-900/40 rounded-xl p-2.5 sm:p-3 border border-slate-800/50 flex flex-col justify-center flex-1 min-h-0 overflow-hidden">
          <div className="flex justify-between items-center mb-1 shrink-0">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Till-Date</span>
              <span className="text-xs font-bold text-slate-200">{histCompleted}/{histTotal}</span>
          </div>
          <div className="flex items-end gap-2 mb-1.5 shrink-0">
              <span className="text-lg sm:text-xl font-bold text-green-400 leading-none">{histPercentage}%</span>
          </div>
          <div className="h-1 w-full bg-slate-800 rounded-full overflow-hidden shrink-0">
            <motion.div className="h-full bg-green-500 rounded-full" initial={{ width: 0 }} animate={{ width: `${histPercentage}%` }} transition={{ duration: 1, ease: "easeOut" }} />
          </div>
        </div>
      </div>
    </div>
  );
}

export function HistoricalBacklog() {
  const { getHistoricalBacklog, updateTaskStatus, rescheduleTask } = useTaskStore();
  const backlog = getHistoricalBacklog();
  const today = getTodayStr();

  return (
    <div className="flex flex-col h-full relative">
      <div className="flex items-center justify-between mb-4 shrink-0">
        <div className="flex items-center gap-2">
            <CalendarDays className="w-4 h-4 text-rose-400" />
            <h3 className="text-slate-400 text-xs font-bold uppercase tracking-wider">Pending Backlog</h3>
        </div>
        <span className="px-2 py-0.5 bg-rose-500/10 text-rose-400 text-[10px] font-bold rounded-full">{backlog.length}</span>
      </div>
      
      {backlog.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center pb-4">
            <Check className="w-6 h-6 text-slate-600 mb-2" />
            <p className="text-xs text-slate-400">No past tasks pending.</p>
          </div>
      ) : (
          <div className="flex-1 overflow-y-auto custom-scrollbar pr-1.5 space-y-2">
            {backlog.map(({ task, pastDate }) => (
              <div key={`${task.id}-${pastDate}`} className="bg-slate-900/50 hover:bg-slate-800 transition-colors border border-slate-800 rounded-xl p-3 flex flex-col gap-2 lg:gap-1.5 group">
                <div className="flex justify-between items-start gap-2">
                  <h4 className="text-sm lg:text-xs font-semibold text-slate-200 truncate" title={task.title}>{task.title}</h4>
                  <span className="shrink-0 px-1.5 py-0.5 bg-slate-800 text-slate-400 text-[10px] lg:text-[9px] rounded uppercase">{format(parseISO(pastDate), 'MMM d')}</span>
                </div>
                <div className="flex items-center gap-1.5 lg:opacity-0 group-hover:opacity-100 transition-opacity">
                  <button onClick={() => updateTaskStatus(task.id, pastDate, 'Completed')} className="flex-1 py-1.5 lg:py-1 bg-green-500/10 hover:bg-green-500/20 text-green-500 rounded lg:rounded-md text-[10px] font-bold transition-colors">
                    Resolve
                  </button>
                  <button onClick={() => rescheduleTask(task.id, pastDate, today)} className="flex-1 py-1.5 lg:py-1 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-400 rounded lg:rounded-md text-[10px] font-bold transition-colors">
                    To Today
                  </button>
                  <button onClick={() => updateTaskStatus(task.id, pastDate, 'On-Hold')} className="flex-1 py-1.5 lg:py-1 bg-amber-500/10 hover:bg-amber-500/20 text-amber-500 rounded lg:rounded-md text-[10px] font-bold transition-colors">
                    Defer
                  </button>
                </div>
              </div>
            ))}
          </div>
      )}
    </div>
  );
}

export function HeadingCompliance({ tasks }: { tasks: Task[] }) {
  const groups: Record<string, { total: number, completed: number }> = {};
  
  tasks.forEach(t => {
    const heading = t.heading || 'General';
    if (!groups[heading]) groups[heading] = { total: 0, completed: 0 };
    groups[heading].total++;
    if (t.status === 'Completed') groups[heading].completed++;
  });

  const groupEntries = Object.entries(groups).sort((a, b) => b[1].total - a[1].total);

  return (
    <div className="flex flex-col h-full relative">
      <div className="flex items-center gap-2 mb-4 shrink-0">
        <BarChart3 className="w-4 h-4 text-amber-400" />
        <h3 className="text-slate-400 text-xs font-bold uppercase tracking-wider">Group Status</h3>
      </div>
      
      {groupEntries.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center pb-4">
            <p className="text-xs text-slate-400">No tasks for selected date.</p>
          </div>
      ) : (
          <div className="flex-1 overflow-y-auto custom-scrollbar pr-1.5 space-y-3">
            {groupEntries.map(([heading, stats]) => {
                const percentage = Math.round((stats.completed / stats.total) * 100);
                return (
                    <div key={heading} className="flex flex-col gap-1.5">
                        <div className="flex justify-between items-end">
                            <span className="text-xs font-semibold text-slate-300 truncate pr-2" title={heading}>{heading}</span>
                            <span className="text-[10px] text-slate-500 font-bold">{stats.completed}/{stats.total}</span>
                        </div>
                        <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden shrink-0">
                            <motion.div 
                                className="h-full bg-amber-500 rounded-full"
                                initial={{ width: 0 }}
                                animate={{ width: `${percentage}%` }}
                                transition={{ duration: 0.5, ease: "easeOut" }}
                            />
                        </div>
                    </div>
                )
            })}
          </div>
      )}
    </div>
  );
}
