import { isValidSecret } from "@/lib/auth";
import { completeSession, getChapters, getSession, upsertChapter } from "@/lib/db";
import { getChapterDecision } from "@/lib/claude";
import { applyChapterDecision } from "@/lib/chapters";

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

  const [session, chapters] = await Promise.all([getSession(id), getChapters()]);
  const decision = await getChapterDecision(session.transcript, chapters);
  const upsertPayload = applyChapterDecision(chapters, decision, id);
  const chapter = await upsertChapter(upsertPayload);
  await completeSession(id);

  return Response.json({ chapter }, { status: 200 });
}
