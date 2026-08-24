import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/db", () => ({
  getChapterSummaries: vi.fn(),
  createSession: vi.fn(),
}));
vi.mock("@/lib/claude", () => ({
  getInterviewerReply: vi.fn(),
}));

import { getChapterSummaries, createSession } from "@/lib/db";
import { getInterviewerReply } from "@/lib/claude";
import { POST } from "./route";

const mockGetChapterSummaries = vi.mocked(getChapterSummaries);
const mockCreateSession = vi.mocked(createSession);
const mockGetInterviewerReply = vi.mocked(getInterviewerReply);

function makeRequest(secret?: string) {
  return new Request("http://localhost/api/sessions", {
    method: "POST",
    headers: secret ? { "x-interview-secret": secret } : {},
  });
}

describe("POST /api/sessions", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.stubEnv("INTERVIEW_SECRET", "correct-secret");
  });

  it("rejects requests without a valid interview secret", async () => {
    const response = await POST(makeRequest("wrong-secret"));

    expect(response.status).toBe(401);
    expect(mockGetChapterSummaries).not.toHaveBeenCalled();
  });

  it("creates a session and returns Claude's opening question when the secret is valid", async () => {
    mockGetChapterSummaries.mockResolvedValue([
      { title: "Childhood in Taipei", themeKey: "childhood", completeness: "rich" },
    ]);
    mockGetInterviewerReply.mockResolvedValue("你在美国的第一份工作是什么？");
    mockCreateSession.mockResolvedValue({
      id: "session-1",
      status: "in_progress",
      transcript: [{ role: "ai", text: "你在美国的第一份工作是什么？" }],
      gapCheckState: { peopleMentioned: [], decadesCovered: [], topicsCovered: [], followUpCount: 0 },
    });

    const response = await POST(makeRequest("correct-secret"));
    const body = await response.json();

    expect(response.status).toBe(201);
    expect(body).toEqual({ sessionId: "session-1", question: "你在美国的第一份工作是什么？" });
    expect(mockCreateSession).toHaveBeenCalledWith("你在美国的第一份工作是什么？");
  });
});
