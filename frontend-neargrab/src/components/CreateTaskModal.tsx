import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { useCreateTask } from '../hooks/useProjectHub';
import type { TaskPriority, TaskStatus } from '../types/api';

interface CreateTaskModalProps {
  open: boolean;
  onClose: () => void;
  nextTaskKey: string;
}

const STATUS_OPTIONS: { value: TaskStatus; label: string; dot: string }[] = [
  { value: 'todo', label: 'To Do', dot: 'bg-zinc-500' },
  { value: 'in_progress', label: 'In Progress', dot: 'bg-[#141416]' },
  { value: 'in_review', label: 'In Review', dot: 'bg-indigo-500' },
  { value: 'done', label: 'Done', dot: 'bg-[#0D9488]' },
];

const CATEGORY_OPTIONS = [
  { value: 'Backend', activeClass: 'bg-[#141416] text-white' },
  { value: 'PostGIS', activeClass: 'bg-[#EDE9FE] text-[#4C1D95]' },
  { value: 'Infra', activeClass: 'bg-[#FEF3C7] text-[#92400E]' },
  { value: 'Search', activeClass: 'bg-[#F3F4F6] text-[#141416]' },
];

const PRIORITY_OPTIONS: { value: TaskPriority; label: string }[] = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
];

export function CreateTaskModal({
  open,
  onClose,
  nextTaskKey,
}: CreateTaskModalProps) {
  const createTask = useCreateTask();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<TaskStatus>('in_progress');
  const [category, setCategory] = useState('Backend');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [progress, setProgress] = useState(25);
  const [branchLabel, setBranchLabel] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!title.trim()) {
      setErrorMsg('Task title is required.');
      return;
    }

    try {
      await createTask.mutateAsync({
        task_key: nextTaskKey,
        title: title.trim(),
        description: description.trim() || undefined,
        status,
        tag: category,
        priority,
        progress_pct: progress,
        pr_label: branchLabel.trim() || undefined,
      });
      setTitle('');
      setDescription('');
      setBranchLabel('');
      setProgress(25);
      onClose();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed to create task. Please try again.'
      );
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 p-0 sm:p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-task-title"
    >
      <div className="relative w-full max-w-[600px] overflow-hidden rounded-t-[24px] sm:rounded-[22px] border-[1.6px] border-[#141416] bg-white shadow-[6px_6px_0px_#141416] max-h-[92vh] overflow-y-auto">
        {/* Top-right acid-lime corner accent */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-[#DDF247]"
        />

        {/* Header */}
        <div className="relative z-10 flex items-start justify-between px-5 pt-5 pb-3 sm:px-6 sm:pt-6">
          <div>
            <div className="flex items-center gap-2.5 mb-2">
              <span className="rounded-full bg-[#141416] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#DDF247]">
                {nextTaskKey}
              </span>
              <span className="font-mono text-[11.5px] text-zinc-500">
                neargrab.abdulkadir.in
              </span>
            </div>
            <h2
              id="create-task-title"
              className="text-[22px] font-bold tracking-[-0.025em] text-[#141416]"
            >
              Create New Task
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="flex h-9 w-9 items-center justify-center rounded-full border-[1.4px] border-[#141416] bg-white text-[#141416] transition-transform hover:scale-105"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="relative z-10 space-y-4 px-5 pb-5 sm:px-6 sm:pb-6">
          {errorMsg && (
            <div className="rounded-xl border-[1.4px] border-red-600 bg-red-50 px-3.5 py-2.5 text-[13px] font-medium text-red-700">
              {errorMsg}
            </div>
          )}

          {/* Task Title */}
          <div>
            <label className="mb-1.5 block text-[13px] font-semibold text-[#141416]">
              Task Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Implement Redis rate limiter for public search"
              className="w-full rounded-[14px] border-[1.4px] border-[#141416] bg-white px-3.5 py-2.5 text-[14px] text-[#141416] placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-[#DDF247]"
            />
          </div>

          {/* Description */}
          <div>
            <label className="mb-1.5 flex items-center gap-2 text-[13px] font-semibold text-[#141416]">
              <span>Description</span>
              <span className="font-mono text-[11px] font-normal text-zinc-400">
                (Markdown supported)
              </span>
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add sliding-window rate limiting middleware in Axum to protect the /api/search endpoint..."
              className="w-full rounded-[14px] border-[1.4px] border-[#141416] bg-[#FAFAFA] px-3.5 py-2.5 text-[13.5px] text-[#141416] placeholder:text-zinc-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#DDF247]"
            />
          </div>

          {/* Board Column Selector */}
          <div>
            <label className="mb-1.5 block text-[13px] font-semibold text-[#141416]">
              Board Column
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {STATUS_OPTIONS.map((opt) => {
                const active = status === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setStatus(opt.value)}
                    className={`flex items-center justify-center gap-1.5 rounded-full border-[1.4px] border-[#141416] px-3 py-2 text-[12.5px] font-semibold transition-colors ${
                      active
                        ? 'bg-[#DDF247] text-[#141416] shadow-[2px_2px_0px_#141416]'
                        : 'bg-white text-[#141416] hover:bg-zinc-50'
                    }`}
                  >
                    <span className={`h-2 w-2 rounded-full ${opt.dot}`} />
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Category Tag & Priority */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="mb-1.5 block text-[13px] font-semibold text-[#141416]">
                Category Tag
              </label>
              <div className="flex flex-wrap gap-1.5">
                {CATEGORY_OPTIONS.map((cat) => {
                  const active = category === cat.value;
                  return (
                    <button
                      key={cat.value}
                      type="button"
                      onClick={() => setCategory(cat.value)}
                      className={`rounded-full border-[1.4px] border-[#141416] px-3 py-1 text-[12px] font-semibold transition-all ${
                        active
                          ? `${cat.activeClass} shadow-[2px_2px_0px_#141416]`
                          : 'bg-white text-zinc-600 hover:bg-zinc-50'
                      }`}
                    >
                      {cat.value}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-[13px] font-semibold text-[#141416]">
                Priority
              </label>
              <div className="grid grid-cols-3 rounded-full border-[1.4px] border-[#141416] bg-[#F4F4F5] p-0.5">
                {PRIORITY_OPTIONS.map((p) => {
                  const active = priority === p.value;
                  return (
                    <button
                      key={p.value}
                      type="button"
                      onClick={() => setPriority(p.value)}
                      className={`rounded-full py-1.5 text-[12px] font-semibold transition-all ${
                        active
                          ? 'border-[1.2px] border-[#141416] bg-white text-[#141416] shadow-xs'
                          : 'text-zinc-500 hover:text-[#141416]'
                      }`}
                    >
                      {p.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Initial Progress & PR/Branch */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
            <div>
              <div className="mb-2 flex items-center justify-between">
                <label className="text-[13px] font-semibold text-[#141416]">
                  Initial Progress
                </label>
                <span className="font-mono text-[12.5px] font-bold text-[#0D9488]">
                  {progress}%
                </span>
              </div>
              <div className="relative flex items-center h-6">
                <div className="h-2.5 w-full overflow-hidden rounded-full border-[1.4px] border-[#141416] bg-white">
                  <div
                    className="h-full bg-striped-teal"
                    style={{ width: `${progress}%` }}
                  />
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={progress}
                  onChange={(e) => setProgress(Number(e.target.value))}
                  aria-label="Initial Progress"
                  className="neo-slider absolute inset-0 w-full"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-[13px] font-semibold text-[#141416]">
                <span>PR / Branch Label</span>
                <span className="font-mono text-[11px] font-normal text-zinc-400">
                  (Optional)
                </span>
              </label>
              <input
                type="text"
                value={branchLabel}
                onChange={(e) => setBranchLabel(e.target.value)}
                placeholder="feat/redis-rate-limit"
                className="w-full rounded-[14px] border-[1.4px] border-[#141416] bg-white px-3.5 py-2 font-mono text-[12.5px] text-[#141416] placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-[#DDF247]"
              />
            </div>
          </div>

          {/* Footer */}
          <div className="mt-5 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3 border-t border-zinc-200 pt-4">
            <span className="font-mono text-[11px] text-zinc-400">
              POST /api/tasks · Visible publicly immediately
            </span>
            <div className="flex items-center gap-2.5 justify-end">
              <button
                type="button"
                onClick={onClose}
                className="neo-pill rounded-full bg-white px-5 py-2 text-[13.5px] font-semibold text-[#141416]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={createTask.isPending}
                className="neo-pill rounded-full bg-[#DDF247] px-5 py-2 text-[13.5px] font-bold text-[#141416] disabled:opacity-60"
              >
                {createTask.isPending ? 'Creating...' : 'Create Task'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

