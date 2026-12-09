import { useMemo, useState } from 'react';
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  closestCorners,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { CheckCircle2, Plus, Rocket, Store, Zap } from 'lucide-react';
import { CreateTaskModal } from '../components/CreateTaskModal';
import { KanbanColumn } from '../components/KanbanColumn';
import { ShellLayout } from '../components/ShellLayout';
import { KanbanBoardSkeleton, KpiSkeleton } from '../components/Skeletons';
import { TaskCard } from '../components/TaskCard';
import {
  useAuthMe,
  useBoard,
  useDeleteTask,
  useMoveTask,
  useProject,
} from '../hooks/useProjectHub';
import type { BoardData, TaskItem, TaskStatus } from '../types/api';

const COLUMNS: { status: TaskStatus; title: string; dotColor: string }[] = [
  { status: 'todo', title: 'To Do', dotColor: 'bg-zinc-400' },
  { status: 'in_progress', title: 'In Progress', dotColor: 'bg-[#DDF247] ring-1 ring-[#141416]' },
  { status: 'in_review', title: 'In Review', dotColor: 'bg-indigo-500' },
  { status: 'done', title: 'Done', dotColor: 'bg-[#0D9488]' },
];

const FILTER_TAGS = ['All', 'Backend', 'PostGIS', 'Infra'] as const;

