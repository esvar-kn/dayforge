import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { FileJson, X, Upload } from 'lucide-react';
import { useTaskStore } from '../store/useTaskStore';

interface JSONImportModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function JSONImportModal({ isOpen, onClose }: JSONImportModalProps) {
  const [jsonInput, setJsonInput] = useState('');
  const [status, setStatus] = useState<{ type: 'idle' | 'error' | 'success', message: string }>({ type: 'idle', message: '' });
  const { importTasks } = useTaskStore();

  const handleImport = () => {
    if (!jsonInput.trim()) {
      setStatus({ type: 'error', message: 'Please provide valid JSON data.' });
      return;
    }

    const result = importTasks(jsonInput);
    if (result.success) {
      setStatus({ type: 'success', message: `Successfully imported ${result.count} task(s).` });
      setJsonInput('');
      setTimeout(() => {
        onClose();
        setStatus({ type: 'idle', message: '' });
      }, 1500);
    } else {
      setStatus({ type: 'error', message: result.error || 'Failed to import JSON.' });
    }
  };

  const sampleJSON = `[
  {
    "title": "Quarterly Planning",
    "type": "custom",
    "targetDate": "2026-10-25",
    "assignedTime": "14:00",
    "heading": "Work Projects",
    "notes": "Prep Q4 roadmap deck before the review"
  },
  {
    "title": "Morning Read",
    "type": "repetitive",
    "assignedTime": "07:30",
    "heading": "Personal Growth",
    "notes": "30 minutes, non-fiction"
  }
]`;

  const placeholderJSON = `[
  {
    "title": "Example Task",
    "type": "custom",
    "targetDate": "2026-10-25",
    "assignedTime": "14:00",
    "heading": "Work",
    "notes": "Optional details"
  }
]`;

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              onClick={e => e.stopPropagation()}
              className="bg-[#141417] border border-slate-800 rounded-3xl p-6 w-full max-w-lg shadow-2xl relative"
            >
              <button 
                onClick={onClose}
                className="absolute top-4 right-4 p-2 text-slate-500 hover:text-slate-300 hover:bg-slate-800 rounded-full transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
              
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 bg-indigo-500/20 text-indigo-400 rounded-xl flex items-center justify-center">
                  <FileJson className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-white">Bulk JSON Import</h2>
                  <p className="text-sm text-slate-400">Paste your task array to auto-schedule.</p>
                </div>
              </div>

              <div className="mb-4">
                <div className="flex justify-between items-center mb-2">
                  <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">JSON Data</label>
                  <button 
                    onClick={() => setJsonInput(sampleJSON)}
                    className="text-xs text-indigo-400 hover:text-indigo-300 font-medium"
                  >
                    Load Sample
                  </button>
                </div>
                <textarea
                  value={jsonInput}
                  onChange={e => setJsonInput(e.target.value)}
                  className="w-full h-48 bg-slate-900 border border-slate-700 rounded-xl p-4 text-sm font-mono text-slate-300 focus:border-indigo-500 outline-none resize-none custom-scrollbar"
                  placeholder={placeholderJSON}
                  spellCheck={false}
                />
              </div>

              {status.type !== 'idle' && (
                <div className={`p-3 rounded-xl mb-4 text-sm font-medium border ${status.type === 'error' ? 'bg-red-500/10 text-red-400 border-red-500/20' : 'bg-green-500/10 text-green-400 border-green-500/20'}`}>
                  {status.message}
                </div>
              )}

              <div className="flex justify-end gap-3">
                <button
                  onClick={onClose}
                  className="px-5 py-2.5 rounded-xl text-sm font-semibold text-slate-300 hover:bg-slate-800 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleImport}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold bg-indigo-600 text-white hover:bg-indigo-500 transition-colors shadow-lg shadow-indigo-500/20"
                >
                  <Upload className="w-4 h-4" />
                  Import Tasks
                </button>
              </div>
            </motion.div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
