import { isValidSecret } from "@/lib/auth";
import { getChapterSummaries, createSession } from "@/lib/db";
import { getInterviewerReply } from "@/lib/claude";
import { buildConversationMessages, buildInterviewerSystemPrompt } from "@/lib/interview";

export async function POST(request: Request): Promise<Response> {
  const provided = request.headers.get("x-interview-secret") ?? "";
  const expected = process.env.INTERVIEW_SECRET ?? "";

  if (!isValidSecret(provided, expected)) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  const chapters = await getChapterSummaries();
  const systemPrompt = buildInterviewerSystemPrompt(chapters);
  const messages = buildConversationMessages([]);
  const question = await getInterviewerReply(systemPrompt, messages);
  const session = await createSession(question);

  return Response.json({ sessionId: session.id, question }, { status: 201 });
}
