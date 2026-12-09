import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Check, GitBranch, GripVertical, Trash2 } from 'lucide-react';
import type { TaskItem } from '../types/api';

interface TaskCardProps {
  task: TaskItem;
  isAdmin: boolean;
  onDelete?: (id: string) => void;
  isOverlay?: boolean;
}

const CATEGORY_STYLES: Record<string, string> = {
  Backend: 'bg-[#141416] text-white border-[#141416]',
  PostGIS: 'bg-[#EDE9FE] text-[#4C1D95] border-[#C4B5FD]',
  Infra: 'bg-[#FEF3C7] text-[#92400E] border-[#FCD34D]',
  Search: 'bg-[#EDE9FE] text-[#5B21B6] border-[#DDD6FE]',
  Auth: 'bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]',
  Perf: 'bg-[#CCFBF1] text-[#115E59] border-[#99F6E4]',
  Docs: 'bg-[#F3F4F6] text-[#374151] border-[#D1D5DB]',
  Schema: 'bg-[#CCFBF1] text-[#0F766E] border-[#99F6E4]',
  Core: 'bg-[#CCFBF1] text-[#0F766E] border-[#99F6E4]',
  Setup: 'bg-[#CCFBF1] text-[#0F766E] border-[#99F6E4]',
};

const PRIORITY_STYLES: Record<string, { pill: string; dot: string; label: string }> = {
  low: {
    pill: 'bg-[#F3F4F6] text-[#4B5563] border-[#D1D5DB]',
    dot: 'bg-[#9CA3AF]',
    label: 'Low',
  },
  medium: {
    pill: 'bg-[#FEF3C7] text-[#92400E] border-[#FCD34D]',
    dot: 'bg-[#F59E0B]',
    label: 'Medium',
  },
  high: {
    pill: 'bg-[#FEE2E2] text-[#991B1B] border-[#FCA5A5]',
    dot: 'bg-[#EF4444]',
    label: 'High',
  },
};

export function TaskCard({ task, isAdmin, onDelete, isOverlay = false }: TaskCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: task.id,
    disabled: !isAdmin,
    data: {
      type: 'task',
      task,
    },
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const categoryStyle =
    (task.category && CATEGORY_STYLES[task.category]) ||
    'bg-[#F3F4F6] text-[#141416] border-[#D1D5DB]';
  const priorityInfo = PRIORITY_STYLES[task.priority] || PRIORITY_STYLES.medium;
  const isDone = task.status === 'done';
  const showProgress = !isDone && task.status === 'in_progress' && task.progress > 0;

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`group relative overflow-hidden rounded-[16px] bg-white p-4 neo-card transition-opacity ${
        isDragging ? 'opacity-40' : 'opacity-100'
      } ${isOverlay ? 'rotate-[1.5deg] shadow-[5px_5px_0px_#141416]' : ''}`}
    >
      {/* Subtle acid-lime corner accent on active in-progress tasks */}
      {task.status === 'in_progress' && task.progress >= 60 && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-7 -top-7 h-20 w-20 rounded-full bg-[#DDF247]/80"
        />
      )}

      {/* Top row: Category pill + Ticket key + Admin controls */}
      <div className="relative z-10 flex items-center justify-between gap-2 mb-2.5">
        <div className="flex items-center gap-1.5 min-w-0">
          {isAdmin && (
            <button
              type="button"
              {...attributes}
              {...listeners}
              aria-label={`Drag ${task.task_key}`}
              className="cursor-grab active:cursor-grabbing rounded p-0.5 text-zinc-400 hover:bg-zinc-100 hover:text-[#141416]"
            >
              <GripVertical className="h-3.5 w-3.5" />
            </button>
          )}
          {task.category && (
            <span
              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-tight ${categoryStyle}`}
            >
              {task.category}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <span className="font-mono text-[11.5px] font-medium text-zinc-500">
            {task.task_key}
          </span>
          {isAdmin && onDelete && (
            <button
              type="button"
              onClick={() => onDelete(task.id)}
              aria-label={`Delete ${task.task_key}`}
              className="opacity-0 group-hover:opacity-100 focus:opacity-100 rounded-md p-1 text-zinc-400 hover:bg-red-50 hover:text-red-600 transition-all"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Title & Description */}
      <h3 className="relative z-10 text-[15px] font-bold leading-snug tracking-[-0.015em] text-[#141416]">
        {task.title}
      </h3>
      {task.description && (
        <p className="relative z-10 mt-1.5 text-[12.5px] leading-relaxed text-zinc-500 line-clamp-2">
          {task.description}
        </p>
      )}

      {/* Striped Teal Progress Bar (In Progress) */}
      {showProgress && (
        <div className="relative z-10 mt-3 space-y-1.5">
          <div className="flex items-center justify-between font-mono text-[11px]">
            <span className="font-semibold text-[#0D9488]">{task.progress}%</span>
            {task.subtasks_label && (
              <span className="text-zinc-500">{task.subtasks_label}</span>
            )}
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full border border-[#141416] bg-zinc-100">
            <div
              className="h-full bg-striped-teal transition-all duration-300"
              style={{ width: `${Math.min(100, Math.max(0, task.progress))}%` }}
            />
          </div>
        </div>
      )}

      {/* Footer Metadata */}
      <div className="relative z-10 mt-3.5 flex items-center justify-between gap-2 pt-1">
        {isDone ? (
          <>
            <span className="font-mono text-[11px] text-zinc-400 truncate">
              {task.merged_at_label || 'Completed'}
            </span>
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-[1.4px] border-[#141416] bg-[#DDF247] text-[#141416]">
              <Check className="h-3.5 w-3.5 stroke-[2.5]" />
            </span>
          </>
        ) : (
          <>
            <div className="flex items-center gap-2 min-w-0">
              {task.branch_label ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-[#141416]/20 bg-zinc-50 px-2 py-0.5 font-mono text-[10.5px] text-zinc-600 truncate max-w-[170px]">
                  <GitBranch className="h-3 w-3 shrink-0 text-[#0D9488]" />
                  <span className="truncate">{task.branch_label}</span>
                </span>
              ) : (
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium ${priorityInfo.pill}`}
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${priorityInfo.dot}`} />
                  {priorityInfo.label}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {task.estimate_label && (
                <span className="font-mono text-[10.5px] text-zinc-400">
                  {task.estimate_label}
                </span>
              )}
              {task.diff_stats && (
                <span className="font-mono text-[10.5px] text-[#0D9488]">
                  {task.diff_stats}
                </span>
              )}
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#141416] font-mono text-[10px] font-bold text-[#DDF247]">
                {task.assignee_initials || 'AK'}
              </span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

