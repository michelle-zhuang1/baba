import { getSupabaseClient } from "./supabase";
import type { ChapterSummary, SessionState, TranscriptTurn } from "./interview";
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

export async function getChapterSummaries(): Promise<ChapterSummary[]> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from("chapters")
    .select("title, theme_key, completeness")
    .order("order_index", { ascending: true });

  if (error) throw error;

  return (data ?? []).map((row) => ({
    title: row.title,
    themeKey: row.theme_key,
    completeness: row.completeness,
  }));
}

export async function getChapters(): Promise<Chapter[]> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from("chapters")
    .select("id, title, theme_key, content_zh, content_en, completeness, order_index, source_session_ids")
    .order("order_index", { ascending: true });

  if (error) throw error;

  return (data ?? []).map((row) => ({
    id: row.id,
    title: row.title,
    themeKey: row.theme_key,
    contentZh: row.content_zh,
    contentEn: row.content_en,
    completeness: row.completeness,
    orderIndex: row.order_index,
    sourceSessionIds: row.source_session_ids ?? [],
  }));
}

export async function createSession(initialAiTurn: string): Promise<SessionRecord> {
  const supabase = getSupabaseClient();
  const transcript: TranscriptTurn[] = [{ role: "ai", text: initialAiTurn }];

  const { data, error } = await supabase
    .from("sessions")
    .insert({ status: "in_progress", transcript, gap_check_state: initialSessionState() })
    .select("id, status, transcript, gap_check_state")
    .single();

  if (error) throw error;

  return {
    id: data.id,
    status: data.status,
    transcript: data.transcript,
    gapCheckState: parseGapCheckState(data.gap_check_state),
  };
}

export async function getSession(id: string): Promise<SessionRecord> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from("sessions")
    .select("id, status, transcript, gap_check_state")
    .eq("id", id)
    .single();

  if (error) throw error;

  return {
    id: data.id,
    status: data.status,
    transcript: data.transcript,
    gapCheckState: parseGapCheckState(data.gap_check_state),
  };
}

export async function appendTurns(
  id: string,
  turns: TranscriptTurn[],
  gapCheckState?: SessionState,
): Promise<SessionRecord> {
  const session = await getSession(id);
  const transcript = [...session.transcript, ...turns];

  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from("sessions")
    .update({ transcript, ...(gapCheckState ? { gap_check_state: gapCheckState } : {}) })
    .eq("id", id)
    .select("id, status, transcript, gap_check_state")
    .single();

  if (error) throw error;

  return {
    id: data.id,
    status: data.status,
    transcript: data.transcript,
    gapCheckState: parseGapCheckState(data.gap_check_state),
  };
}

export async function completeSession(id: string): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase
    .from("sessions")
    .update({ status: "completed", completed_at: new Date().toISOString() })
    .eq("id", id);

  if (error) throw error;
}

export async function upsertChapter(payload: ChapterUpsert): Promise<Chapter> {
  const supabase = getSupabaseClient();
  const row = {
    title: payload.title,
    theme_key: payload.themeKey,
    content_zh: payload.contentZh,
    content_en: payload.contentEn,
    completeness: payload.completeness,
    order_index: payload.orderIndex,
    source_session_ids: payload.sourceSessionIds,
  };

  const query = payload.id
    ? supabase.from("chapters").update(row).eq("id", payload.id)
    : supabase.from("chapters").insert(row);

  const { data, error } = await query.select("id, title, theme_key, content_zh, content_en, completeness, order_index, source_session_ids").single();

  if (error) throw error;

  return {
    id: data.id,
    title: data.title,
    themeKey: data.theme_key,
    contentZh: data.content_zh,
    contentEn: data.content_en,
    completeness: data.completeness,
    orderIndex: data.order_index,
    sourceSessionIds: data.source_session_ids ?? [],
  };
}
