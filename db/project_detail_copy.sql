alter table project_description
  add column if not exists detail_copy jsonb not null default '{}'::jsonb;
