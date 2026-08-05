import Anthropic from "@anthropic-ai/sdk";
import type { ClaudeMessage, TranscriptTurn } from "./interview";
import type { Chapter, ChapterDecision } from "./chapters";
import { isMockAiEnabled, mockChapterDecision, mockInterviewerReply } from "./mock";

const MODEL = "claude-sonnet-5";

function getClient() {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) throw new Error("ANTHROPIC_API_KEY must be set");
  return new Anthropic({ apiKey });
}

export async function getInterviewerReply(
  systemPrompt: string,
  messages: ClaudeMessage[],
): Promise<string> {
  if (isMockAiEnabled()) return mockInterviewerReply(messages);

  const client = getClient();
  const response = await client.messages.create({
    model: MODEL,
    max_tokens: 1024,
    system: systemPrompt,
    messages,
  });

  const textBlock = response.content.find((block) => block.type === "text");
  if (!textBlock || textBlock.type !== "text") {
    throw new Error("Claude response contained no text block");
  }

  return textBlock.text;
}

const COMPILER_SYSTEM_PROMPT = `You turn a raw interview transcript with a Mandarin-speaking \
father into a polished chapter of his life-story book. Decide whether this transcript extends \
an existing chapter or warrants a new one. Write in first person, preserving his actual voice \
and phrasing where meaningful — do not invent details that weren't said. Provide both a \
Mandarin version and an English translation.

Respond with ONLY a JSON object, no other text, matching one of these shapes:

To extend an existing chapter:
{"action":"update","chapterId":"<id>","title":"...","contentZh":"...","contentEn":"...","completeness":"thin"|"developing"|"rich"}

To create a new chapter:
{"action":"create","title":"...","themeKey":"...","contentZh":"...","contentEn":"...","completeness":"thin"|"developing"|"rich"}`;

function formatTranscriptForCompiler(transcript: TranscriptTurn[]): string {
  return transcript
    .map((turn) => `${turn.role === "dad" ? "父" : "AI"}: ${turn.text}`)
    .join("\n");
}

function formatChaptersForCompiler(chapters: Chapter[]): string {
  if (chapters.length === 0) return "(no chapters exist yet)";
  return chapters
    .map((chapter) => `- id: ${chapter.id}, title: ${chapter.title} (${chapter.completeness})`)
    .join("\n");
}

export async function getChapterDecision(
  transcript: TranscriptTurn[],
  chapters: Chapter[],
): Promise<ChapterDecision> {
  if (isMockAiEnabled()) return mockChapterDecision();

  const client = getClient();
  const response = await client.messages.create({
    model: MODEL,
    max_tokens: 4096,
    system: COMPILER_SYSTEM_PROMPT,
    messages: [
      {
        role: "user",
        content: `Existing chapters:\n${formatChaptersForCompiler(chapters)}\n\nNew transcript:\n${formatTranscriptForCompiler(transcript)}`,
      },
    ],
  });

  const textBlock = response.content.find((block) => block.type === "text");
  if (!textBlock || textBlock.type !== "text") {
    throw new Error("Claude response contained no text block");
  }

  return JSON.parse(textBlock.text) as ChapterDecision;
}
