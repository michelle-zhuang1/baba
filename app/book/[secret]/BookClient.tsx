"use client";

import { useState } from "react";
import { heritageVars } from "../../heritage-theme";

type Chapter = {
  id: string;
  title: string;
  contentZh: string;
  contentEn: string;
};

const COPY = {
  zh: {
    appName: "爸爸的故事",
    heroTitle: "岁月静好，字字为证",
    heroSubtitle: "一本正在生长的家族记忆之书",
    langToggle: "English",
    empty: "还没有章节 — 完成第一次对话后会出现在这里。",
    quote: "有些故事无法言说，只能在字里行间静静流淌。",
    footer: "家族珍藏",
    chapter: (n: number) => `第 ${n} 章`,
  },
  en: {
    appName: "Dad's Story",
    heroTitle: "A Lifetime, Written Down",
    heroSubtitle: "A book of family memories, still being written",
    langToggle: "中文",
    empty: "No chapters yet — they'll appear here after the first conversation.",
    quote: "Some stories are not told aloud, only quietly kept between the lines.",
    footer: "Family Archive",
    chapter: (n: number) => `Chapter ${n}`,
  },
};

export function BookClient({ chapters }: { chapters: Chapter[] }) {
  const [language, setLanguage] = useState<"zh" | "en">("zh");
  const t = COPY[language];

  return (
    <div style={heritageVars} className="min-h-screen bg-[var(--heritage-surface)] text-[var(--heritage-ink)]">

      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-[var(--heritage-border)] bg-[var(--heritage-surface)]/90 px-6 py-4 backdrop-blur-sm md:px-16">
        <h1
          className="text-xl tracking-tight text-[var(--heritage-primary)] md:text-2xl"
          style={{ fontFamily: "var(--heritage-font-headline)" }}
        >
          {t.appName}
        </h1>
        <button
          type="button"
          onClick={() => setLanguage((prev) => (prev === "zh" ? "en" : "zh"))}
          className="border border-[var(--heritage-primary)] px-4 py-2 text-xs font-semibold uppercase tracking-widest text-[var(--heritage-primary)] transition-colors hover:bg-[var(--heritage-primary)] hover:text-[var(--heritage-surface)]"
          style={{ fontFamily: "var(--heritage-font-label)" }}
        >
          {t.langToggle}
        </button>
      </header>

      <main className="mx-auto max-w-3xl px-6 pb-32 pt-16 md:px-16">
        <div className="mb-20 text-center">
          <h2
            className="text-4xl leading-tight text-[var(--heritage-primary)] md:text-5xl"
            style={{ fontFamily: "var(--heritage-font-headline)" }}
          >
            {t.heroTitle}
          </h2>
          <div className="mt-6 flex items-center justify-center gap-4">
            <div className="h-px w-12 bg-[var(--heritage-border)]" />
            <span
              className="text-xs uppercase tracking-[0.25em] text-[var(--heritage-gold)]"
              style={{ fontFamily: "var(--heritage-font-label)" }}
            >
              {t.heroSubtitle}
            </span>
            <div className="h-px w-12 bg-[var(--heritage-border)]" />
          </div>
          <p
            className="mx-auto mt-10 max-w-lg text-lg italic leading-relaxed text-[var(--heritage-ink-muted)]"
            style={{ fontFamily: "var(--heritage-font-body)" }}
          >
            &ldquo;{t.quote}&rdquo;
          </p>
        </div>

        {chapters.length === 0 ? (
          <p
            className="text-center text-lg italic text-[var(--heritage-ink-muted)]"
            style={{ fontFamily: "var(--heritage-font-body)" }}
          >
            {t.empty}
          </p>
        ) : (
          <div className="space-y-20">
            {chapters.map((chapter, index) => (
              <article key={chapter.id}>
                <span
                  className="mb-3 block text-xs uppercase tracking-[0.2em] text-[var(--heritage-gold)]"
                  style={{ fontFamily: "var(--heritage-font-label)" }}
                >
                  {t.chapter(index + 1)}
                </span>
                <h3
                  className="mb-6 text-2xl text-[var(--heritage-primary)] md:text-3xl"
                  style={{ fontFamily: "var(--heritage-font-headline)" }}
                >
                  {chapter.title}
                </h3>
                <p
                  className="whitespace-pre-wrap text-lg leading-relaxed"
                  style={{ fontFamily: "var(--heritage-font-body)" }}
                >
                  {language === "zh" ? chapter.contentZh : chapter.contentEn}
                </p>

                {index < chapters.length - 1 && (
                  <div className="mt-20 flex items-center justify-center gap-4 opacity-60">
                    <div className="h-px w-16 bg-[var(--heritage-border)]" />
                    <svg
                      width="20"
                      height="20"
                      viewBox="0 0 120 120"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="6"
                      className="text-[var(--heritage-primary)]"
                    >
                      <circle cx="60" cy="40" r="16" />
                      <circle cx="83" cy="55" r="16" />
                      <circle cx="74" cy="82" r="16" />
                      <circle cx="46" cy="82" r="16" />
                      <circle cx="37" cy="55" r="16" />
                    </svg>
                    <div className="h-px w-16 bg-[var(--heritage-border)]" />
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </main>

      <footer className="border-t border-[var(--heritage-border)] py-10 text-center">
        <p
          className="text-xs uppercase tracking-[0.3em] text-[var(--heritage-gold)]"
          style={{ fontFamily: "var(--heritage-font-label)" }}
        >
          {t.footer}
        </p>
      </footer>
    </div>
  );
}
