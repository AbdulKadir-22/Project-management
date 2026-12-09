-- Seed initial projects idempotently
INSERT INTO projects (slug, name, tagline, github_url, sponsor_url)
VALUES
    ('neargrab', 'NearGrab', 'Hyperlocal commerce & instant pickup infrastructure.', 'https://github.com/abdulkadir/neargrab', NULL),
    ('skaur', 'Skaur', 'Developer tooling & build-in-public experiments.', 'https://github.com/abdulkadir/skaur', NULL),
    ('beyond-sleep', 'Beyond Sleep', 'Sleep science, circadian tracking, and recovery.', 'https://github.com/abdulkadir/beyond-sleep', NULL)
ON CONFLICT (slug) DO NOTHING;

-- Seed 4 initial KPI metrics for neargrab idempotently
INSERT INTO project_metrics (id, project_id, label, value, icon_key, display_order)
SELECT
    gen_random_uuid(),
    p.id,
    m.label,
    m.value,
    m.icon_key,
    m.display_order
FROM projects p
CROSS JOIN (
    VALUES
        ('API P99', '18ms', 'zap', 1::smallint),
        ('Stores', '42', 'store', 2::smallint),
        ('Shipped', '128', 'check-circle', 3::smallint),
        ('Release', 'v0.9.4', 'rocket', 4::smallint)
) AS m(label, value, icon_key, display_order)
WHERE p.slug = 'neargrab'
  AND NOT EXISTS (
      SELECT 1 FROM project_metrics pm WHERE pm.project_id = p.id AND pm.label = m.label
  );
