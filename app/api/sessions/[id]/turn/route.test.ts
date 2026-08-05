import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/db", () => ({
  getSession: vi.fn(),
  appendTurns: vi.fn(),
  getChapterSummaries: vi.fn(),
}));
vi.mock("@/lib/claude", () => ({
  getInterviewerReply: vi.fn(),
}));
vi.mock("@/lib/whisper", () => ({
  transcribeAudio: vi.fn(),
}));

import { getSession, appendTurns, getChapterSummaries } from "@/lib/db";
import { getInterviewerReply } from "@/lib/claude";
import { transcribeAudio } from "@/lib/whisper";
import { POST } from "./route";

const mockGetSession = vi.mocked(getSession);
const mockAppendTurns = vi.mocked(appendTurns);
const mockGetChapterSummaries = vi.mocked(getChapterSummaries);
const mockGetInterviewerReply = vi.mocked(getInterviewerReply);
const mockTranscribeAudio = vi.mocked(transcribeAudio);

function makeRequest(secret: string | undefined, audio?: Blob) {
  const form = new FormData();
  if (audio) form.set("audio", audio, "answer.webm");

  return new Request("http://localhost/api/sessions/session-1/turn", {
    method: "POST",
    headers: secret ? { "x-interview-secret": secret } : {},
    body: form,
  });
}

function makeParams(id: string) {
  return { params: Promise.resolve({ id }) };
}

describe("POST /api/sessions/[id]/turn", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.stubEnv("INTERVIEW_SECRET", "correct-secret");
  });

  it("rejects requests without a valid interview secret", async () => {
    const response = await POST(makeRequest("wrong-secret"), makeParams("session-1"));

    expect(response.status).toBe(401);
    expect(mockGetSession).not.toHaveBeenCalled();
  });

  it("transcribes the audio, appends both turns, and returns Claude's follow-up", async () => {
    const audio = new Blob(["fake audio bytes"], { type: "audio/webm" });

    mockGetSession.mockResolvedValue({
      id: "session-1",
      status: "in_progress",
      transcript: [{ role: "ai", text: "你小时候住在哪里？" }],
    });
    mockTranscribeAudio.mockResolvedValue("台北。");
    mockGetChapterSummaries.mockResolvedValue([]);
    mockGetInterviewerReply.mockResolvedValue("台北的哪个区？");
    mockAppendTurns.mockResolvedValue({
      id: "session-1",
      status: "in_progress",
      transcript: [
        { role: "ai", text: "你小时候住在哪里？" },
        { role: "dad", text: "台北。" },
        { role: "ai", text: "台北的哪个区？" },
      ],
    });

    const response = await POST(makeRequest("correct-secret", audio), makeParams("session-1"));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toEqual({ transcribedText: "台北。", question: "台北的哪个区？" });
    expect(mockAppendTurns).toHaveBeenCalledWith("session-1", [
      { role: "dad", text: "台北。" },
      { role: "ai", text: "台北的哪个区？" },
    ]);
  });
});
