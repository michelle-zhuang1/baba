import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/db", () => ({
  getSession: vi.fn(),
  appendTurns: vi.fn(),
  getChapterSummaries: vi.fn(),
}));
vi.mock("@/lib/claude", () => ({
  getTurnResult: vi.fn(),
}));
vi.mock("@/lib/whisper", () => ({
  transcribeAudio: vi.fn(),
}));

import { getSession, appendTurns, getChapterSummaries } from "@/lib/db";
import { getTurnResult } from "@/lib/claude";
import { transcribeAudio } from "@/lib/whisper";
import { POST } from "./route";

const mockGetSession = vi.mocked(getSession);
const mockAppendTurns = vi.mocked(appendTurns);
const mockGetChapterSummaries = vi.mocked(getChapterSummaries);
const mockGetTurnResult = vi.mocked(getTurnResult);
const mockTranscribeAudio = vi.mocked(transcribeAudio);

const emptyGapCheckState = {
  peopleMentioned: [],
  decadesCovered: [],
  topicsCovered: [],
  followUpCount: 0,
};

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

  it("transcribes the audio, appends both turns, and returns the next question", async () => {
    const audio = new Blob(["fake audio bytes"], { type: "audio/webm" });

    mockGetSession.mockResolvedValue({
      id: "session-1",
      status: "in_progress",
      transcript: [{ role: "ai", text: "你小时候住在哪里？" }],
      gapCheckState: emptyGapCheckState,
    });
    mockTranscribeAudio.mockResolvedValue("台北。");
    mockGetChapterSummaries.mockResolvedValue([]);
    mockGetTurnResult.mockResolvedValue({
      classification: "sufficient",
      next_question: "台北的哪个区？",
      people_mentioned: [],
      decade_or_era: null,
      topic: "childhood home",
    });
    mockAppendTurns.mockResolvedValue({
      id: "session-1",
      status: "in_progress",
      transcript: [
        { role: "ai", text: "你小时候住在哪里？" },
        { role: "dad", text: "台北。" },
        { role: "ai", text: "台北的哪个区？" },
      ],
      gapCheckState: { ...emptyGapCheckState, topicsCovered: ["childhood home"] },
    });

    const response = await POST(makeRequest("correct-secret", audio), makeParams("session-1"));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toEqual({ transcribedText: "台北。", question: "台北的哪个区？" });
    expect(mockAppendTurns).toHaveBeenCalledWith(
      "session-1",
      [
        { role: "dad", text: "台北。" },
        { role: "ai", text: "台北的哪个区？" },
      ],
      { ...emptyGapCheckState, topicsCovered: ["childhood home"] },
    );
  });

  it("caps follow-ups at one per thread and merges extracted people/decades into state", async () => {
    const audio = new Blob(["fake audio bytes"], { type: "audio/webm" });

    mockGetSession.mockResolvedValue({
      id: "session-1",
      status: "in_progress",
      transcript: [{ role: "ai", text: "那次搬家是什么时候？" }],
      gapCheckState: { ...emptyGapCheckState, followUpCount: 1 }, // already had one follow-up
    });
    mockTranscribeAudio.mockResolvedValue("我不太记得了。");
    mockGetChapterSummaries.mockResolvedValue([]);
    mockGetTurnResult.mockResolvedValue({
      classification: "thin-factual",
      next_question: "没关系，那我们聊聊别的吧 — 您还记得当时家里有谁吗？",
      people_mentioned: ["Mei-ling"],
      decade_or_era: "1970s",
      topic: "the move",
    });
    mockAppendTurns.mockResolvedValue({
      id: "session-1",
      status: "in_progress",
      transcript: [],
      gapCheckState: {
        peopleMentioned: ["Mei-ling"],
        decadesCovered: ["1970s"],
        topicsCovered: ["the move"],
        followUpCount: 0,
      },
    });

    await POST(makeRequest("correct-secret", audio), makeParams("session-1"));

    // followUpCount was already at the cap, so applyTurnResult resets it to 0
    // even though this turn classified as thin-factual again — the route
    // must not let it climb past MAX_FOLLOW_UPS_PER_THREAD.
    expect(mockAppendTurns).toHaveBeenCalledWith(
      "session-1",
      expect.anything(),
      expect.objectContaining({
        peopleMentioned: ["Mei-ling"],
        decadesCovered: ["1970s"],
        followUpCount: 0,
      }),
    );
  });
});
