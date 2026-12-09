import type {
  AuthUser,
  BlogPost,
  BoardData,
  CreatePostPayload,
  CreateTaskPayload,
  LoginPayload,
  MoveTaskPayload,
  ProjectInfo,
  TaskItem,
  UpdatePostPayload,
} from '../types/api';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, '') || 'http://localhost:8080';
const PROJECT_SLUG = import.meta.env.VITE_PROJECT_SLUG?.trim() || '';

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);

  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  if (PROJECT_SLUG) {
    headers.set('X-Project-Slug', PROJECT_SLUG);
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers,
    credentials: 'include',
  });

  if (!response.ok) {
    let message = `Request failed with status ${response.status}`;
    try {
      const data = await response.json();
      if (typeof data?.error === 'string') {
        message = data.error;
      } else if (typeof data?.message === 'string') {
        message = data.message;
      }
    } catch {
      const text = await response.text().catch(() => '');
      if (text) message = text;
    }
    throw new ApiError(message, response.status);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

export const api = {
  getProject: () => request<ProjectInfo>('/api/project'),
  getBoard: async (): Promise<BoardData> => {
    const raw = await request<
      Partial<BoardData> | { tasks?: TaskItem[] } | TaskItem[]
    >('/api/board');

    const empty: BoardData = { todo: [], in_progress: [], in_review: [], done: [] };

    if (Array.isArray(raw)) {
      for (const t of raw) {
        if (t?.status && t.status in empty) {
          empty[t.status].push(t);
        }
      }
      return empty;
    }

    if (raw && 'tasks' in raw && Array.isArray(raw.tasks)) {
      for (const t of raw.tasks) {
        if (t?.status && t.status in empty) {
          empty[t.status].push(t);
        }
      }
      return empty;
    }

    const obj = raw as Partial<BoardData> | null | undefined;
    return {
      todo: Array.isArray(obj?.todo) ? obj.todo : [],
      in_progress: Array.isArray(obj?.in_progress) ? obj.in_progress : [],
      in_review: Array.isArray(obj?.in_review) ? obj.in_review : [],
      done: Array.isArray(obj?.done) ? obj.done : [],
    };
  },
  getMe: async (): Promise<AuthUser | null> => {
    try {
      return await request<AuthUser>('/api/auth/me');
    } catch (err) {
      if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
        return null;
      }
      throw err;
    }
  },
  login: (payload: LoginPayload) =>
    request<AuthUser>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  logout: () =>
    request<void>('/api/auth/logout', {
      method: 'POST',
    }),
  createTask: (payload: CreateTaskPayload) =>
    request<TaskItem>('/api/tasks', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  deleteTask: (id: string) =>
    request<void>(`/api/tasks/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),
  moveTask: (id: string, payload: MoveTaskPayload) =>
    request<TaskItem>(`/api/tasks/${encodeURIComponent(id)}/move`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  getPosts: async (): Promise<BlogPost[]> => {
    const raw = await request<BlogPost[] | { posts?: BlogPost[] }>('/api/posts');
    if (Array.isArray(raw)) return raw;
    return Array.isArray(raw?.posts) ? raw.posts : [];
  },
  getAdminPosts: async (): Promise<BlogPost[]> => {
    const raw = await request<BlogPost[] | { posts?: BlogPost[] }>('/api/admin/posts');
    if (Array.isArray(raw)) return raw;
    return Array.isArray(raw?.posts) ? raw.posts : [];
  },
  getPostBySlug: (slug: string) =>
    request<BlogPost>(`/api/posts/${encodeURIComponent(slug)}`),
  createPost: (payload: CreatePostPayload) =>
    request<BlogPost>('/api/posts', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updatePost: (id: string, payload: UpdatePostPayload) =>
    request<BlogPost>(`/api/posts/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deletePost: (id: string) =>
    request<void>(`/api/posts/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),
};

