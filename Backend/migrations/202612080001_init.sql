-- Enums
CREATE TYPE task_status AS ENUM ('todo', 'in_progress', 'in_review', 'done');
CREATE TYPE task_priority AS ENUM ('low', 'medium', 'high');
CREATE TYPE post_type AS ENUM ('devlog', 'milestone', 'postmortem');

-- Admins
CREATE TABLE admins (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Projects
CREATE TABLE projects (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug VARCHAR NOT NULL UNIQUE,
    name VARCHAR NOT NULL,
    tagline TEXT NOT NULL,
    github_url VARCHAR,
    sponsor_url VARCHAR,
    theme_config JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Project Metrics
CREATE TABLE project_metrics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    label VARCHAR NOT NULL,
    value VARCHAR NOT NULL,
    icon_key VARCHAR NOT NULL,
    display_order SMALLINT NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Tasks
CREATE TABLE tasks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    task_key VARCHAR NOT NULL,
    title VARCHAR NOT NULL,
    description TEXT,
    status task_status NOT NULL DEFAULT 'todo',
    tag VARCHAR NOT NULL,
    priority task_priority NOT NULL DEFAULT 'medium',
    progress_pct SMALLINT NOT NULL DEFAULT 0 CHECK (progress_pct BETWEEN 0 AND 100),
    position DOUBLE PRECISION NOT NULL DEFAULT 1000.0,
    pr_label VARCHAR,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (project_id, task_key)
);

-- Posts
CREATE TABLE posts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    linked_task_id UUID REFERENCES tasks(id) ON DELETE SET NULL,
    slug VARCHAR NOT NULL,
    title VARCHAR NOT NULL,
    excerpt TEXT NOT NULL,
    content_md TEXT NOT NULL,
    post_type post_type NOT NULL DEFAULT 'devlog',
    is_featured BOOLEAN NOT NULL DEFAULT false,
    published BOOLEAN NOT NULL DEFAULT false,
    read_time_min SMALLINT NOT NULL DEFAULT 3,
    published_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (project_id, slug)
);

-- Indexes
CREATE INDEX idx_tasks_board ON tasks (project_id, status, position);
CREATE INDEX idx_posts_feed ON posts (project_id, published, published_at DESC);
