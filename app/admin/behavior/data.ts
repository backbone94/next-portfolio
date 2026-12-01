import 'server-only';

import { neon } from '@neondatabase/serverless';
import { HEATMAP_COLUMNS, HEATMAP_ROWS, isBehaviorId, type BehaviorEvent, type Viewport } from '@/app/lib/behavior';
import { PAGE_SIZE, RECENT, VISIBLE_VISIT } from '../stats';

const ENV = 'production';
const DAYS = 30;
const sql = process.env.DATABASE_URL ? neon(process.env.DATABASE_URL) : null;

// 예전 기록은 같은 페이지의 가장 가까운 방문으로 필터를 적용한다.
const VISIBLE_BEHAVIOR = `case
  when b.link_visit then exists (
    select 1 from visit_log
    where env = b.env and path = b.path and behavior_view_id = b.view_id and ${VISIBLE_VISIT}
  )
  else coalesce((
    select ${VISIBLE_VISIT} from visit_log
    where env = b.env and path = b.path and behavior_view_id is null
      and created_at between b.created_at - interval '10 seconds' and b.created_at + interval '2 seconds'
    order by abs(extract(epoch from created_at - b.created_at)), id desc limit 1
  ), false)
end`;

type ScrollCount = { depth: number; count: number };
type HeatCell = { x: number; y: number; count: number };
type Transition = { fromPath: string; toPath: string; count: number };
export type VisitSession = { id: string; at: string; count: number; firstPath: string };
type Step = { id: string; path: string; at: string; viewport: Viewport; depth: number };

export function isMissingBehaviorTable(error: unknown) {
  return error != null && typeof error === 'object' && 'code' in error && error.code === '42P01';
}

function querySessions(query: NonNullable<typeof sql>, limit: number, offset = 0) {
  return query`
    select session_id::text as id,
      to_char(min(created_at) at time zone 'Asia/Seoul', 'YYYY-MM-DD HH24:MI:SS') as at, count(*)::int as count,
      (array_agg(path order by step, created_at, view_id))[1] as "firstPath"
    from visit_behavior b where env = ${ENV} and ${query.unsafe(VISIBLE_BEHAVIOR)}
    group by session_id order by max(created_at) desc, session_id limit ${limit} offset ${offset}
  `;
}

export async function loadBehavior(path: string, viewport: Viewport) {
  if (!sql) return null;
  const [scroll, clicks, transitions] = await Promise.all([
    sql`
      with views as (
        select scroll_depth from visit_behavior b where env = ${ENV} and path = ${path} and viewport = ${viewport}
          and created_at >= now() - ${DAYS} * interval '1 day'
          and ${sql.unsafe(VISIBLE_BEHAVIOR)}
      )
      select depth, (select count(*)::int from views where scroll_depth >= depth) as count
      from generate_series(0, 100, 10) as depth order by depth
    `,
    sql`
      select least(${HEATMAP_COLUMNS} - 1, (event->>2)::int * ${HEATMAP_COLUMNS} / 100) as x,
             least(${HEATMAP_ROWS} - 1, (event->>3)::int * ${HEATMAP_ROWS} / 100) as y, count(*)::int as count
      from visit_behavior b cross join lateral jsonb_array_elements(events) as event
      where env = ${ENV} and path = ${path} and viewport = ${viewport} and event->>1 = 'click'
        and created_at >= now() - ${DAYS} * interval '1 day'
        and ${sql.unsafe(VISIBLE_BEHAVIOR)}
      group by 1, 2
    `,
    sql`
      with pages as (
        select path, session_id, step, created_at, view_id, ${sql.unsafe(VISIBLE_BEHAVIOR)} as visible
        from visit_behavior b where env = ${ENV} and created_at >= now() - (${DAYS} * interval '1 day' + interval '30 minutes')
      ), journey as (
        select path, lag(path) over steps as previous, created_at, visible, lag(visible) over steps as previous_visible
        from pages window steps as (partition by session_id order by step, created_at, view_id)
      )
      select previous as "fromPath", path as "toPath", count(*)::int as count from journey
      where created_at >= now() - ${DAYS} * interval '1 day' and visible and previous_visible and previous <> path
      group by previous, path order by count desc, previous, path limit 15
    `,
  ]);

  return { scroll: scroll as ScrollCount[], clicks: clicks as HeatCell[], transitions: transitions as Transition[] };
}

export async function loadRecentBehaviorSessions(): Promise<VisitSession[] | null> {
  if (!sql) return null;

  try {
    return await querySessions(sql, RECENT) as VisitSession[];
  } catch (error) {
    if (isMissingBehaviorTable(error)) return null;
    throw error;
  }
}

export async function loadBehaviorSessions(page: number) {
  if (!sql) return null;

  const [sessions, totals] = await sql.transaction([
    querySessions(sql, PAGE_SIZE, (page - 1) * PAGE_SIZE),
    sql`select count(distinct session_id)::int as total from visit_behavior b where env = ${ENV} and ${sql.unsafe(VISIBLE_BEHAVIOR)}`,
  ], { isolationLevel: 'RepeatableRead', readOnly: true });

  return { sessions: sessions as VisitSession[], total: (totals[0]?.total ?? 0) as number };
}

export async function loadBehaviorSession(session: string, view: string | undefined) {
  if (!sql || !isBehaviorId(session)) return null;
  const steps = await sql`
    select view_id::text as id, path, to_char(created_at at time zone 'Asia/Seoul', 'HH24:MI:SS') as at,
      viewport, scroll_depth as depth
    from visit_behavior b where env = ${ENV} and session_id = ${session} and ${sql.unsafe(VISIBLE_BEHAVIOR)}
    order by step, created_at, view_id
  ` as Step[];
  const selected = steps.find((step) => step.id === view) ?? steps[0];
  if (!selected) return null;
  const [replay] = await sql`
    select events from visit_behavior b where env = ${ENV} and view_id = ${selected.id} and ${sql.unsafe(VISIBLE_BEHAVIOR)}
  `;
  return { steps, selected, events: (replay?.events ?? []) as BehaviorEvent[] };
}
