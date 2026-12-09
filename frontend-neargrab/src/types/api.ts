export type TaskStatus = 'todo' | 'in_progress' | 'in_review' | 'done';
export type TaskPriority = 'low' | 'medium' | 'high';

export interface ProjectInfo {
  id?: string;
  slug: string;
  name: string;
  tagline?: string;
  completion_pct?: number;
  api_p99?: string;
  stores_count?: number;
  shipped_pct?: number;
  release_version?: string;
  github_url?: string;
  sponsor_url?: string;
}

export interface TaskItem {
  id: string;
  task_key: string;
  title: string;
  description?: string | null;
  status: TaskStatus;
  position: number;
  category?: string | null;
  priority: TaskPriority;
  progress: number;
  branch_label?: string | null;
  estimate_label?: string | null;
  subtasks_label?: string | null;
  diff_stats?: string | null;
  merged_at_label?: string | null;
  assignee_initials?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface BoardData {
  todo: TaskItem[];
  in_progress: TaskItem[];
  in_review: TaskItem[];
  done: TaskItem[];
}

export interface AuthUser {
  id?: string;
  email: string;
  name?: string;
  role?: string;
}

export interface CreateTaskPayload {
  task_key: string;
  title: string;
  description?: string;
  status: TaskStatus;
  tag?: string;
  priority: TaskPriority;
  progress_pct: number;
  pr_label?: string;
  position?: number;
}

export interface MoveTaskPayload {
  status: TaskStatus;
  position: number;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export type PostType = 'devlog' | 'milestone' | 'postmortem';

export interface LinkedTask {
  id: string;
  task_key: string;
  title: string;
  status: TaskStatus;
  progress_pct?: number;
  progress?: number;
}

export interface BlogPost {
  id: string;
  slug: string;
  title: string;
  excerpt?: string | null;
  content_md: string;
  post_type: PostType;
  is_featured: boolean;
  published: boolean;
  read_time_min?: number | null;
  word_count?: number | null;
  tags?: string[] | null;
  linked_task_id?: string | null;
  linked_task?: LinkedTask | null;
  published_at?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface CreatePostPayload {
  title: string;
  slug: string;
  excerpt?: string;
  content_md: string;
  post_type: PostType;
  is_featured?: boolean;
  published?: boolean;
  read_time_min?: number;
  linked_task_id?: string | null;
}

export type UpdatePostPayload = Partial<CreatePostPayload>;

