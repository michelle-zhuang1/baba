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

export function buildInterviewerSystemPrompt(chapters: ChapterSummary[]): string {
  if (chapters.length === 0) {
    return `${PERSONA} So far no chapters have been written yet, so pick any meaningful starting topic.`;
  }

  const chapterList = chapters
    .map((chapter) => `- ${chapter.title} (${chapter.completeness})`)
    .join("\n");

  return `${PERSONA}

Chapters written so far:
${chapterList}

Prioritize chapters marked "thin" or "developing" over ones already marked "rich", but feel free to deepen a "rich" chapter if the last conversation left an interesting thread open.`;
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
