import type { Completeness } from "./interview";

export type Chapter = {
  id: string;
  title: string;
  themeKey: string;
  contentZh: string;
  contentEn: string;
  completeness: Completeness;
  orderIndex: number;
  sourceSessionIds: string[];
};

export type ChapterUpsert = Omit<Chapter, "id"> & { id?: string };

export type ChapterDecision =
  | {
      action: "create";
      title: string;
      themeKey: string;
      contentZh: string;
      contentEn: string;
      completeness: Completeness;
    }
  | {
      action: "update";
      chapterId: string;
      title: string;
      contentZh: string;
      contentEn: string;
      completeness: Completeness;
    };

export function applyChapterDecision(
  existingChapters: Chapter[],
  decision: ChapterDecision,
  sessionId: string,
): ChapterUpsert {
  if (decision.action === "create") {
    return {
      title: decision.title,
      themeKey: decision.themeKey,
      contentZh: decision.contentZh,
      contentEn: decision.contentEn,
      completeness: decision.completeness,
      orderIndex: existingChapters.length,
      sourceSessionIds: [sessionId],
    };
  }

  const target = existingChapters.find((chapter) => chapter.id === decision.chapterId);
  if (!target) {
    throw new Error(`No chapter found with id ${decision.chapterId}`);
  }

  const sourceSessionIds = target.sourceSessionIds.includes(sessionId)
    ? target.sourceSessionIds
    : [...target.sourceSessionIds, sessionId];

  return {
    id: target.id,
    title: decision.title,
    themeKey: target.themeKey,
    contentZh: decision.contentZh,
    contentEn: decision.contentEn,
    completeness: decision.completeness,
    orderIndex: target.orderIndex,
    sourceSessionIds,
  };
}
