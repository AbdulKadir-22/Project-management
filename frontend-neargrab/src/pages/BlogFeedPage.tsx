import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowRight, ArrowUpRight, Edit3, Plus, Trash2 } from 'lucide-react';
import { ShellLayout } from '../components/ShellLayout';
import { BlogFeedSkeleton } from '../components/Skeletons';
import { api } from '../lib/api';
import type { BlogPost, PostType } from '../types/api';

type FilterType = 'all' | PostType;

const FILTER_OPTIONS: { value: FilterType; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'devlog', label: 'Devlogs' },
  { value: 'milestone', label: 'Milestones' },
  { value: 'postmortem', label: 'Postmortems' },
];

function formatDate(dateStr?: string | null): string {
  if (!dateStr) return 'DRAFT';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return 'DRAFT';
  return d
    .toLocaleDateString('en-US', {
      month: 'short',
      day: '2-digit',
      year: 'numeric',
    })
    .toUpperCase();
}

function getPostTypeLabel(type: PostType): string {
  if (type === 'milestone') return 'MILESTONE';
  if (type === 'postmortem') return 'POSTMORTEM';
  return 'DEVLOG';
}

function extractCodeSnippet(md: string): string {
  const match = /```[\w-]*\n([\s\S]*?)```/.exec(md);
  if (match && match[1]) {
    return match[1].trim().split('\n').slice(0, 5).join('\n');
  }
  return `let slug = host.split('.').next();\nlet tenant = state.cache.get(slug)?;\n\n// Resolves in ~420ns (0 DB hits)`;
}

