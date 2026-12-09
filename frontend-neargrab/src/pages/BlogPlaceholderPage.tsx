import { Link } from 'react-router-dom';
import { ArrowLeft, FileText } from 'lucide-react';
import { ShellLayout } from '../components/ShellLayout';

export function BlogPlaceholderPage() {
  return (
    <ShellLayout>
      <div className="mx-auto max-w-[680px] py-12 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border-[1.4px] border-[#141416] bg-[#EDE9FE] shadow-[3px_3px_0px_#141416]">
          <FileText className="h-6 w-6 text-[#141416]" />
        </div>
        <h1 className="mt-5 text-[28px] font-bold tracking-[-0.03em] text-[#141416]">
          Engineering Blogs
        </h1>
        <p className="mt-2 text-[14.5px] text-zinc-600">
          Build-in-public architecture notes, PostGIS benchmarks, and Rust + Axum
          deep dives are coming soon.
        </p>
        <Link
          to="/"
          className="neo-pill mt-6 inline-flex items-center gap-2 rounded-full bg-[#DDF247] px-5 py-2.5 text-[13.5px] font-bold text-[#141416]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Roadmap Board
        </Link>
      </div>
    </ShellLayout>
  );
}

