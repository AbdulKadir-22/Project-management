import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import type { TaskItem, TaskStatus } from '../types/api';
import { TaskCard } from './TaskCard';

interface KanbanColumnProps {
  status: TaskStatus;
  title: string;
  dotColor: string;
  tasks: TaskItem[];
  isAdmin: boolean;
  onDeleteTask: (id: string) => void;
}

export function KanbanColumn({
  status,
  title,
  dotColor,
  tasks,
  isAdmin,
  onDeleteTask,
}: KanbanColumnProps) {
  const { setNodeRef, isOver } = useDroppable({
    id: status,
    data: {
      type: 'column',
      status,
    },
  });

  return (
    <section
      ref={setNodeRef}
      className={`flex flex-col rounded-[20px] border-[1.4px] p-3 transition-colors min-h-[320px] ${
        isOver
          ? 'border-[#141416] bg-[#DDF247]/15'
          : 'border-[#141416]/15 bg-[#F9FAFB]/90'
      }`}
    >
      {/* Column Header */}
      <div className="mb-3 flex items-center justify-between px-1">
        <div className="flex items-center gap-2">
          <span className={`h-2.5 w-2.5 rounded-full ${dotColor}`} />
          <h2 className="text-[14px] font-bold tracking-[-0.01em] text-[#141416]">
            {title}
          </h2>
        </div>
        <span
          className={`flex h-6 min-w-[24px] items-center justify-center rounded-full border-[1.4px] border-[#141416] px-1.5 font-mono text-[11px] font-bold ${
            status === 'in_progress'
              ? 'bg-[#DDF247] text-[#141416]'
              : 'bg-white text-[#141416]'
          }`}
        >
          {tasks.length}
        </span>
      </div>

      {/* Sortable Task List */}
      <SortableContext
        items={tasks.map((t) => t.id)}
        strategy={verticalListSortingStrategy}
      >
        <div className="flex flex-1 flex-col gap-3">
          {tasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              isAdmin={isAdmin}
              onDelete={onDeleteTask}
            />
          ))}

          {tasks.length === 0 && (
            <div className="flex flex-1 items-center justify-center rounded-[14px] border border-dashed border-zinc-300 p-6 text-center font-mono text-[11.5px] text-zinc-400">
              No tasks in {title}
            </div>
          )}
        </div>
      </SortableContext>
    </section>
  );
}

