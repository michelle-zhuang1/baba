"use client";

import { useState } from "react";

type Chapter = {
  id: string;
  title: string;
  contentZh: string;
  contentEn: string;
};

export function BookClient({ chapters }: { chapters: Chapter[] }) {
  const [language, setLanguage] = useState<"zh" | "en">("zh");

  return (
    <>
      <div className="mb-8 flex items-center justify-between">
        <h1 className="text-3xl font-semibold">{language === "zh" ? "爸爸的故事" : "Dad's Story"}</h1>
        <button
          type="button"
          onClick={() => setLanguage((prev) => (prev === "zh" ? "en" : "zh"))}
          className="rounded-full border border-neutral-300 px-4 py-2 text-sm font-medium hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-800"
        >
          {language === "zh" ? "English" : "中文"}
        </button>
      </div>

      {chapters.length === 0 && (
        <p className="text-neutral-500">
          {language === "zh"
            ? "还没有章节 — 完成第一次对话后会出现在这里。"
            : "No chapters yet — they'll appear here after the first conversation."}
        </p>
      )}

      <div className="space-y-12">
        {chapters.map((chapter) => (
          <article key={chapter.id}>
            <h2 className="mb-3 text-xl font-medium">{chapter.title}</h2>
            <p className="whitespace-pre-wrap text-lg leading-relaxed">
              {language === "zh" ? chapter.contentZh : chapter.contentEn}
            </p>
          </article>
        ))}
      </div>
    </>
  );
}
