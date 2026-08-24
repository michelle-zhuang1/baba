import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/db", () => ({
  getSession: vi.fn(),
  getChapters: vi.fn(),
  upsertChapter: vi.fn(),
  completeSession: vi.fn(),
}));
vi.mock("@/lib/claude", () => ({
  getChapterDecision: vi.fn(),
}));

import { getSession, getChapters, upsertChapter, completeSession } from "@/lib/db";
import { getChapterDecision } from "@/lib/claude";
import { POST } from "./route";

const mockGetSession = vi.mocked(getSession);
const mockGetChapters = vi.mocked(getChapters);
const mockUpsertChapter = vi.mocked(upsertChapter);
const mockCompleteSession = vi.mocked(completeSession);
const mockGetChapterDecision = vi.mocked(getChapterDecision);

function makeRequest(secret: string | undefined) {
  return new Request("http://localhost/api/sessions/session-1/complete", {
    method: "POST",
    headers: secret ? { "x-interview-secret": secret } : {},
  });
}

function makeParams(id: string) {
  return { params: Promise.resolve({ id }) };
}

describe("POST /api/sessions/[id]/complete", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.stubEnv("INTERVIEW_SECRET", "correct-secret");
  });

  it("rejects requests without a valid interview secret", async () => {
    const response = await POST(makeRequest("wrong-secret"), makeParams("session-1"));

    expect(response.status).toBe(401);
    expect(mockGetSession).not.toHaveBeenCalled();
  });

  it("compiles the session into a new chapter and marks the session completed", async () => {
    mockGetSession.mockResolvedValue({
      id: "session-1",
      status: "in_progress",
      transcript: [
        { role: "ai", text: "你小时候住在哪里？" },
        { role: "dad", text: "台北。" },
      ],
      gapCheckState: { peopleMentioned: [], decadesCovered: [], topicsCovered: [], followUpCount: 0 },
    });
    mockGetChapters.mockResolvedValue([]);
    mockGetChapterDecision.mockResolvedValue({
      action: "create",
      title: "Childhood in Taipei",
      themeKey: "childhood",
      contentZh: "他在台北长大。",
      contentEn: "He grew up in Taipei.",
      completeness: "thin",
    });
    mockUpsertChapter.mockResolvedValue({
      id: "ch-new",
      title: "Childhood in Taipei",
      themeKey: "childhood",
      contentZh: "他在台北长大。",
      contentEn: "He grew up in Taipei.",
      completeness: "thin",
      orderIndex: 0,
      sourceSessionIds: ["session-1"],
    });

    const response = await POST(makeRequest("correct-secret"), makeParams("session-1"));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toEqual({
      chapter: {
        id: "ch-new",
        title: "Childhood in Taipei",
        themeKey: "childhood",
        contentZh: "他在台北长大。",
        contentEn: "He grew up in Taipei.",
        completeness: "thin",
        orderIndex: 0,
        sourceSessionIds: ["session-1"],
      },
    });
    expect(mockUpsertChapter).toHaveBeenCalledWith({
      title: "Childhood in Taipei",
      themeKey: "childhood",
      contentZh: "他在台北长大。",
      contentEn: "He grew up in Taipei.",
      completeness: "thin",
      orderIndex: 0,
      sourceSessionIds: ["session-1"],
    });
    expect(mockCompleteSession).toHaveBeenCalledWith("session-1");
  });
});
