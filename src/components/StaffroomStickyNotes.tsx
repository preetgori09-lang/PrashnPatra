import React, { useEffect, useState } from 'react';
import { CheckSquare, Plus, Trash2, X } from 'lucide-react';

const NOTES_STORAGE_KEY = 'prashnapatra_staffroom_sticky_notes_v1';

interface StickyTask {
  id: string;
  text: string;
  done: boolean;
}

interface StickyNotesData {
  memo: string;
  tasks: StickyTask[];
}

const DEFAULT_DATA: StickyNotesData = {
  memo: '• Proxy period reminder: Check Class 10-A notebook submission\n• Submit HOD paper blueprint by Friday 2 PM',
  tasks: [
    { id: 't1', text: 'Bundle 35 copies of Unit Test paper', done: false },
    { id: 't2', text: 'Update Daily Update Rose Rockstar name', done: false },
  ],
};

function loadStickyNotes(): StickyNotesData {
  try {
    const raw = localStorage.getItem(NOTES_STORAGE_KEY);
    if (!raw) return DEFAULT_DATA;
    const parsed = JSON.parse(raw) as Partial<StickyNotesData>;
    return {
      memo: typeof parsed.memo === 'string' ? parsed.memo : DEFAULT_DATA.memo,
      tasks: Array.isArray(parsed.tasks) ? parsed.tasks : DEFAULT_DATA.tasks,
    };
  } catch {
    return DEFAULT_DATA;
  }
}

export const StaffroomStickyNotes: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [data, setData] = useState<StickyNotesData>(() => loadStickyNotes());
  const [newTask, setNewTask] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore quota errors
    }
  }, [data]);

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newTask.trim();
    if (!clean) return;
    setData((prev) => ({
      ...prev,
      tasks: [...prev.tasks, { id: `t-${Date.now()}`, text: clean, done: false }],
    }));
    setNewTask('');
  };

  const pendingCount = data.tasks.filter((t) => !t.done).length;

  return (
    <div className="no-print relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        title="Staffroom Sticky Notes Pad (saved locally)"
        aria-expanded={open}
        className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-[11px] font-semibold bg-[#13284c]/90 backdrop-blur-xl border border-[#8fd5f1]/16 text-amber-200 hover:border-amber-400/40 transition-all cursor-pointer whitespace-nowrap"
      >
        <span>📌 Notes</span>
        {pendingCount > 0 && (
          <span className="px-1.5 py-0.2 rounded-full text-[10px] font-mono bg-amber-500/20 text-amber-200">
            {pendingCount}
          </span>
        )}
      </button>

      {open && (
        <div className="fixed lg:absolute right-3 lg:right-0 top-16 lg:top-11 z-50 w-[310px] rounded-2xl bg-[#16171E]/95 backdrop-blur-2xl border border-amber-400/25 shadow-2xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-amber-200 flex items-center gap-1.5">
              📌 Staffroom Notes Pad
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="p-1 text-slate-300 hover:text-zinc-100 rounded-lg cursor-pointer"
              aria-label="Close staffroom notes"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <textarea
            rows={3}
            value={data.memo}
            onChange={(e) => setData((prev) => ({ ...prev, memo: e.target.value }))}
            placeholder="Quick reminders, proxy timings, copy-checking notes…"
            className="w-full px-2.5 py-2 text-xs bg-amber-500/[0.06] border border-amber-400/20 rounded-xl text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-amber-400/50 resize-y"
          />

          <div className="space-y-1.5">
            <div className="text-[10.5px] font-semibold text-slate-300 flex items-center gap-1">
              <CheckSquare className="w-3 h-3 text-amber-300" />
              Checklist
            </div>
            <div className="max-h-36 overflow-y-auto studio-scroll space-y-1">
              {data.tasks.map((task) => (
                <div
                  key={task.id}
                  className="flex items-center gap-2 text-xs text-zinc-200 bg-white/[0.04] rounded-lg px-2 py-1.5"
                >
                  <input
                    type="checkbox"
                    checked={task.done}
                    onChange={() =>
                      setData((prev) => ({
                        ...prev,
                        tasks: prev.tasks.map((t) =>
                          t.id === task.id ? { ...t, done: !t.done } : t
                        ),
                      }))
                    }
                    className="rounded border-white/20 shrink-0"
                  />
                  <span className={`flex-1 min-w-0 truncate ${task.done ? 'line-through text-zinc-500' : ''}`}>
                    {task.text}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setData((prev) => ({
                        ...prev,
                        tasks: prev.tasks.filter((t) => t.id !== task.id),
                      }))
                    }
                    className="text-zinc-500 hover:text-rose-300 cursor-pointer shrink-0"
                    aria-label="Delete reminder"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>

            <form onSubmit={handleAddTask} className="flex gap-1.5 pt-1">
              <input
                type="text"
                value={newTask}
                onChange={(e) => setNewTask(e.target.value)}
                placeholder="Add quick task…"
                className="flex-1 min-w-0 px-2.5 py-1.5 text-[11px] bg-[#0e1f3d] border border-[#8fd5f1]/16 rounded-lg text-zinc-100 placeholder:text-zinc-500"
              />
              <button
                type="submit"
                className="px-2.5 py-1.5 rounded-lg bg-amber-500/20 border border-amber-400/35 text-amber-200 hover:bg-amber-500/30 cursor-pointer"
                aria-label="Add task"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
