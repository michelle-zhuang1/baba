import { getSql } from "./postgres";
import type { ChapterSummary, Completeness, SessionState, TranscriptTurn } from "./interview";
import { initialSessionState } from "./interview";
import type { Chapter, ChapterUpsert } from "./chapters";

export type SessionRecord = {
  id: string;
  status: "in_progress" | "completed";
  transcript: TranscriptTurn[];
  gapCheckState: SessionState;
};

// The gap_check_state column defaults to '{}' and old rows may be missing
// fields entirely — fill in defaults rather than assuming the shape.
function parseGapCheckState(raw: unknown): SessionState {
  const r = (raw ?? {}) as Partial<SessionState>;
  return {
    peopleMentioned: r.peopleMentioned ?? [],
    decadesCovered: r.decadesCovered ?? [],
    topicsCovered: r.topicsCovered ?? [],
    followUpCount: r.followUpCount ?? 0,
  };
}

function mapSessionRow(row: {
  id: string;
  status: "in_progress" | "completed";
  transcript: unknown;
  gap_check_state: unknown;
}): SessionRecord {
  return {
    id: row.id,
    status: row.status,
    transcript: row.transcript as TranscriptTurn[],
    gapCheckState: parseGapCheckState(row.gap_check_state),
  };
}

function mapChapterRow(row: {
  id: string;
  title: string;
  theme_key: string;
  content_zh: string;
  content_en: string;
  completeness: Completeness;
  order_index: number;
  source_session_ids: string[] | null;
}): Chapter {
  return {
    id: row.id,
    title: row.title,
    themeKey: row.theme_key,
    contentZh: row.content_zh,
    contentEn: row.content_en,
    completeness: row.completeness,
    orderIndex: row.order_index,
    sourceSessionIds: row.source_session_ids ?? [],
  };
}

export async function getChapterSummaries(): Promise<ChapterSummary[]> {
  const sql = getSql();
  const rows = await sql`
    select title, theme_key, completeness from chapters order by order_index asc
  `;

  return rows.map((row) => ({
    title: row.title,
    themeKey: row.theme_key,
    completeness: row.completeness,
  }));
}

export async function getChapters(): Promise<Chapter[]> {
  const sql = getSql();
  const rows = await sql`
    select id, title, theme_key, content_zh, content_en, completeness, order_index, source_session_ids
    from chapters
    order by order_index asc
  `;

  return rows.map((row) => mapChapterRow(row as never));
}

export async function createSession(initialAiTurn: string): Promise<SessionRecord> {
  const sql = getSql();
  const transcript: TranscriptTurn[] = [{ role: "ai", text: initialAiTurn }];

  const [row] = await sql`
    insert into sessions (status, transcript, gap_check_state)
    values ('in_progress', ${sql.json(transcript)}, ${sql.json(initialSessionState())})
    returning id, status, transcript, gap_check_state
  `;

  return mapSessionRow(row as never);
}

export async function getSession(id: string): Promise<SessionRecord> {
  const sql = getSql();
  const [row] = await sql`
    select id, status, transcript, gap_check_state from sessions where id = ${id}
  `;

  if (!row) throw new Error(`Session ${id} not found`);

  return mapSessionRow(row as never);
}

export async function appendTurns(
  id: string,
  turns: TranscriptTurn[],
  gapCheckState?: SessionState,
): Promise<SessionRecord> {
  const session = await getSession(id);
  const transcript = [...session.transcript, ...turns];
  const nextGapCheckState = gapCheckState ?? session.gapCheckState;

  const sql = getSql();
  const [row] = await sql`
    update sessions
    set transcript = ${sql.json(transcript)}, gap_check_state = ${sql.json(nextGapCheckState)}
    where id = ${id}
    returning id, status, transcript, gap_check_state
  `;

  return mapSessionRow(row as never);
}

export async function completeSession(id: string): Promise<void> {
  const sql = getSql();
  await sql`
    update sessions set status = 'completed', completed_at = now() where id = ${id}
  `;
}

export async function upsertChapter(payload: ChapterUpsert): Promise<Chapter> {
  const sql = getSql();

  const [row] = payload.id
    ? await sql`
        update chapters
        set title = ${payload.title},
            theme_key = ${payload.themeKey},
            content_zh = ${payload.contentZh},
            content_en = ${payload.contentEn},
            completeness = ${payload.completeness},
            order_index = ${payload.orderIndex},
            source_session_ids = ${payload.sourceSessionIds}
        where id = ${payload.id}
        returning id, title, theme_key, content_zh, content_en, completeness, order_index, source_session_ids
      `
    : await sql`
        insert into chapters (title, theme_key, content_zh, content_en, completeness, order_index, source_session_ids)
        values (
          ${payload.title}, ${payload.themeKey}, ${payload.contentZh}, ${payload.contentEn},
          ${payload.completeness}, ${payload.orderIndex}, ${payload.sourceSessionIds}
        )
        returning id, title, theme_key, content_zh, content_en, completeness, order_index, source_session_ids
      `;

  return mapChapterRow(row as never);
}
