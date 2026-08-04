import React, { useState, useEffect } from 'react';
import { useTaskStore } from '../store/useTaskStore';
import { Plus } from 'lucide-react';
import { motion } from 'motion/react';

interface TaskFormProps {
  selectedDate: string;
}

export function TaskForm({ selectedDate }: TaskFormProps) {
  const { addTask } = useTaskStore();
  const [isOpen, setIsOpen] = useState(false);
  
  const [title, setTitle] = useState('');
  const [type, setType] = useState<'repetitive' | 'custom'>('custom');
  const [targetDate, setTargetDate] = useState(selectedDate);
  const [assignedTime, setAssignedTime] = useState('');
  const [heading, setHeading] = useState('');

  useEffect(() => {
    if (!isOpen) {
      setTargetDate(selectedDate);
    }
  }, [selectedDate, isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    addTask({
      title: title.trim(),
      type,
      targetDate: type === 'repetitive' ? 'daily' : targetDate,
      assignedTime: assignedTime || null,
      heading: heading.trim() || undefined,
    });

    setTitle('');
    setAssignedTime('');
    setHeading('');
    setIsOpen(false);
  };

  return (
    <div className="mb-2 shrink-0">
      {!isOpen ? (
        <button
          onClick={() => setIsOpen(true)}
          className="flex w-full items-center justify-center gap-2 py-3 border-2 border-dashed border-slate-700 bg-slate-800/30 rounded-xl text-slate-400 hover:text-slate-200 hover:border-slate-500 hover:bg-slate-800/80 transition-colors font-medium text-sm"
        >
          <Plus className="w-4 h-4" />
          Quick Add Task
        </button>
      ) : (
        <motion.form
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          onSubmit={handleSubmit}
          className="bg-slate-900 border border-slate-800 p-4 rounded-xl shadow-sm"
        >
          <div className="flex flex-col gap-3">
            <input
              autoFocus
              type="text"
              placeholder="What needs to be done?"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full text-base bg-transparent border-b border-slate-700 focus:border-indigo-500 outline-none px-1 py-1.5 text-slate-100 placeholder:text-slate-500 transition-colors"
            />
            
            <div className="flex flex-wrap gap-3 items-center">
              <div className="flex bg-slate-800 p-1 rounded-lg shrink-0">
                <button
                  type="button"
                  onClick={() => setType('custom')}
                  className={`px-3 py-1 rounded text-xs font-medium transition-colors ${type === 'custom' ? 'bg-slate-700 text-slate-100 shadow-sm' : 'text-slate-400 hover:text-slate-200'}`}
                >
                  Specific Date
                </button>
                <button
                  type="button"
                  onClick={() => setType('repetitive')}
                  className={`px-3 py-1 rounded text-xs font-medium transition-colors ${type === 'repetitive' ? 'bg-slate-700 text-slate-100 shadow-sm' : 'text-slate-400 hover:text-slate-200'}`}
                >
                  Daily Repetitive
                </button>
              </div>

              {type === 'custom' && (
                <input
                  type="date"
                  value={targetDate}
                  onChange={(e) => setTargetDate(e.target.value)}
                  className="bg-slate-800 border border-slate-700 rounded-lg px-2 py-1 text-xs text-slate-200 outline-none focus:border-indigo-500 shrink-0"
                />
              )}

              <input
                type="time"
                value={assignedTime}
                onChange={(e) => setAssignedTime(e.target.value)}
                className="bg-slate-800 border border-slate-700 rounded-lg px-2 py-1 text-xs text-slate-200 outline-none focus:border-indigo-500 shrink-0"
                title="Optional scheduled time"
              />

              <input
                type="text"
                value={heading}
                onChange={(e) => setHeading(e.target.value)}
                placeholder="Section Heading (Optional)"
                className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-1 text-xs text-slate-200 outline-none focus:border-indigo-500 min-w-[150px] flex-1 sm:flex-none"
              />
            </div>
            
            <div className="flex justify-end gap-2 mt-1">
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="px-3 py-1.5 text-xs font-medium text-slate-400 hover:text-slate-200 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!title.trim()}
                className="px-4 py-1.5 text-xs font-medium bg-indigo-600 text-white rounded-lg hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm"
              >
                Add Task
              </button>
            </div>
          </div>
        </motion.form>
      )}
    </div>
  );
}
