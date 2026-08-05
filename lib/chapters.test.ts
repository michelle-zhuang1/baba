import { describe, expect, it } from "vitest";
import { applyChapterDecision, type Chapter } from "./chapters";

describe("applyChapterDecision", () => {
  it("creates a new chapter appended at the end when the decision is 'create'", () => {
    const existing: Chapter[] = [
      {
        id: "ch-1",
        title: "Childhood in Taipei",
        themeKey: "childhood",
        contentZh: "...",
        contentEn: "...",
        completeness: "rich",
        orderIndex: 0,
        sourceSessionIds: ["s-1"],
      },
    ];

    const result = applyChapterDecision(
      existing,
      {
        action: "create",
        title: "Coming to the US",
        themeKey: "immigration",
        contentZh: "移民故事",
        contentEn: "Immigration story",
        completeness: "thin",
      },
      "s-2",
    );

    expect(result).toEqual({
      title: "Coming to the US",
      themeKey: "immigration",
      contentZh: "移民故事",
      contentEn: "Immigration story",
      completeness: "thin",
      orderIndex: 1,
      sourceSessionIds: ["s-2"],
    });
  });

  it("merges into an existing chapter when the decision is 'update', preserving id/theme/order and appending the session id", () => {
    const existing: Chapter[] = [
      {
        id: "ch-1",
        title: "Childhood in Taipei",
        themeKey: "childhood",
        contentZh: "旧内容",
        contentEn: "old content",
        completeness: "thin",
        orderIndex: 0,
        sourceSessionIds: ["s-1"],
      },
    ];

    const result = applyChapterDecision(
      existing,
      {
        action: "update",
        chapterId: "ch-1",
        title: "Childhood in Taipei",
        contentZh: "更完整的内容",
        contentEn: "fuller content",
        completeness: "developing",
      },
      "s-2",
    );

    expect(result).toEqual({
      id: "ch-1",
      title: "Childhood in Taipei",
      themeKey: "childhood",
      contentZh: "更完整的内容",
      contentEn: "fuller content",
      completeness: "developing",
      orderIndex: 0,
      sourceSessionIds: ["s-1", "s-2"],
    });
  });

  it("does not duplicate the session id if the same session is applied twice", () => {
    const existing: Chapter[] = [
      {
        id: "ch-1",
        title: "Childhood in Taipei",
        themeKey: "childhood",
        contentZh: "旧内容",
        contentEn: "old content",
        completeness: "thin",
        orderIndex: 0,
        sourceSessionIds: ["s-1"],
      },
    ];

    const result = applyChapterDecision(
      existing,
      {
        action: "update",
        chapterId: "ch-1",
        title: "Childhood in Taipei",
        contentZh: "更完整的内容",
        contentEn: "fuller content",
        completeness: "developing",
      },
      "s-1",
    );

    expect(result.sourceSessionIds).toEqual(["s-1"]);
  });

  it("throws when the decision references a chapter id that doesn't exist", () => {
    expect(() =>
      applyChapterDecision(
        [],
        {
          action: "update",
          chapterId: "does-not-exist",
          title: "x",
          contentZh: "x",
          contentEn: "x",
          completeness: "thin",
        },
        "s-1",
      ),
    ).toThrow("No chapter found with id does-not-exist");
  });
});
