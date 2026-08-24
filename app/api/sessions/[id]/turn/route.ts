import { isValidSecret } from "@/lib/auth";
import { appendTurns, getChapterSummaries, getSession } from "@/lib/db";
import { getTurnResult } from "@/lib/claude";
import { transcribeAudio } from "@/lib/whisper";
import {
  applyTurnResult,
  buildConversationMessages,
  buildGapCheckContext,
  buildInterviewerSystemPrompt,
} from "@/lib/interview";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const provided = request.headers.get("x-interview-secret") ?? "";
  const expected = process.env.INTERVIEW_SECRET ?? "";

  if (!isValidSecret(provided, expected)) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const form = await request.formData();
  const audio = form.get("audio") as File;

  const [session, transcribedText, chapters] = await Promise.all([
    getSession(id),
    transcribeAudio(audio),
    getChapterSummaries(),
  ]);

  const dadTurn = { role: "dad" as const, text: transcribedText };
  const systemPrompt = buildInterviewerSystemPrompt(chapters, buildGapCheckContext(session.gapCheckState));
  const messages = buildConversationMessages([...session.transcript, dadTurn]);
  const result = await getTurnResult(systemPrompt, messages);
  const aiTurn = { role: "ai" as const, text: result.next_question };
  const gapCheckState = applyTurnResult(session.gapCheckState, result);

  await appendTurns(id, [dadTurn, aiTurn], gapCheckState);

  return Response.json({ transcribedText, question: result.next_question }, { status: 200 });
}
