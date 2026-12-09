import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Edit3,
} from 'lucide-react';
import { ShellLayout } from '../components/ShellLayout';
import { MarkdownRenderer, slugifyHeading } from '../components/MarkdownRenderer';
import { PostReaderSkeleton } from '../components/Skeletons';
import { api } from '../lib/api';
import type { PostType, TaskStatus } from '../types/api';

interface TocItem {
  id: string;
  text: string;
  level: 2 | 3;
}

function extractToc(markdown: string): TocItem[] {
  const lines = markdown.split('\n');
  const items: TocItem[] = [];
  let inCodeBlock = false;

  for (const line of lines) {
    if (line.trim().startsWith('```')) {
      inCodeBlock = !inCodeBlock;
      continue;
    }
    if (inCodeBlock) continue;

    const match = /^(#{2,3})\s+(.+)$/.exec(line.trim());
    if (match) {
      const level = match[1].length as 2 | 3;
      const text = match[2].replace(/[`*_~]/g, '').trim();
      const id = slugifyHeading(text);
      if (id && text) {
        items.push({ id, text, level });
      }
    }
  }
  return items;
}

function formatDate(dateStr?: string | null): string {
  if (!dateStr) return 'DRAFT';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return 'DRAFT';
  return d
    .toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    })
    .toUpperCase();
}

function formatStatus(status: TaskStatus): string {
  switch (status) {
    case 'todo':
      return 'To Do';
    case 'in_progress':
      return 'In Progress';
    case 'in_review':
      return 'In Review';
    case 'done':
      return 'Done';
    default:
      return status;
  }
}

function getPostTypeLabel(type: PostType): string {
  if (type === 'milestone') return 'MILESTONE';
  if (type === 'postmortem') return 'POSTMORTEM';
  return 'DEVLOG';
}

export function PostReaderPage() {
  const { slug = '' } = useParams<{ slug: string }>();
  const [activeId, setActiveId] = useState<string>('');
  const [mobileTocOpen, setMobileTocOpen] = useState(false);

  const { data: user } = useQuery({
    queryKey: ['auth-me'],
    queryFn: api.getMe,
    retry: false,
  });

  const { data: project } = useQuery({
    queryKey: ['project'],
    queryFn: api.getProject,
  });

  const {
    data: post,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ['post', slug],
    queryFn: () => api.getPostBySlug(slug),
    enabled: Boolean(slug),
  });

  const toc = useMemo(
    () => (post?.content_md ? extractToc(post.content_md) : []),
    [post?.content_md]
  );

  useEffect(() => {
    if (toc.length > 0 && !activeId) {
      setActiveId(toc[0].id);
    }
  }, [toc, activeId]);

  useEffect(() => {
    if (toc.length === 0) return;

    const handleScroll = () => {
      let current = toc[0].id;
      for (const item of toc) {
        const el = document.getElementById(item.id);
        if (el) {
          const rect = el.getBoundingClientRect();
          if (rect.top <= 140) {
            current = item.id;
          }
        }
      }
      setActiveId(current);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [toc]);

  const scrollToHeading = (id: string) => {
    setActiveId(id);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    setMobileTocOpen(false);
  };

  const isAdmin = Boolean(user);

  return (
    <ShellLayout
      githubUrl={project?.github_url}
      sponsorUrl={project?.sponsor_url}
    >
      <div className="mx-auto max-w-6xl">
        {isLoading ? (
          <PostReaderSkeleton />
        ) : isError || !post ? (
          <div className="neo-card rounded-[20px] bg-white p-10 text-center space-y-4">
            <h1 className="text-[22px] font-bold text-[#141416]">
              Post not found
            </h1>
            <p className="text-[14px] text-zinc-600">
              The article you are looking for does not exist or could not be loaded.
            </p>
            <Link
              to="/blog"
              className="neo-pill inline-flex items-center gap-1.5 rounded-full bg-[#DDF247] px-4 py-2 text-[13.5px] font-semibold text-[#141416]"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back to Blogs</span>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Sidebar (Desktop) & Top Controls (Mobile) */}
            <aside className="lg:col-span-3 space-y-4 lg:sticky lg:top-6">
              <Link
                to="/blog"
                className="neo-pill inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-[13px] font-semibold text-[#141416]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Back to Blogs</span>
              </Link>

              {/* Mobile Collapsible TOC Accordion (< lg) */}
              {toc.length > 0 && (
                <div className="lg:hidden neo-card rounded-[18px] bg-kpi-cream overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setMobileTocOpen((v) => !v)}
                    className="flex w-full items-center justify-between px-4 py-3 text-left font-mono text-[11.5px] font-bold uppercase tracking-wider text-[#141416]"
                  >
                    <span>On This Page ({toc.length})</span>
                    {mobileTocOpen ? (
                      <ChevronUp className="h-4 w-4" />
                    ) : (
                      <ChevronDown className="h-4 w-4" />
                    )}
                  </button>
                  {mobileTocOpen && (
                    <nav className="border-t border-[#141416]/15 px-3 py-2.5 space-y-1">
                      {toc.map((item) => {
                        const isActive = activeId === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => scrollToHeading(item.id)}
                            className={`block w-full rounded-lg px-3 py-1.5 text-left text-[13px] transition-colors ${
                              item.level === 3 ? 'pl-6' : ''
                            } ${
                              isActive
                                ? 'border-[1.4px] border-[#141416] bg-[#DDF247] font-semibold text-[#141416]'
                                : 'text-zinc-700 hover:bg-black/5'
                            }`}
                          >
                            {item.text}
                          </button>
                        );
                      })}
                    </nav>
                  )}
                </div>
              )}

              {/* Desktop TOC Card */}
              {toc.length > 0 && (
                <div className="hidden lg:block neo-card rounded-[18px] bg-kpi-cream p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-600">
                      On This Page
                    </span>
                    <span className="font-mono text-[11px] text-zinc-500">
                      {toc.length}
                    </span>
                  </div>
                  <nav className="space-y-1">
                    {toc.map((item) => {
                      const isActive = activeId === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => scrollToHeading(item.id)}
                          className={`block w-full rounded-[10px] px-3 py-1.5 text-left text-[13px] transition-all ${
                            item.level === 3 ? 'pl-5 text-[12.5px]' : ''
                          } ${
                            isActive
                              ? 'border-[1.4px] border-[#141416] bg-[#DDF247] font-semibold text-[#141416] shadow-[2px_2px_0px_#141416]'
                              : 'text-zinc-700 hover:bg-black/5'
                          }`}
                        >
                          {item.text}
                        </button>
                      );
                    })}
                  </nav>
                </div>
              )}

              {/* Linked Kanban Task Card */}
              {post.linked_task && (
                <div className="neo-card rounded-[18px] bg-kpi-lavender p-4 space-y-3">
                  <span className="inline-block rounded-full bg-[#141416] px-2.5 py-0.5 font-mono text-[10.5px] font-bold uppercase tracking-wider text-white">
                    Linked Task
                  </span>
                  <div>
                    <div className="font-mono text-[12px] font-bold text-[#141416]">
                      {post.linked_task.task_key}
                    </div>
                    <div className="mt-0.5 text-[14px] font-bold text-[#141416] leading-snug">
                      {post.linked_task.title}
                    </div>
                    <div className="mt-1.5 font-mono text-[11.5px] text-zinc-600">
                      {formatStatus(post.linked_task.status)}
                      {typeof (post.linked_task.progress_pct ??
                        post.linked_task.progress) === 'number'
                        ? ` • ${
                            post.linked_task.progress_pct ??
                            post.linked_task.progress
                          }%`
                        : ''}
                    </div>
                  </div>
                  <Link
                    to="/"
                    className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#141416] hover:underline"
                  >
                    <span>View on Board</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              )}
            </aside>

            {/* Main Article Card */}
            <article className="lg:col-span-9 neo-card rounded-[22px] bg-white p-5 sm:p-8 lg:p-10">
              {/* Meta Header */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="rounded-full border-[1.4px] border-[#141416] bg-[#DDF247] px-3 py-0.5 font-mono text-[11px] font-bold uppercase tracking-wider text-[#141416]">
                    {getPostTypeLabel(post.post_type)}
                  </span>
                  {!post.published && (
                    <span className="rounded-full border-[1.4px] border-dashed border-[#141416] bg-amber-100 px-2.5 py-0.5 font-mono text-[11px] font-bold uppercase text-[#141416]">
                      DRAFT
                    </span>
                  )}
                  <span className="font-mono text-[11.5px] text-zinc-500">
                    {formatDate(post.published_at)}
                    {post.read_time_min
                      ? ` • ${post.read_time_min} MIN READ`
                      : ''}
                    {post.word_count
                      ? ` • ${post.word_count.toLocaleString()} WORDS`
                      : ''}
                  </span>
                </div>

                {isAdmin && (
                  <Link
                    to={`/editor/${post.id}`}
                    className="neo-pill inline-flex items-center gap-1.5 rounded-full bg-[#DDF247] px-3.5 py-1.5 text-[12.5px] font-semibold text-[#141416]"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    <span>Edit Post</span>
                  </Link>
                )}
              </div>

              {/* Display Title */}
              <h1 className="mt-4 text-[28px] sm:text-[36px] font-bold tracking-[-0.03em] text-[#141416] leading-[1.15]">
                {post.title}
              </h1>

              {/* Author Row */}
              <div className="mt-5 flex items-center gap-3 border-b border-zinc-200 pb-6">
                <div className="flex h-10 w-10 items-center justify-center rounded-full border-[1.4px] border-[#141416] bg-[#141416] font-mono text-[12.5px] font-bold text-[#DDF247]">
                  AS
                </div>
                <div>
                  <div className="text-[14px] font-bold text-[#141416]">
                    Abdulkadir Shaikh
                  </div>
                  <div className="font-mono text-[12px] text-zinc-500">
                    @AbdulKadir-22 • Systems & Backend
                  </div>
                </div>
              </div>

              {/* Markdown Body */}
              <div className="mt-6">
                <MarkdownRenderer content={post.content_md} />
              </div>
            </article>
          </div>
        )}
      </div>
    </ShellLayout>
  );
}

