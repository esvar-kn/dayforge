import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { format, startOfMonth, endOfMonth, startOfWeek, endOfWeek, eachDayOfInterval, isSameMonth, isSameDay, addMonths, subMonths, parseISO, isToday } from 'date-fns';
import { cn } from '../utils/cn';
import { useTaskStore } from '../store/useTaskStore';
import { getTodayStr } from '../utils/dateUtils';

interface MiniCalendarProps {
  currentDate: string; // ISO string YYYY-MM-DD
  onSelectDate: (date: string) => void;
}

export function MiniCalendar({ currentDate, onSelectDate }: MiniCalendarProps) {
  const selectedDate = parseISO(currentDate);
  const [viewDate, setViewDate] = useState(startOfMonth(selectedDate));
  const { getTasksForDate } = useTaskStore();

  const monthStart = startOfMonth(viewDate);
  const monthEnd = endOfMonth(monthStart);
  const startDate = startOfWeek(monthStart, { weekStartsOn: 1 });
  const endDate = endOfWeek(monthEnd, { weekStartsOn: 1 });
  
  const dateFormat = "yyyy-MM-dd";
  const days = eachDayOfInterval({
    start: startDate,
    end: endDate
  });

  const nextMonth = () => {
    setViewDate(addMonths(viewDate, 1));
  };
  const prevMonth = () => {
    setViewDate(subMonths(viewDate, 1));
  };

  return (
    <div className="flex flex-col h-full w-full">
      <div className="flex justify-between items-center mb-4">
        <h3 className="font-bold text-slate-100">{format(viewDate, 'MMMM yyyy')}</h3>
        <div className="flex gap-2 text-slate-500">
          <button onClick={prevMonth} aria-label="Previous month" className="p-1.5 hover:text-white hover:bg-slate-800 rounded-lg transition-colors">
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
          </button>
          <button onClick={nextMonth} aria-label="Next month" className="p-1.5 hover:text-white hover:bg-slate-800 rounded-lg transition-colors">
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
      
      <div className="hidden sm:grid grid-cols-7 gap-2 text-center text-[10px] font-bold text-slate-500 mb-2">
        <span>M</span><span>T</span><span>W</span><span>T</span><span>F</span><span>S</span><span>S</span>
      </div>
      
      <div className="flex overflow-x-auto sm:grid sm:grid-cols-7 gap-2 sm:gap-y-3 sm:gap-x-2 pb-2 sm:pb-0 snap-x custom-scrollbar">
        {days.map(day => {
          const dayStr = format(day, dateFormat);
          const isSelected = isSameDay(day, selectedDate);
          const isCurrentMonth = isSameMonth(day, monthStart);
          const isDayToday = isToday(day);
          
          const tasksOnDay = getTasksForDate(dayStr);
          const hasTasks = tasksOnDay.length > 0;
          const allCompleted = hasTasks && tasksOnDay.every(t => t.status === 'Completed');
          const isPast = dayStr < getTodayStr();
          const hasOverdue = hasTasks && !allCompleted && (isPast || (isDayToday && new Date().getHours() >= 18));
          const densityDots = Math.min(tasksOnDay.length, 3);

          return (
            <div
              key={day.toString()}
              role="button"
              tabIndex={0}
              aria-label={`${format(day, 'EEEE, MMMM d, yyyy')}${hasTasks ? `, ${tasksOnDay.length} task${tasksOnDay.length === 1 ? '' : 's'}` : ', no tasks'}`}
              aria-pressed={isSelected}
              onClick={() => onSelectDate(dayStr)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectDate(dayStr);
                }
              }}
              className={cn(
                "relative h-14 w-12 shrink-0 sm:h-9 sm:w-auto flex flex-col items-center justify-center text-xs cursor-pointer rounded-xl sm:rounded-lg transition-all snap-center outline-none focus-visible:ring-2 focus-visible:ring-indigo-500",
                !isCurrentMonth ? "hidden sm:flex text-slate-600 hover:text-slate-400" : "flex text-slate-300 hover:bg-slate-800",
                isSelected && "font-bold bg-indigo-600/20 border border-indigo-600/40 text-white shadow-sm"
              )}
            >
              <span className="sm:hidden mb-1 text-[10px] text-slate-500 uppercase font-medium">{format(day, 'EEE')}</span>
              <span className={cn(isDayToday && !isSelected && "text-indigo-400 font-bold", "text-sm sm:text-xs")}>{format(day, 'd')}</span>
              {hasTasks && (
                <div className="absolute bottom-1 sm:bottom-1 flex gap-0.5">
                  {Array.from({length: densityDots}).map((_, i) => (
                    <div key={i} className={cn(
                      "w-1 h-1 rounded-full",
                      hasOverdue ? "bg-rose-500" : (allCompleted ? "bg-green-500" : "bg-indigo-500")
                    )} />
                  ))}
                </div>
              )}
            </div>
          )
        })}
      </div>
      
      <div className="mt-auto pt-4 border-t border-slate-800 flex-1 overflow-hidden flex flex-col">
        <p className="text-xs text-slate-500 mb-2 font-medium">Selected: {format(selectedDate, 'MMMM d')}</p>
        <div className="overflow-y-auto custom-scrollbar flex-1 pr-1 space-y-1">
          {(() => {
            const tasks = getTasksForDate(currentDate);
            if (tasks.length === 0) return <p className="text-sm text-slate-400 italic">No tasks scheduled</p>;
            const incomplete = tasks.filter(t => t.status !== 'Completed');
            if (incomplete.length === 0) return <p className="text-sm text-green-400 font-medium">All tasks completed!</p>;
            return (
              <>
                {incomplete.map(t => (
                  <p key={t.id} className="text-sm font-medium text-slate-300 truncate">- {t.title}</p>
                ))}
              </>
            )
          })()}
        </div>
      </div>
    </div>
  );
}
