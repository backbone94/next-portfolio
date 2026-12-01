-- 방문별 행동을 누적 스냅샷으로 저장한다. 요청이 순서를 바꿔 도착해도 최신 상태를 유지한다.
create table if not exists visit_behavior (
  env text not null,
  view_id uuid not null,
  session_id uuid not null,
  step integer not null,
  revision integer not null,
  path text not null,
  viewport text not null check (viewport in ('narrow', 'wide')),
  scroll_depth smallint not null check (scroll_depth between 0 and 100),
  events jsonb not null,
  created_at timestamptz not null default now(),
  primary key (env, view_id)
);

create index if not exists visit_behavior_recent_idx on visit_behavior (env, created_at desc);
create index if not exists visit_behavior_page_idx on visit_behavior (env, path, viewport, created_at desc);
create index if not exists visit_behavior_session_idx on visit_behavior (env, session_id, step);

-- 새 기록은 페이지마다 만든 ID로 방문 기록과 연결한다. 예전 기록은 시간과 페이지로 대조한다.
alter table visit_behavior add column if not exists link_visit boolean not null default false;
alter table visit_log add column if not exists behavior_view_id uuid;

create unique index if not exists visit_log_env_behavior_view_idx on visit_log (env, behavior_view_id)
  where behavior_view_id is not null;
create index if not exists visit_log_unlinked_path_at_idx on visit_log (env, path, created_at desc)
  where behavior_view_id is null;