export function DashboardPage() {
  const { data: project, isLoading: projectLoading } = useProject();
  const { data: board, isLoading: boardLoading, isError: boardError } = useBoard();
  const { data: authUser } = useAuthMe();
  const moveTask = useMoveTask();
  const deleteTask = useDeleteTask();

  const isAdmin = Boolean(authUser);
  const [selectedTag, setSelectedTag] = useState<string>('All');
  const [mobileColumn, setMobileColumn] = useState<TaskStatus>('todo');
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [activeTask, setActiveTask] = useState<TaskItem | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    })
  );

  const filteredBoard: BoardData = useMemo(() => {
    const empty: BoardData = { todo: [], in_progress: [], in_review: [], done: [] };
    if (!board) return empty;
    if (selectedTag === 'All') return board;

    const match = (t: TaskItem) =>
      (t.category || '').toLowerCase() === selectedTag.toLowerCase();

    return {
      todo: board.todo.filter(match),
      in_progress: board.in_progress.filter(match),
      in_review: board.in_review.filter(match),
      done: board.done.filter(match),
    };
  }, [board, selectedTag]);

  const nextTaskKey = useMemo(() => {
    if (!board) return 'NG-1';
    const all = [
      ...board.todo,
      ...board.in_progress,
      ...board.in_review,
      ...board.done,
    ];
    let maxNum = 0;
    for (const t of all) {
      const m = t.task_key.match(/(\d+)$/);
      if (m) {
        const n = Number.parseInt(m[1], 10);
        if (n > maxNum) maxNum = n;
      }
    }
    return `NG-${maxNum + 1}`;
  }, [board]);

  const findTaskColumn = (b: BoardData, id: string): TaskStatus | null => {
    for (const col of COLUMNS) {
      if (b[col.status].some((t) => t.id === id)) {
        return col.status;
      }
    }
    return null;
  };

  const handleDragStart = (event: DragStartEvent) => {
    if (!board) return;
    const id = String(event.active.id);
    const col = findTaskColumn(board, id);
    if (!col) return;
    const found = board[col].find((t) => t.id === id) || null;
    setActiveTask(found);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveTask(null);
    if (!isAdmin || !board) return;

    const { active, over } = event;
    if (!over) return;

    const activeId = String(active.id);
    const overId = String(over.id);
    if (activeId === overId) return;

    const sourceCol = findTaskColumn(board, activeId);
    if (!sourceCol) return;

    const isOverColumn = COLUMNS.some((c) => c.status === overId);
    const targetCol: TaskStatus | null = isOverColumn
      ? (overId as TaskStatus)
      : findTaskColumn(board, overId);

    if (!targetCol) return;

    const sourceList = [...board[sourceCol]];
    const activeIndex = sourceList.findIndex((t) => t.id === activeId);
    if (activeIndex === -1) return;

    const [movedTask] = sourceList.splice(activeIndex, 1);

    const targetList =
      sourceCol === targetCol ? sourceList : [...board[targetCol]];

    let insertIndex = targetList.length;
    if (!isOverColumn) {
      const overIndex = targetList.findIndex((t) => t.id === overId);
      if (overIndex !== -1) {
        insertIndex = overIndex;
      }
    }

    // Compute fractional midpoint position: (prev + next) / 2.0
    const prevPos = insertIndex > 0 ? targetList[insertIndex - 1].position : null;
    const nextPos =
      insertIndex < targetList.length ? targetList[insertIndex].position : null;

    let newPosition: number;
    if (prevPos !== null && nextPos !== null) {
      newPosition = (prevPos + nextPos) / 2.0;
    } else if (prevPos !== null) {
      newPosition = prevPos + 1000;
    } else if (nextPos !== null) {
      newPosition = nextPos / 2.0;
    } else {
      newPosition = 1000;
    }

    const updatedTask: TaskItem = {
      ...movedTask,
      status: targetCol,
      position: newPosition,
    };

    targetList.splice(insertIndex, 0, updatedTask);

    const optimisticBoard: BoardData = {
      ...board,
      [sourceCol]: sourceCol === targetCol ? targetList : sourceList,
      [targetCol]: targetList,
    };

    moveTask.mutate({
      id: activeId,
      status: targetCol,
      position: newPosition,
      optimisticBoard,
    });
  };

  const kpis = [
    {
      label: 'API P99',
      value: project?.api_p99 || '11.4ms',
      bg: 'bg-kpi-cream',
      iconBg: 'bg-[#FDE047]',
      Icon: Zap,
    },
    {
      label: 'STORES',
      value: String(project?.stores_count ?? 42),
      bg: 'bg-kpi-lavender',
      iconBg: 'bg-[#C4B5FD]',
      Icon: Store,
    },
    {
      label: 'SHIPPED',
      value: `${project?.shipped_pct ?? project?.completion_pct ?? 74}%`,
      bg: 'bg-kpi-cream',
      iconBg: 'bg-[#DDF247]',
      Icon: CheckCircle2,
    },
    {
      label: 'RELEASE',
      value: project?.release_version || 'v0.4.2',
      bg: 'bg-kpi-lavender',
      iconBg: 'bg-[#C4B5FD]',
      Icon: Rocket,
    },
  ];

  return (
    <ShellLayout
      githubUrl={project?.github_url}
      sponsorUrl={project?.sponsor_url}
    >
      {/* Hero + KPIs */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5 mb-7">
        <div>
          <h1 className="text-[28px] sm:text-[34px] font-bold tracking-[-0.03em] text-[#141416] leading-tight">
            {project?.name ? `Building ${project.name}` : 'Building Neargrab'}
          </h1>
          <p className="mt-1 text-[14.5px] text-zinc-600">
            {project?.tagline || (
              <>
                You&apos;re <strong className="text-[#141416]">74%</strong> closer to v1.0 launch. ⚡
              </>
            )}
          </p>
        </div>

        {projectLoading ? (
          <div className="w-full lg:w-auto lg:min-w-[540px]">
            <KpiSkeleton />
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {kpis.map(({ label, value, bg, iconBg, Icon }) => (
              <div
                key={label}
                className={`neo-card rounded-[16px] ${bg} px-3.5 py-3 flex items-center gap-3`}
              >
                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-[1.4px] border-[#141416] ${iconBg}`}
                >
                  <Icon className="h-4 w-4 text-[#141416]" />
                </div>
                <div className="min-w-0">
                  <div className="font-mono text-[16px] sm:text-[17px] font-bold tracking-tight text-[#141416] truncate">
                    {value}
                  </div>
                  <div className="font-mono text-[10px] font-semibold tracking-wider text-zinc-500 uppercase">
                    {label}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Board Header & Filters */}
      <div className="mb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <h2 className="text-[18px] sm:text-[20px] font-bold tracking-[-0.02em] text-[#141416]">
            Public Roadmap Board
          </h2>
          <span className="inline-flex items-center gap-1.5 rounded-full border-[1.4px] border-[#141416] bg-[#DDF247] px-3 py-0.5 text-[11.5px] font-semibold text-[#141416]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#141416]" />
            Live Sprint
          </span>

          {isAdmin && (
            <button
              type="button"
              onClick={() => setIsCreateOpen(true)}
              className="neo-pill inline-flex items-center gap-1 rounded-full bg-[#141416] px-3.5 py-1 text-[12px] font-semibold text-[#DDF247]"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Task
            </button>
          )}
        </div>

        {/* Tag Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          {FILTER_TAGS.map((tag) => {
            const active = selectedTag === tag;
            return (
              <button
                key={tag}
                type="button"
                onClick={() => setSelectedTag(tag)}
                className={`shrink-0 rounded-full border-[1.4px] px-3.5 py-1 text-[12.5px] font-semibold transition-all ${
                  active
                    ? 'border-[#141416] bg-[#141416] text-white shadow-[2px_2px_0px_#DDF247]'
                    : 'border-[#141416]/25 bg-white text-zinc-600 hover:border-[#141416] hover:text-[#141416]'
                }`}
              >
                {tag}
              </button>
            );
          })}
        </div>
      </div>

      {/* Mobile Column Switcher (< 768px) */}
      <div className="mb-4 grid grid-cols-4 gap-1.5 md:hidden">
        {COLUMNS.map((col) => {
          const active = mobileColumn === col.status;
          const count = filteredBoard[col.status].length;
          return (
            <button
              key={col.status}
              type="button"
              onClick={() => setMobileColumn(col.status)}
              className={`rounded-xl border-[1.4px] px-2 py-2 text-center text-[11.5px] font-semibold transition-all ${
                active
                  ? 'border-[#141416] bg-[#DDF247] text-[#141416] shadow-[2px_2px_0px_#141416]'
                  : 'border-[#141416]/20 bg-white text-zinc-600'
              }`}
            >
              <div className="truncate">{col.title}</div>
              <div className="font-mono text-[10px] opacity-75">{count}</div>
            </button>
          );
        })}
      </div>

      {/* Kanban Board */}
      {boardLoading ? (
        <KanbanBoardSkeleton />
      ) : boardError ? (
        <div className="neo-card rounded-[20px] bg-white p-8 text-center">
          <p className="text-[15px] font-semibold text-[#141416]">
            Unable to load board from backend
          </p>
          <p className="mt-1 font-mono text-[12px] text-zinc-500">
            Ensure the Rust + Axum server is running and reachable.
          </p>
        </div>
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCorners}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
        >
          {/* Desktop / Tablet Grid */}
          <div className="hidden md:grid md:grid-cols-2 xl:grid-cols-4 gap-4">
            {COLUMNS.map((col) => (
              <KanbanColumn
                key={col.status}
                status={col.status}
                title={col.title}
                dotColor={col.dotColor}
                tasks={filteredBoard[col.status]}
                isAdmin={isAdmin}
                onDeleteTask={(id) => deleteTask.mutate(id)}
              />
            ))}
          </div>

          {/* Mobile Single Active Column */}
          <div className="md:hidden">
            {COLUMNS.filter((c) => c.status === mobileColumn).map((col) => (
              <KanbanColumn
                key={col.status}
                status={col.status}
                title={col.title}
                dotColor={col.dotColor}
                tasks={filteredBoard[col.status]}
                isAdmin={isAdmin}
                onDeleteTask={(id) => deleteTask.mutate(id)}
              />
            ))}
          </div>

          <DragOverlay>
            {activeTask ? (
              <TaskCard task={activeTask} isAdmin={isAdmin} isOverlay />
            ) : null}
          </DragOverlay>
        </DndContext>
      )}

      {/* Create Task Modal */}
      <CreateTaskModal
        open={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        nextTaskKey={nextTaskKey}
      />
    </ShellLayout>
  );
}