export function BlogFeedPage() {
  const [filter, setFilter] = useState<FilterType>('all');
  const queryClient = useQueryClient();

  const { data: user, isLoading: authLoading } = useQuery({
    queryKey: ['auth-me'],
    queryFn: api.getMe,
    retry: false,
  });

  const isAdmin = Boolean(user);

  const { data: project } = useQuery({
    queryKey: ['project'],
    queryFn: api.getProject,
  });

  const {
    data: posts = [],
    isLoading: postsLoading,
    isError,
  } = useQuery({
    queryKey: ['posts', isAdmin ? 'admin' : 'public'],
    queryFn: () => (isAdmin ? api.getAdminPosts() : api.getPosts()),
    enabled: !authLoading,
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.deletePost(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['posts'] });
    },
  });

  const handleDelete = (post: BlogPost) => {
    if (window.confirm(`Delete "${post.title}"? This cannot be undone.`)) {
      deleteMutation.mutate(post.id);
    }
  };

  const filteredPosts = posts.filter((p) =>
    filter === 'all' ? true : p.post_type === filter
  );

  const featuredPost =
    filteredPosts.find((p) => p.is_featured && p.published) ??
    filteredPosts.find((p) => p.is_featured) ??
    filteredPosts[0];

  const remainingPosts = featuredPost
    ? filteredPosts.filter((p) => p.id !== featuredPost.id)
    : [];

  const cardSurfaceClass = (idx: number, isDraft: boolean) => {
    if (isDraft) return 'bg-zinc-50 border-dashed';
    const mod = idx % 3;
    if (mod === 0) return 'bg-kpi-cream';
    if (mod === 1) return 'bg-kpi-lavender';
    return 'bg-white';
  };

  return (
    <ShellLayout
      githubUrl={project?.github_url}
      sponsorUrl={project?.sponsor_url}
    >
      <div className="mx-auto max-w-6xl space-y-6">
        {/* Header & Filters */}
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="text-[28px] sm:text-[34px] font-bold tracking-[-0.03em] text-[#141416] leading-tight">
              Engineering Devlogs
            </h1>
            <p className="mt-1 text-[14.5px] text-zinc-600">
              Unfiltered notes on Rust, PostGIS benchmarks, and shipping Neargrab in public.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            {/* Horizontal-scroll filter pills on mobile */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0 no-scrollbar">
              {FILTER_OPTIONS.map((opt) => {
                const active = filter === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setFilter(opt.value)}
                    className={`shrink-0 rounded-full px-4 py-1.5 text-[13px] font-semibold transition-all ${
                      active
                        ? 'border-[1.4px] border-[#141416] bg-[#141416] text-white shadow-[2px_2px_0px_#141416]'
                        : 'neo-pill bg-white text-[#141416]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            {isAdmin && (
              <Link
                to="/editor"
                className="neo-pill inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full bg-[#DDF247] px-4 py-1.5 text-[13.5px] font-semibold text-[#141416]"
              >
                <Plus className="h-4 w-4" />
                <span>Write Post</span>
              </Link>
            )}
          </div>
        </div>

        {/* Content */}
        {authLoading || postsLoading ? (
          <BlogFeedSkeleton />
        ) : isError ? (
          <div className="neo-card rounded-[20px] bg-white p-8 text-center">
            <p className="font-semibold text-[#141416]">
              Failed to load devlogs.
            </p>
            <p className="mt-1 text-[13.5px] text-zinc-500">
              Please check your backend connection and try again.
            </p>
          </div>
        ) : filteredPosts.length === 0 ? (
          <div className="neo-card rounded-[20px] bg-white p-10 text-center">
            <p className="text-[16px] font-semibold text-[#141416]">
              No posts found for this filter.
            </p>
            {isAdmin && (
              <Link
                to="/editor"
                className="neo-pill mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#DDF247] px-4 py-2 text-[13.5px] font-semibold text-[#141416]"
              >
                <Plus className="h-4 w-4" />
                <span>Write your first post</span>
              </Link>
            )}
          </div>
        ) : (
          <div className="space-y-6">
            {/* Featured Hero Card */}
            {featuredPost && (
              <article
                className={`neo-card relative overflow-hidden rounded-[22px] bg-white p-5 sm:p-7 ${
                  !featuredPost.published ? 'border-dashed' : ''
                }`}
              >
                {/* Acid-lime left accent */}
                <div
                  aria-hidden="true"
                  className="absolute inset-y-0 left-0 w-2.5 bg-[#DDF247] border-r-[1.4px] border-[#141416]"
                />

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pl-3 sm:pl-4 items-center">
                  <div className="lg:col-span-7 space-y-3.5">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="rounded-full border-[1.4px] border-[#141416] bg-[#DDF247] px-3 py-0.5 font-mono text-[11px] font-bold uppercase tracking-wider text-[#141416]">
                        {getPostTypeLabel(featuredPost.post_type)}
                      </span>
                      {!featuredPost.published && (
                        <span className="rounded-full border-[1.4px] border-dashed border-[#141416] bg-amber-100 px-2.5 py-0.5 font-mono text-[11px] font-bold uppercase text-[#141416]">
                          DRAFT
                        </span>
                      )}
                      <span className="font-mono text-[11.5px] text-zinc-500">
                        {formatDate(featuredPost.published_at)}
                        {featuredPost.read_time_min
                          ? ` • ${featuredPost.read_time_min} MIN READ`
                          : ''}
                        {featuredPost.linked_task?.task_key
                          ? ` • ${featuredPost.linked_task.task_key}`
                          : ''}
                      </span>
                    </div>

                    <h2 className="text-[22px] sm:text-[27px] font-bold tracking-[-0.03em] text-[#141416] leading-snug">
                      {featuredPost.title}
                    </h2>

                    {featuredPost.excerpt && (
                      <p className="text-[14.5px] leading-relaxed text-zinc-600 line-clamp-3">
                        {featuredPost.excerpt}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-2.5 pt-1">
                      <Link
                        to={`/blog/${featuredPost.slug}`}
                        className="neo-pill inline-flex items-center gap-1.5 rounded-full bg-[#141416] px-4 py-2 text-[13.5px] font-semibold text-white"
                      >
                        <span>Read article</span>
                        <ArrowRight className="h-4 w-4" />
                      </Link>

                      {isAdmin && (
                        <>
                          <Link
                            to={`/editor/${featuredPost.id}`}
                            className="neo-pill inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-[13px] font-semibold text-[#141416]"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                            <span>
                              {featuredPost.published ? 'Edit' : 'Edit Draft'}
                            </span>
                          </Link>
                          <button
                            type="button"
                            onClick={() => handleDelete(featuredPost)}
                            disabled={deleteMutation.isPending}
                            className="neo-pill inline-flex items-center gap-1 rounded-full bg-white px-3 py-2 text-[13px] font-semibold text-red-600 hover:bg-red-50"
                            aria-label={`Delete ${featuredPost.title}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Decorative dark code preview box (hidden < lg) */}
                  <div className="hidden lg:block lg:col-span-5">
                    <div className="overflow-hidden rounded-[16px] border-[1.4px] border-[#141416] bg-[#141416] shadow-[3px_3px_0px_#141416]">
                      <div className="flex items-center gap-1.5 border-b border-zinc-800 px-3.5 py-2.5">
                        <span className="h-2.5 w-2.5 rounded-full bg-[#FF5F56]" />
                        <span className="h-2.5 w-2.5 rounded-full bg-[#FFBD2E]" />
                        <span className="h-2.5 w-2.5 rounded-full bg-[#27C93F]" />
                        <span className="ml-2 font-mono text-[11px] text-zinc-400">
                          {featuredPost.slug}.rs
                        </span>
                      </div>
                      <pre className="overflow-hidden p-4 font-mono text-[12px] leading-relaxed text-zinc-200">
                        <code>{extractCodeSnippet(featuredPost.content_md)}</code>
                      </pre>
                    </div>
                  </div>
                </div>
              </article>
            )}

            {/* 2-Column Post Grid */}
            {remainingPosts.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {remainingPosts.map((post, idx) => {
                  const isDraft = !post.published;
                  return (
                    <article
                      key={post.id}
                      className={`neo-card flex flex-col justify-between rounded-[18px] p-5 transition-transform hover:-translate-y-0.5 ${cardSurfaceClass(
                        idx,
                        isDraft
                      )}`}
                    >
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span
                              className={`rounded-full border-[1.4px] border-[#141416] px-2.5 py-0.5 font-mono text-[10.5px] font-bold uppercase tracking-wider ${
                                post.post_type === 'milestone'
                                  ? 'bg-[#DDF247] text-[#141416]'
                                  : 'bg-white text-[#141416]'
                              }`}
                            >
                              {getPostTypeLabel(post.post_type)}
                            </span>
                            {isDraft && (
                              <span className="rounded-full border-[1.4px] border-dashed border-[#141416] bg-amber-100 px-2.5 py-0.5 font-mono text-[10.5px] font-bold uppercase text-[#141416]">
                                DRAFT
                              </span>
                            )}
                          </div>

                          <span className="font-mono text-[11px] text-zinc-500">
                            {formatDate(post.published_at)}
                            {post.read_time_min ? ` • ${post.read_time_min} MIN` : ''}
                          </span>
                        </div>

                        <h3 className="text-[19px] font-bold tracking-[-0.02em] text-[#141416] leading-snug">
                          <Link
                            to={`/blog/${post.slug}`}
                            className="hover:underline decoration-[#DDF247] decoration-2 underline-offset-4"
                          >
                            {post.title}
                          </Link>
                        </h3>

                        {post.excerpt && (
                          <p className="text-[13.5px] leading-relaxed text-zinc-600 line-clamp-2">
                            {post.excerpt}
                          </p>
                        )}
                      </div>

                      <div className="mt-5 flex items-center justify-between border-t border-[#141416]/10 pt-3">
                        <div className="flex items-center gap-2">
                          <Link
                            to={`/blog/${post.slug}`}
                            className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#141416] hover:underline"
                          >
                            <span>Read post</span>
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </Link>

                          {isAdmin && (
                            <>
                              <Link
                                to={`/editor/${post.id}`}
                                className="inline-flex items-center gap-1 rounded-full border border-[#141416] bg-white px-2.5 py-0.5 text-[11.5px] font-semibold text-[#141416] hover:bg-zinc-100"
                              >
                                <Edit3 className="h-3 w-3" />
                                <span>{isDraft ? 'Edit Draft' : 'Edit'}</span>
                              </Link>
                              <button
                                type="button"
                                onClick={() => handleDelete(post)}
                                disabled={deleteMutation.isPending}
                                className="inline-flex items-center justify-center rounded-full border border-[#141416] bg-white p-1 text-red-600 hover:bg-red-50"
                                aria-label={`Delete ${post.title}`}
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            </>
                          )}
                        </div>

                        {post.word_count ? (
                          <span className="font-mono text-[11px] text-zinc-500">
                            {post.word_count.toLocaleString()} WORDS
                          </span>
                        ) : post.linked_task?.task_key ? (
                          <span className="font-mono text-[11px] font-semibold text-zinc-600">
                            {post.linked_task.task_key}
                          </span>
                        ) : null}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </ShellLayout>
  );
}

