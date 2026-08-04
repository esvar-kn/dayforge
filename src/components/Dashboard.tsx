import { useState, useMemo, useEffect } from 'react';
import { useTaskStore } from '../store/useTaskStore';
import { getTodayStr } from '../utils/dateUtils';
import { TaskCard } from './TaskCard';
import { TaskForm } from './TaskForm';
import { DailyMomentum, DualCompliance, HistoricalBacklog, HeadingCompliance } from './HeaderGadget';
import { MiniCalendar } from './MiniCalendar';
import { JSONImportModal } from './JSONImportModal';
import { Target, FileJson, Layers } from 'lucide-react';
import { format, parseISO, addDays, subDays, isToday as isTodayFn } from 'date-fns';
import { AnimatePresence, motion } from 'motion/react';
import { Task } from '../types';

export function Dashboard() {
  const [currentDate, setCurrentDate] = useState<string>(getTodayStr());
  const [now, setNow] = useState(Date.now());
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [groupBy, setGroupBy] = useState<'none' | 'status' | 'time' | 'heading'>('heading');
  const { getTasksForDate, updateTaskStatus, deleteTask } = useTaskStore();
  
  // Force re-render every minute to catch 6 PM escalation automatically
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(timer);
  }, []);

  const tasks = getTasksForDate(currentDate);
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
          <div className="flex items-center gap-4 sm:gap-6">
            <button 
                onClick={() => setIsImportOpen(true)}
                className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-800 text-xs font-semibold hover:bg-slate-700 transition-colors text-slate-300"
            >
                <FileJson className="w-4 h-4" />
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
                    <DualCompliance allTasks={useTaskStore().tasks} todayTasks={getTasksForDate(getTodayStr())} />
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
                      <Layers className="w-3.5 h-3.5 ml-2 text-slate-500" />
                      <select 
                          value={groupBy}
                          onChange={e => setGroupBy(e.target.value as any)}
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
              
              <TaskForm selectedDate={currentDate} />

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
                      <h3 className="text-base font-medium text-slate-300 mb-1">No tasks for this day</h3>
                      <p className="text-sm text-slate-500">Add a task above to get started.</p>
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
                                  onDelete={deleteTask}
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
      
      <JSONImportModal isOpen={isImportOpen} onClose={() => setIsImportOpen(false)} />
    </div>
  );
}
