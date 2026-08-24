import { describe, expect, it } from "vitest";
import {
  applyTurnResult,
  buildConversationMessages,
  buildGapCheckContext,
  buildInterviewerSystemPrompt,
  initialSessionState,
  type TurnResult,
} from "./interview";

describe("buildInterviewerSystemPrompt", () => {
  it("tells the interviewer to start fresh when there are no chapters yet", () => {
    const prompt = buildInterviewerSystemPrompt([]);

    expect(prompt).toContain("no chapters have been written yet");
  });

  it("lists existing chapters with their completeness so thin ones can be prioritized", () => {
    const prompt = buildInterviewerSystemPrompt([
      { title: "Childhood in Taipei", themeKey: "childhood", completeness: "rich" },
      { title: "Coming to the US", themeKey: "immigration", completeness: "thin" },
    ]);

    expect(prompt).toContain("Childhood in Taipei (rich)");
    expect(prompt).toContain("Coming to the US (thin)");
    expect(prompt).toContain("Prioritize");
  });

  it("appends extra context when provided, without disturbing the base prompt", () => {
    const withContext = buildInterviewerSystemPrompt([], "People mentioned so far: none yet");
    const withoutContext = buildInterviewerSystemPrompt([]);

    expect(withContext).toContain("no chapters have been written yet");
    expect(withContext).toContain("People mentioned so far: none yet");
    expect(withContext.startsWith(withoutContext)).toBe(true);
  });
});

describe("buildConversationMessages", () => {
  it("asks Claude to open the interview when the transcript is empty", () => {
    const messages = buildConversationMessages([]);

    expect(messages).toEqual([
      { role: "user", content: "[BEGIN_INTERVIEW] Please ask your first question now." },
    ]);
  });

  it("maps dad turns to user and ai turns to assistant, preserving order", () => {
    const messages = buildConversationMessages([
      { role: "ai", text: "你小时候住在哪里？" },
      { role: "dad", text: "台北。" },
      { role: "ai", text: "台北的哪个区？" },
    ]);

    expect(messages).toEqual([
      { role: "assistant", content: "你小时候住在哪里？" },
      { role: "user", content: "台北。" },
      { role: "assistant", content: "台北的哪个区？" },
    ]);
  });
});

function makeTurnResult(overrides: Partial<TurnResult> = {}): TurnResult {
  return {
    classification: "sufficient",
    next_question: "next question",
    people_mentioned: [],
    decade_or_era: null,
    topic: "a topic",
    ...overrides,
  };
}

describe("applyTurnResult", () => {
  it("increments followUpCount on thin-factual, up to the per-thread cap", () => {
    const afterFirst = applyTurnResult(
      initialSessionState(),
      makeTurnResult({ classification: "thin-factual" }),
    );
    expect(afterFirst.followUpCount).toBe(1);

    const afterSecond = applyTurnResult(afterFirst, makeTurnResult({ classification: "thin-factual" }));
    expect(afterSecond.followUpCount).toBe(0); // cap already hit — resets rather than climbing to 2
  });

  it("resets followUpCount on sufficient and thin-emotional regardless of prior count", () => {
    const primed = { ...initialSessionState(), followUpCount: 1 };

    expect(applyTurnResult(primed, makeTurnResult({ classification: "sufficient" })).followUpCount).toBe(0);
    expect(applyTurnResult(primed, makeTurnResult({ classification: "thin-emotional" })).followUpCount).toBe(0);
  });

  it("dedupes people mentioned case-insensitively, trimming whitespace", () => {
    const afterFirst = applyTurnResult(
      initialSessionState(),
      makeTurnResult({ people_mentioned: ["Mei-ling"] }),
    );
    const afterSecond = applyTurnResult(
      afterFirst,
      makeTurnResult({ people_mentioned: [" mei-ling ", "Dad"] }),
    );

    expect(afterSecond.peopleMentioned).toEqual(["Mei-ling", "Dad"]);
  });

  it("adds decade_or_era when present and leaves state untouched when null", () => {
    const withDecade = applyTurnResult(
      initialSessionState(),
      makeTurnResult({ decade_or_era: "1970s" }),
    );
    expect(withDecade.decadesCovered).toEqual(["1970s"]);

    const withoutDecade = applyTurnResult(withDecade, makeTurnResult({ decade_or_era: null }));
    expect(withoutDecade.decadesCovered).toEqual(["1970s"]);
  });

  it("appends every turn's topic to the running log, even duplicates", () => {
    const state = applyTurnResult(
      applyTurnResult(initialSessionState(), makeTurnResult({ topic: "the move" })),
      makeTurnResult({ topic: "the move" }),
    );

    expect(state.topicsCovered).toEqual(["the move", "the move"]);
  });
});

describe("buildGapCheckContext", () => {
  it("tells the model it hasn't hit the follow-up cap when it hasn't", () => {
    const context = buildGapCheckContext(initialSessionState());

    expect(context).toContain('next_question may be ONE concrete, narrow follow-up');
    expect(context).not.toContain("already had one follow-up");
  });

  it("instructs the model not to ask another follow-up once the cap is reached", () => {
    const context = buildGapCheckContext({ ...initialSessionState(), followUpCount: 1 });

    expect(context).toContain("already had one follow-up");
    expect(context).toContain("do not ask another narrow follow-up");
  });

  it("lists known people and decades so the interviewer can reference them", () => {
    const context = buildGapCheckContext({
      ...initialSessionState(),
      peopleMentioned: ["Mei-ling", "Dad"],
      decadesCovered: ["1970s"],
    });

    expect(context).toContain("Mei-ling, Dad");
    expect(context).toContain("1970s");
  });

  it("falls back to 'none yet' when nothing has been mentioned", () => {
    const context = buildGapCheckContext(initialSessionState());

    expect(context).toContain("People mentioned so far this project: none yet");
    expect(context).toContain("Decades/eras covered so far: none yet");
  });
});
