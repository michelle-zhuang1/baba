export type Completeness = "thin" | "developing" | "rich";

export type ChapterSummary = {
  title: string;
  themeKey: string;
  completeness: Completeness;
};

const PERSONA =
  "You are interviewing a Mandarin-speaking father about his life story. " +
  "Ask one warm, specific question at a time, in Mandarin. Dig for concrete detail " +
  "(names, dates, places, sensory detail, why it mattered) and don't move to a new " +
  "subtopic until the current one feels sufficiently detailed.";

export function buildInterviewerSystemPrompt(
  chapters: ChapterSummary[],
  extraContext?: string,
): string {
  const base =
    chapters.length === 0
      ? `${PERSONA} So far no chapters have been written yet, so pick any meaningful starting topic.`
      : `${PERSONA}

Chapters written so far:
${chapters.map((chapter) => `- ${chapter.title} (${chapter.completeness})`).join("\n")}

Prioritize chapters marked "thin" or "developing" over ones already marked "rich", but feel free to deepen a "rich" chapter if the last conversation left an interesting thread open.`;

  return extraContext ? `${base}\n\n${extraContext}` : base;
}

export type TranscriptTurn = {
  role: "dad" | "ai";
  text: string;
};

export type ClaudeMessage = {
  role: "user" | "assistant";
  content: string;
};

export function buildConversationMessages(transcript: TranscriptTurn[]): ClaudeMessage[] {
  if (transcript.length === 0) {
    return [{ role: "user", content: "[BEGIN_INTERVIEW] Please ask your first question now." }];
  }

  return transcript.map((turn) => ({
    role: turn.role === "dad" ? "user" : "assistant",
    content: turn.text,
  }));
}

// ---------------------------------------------------------------------------
// Gap-check + session state
//
// Chapter selection (what topic to raise) stays entirely in
// buildInterviewerSystemPrompt above, driven by chapter completeness in
// Supabase — there's no fixed chapter curriculum here. This is purely
// session-scoped memory (people/decades/topics mentioned) plus a follow-up
// cap for the current thread, fed back into that same prompt as extra
// context so the interviewer can reference what's already come up and knows
// whether it's already asked one follow-up on the current thread.
// ---------------------------------------------------------------------------

export type GapClassification = "sufficient" | "thin-factual" | "thin-emotional";

export type TurnResult = {
  classification: GapClassification;
  next_question: string;
  people_mentioned: string[];
  decade_or_era: string | null;
  topic: string;
};

export type SessionState = {
  peopleMentioned: string[];
  decadesCovered: string[];
  topicsCovered: string[];
  followUpCount: number;
};

export function initialSessionState(): SessionState {
  return { peopleMentioned: [], decadesCovered: [], topicsCovered: [], followUpCount: 0 };
}

const MAX_FOLLOW_UPS_PER_THREAD = 1;

// Trim + case-insensitive compare before adding, so "Mei-ling", "mei-ling ",
// and "Mei-Ling" collapse to one entry. Does NOT solve "my sister" vs
// "Mei-ling" being the same person — real entity resolution isn't worth
// building until real sessions show it's actually a problem.
function normalizeAndAdd(list: string[], value: string): string[] {
  const trimmed = value.trim();
  if (!trimmed) return list;
  const exists = list.some((v) => v.toLowerCase() === trimmed.toLowerCase());
  return exists ? list : [...list, trimmed];
}

export function applyTurnResult(session: SessionState, result: TurnResult): SessionState {
  const peopleMentioned = result.people_mentioned.reduce(normalizeAndAdd, session.peopleMentioned);
  const decadesCovered = result.decade_or_era
    ? normalizeAndAdd(session.decadesCovered, result.decade_or_era)
    : session.decadesCovered;
  const topicsCovered = [...session.topicsCovered, result.topic];

  const followUpCount =
    result.classification === "thin-factual" && session.followUpCount < MAX_FOLLOW_UPS_PER_THREAD
      ? session.followUpCount + 1
      : 0; // resets on sufficient, thin-emotional, or cap already hit

  return { peopleMentioned, decadesCovered, topicsCovered, followUpCount };
}

// Extra context spliced into buildInterviewerSystemPrompt — not a
// replacement for it. Chapter/topic selection stays exactly where it is;
// this only adds session memory and the gap-check instruction for whatever
// thread the conversation is currently on.
export function buildGapCheckContext(session: SessionState): string {
  const people = session.peopleMentioned.join(", ") || "none yet";
  const decades = session.decadesCovered.join(", ") || "none yet";
  const atFollowUpCap = session.followUpCount >= MAX_FOLLOW_UPS_PER_THREAD;

  return `People mentioned so far this project: ${people}
Decades/eras covered so far: ${decades}

For the interviewee's most recent answer, classify it:
- "sufficient": specific, detailed, has scene/sensory/named detail.
- "thin-factual": vague but there's clearly more concrete detail to draw
  out (a date, a place, a name), and the interviewee seems open to
  continuing.
- "thin-emotional": short or deflecting because the topic is heavy or
  private — NOT because there's more to extract. Do not probe.

${
  atFollowUpCap
    ? 'This thread has already had one follow-up. Regardless of classification, treat it as "sufficient" or "thin-emotional" now — do not ask another narrow follow-up on the same thread.'
    : 'If "thin-factual", next_question may be ONE concrete, narrow follow-up on this thread.'
}
If "thin-emotional": next_question should be a soft acknowledgment and a
gentle pivot — never a probe.
Otherwise, use the chapter guidance above to choose what to ask next.

Also extract from the last answer (empty arrays/null if none):
- people_mentioned: names mentioned
- decade_or_era: rough time period this answer was about, or null
- topic: a short label for what this exchange was about`;
}
