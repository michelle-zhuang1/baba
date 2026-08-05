import { describe, expect, it } from "vitest";
import { buildConversationMessages, buildInterviewerSystemPrompt } from "./interview";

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
