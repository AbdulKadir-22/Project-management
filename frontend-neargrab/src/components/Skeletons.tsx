export function KpiSkeleton() {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      {Array.from({ length: 4 }).map((_, idx) => (
        <div
          key={idx}
          className="neo-card rounded-[16px] bg-white p-3.5 flex items-center gap-3 animate-pulse"
        >
          <div className="h-9 w-9 shrink-0 rounded-full border-[1.4px] border-[#141416] bg-zinc-200" />
          <div className="space-y-1.5 flex-1">
            <div className="h-5 w-16 rounded bg-zinc-200" />
            <div className="h-3 w-12 rounded bg-zinc-100" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function KanbanBoardSkeleton() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
      {Array.from({ length: 4 }).map((_, colIdx) => (
        <div
          key={colIdx}
          className="rounded-[20px] border-[1.4px] border-[#141416]/20 bg-zinc-50/70 p-3 space-y-3"
        >
          <div className="flex items-center justify-between px-1">
            <div className="h-4 w-24 rounded bg-zinc-200 animate-pulse" />
            <div className="h-6 w-6 rounded-full border-[1.4px] border-[#141416]/30 bg-zinc-200 animate-pulse" />
          </div>
          {Array.from({ length: 2 }).map((_, cardIdx) => (
            <div
              key={cardIdx}
              className="neo-card rounded-[16px] bg-white p-4 space-y-3 animate-pulse"
            >
              <div className="flex items-center justify-between">
                <div className="h-5 w-16 rounded-full bg-zinc-200" />
                <div className="h-4 w-12 rounded bg-zinc-100" />
              </div>
              <div className="h-5 w-4/5 rounded bg-zinc-200" />
              <div className="h-8 w-full rounded bg-zinc-100" />
              <div className="flex items-center justify-between pt-1">
                <div className="h-4 w-16 rounded-full bg-zinc-200" />
                <div className="h-6 w-6 rounded-full bg-zinc-200" />
              </div>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}


export function BlogFeedSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      {/* Featured Hero Skeleton */}
      <div className="neo-card rounded-[20px] bg-white p-6 sm:p-7 grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center gap-3">
            <div className="h-6 w-24 rounded-full bg-zinc-200" />
            <div className="h-4 w-36 rounded bg-zinc-100" />
          </div>
          <div className="h-8 w-4/5 rounded bg-zinc-200" />
          <div className="h-4 w-full rounded bg-zinc-100" />
          <div className="h-4 w-3/4 rounded bg-zinc-100" />
          <div className="h-9 w-32 rounded-full bg-zinc-200 pt-2" />
        </div>
        <div className="hidden lg:block lg:col-span-5">
          <div className="h-44 rounded-[16px] border-[1.4px] border-[#141416] bg-[#141416]/90" />
        </div>
      </div>

      {/* 2x2 Card Grid Skeleton */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div
            key={idx}
            className="neo-card rounded-[18px] bg-white p-5 space-y-3"
          >
            <div className="flex items-center justify-between">
              <div className="h-5 w-20 rounded-full bg-zinc-200" />
              <div className="h-4 w-16 rounded bg-zinc-100" />
            </div>
            <div className="h-6 w-4/5 rounded bg-zinc-200" />
            <div className="h-4 w-full rounded bg-zinc-100" />
            <div className="h-4 w-2/3 rounded bg-zinc-100" />
            <div className="flex items-center justify-between pt-2">
              <div className="h-4 w-20 rounded bg-zinc-200" />
              <div className="h-4 w-16 rounded bg-zinc-100" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function PostReaderSkeleton() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-pulse">
      <div className="lg:col-span-3 space-y-4">
        <div className="h-9 w-36 rounded-full border-[1.4px] border-[#141416] bg-white" />
        <div className="neo-card rounded-[18px] bg-kpi-cream p-4 space-y-3">
          <div className="h-4 w-24 rounded bg-zinc-200" />
          <div className="h-8 w-full rounded-lg bg-[#DDF247]/50" />
          <div className="h-4 w-3/4 rounded bg-zinc-200/70" />
          <div className="h-4 w-4/5 rounded bg-zinc-200/70" />
        </div>
      </div>
      <div className="lg:col-span-9">
        <div className="neo-card rounded-[22px] bg-white p-6 sm:p-8 space-y-5">
          <div className="flex items-center gap-3">
            <div className="h-6 w-24 rounded-full bg-zinc-200" />
            <div className="h-4 w-40 rounded bg-zinc-100" />
          </div>
          <div className="h-10 w-3/4 rounded bg-zinc-200" />
          <div className="h-10 w-1/2 rounded bg-zinc-200" />
          <div className="space-y-2.5 pt-4">
            <div className="h-4 w-full rounded bg-zinc-100" />
            <div className="h-4 w-full rounded bg-zinc-100" />
            <div className="h-4 w-5/6 rounded bg-zinc-100" />
          </div>
          <div className="h-44 w-full rounded-[14px] border-[1.4px] border-[#141416] bg-[#141416]/90" />
        </div>
      </div>
    </div>
  );
}

export function EditorSkeleton() {
  return (
    <div className="min-h-screen w-full bg-[#141416] p-2 sm:p-3 flex flex-col animate-pulse">
      <div className="flex items-center justify-between px-4 py-3">
        <div className="h-7 w-40 rounded-full bg-zinc-800" />
        <div className="flex items-center gap-2">
          <div className="h-8 w-28 rounded-full bg-zinc-800" />
          <div className="h-8 w-28 rounded-full bg-[#DDF247]/40" />
        </div>
      </div>
      <div className="flex-1 rounded-[22px] bg-white border-[1.4px] border-[#141416] grid grid-cols-1 lg:grid-cols-2 overflow-hidden">
        <div className="border-b lg:border-b-0 lg:border-r border-zinc-200 p-6 space-y-4">
          <div className="h-8 w-3/4 rounded bg-zinc-200" />
          <div className="h-4 w-full rounded bg-zinc-100" />
          <div className="h-4 w-5/6 rounded bg-zinc-100" />
        </div>
        <div className="hidden lg:block p-6 space-y-4 bg-dot-grid">
          <div className="h-8 w-2/3 rounded bg-zinc-200" />
          <div className="h-4 w-full rounded bg-zinc-100" />
        </div>
      </div>
    </div>
  );
}
