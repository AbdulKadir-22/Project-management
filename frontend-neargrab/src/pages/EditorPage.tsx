import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Eye,
  PenLine,
  Star,
  Trash2,
} from 'lucide-react';
import { MarkdownRenderer } from '../components/MarkdownRenderer';
import { EditorSkeleton } from '../components/Skeletons';
import { api } from '../lib/api';
import type { CreatePostPayload, PostType, TaskItem } from '../types/api';

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

export function EditorPage() {
  const { id } = useParams<{ id?: string }>();
  const isEditMode = Boolean(id);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  // Auth Guard
  const { data: user, isLoading: authLoading } = useQuery({
    queryKey: ['auth-me'],
    queryFn: api.getMe,
    retry: false,
  });

  // Load board tasks for Linked Task dropdown
  const { data: board } = useQuery({
    queryKey: ['board'],
    queryFn: api.getBoard,
    enabled: Boolean(user),
  });

  const allTasks: TaskItem[] = useMemo(() => {
    if (!board) return [];
    return [
      ...board.todo,
      ...board.in_progress,
      ...board.in_review,
      ...board.done,
    ];
  }, [board]);

  // Load existing post when editing
  const { data: adminPosts, isLoading: postsLoading } = useQuery({
    queryKey: ['posts', 'admin'],
    queryFn: api.getAdminPosts,
    enabled: Boolean(user) && isEditMode,
  });

  const existingPost = useMemo(
    () => adminPosts?.find((p) => p.id === id),
    [adminPosts, id]
  );

  // Form state
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [excerpt, setExcerpt] = useState('');
  const [readTimeMin, setReadTimeMin] = useState<number>(5);
  const [postType, setPostType] = useState<PostType>('devlog');
  const [isFeatured, setIsFeatured] = useState(false);
  const [isPublished, setIsPublished] = useState(true);
  const [linkedTaskId, setLinkedTaskId] = useState<string>('');
  const [contentMd, setContentMd] = useState(
    '# New Engineering Devlog\n\nWrite your markdown here...\n'
  );
  const [metaOpen, setMetaOpen] = useState(true);
  const [mobileTab, setMobileTab] = useState<'write' | 'preview'>('write');
  const [isDirty, setIsDirty] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [hydratedId, setHydratedId] = useState<string | null>(null);

  useEffect(() => {
    if (isEditMode && existingPost && hydratedId !== existingPost.id) {
      setTitle(existingPost.title);
      setSlug(existingPost.slug);
      setSlugTouched(true);
      setExcerpt(existingPost.excerpt ?? '');
      setReadTimeMin(existingPost.read_time_min ?? 5);
      setPostType(existingPost.post_type);
      setIsFeatured(existingPost.is_featured);
      setIsPublished(existingPost.published);
      setLinkedTaskId(existingPost.linked_task_id ?? existingPost.linked_task?.id ?? '');
      setContentMd(existingPost.content_md);
      setIsDirty(false);
      setHydratedId(existingPost.id);
    }
  }, [isEditMode, existingPost, hydratedId]);

  const handleTitleChange = (val: string) => {
    setTitle(val);
    setIsDirty(true);
    if (!isEditMode && !slugTouched) {
      setSlug(slugify(val));
    }
  };

  const createMutation = useMutation({
    mutationFn: (payload: CreatePostPayload) => api.createPost(payload),
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ['posts'] });
      setIsDirty(false);
      if (created.published) {
        navigate(`/blog/${created.slug}`);
      } else {
        navigate(`/editor/${created.id}`);
      }
    },
    onError: (err: Error) => {
      setErrorMsg(err.message || 'Failed to create post');
    },
  });

  const updateMutation = useMutation({
    mutationFn: (payload: CreatePostPayload) => api.updatePost(id!, payload),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ['posts'] });
      setIsDirty(false);
      if (updated.published) {
        navigate(`/blog/${updated.slug}`);
      }
    },
    onError: (err: Error) => {
      setErrorMsg(err.message || 'Failed to update post');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => api.deletePost(id!),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['posts'] });
      navigate('/blog');
    },
    onError: (err: Error) => {
      setErrorMsg(err.message || 'Failed to delete post');
    },
  });

  const handleSubmit = () => {
    setErrorMsg(null);
    if (!title.trim()) {
      setErrorMsg('Title is required.');
      return;
    }
    const finalSlug = slug.trim() || slugify(title);
    if (!finalSlug) {
      setErrorMsg('Slug is required.');
      return;
    }

    const payload: CreatePostPayload = {
      title: title.trim(),
      slug: finalSlug,
      excerpt: excerpt.trim() || undefined,
      content_md: contentMd,
      post_type: postType,
      is_featured: isFeatured,
      published: isPublished,
      read_time_min: Number(readTimeMin) || 1,
      linked_task_id: linkedTaskId || null,
    };

    if (isEditMode) {
      updateMutation.mutate(payload);
    } else {
      createMutation.mutate(payload);
    }
  };

  const handleDelete = () => {
    if (!isEditMode) return;
    if (window.confirm(`Delete "${title || 'this post'}"? This cannot be undone.`)) {
      deleteMutation.mutate();
    }
  };

  const applyFormat = (
    prefix: string,
    suffix = '',
    placeholder = 'text'
  ) => {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = contentMd.slice(start, end) || placeholder;
    const next =
      contentMd.slice(0, start) +
      prefix +
      selected +
      suffix +
      contentMd.slice(end);
    setContentMd(next);
    setIsDirty(true);

    requestAnimationFrame(() => {
      el.focus();
      const cursorStart = start + prefix.length;
      const cursorEnd = cursorStart + selected.length;
      el.setSelectionRange(cursorStart, cursorEnd);
    });
  };

  const lineNumbers = useMemo(() => {
    const count = contentMd.split('\n').length;
    return Array.from({ length: Math.max(count, 1) }, (_, i) =>
      String(i + 1).padStart(2, '0')
    );
  }, [contentMd]);

  if (authLoading) {
    return <EditorSkeleton />;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (isEditMode && postsLoading) {
    return <EditorSkeleton />;
  }

  const isSaving = createMutation.isPending || updateMutation.isPending;

  return (
    <div className="min-h-screen w-full bg-[#141416] p-2 sm:p-3 flex flex-col">
      {/* Dark Top Bar */}
      <header className="flex flex-wrap items-center justify-between gap-3 px-2 py-2.5 sm:px-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/blog"
            className="inline-flex items-center gap-1.5 rounded-full border border-zinc-700 bg-[#1F1F23] px-3 py-1 text-[12.5px] font-medium text-zinc-200 hover:border-zinc-500 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Devlogs</span>
          </Link>

          <span className="rounded-lg border border-zinc-700 bg-[#1F1F23] px-3 py-1 font-mono text-[12px] text-zinc-200">
            {slug || 'untitled'}.md
          </span>

          <span
            className={`rounded-full border px-2.5 py-0.5 font-mono text-[10.5px] font-bold uppercase tracking-wider ${
              isDirty
                ? 'border-amber-400/50 bg-amber-400/10 text-amber-300'
                : 'border-emerald-400/50 bg-emerald-400/10 text-emerald-300'
            }`}
          >
            {isDirty ? 'UNSAVED' : 'SAVED'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Type Selector */}
          <select
            value={postType}
            onChange={(e) => {
              setPostType(e.target.value as PostType);
              setIsDirty(true);
            }}
            aria-label="Post Type"
            className="rounded-full border border-zinc-700 bg-[#1F1F23] px-3 py-1.5 text-[12.5px] font-medium text-white outline-none hover:border-zinc-500"
          >
            <option value="devlog">Type: Devlog</option>
            <option value="milestone">Type: Milestone</option>
            <option value="postmortem">Type: Postmortem</option>
          </select>

          {/* Featured Toggle */}
          <button
            type="button"
            onClick={() => {
              setIsFeatured((v) => !v);
              setIsDirty(true);
            }}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12.5px] font-medium transition-colors ${
              isFeatured
                ? 'border-[#DDF247] bg-[#DDF247]/15 text-[#DDF247]'
                : 'border-zinc-700 bg-[#1F1F23] text-zinc-300 hover:border-zinc-500'
            }`}
          >
            <Star
              className={`h-3.5 w-3.5 ${isFeatured ? 'fill-[#DDF247]' : ''}`}
            />
            <span>Featured</span>
          </button>

          {/* Draft / Published Toggle */}
          <button
            type="button"
            onClick={() => {
              setIsPublished((v) => !v);
              setIsDirty(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-full border border-zinc-700 bg-[#1F1F23] px-3 py-1.5 text-[12.5px] font-medium text-white hover:border-zinc-500"
          >
            <span
              className={`h-2 w-2 rounded-full ${
                isPublished ? 'bg-emerald-400' : 'bg-amber-400'
              }`}
            />
            <span>{isPublished ? 'Published' : 'Draft'}</span>
          </button>

          {isEditMode && (
            <button
              type="button"
              onClick={handleDelete}
              disabled={deleteMutation.isPending}
              className="inline-flex items-center gap-1 rounded-full border border-red-500/40 bg-red-500/10 px-3 py-1.5 text-[12.5px] font-semibold text-red-300 hover:bg-red-500/20"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Delete</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleSubmit}
            disabled={isSaving}
            className="rounded-full bg-[#DDF247] px-4 py-1.5 text-[13px] font-bold text-[#141416] transition-transform hover:-translate-y-0.5 disabled:opacity-60"
          >
            {isSaving
              ? 'Saving...'
              : isEditMode
              ? 'Update Post'
              : 'Publish Post'}
          </button>
        </div>
      </header>

      {/* Main White Sheet */}
      <div className="flex flex-1 flex-col overflow-hidden rounded-[22px] border-[1.4px] border-[#141416] bg-white">
        {errorMsg && (
          <div className="border-b-[1.4px] border-[#141416] bg-red-50 px-4 py-2 text-[13px] font-medium text-red-700">
            {errorMsg}
          </div>
        )}

        {/* Collapsible Metadata Bar */}
        <div className="border-b-[1.4px] border-[#141416] bg-zinc-50/70">
          <button
            type="button"
            onClick={() => setMetaOpen((v) => !v)}
            className="flex w-full items-center justify-between px-4 py-2 text-left font-mono text-[11.5px] font-bold uppercase tracking-wider text-zinc-600 hover:bg-zinc-100/80"
          >
            <span>Post Metadata</span>
            {metaOpen ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </button>

          {metaOpen && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 px-4 pb-4 pt-1">
              <div className="lg:col-span-4">
                <label className="block font-mono text-[10.5px] font-bold uppercase text-zinc-500 mb-1">
                  Title
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => handleTitleChange(e.target.value)}
                  placeholder="Zero-Downtime Multi-Tenant Routing"
                  className="w-full rounded-[10px] border-[1.4px] border-[#141416] bg-white px-3 py-1.5 text-[13.5px] font-medium text-[#141416] outline-none focus:ring-2 focus:ring-[#DDF247]"
                />
              </div>

              <div className="lg:col-span-3">
                <label className="block font-mono text-[10.5px] font-bold uppercase text-zinc-500 mb-1">
                  Slug
                </label>
                <input
                  type="text"
                  value={slug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    setSlug(slugify(e.target.value));
                    setIsDirty(true);
                  }}
                  placeholder="axum-routing"
                  className="w-full rounded-[10px] border-[1.4px] border-[#141416] bg-white px-3 py-1.5 font-mono text-[12.5px] text-[#141416] outline-none focus:ring-2 focus:ring-[#DDF247]"
                />
              </div>

              <div className="lg:col-span-2">
                <label className="block font-mono text-[10.5px] font-bold uppercase text-zinc-500 mb-1">
                  Read Time (min)
                </label>
                <input
                  type="number"
                  min={1}
                  value={readTimeMin}
                  onChange={(e) => {
                    setReadTimeMin(Number(e.target.value) || 1);
                    setIsDirty(true);
                  }}
                  className="w-full rounded-[10px] border-[1.4px] border-[#141416] bg-white px-3 py-1.5 font-mono text-[12.5px] text-[#141416] outline-none focus:ring-2 focus:ring-[#DDF247]"
                />
              </div>

              <div className="lg:col-span-3">
                <label className="block font-mono text-[10.5px] font-bold uppercase text-zinc-500 mb-1">
                  Link to Kanban Task
                </label>
                <select
                  value={linkedTaskId}
                  onChange={(e) => {
                    setLinkedTaskId(e.target.value);
                    setIsDirty(true);
                  }}
                  className="w-full rounded-[10px] border-[1.4px] border-[#141416] bg-white px-3 py-1.5 text-[13px] text-[#141416] outline-none focus:ring-2 focus:ring-[#DDF247]"
                >
                  <option value="">None</option>
                  {allTasks.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.task_key} — {t.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2 lg:col-span-12">
                <label className="block font-mono text-[10.5px] font-bold uppercase text-zinc-500 mb-1">
                  Excerpt
                </label>
                <input
                  type="text"
                  value={excerpt}
                  onChange={(e) => {
                    setExcerpt(e.target.value);
                    setIsDirty(true);
                  }}
                  placeholder="Short summary shown on the devlog feed..."
                  className="w-full rounded-[10px] border-[1.4px] border-[#141416] bg-white px-3 py-1.5 text-[13.5px] text-[#141416] outline-none focus:ring-2 focus:ring-[#DDF247]"
                />
              </div>
            </div>
          )}
        </div>

        {/* Mobile Segmented Tab Switcher (< lg) */}
        <div className="flex lg:hidden items-center justify-center gap-2 border-b-[1.4px] border-[#141416] bg-zinc-50 p-2">
          <button
            type="button"
            onClick={() => setMobileTab('write')}
            className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-full py-1.5 text-[13px] font-semibold ${
              mobileTab === 'write'
                ? 'border-[1.4px] border-[#141416] bg-[#DDF247] text-[#141416]'
                : 'text-zinc-600'
            }`}
          >
            <PenLine className="h-3.5 w-3.5" />
            <span>Write</span>
          </button>
          <button
            type="button"
            onClick={() => setMobileTab('preview')}
            className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-full py-1.5 text-[13px] font-semibold ${
              mobileTab === 'preview'
                ? 'border-[1.4px] border-[#141416] bg-[#DDF247] text-[#141416]'
                : 'text-zinc-600'
            }`}
          >
            <Eye className="h-3.5 w-3.5" />
            <span>Preview</span>
          </button>
        </div>

        {/* Split-Pane Workspace */}
        <div className="grid flex-1 grid-cols-1 lg:grid-cols-2 min-h-[540px]">
          {/* Left Pane: Toolbar + Monospace Editor */}
          <div
            className={`flex flex-col border-b lg:border-b-0 lg:border-r-[1.4px] border-[#141416] ${
              mobileTab === 'write' ? 'flex' : 'hidden lg:flex'
            }`}
          >
            {/* Formatting Toolbar */}
            <div className="flex flex-wrap items-center gap-1.5 border-b border-zinc-200 px-3 py-2 bg-white">
              <button
                type="button"
                onClick={() => applyFormat('**', '**', 'bold')}
                className="neo-pill rounded-lg bg-white px-2.5 py-1 font-mono text-[12px] font-bold text-[#141416]"
              >
                B
              </button>
              <button
                type="button"
                onClick={() => applyFormat('*', '*', 'italic')}
                className="neo-pill rounded-lg bg-white px-2.5 py-1 font-mono text-[12px] italic text-[#141416]"
              >
                I
              </button>
              <button
                type="button"
                onClick={() => applyFormat('# ', '', 'Heading 1')}
                className="neo-pill rounded-lg bg-[#DDF247] px-2.5 py-1 font-mono text-[12px] font-bold text-[#141416]"
              >
                H1
              </button>
              <button
                type="button"
                onClick={() => applyFormat('## ', '', 'Heading 2')}
                className="neo-pill rounded-lg bg-white px-2.5 py-1 font-mono text-[12px] font-bold text-[#141416]"
              >
                H2
              </button>
              <button
                type="button"
                onClick={() => applyFormat('`', '`', 'code')}
                className="neo-pill rounded-lg bg-white px-2.5 py-1 font-mono text-[12px] text-[#141416]"
              >
                Code
              </button>
              <button
                type="button"
                onClick={() => applyFormat('> ', '', 'Quote')}
                className="neo-pill rounded-lg bg-white px-2.5 py-1 font-mono text-[12px] text-[#141416]"
              >
                Quote
              </button>
              <button
                type="button"
                onClick={() => applyFormat('[', '](https://)', 'link text')}
                className="neo-pill rounded-lg bg-white px-2.5 py-1 font-mono text-[12px] text-[#141416]"
              >
                Link
              </button>
            </div>

            {/* Line-Numbered Monospace Textarea */}
            <div className="flex flex-1 overflow-hidden bg-white">
              <div
                aria-hidden="true"
                className="select-none border-r border-zinc-100 bg-zinc-50/70 px-3 py-4 text-right font-mono text-[12.5px] leading-[1.7] text-zinc-400"
              >
                {lineNumbers.map((num) => (
                  <div key={num}>{num}</div>
                ))}
              </div>
              <textarea
                ref={textareaRef}
                value={contentMd}
                onChange={(e) => {
                  setContentMd(e.target.value);
                  setIsDirty(true);
                }}
                spellCheck={false}
                placeholder="Write your devlog in Markdown..."
                className="flex-1 resize-none p-4 font-mono text-[13.5px] leading-[1.7] text-[#141416] outline-none"
              />
            </div>
          </div>

          {/* Right Pane: Live Preview */}
          <div
            className={`flex flex-col bg-dot-grid overflow-y-auto ${
              mobileTab === 'preview' ? 'flex' : 'hidden lg:flex'
            }`}
          >
            <div className="flex items-center justify-between border-b border-zinc-200 bg-white/80 px-4 py-2 backdrop-blur-xs">
              <div className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-zinc-600">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                <span>
                  LIVE PREVIEW — NEARGRAB.ABDULKADIR.IN/BLOG/
                  {(slug || 'untitled').toUpperCase()}
                </span>
              </div>
            </div>
            <div className="p-6 sm:p-8">
              {title && (
                <h1 className="mb-4 text-[28px] sm:text-[32px] font-bold tracking-[-0.03em] text-[#141416] leading-tight">
                  {title}
                </h1>
              )}
              <MarkdownRenderer content={contentMd} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

