import { MoreVertical, Play, CheckCircle, PauseCircle, Circle, Flame, Pencil, AlertTriangle } from 'lucide-react';
import { Task, TaskStatus } from '../types';
import { cn } from '../utils/cn';
import { formatTime, isTaskOverdue, getTodayStr } from '../utils/dateUtils';
import { useTaskStore } from '../store/useTaskStore';
import { motion, AnimatePresence } from 'motion/react';
import { useEffect, useState } from 'react';

interface TaskCardProps {
  key?: string | number;
  task: Task;
  currentViewDate: string;
  onStatusChange: (id: string, date: string, status: TaskStatus) => void;
  onDelete: (id: string) => void;
  onEdit: (task: Task) => void;
}

const statusConfig: Record<TaskStatus, { icon: any; color: string; bg: string; text: string }> = {
  'Not-Started': { icon: Circle, color: 'text-slate-400', bg: 'bg-slate-100 dark:bg-slate-800', text: 'text-slate-600 dark:text-slate-300' },
  'In-Progress': { icon: Play, color: 'text-blue-500', bg: 'bg-blue-50 dark:bg-blue-900/20', text: 'text-blue-700 dark:text-blue-300' },
  'On-Hold': { icon: PauseCircle, color: 'text-amber-500', bg: 'bg-amber-50 dark:bg-amber-900/20', text: 'text-amber-700 dark:text-amber-300' },
  'Completed': { icon: CheckCircle, color: 'text-green-500', bg: 'bg-green-50 dark:bg-green-900/20', text: 'text-green-700 dark:text-green-300' },
};

export function TaskCard({ task, currentViewDate, onStatusChange, onDelete, onEdit }: TaskCardProps) {
  const [showDropdown, setShowDropdown] = useState(false);
  const { getStreak } = useTaskStore();

  // Close the status menu on Escape for keyboard users.
  useEffect(() => {
    if (!showDropdown) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowDropdown(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showDropdown]);

  const isToday = currentViewDate === getTodayStr();
  const overdue = isToday && isTaskOverdue(currentViewDate, task.status, task.type, task.assignedTime);
  const streak = task.type === 'repetitive' ? getStreak(task.id) : 0;
  const config = statusConfig[task.status];
  const Icon = config.icon;

  const handleStatusChange = (status: TaskStatus) => {
    onStatusChange(task.id, currentViewDate, status);
    setShowDropdown(false);
  };

  return (
    <motion.div 
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className={cn(
        "relative flex items-center justify-between p-4 rounded-2xl border transition-all",
        overdue 
          ? "bg-orange-500/5 border-orange-500/20" 
          : task.status === 'Completed'
          ? "bg-indigo-500/5 border-indigo-500/20"
          : "bg-slate-900/50 border-slate-800 opacity-80 hover:opacity-100"
      )}
    >
      <div className="flex items-center gap-4 flex-1 overflow-hidden">
        <button
          onClick={() => handleStatusChange(task.status === 'Completed' ? 'Not-Started' : 'Completed')}
          aria-label={task.status === 'Completed' ? `Mark "${task.title}" as not started` : `Mark "${task.title}" as completed`}
          aria-pressed={task.status === 'Completed'}
          className={cn(
            "w-5 h-5 rounded border-2 flex items-center justify-center shrink-0 transition-colors",
            overdue
              ? "border-orange-500"
              : task.status === 'Completed'
              ? "border-indigo-500 bg-indigo-500 text-white"
              : "border-slate-700"
          )}
        >
          {task.status === 'Completed' && <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20"><path d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"></path></svg>}
        </button>
        
        <div className="flex flex-col flex-1 truncate pr-2">
          <div className="flex items-center gap-2">
            <h4 className={cn(
              "font-semibold truncate",
              task.status === 'Completed' ? "line-through text-slate-500" : (overdue ? "text-slate-100" : "text-slate-300")
            )}>
              {task.title}
            </h4>
            {overdue && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-orange-500 text-black text-[10px] font-black rounded uppercase shrink-0">
                <AlertTriangle className="w-3 h-3" aria-hidden="true" />
                Missed Window
              </span>
            )}
          </div>
          
          <div className="flex items-center gap-1 mt-0.5 text-xs text-slate-500">
            {task.type === 'repetitive' ? (
              <span>Repetitive</span>
            ) : (
              <span>Custom</span>
            )}
            
            {task.assignedTime && (
              <>
                <span>•</span>
                <span>Due {formatTime(task.assignedTime)}</span>
              </>
            )}

            {streak > 0 && (
              <>
                <span>•</span>
                <span className="inline-flex items-center gap-0.5 text-orange-400 font-semibold" title={`${streak}-day streak`}>
                  <Flame className="w-3 h-3" /> {streak}
                </span>
              </>
            )}
          </div>

          {task.notes && (
            <p className={cn(
              "text-xs mt-1 truncate",
              task.status === 'Completed' ? "text-slate-600" : "text-slate-400"
            )} title={task.notes}>
              {task.notes}
            </p>
          )}
        </div>
      </div>

      <div className="relative shrink-0">
        <button
          onClick={() => setShowDropdown(!showDropdown)}
          aria-label={`Change status or edit "${task.title}" — currently ${task.status}`}
          aria-haspopup="menu"
          aria-expanded={showDropdown}
          className={cn(
            "flex items-center gap-1 bg-transparent border-none text-xs font-bold cursor-pointer focus:ring-0 outline-none transition-colors",
            overdue ? "text-orange-400" : (task.status === 'Completed' ? "text-indigo-400" : "text-slate-500")
          )}
        >
          {task.status}
          <MoreVertical className="w-3 h-3 opacity-50" aria-hidden="true" />
        </button>

        <AnimatePresence>
          {showDropdown && (
            <motion.div
              role="menu"
              aria-label={`Actions for ${task.title}`}
              initial={{ opacity: 0, y: 5, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 5, scale: 0.95 }}
              transition={{ duration: 0.15 }}
              className="absolute right-0 top-full mt-2 w-32 bg-[#141417] rounded-xl shadow-xl border border-slate-800 overflow-hidden z-20"
            >
              {(Object.keys(statusConfig) as TaskStatus[]).map((status) => (
                <button
                  key={status}
                  onClick={() => handleStatusChange(status)}
                  className="flex w-full items-center px-3 py-2 text-xs font-semibold text-left hover:bg-slate-800 text-slate-300"
                >
                  {status}
                </button>
              ))}
              <div className="h-px bg-slate-800 my-1" />
              <button
                onClick={() => { onEdit(task); setShowDropdown(false); }}
                className="flex w-full items-center gap-2 px-3 py-2 text-xs font-semibold text-left text-slate-300 hover:bg-slate-800"
              >
                <Pencil className="w-3 h-3" /> Edit
              </button>
              <button
                onClick={() => { onDelete(task.id); setShowDropdown(false); }}
                className="flex w-full items-center px-3 py-2 text-xs font-semibold text-left text-red-500 hover:bg-red-500/10"
              >
                Delete
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      
      {showDropdown && (
        <div 
          className="fixed inset-0 z-10" 
          onClick={() => setShowDropdown(false)} 
        />
      )}
    </motion.div>
  );
}
