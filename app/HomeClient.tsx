"use client";

import { useState } from "react";
import { Libre_Caslon_Text, Source_Serif_4, Work_Sans } from "next/font/google";
import { heritageVars } from "./heritage-theme";

const libreCaslon = Libre_Caslon_Text({
  variable: "--font-headline",
  subsets: ["latin"],
  weight: ["400", "700"],
});

const sourceSerif = Source_Serif_4({
  variable: "--font-body",
  subsets: ["latin"],
});

const workSans = Work_Sans({
  variable: "--font-label",
  subsets: ["latin"],
});

const COPY = {
  zh: {
    appName: "爸爸的故事",
    heroTitle: ["一本正在生长的", "家族记忆之书"],
    heroSubtitle: "耐心记录，用心珍藏",
    quote: "从一次对话开始，把爸爸的故事，一页一页地写下来。",
    cta: "开始记录 · Begin the Journey",
    langToggle: "English",
    howItWorksLabel: "使用方法",
    howItWorksTitle: "两个私密链接，一本共同的书",
    forDad: "对爸爸",
    forDadBody: "打开专属的对话链接，用中文跟 AI 聊聊过去的日子。每次聊完，故事会自动整理成一个章节。",
    forFamily: "对家人",
    forFamilyBody: "打开专属的阅读链接，随时查看正在生长的这本书 — 中英双语，一章一章地读下去。",
    footer: "家族珍藏",
  },
  en: {
    appName: "Dad's Story",
    heroTitle: ["A Lifetime, Written Down,", "One Chapter at a Time"],
    heroSubtitle: "Recorded with Patience, Kept with Care",
    quote: "It begins with a conversation — and becomes a story, page by page.",
    cta: "开始记录 · Begin the Journey",
    langToggle: "中文",
    howItWorksLabel: "How It Works",
    howItWorksTitle: "Two Private Links, One Shared Book",
    forDad: "For Dad",
    forDadBody:
      "Open your private conversation link and talk with the AI in Mandarin about the past. Each conversation is turned into a chapter automatically.",
    forFamily: "For Family",
    forFamilyBody:
      "Open your private reading link anytime to see the book as it grows — bilingual, chapter by chapter.",
    footer: "Family Archive",
  },
};

export function HomeClient({ bookSecret }: { bookSecret: string }) {
  const [language, setLanguage] = useState<"zh" | "en">("zh");
  const t = COPY[language];

  return (
    <div
      style={heritageVars}
      className={`${libreCaslon.variable} ${sourceSerif.variable} ${workSans.variable} flex min-h-screen flex-1 flex-col bg-[var(--heritage-surface)] text-[var(--heritage-ink)]`}
    >

      <header className="flex items-center justify-between border-b border-[var(--heritage-border)] px-6 py-4 md:px-16">
        <span
          className="text-xl tracking-tight text-[var(--heritage-primary)]"
          style={{ fontFamily: "var(--heritage-font-headline)" }}
        >
          {t.appName}
        </span>
        <button
          type="button"
          onClick={() => setLanguage((prev) => (prev === "zh" ? "en" : "zh"))}
          className="border border-[var(--heritage-primary)] px-4 py-2 text-xs font-semibold uppercase tracking-widest text-[var(--heritage-primary)] transition-colors hover:bg-[var(--heritage-primary)] hover:text-[var(--heritage-surface)]"
          style={{ fontFamily: "var(--heritage-font-label)" }}
        >
          {t.langToggle}
        </button>
      </header>

      <main className="flex flex-1 flex-col items-center px-6 pb-32 pt-20 md:px-16">
        <div className="max-w-xl text-center">
          <h1
            className="text-4xl leading-tight text-[var(--heritage-primary)] md:text-5xl"
            style={{ fontFamily: "var(--heritage-font-headline)" }}
          >
            {t.heroTitle.map((line, i) => (
              <span key={i}>
                {line}
                {i < t.heroTitle.length - 1 && <br />}
              </span>
            ))}
          </h1>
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
        </div>

        {/* Decorative seal in place of a family photo — no real photo to show on a public page */}
        <div className="relative my-16">
          <div className="absolute -top-4 -left-4 h-12 w-12 border-t-2 border-l-2 border-[var(--heritage-primary)] opacity-30" />
          <div className="absolute -top-4 -right-4 h-12 w-12 border-t-2 border-r-2 border-[var(--heritage-primary)] opacity-30" />
          <div className="absolute -bottom-4 -left-4 h-12 w-12 border-b-2 border-l-2 border-[var(--heritage-primary)] opacity-30" />
          <div className="absolute -bottom-4 -right-4 h-12 w-12 border-b-2 border-r-2 border-[var(--heritage-primary)] opacity-30" />
          <div className="flex h-56 w-56 items-center justify-center border border-[var(--heritage-border)] bg-white">
            <svg width="96" height="96" viewBox="0 0 120 120" fill="none" stroke="var(--heritage-primary)" strokeWidth="2" className="opacity-80">
              <circle cx="60" cy="40" r="16" />
              <circle cx="83" cy="55" r="16" />
              <circle cx="74" cy="82" r="16" />
              <circle cx="46" cy="82" r="16" />
              <circle cx="37" cy="55" r="16" />
            </svg>
          </div>
        </div>

        <p
          className="max-w-md text-center text-lg italic leading-relaxed text-[var(--heritage-ink-muted)]"
          style={{ fontFamily: "var(--heritage-font-body)" }}
        >
          &ldquo;{t.quote}&rdquo;
        </p>

        {/* NOTE: this links straight to the book with the real BOOK_SECRET baked
            into the page, which only makes sense while this is a private dev/test
            deployment (see issue #5). Once baba is actually deployed publicly,
            a public "/" page can't embed the shared secret without defeating the
            link-sharing access model from ADR-0001 — revisit then. */}
        <a
          href={bookSecret ? `/book/${bookSecret}` : "#"}
          className="mt-14 border border-[var(--heritage-primary)] bg-[var(--heritage-primary)] px-12 py-5 text-xs font-semibold uppercase tracking-widest text-[var(--heritage-surface)] transition-colors hover:bg-[var(--heritage-surface)] hover:text-[var(--heritage-primary)]"
          style={{ fontFamily: "var(--heritage-font-label)" }}
        >
          {t.cta}
        </a>

        <section className="mt-32 max-w-2xl text-center">
          <span
            className="mb-4 block text-xs uppercase tracking-[0.25em] text-[var(--heritage-gold)]"
            style={{ fontFamily: "var(--heritage-font-label)" }}
          >
            {t.howItWorksLabel}
          </span>
          <h2
            className="mb-10 text-2xl text-[var(--heritage-primary)] md:text-3xl"
            style={{ fontFamily: "var(--heritage-font-headline)" }}
          >
            {t.howItWorksTitle}
          </h2>
          <div className="grid gap-10 text-left md:grid-cols-2">
            <div>
              <span
                className="mb-2 block text-xs uppercase tracking-[0.2em] text-[var(--heritage-gold)]"
                style={{ fontFamily: "var(--heritage-font-label)" }}
              >
                {t.forDad}
              </span>
              <p className="text-lg leading-relaxed" style={{ fontFamily: "var(--heritage-font-body)" }}>
                {t.forDadBody}
              </p>
            </div>
            <div>
              <span
                className="mb-2 block text-xs uppercase tracking-[0.2em] text-[var(--heritage-gold)]"
                style={{ fontFamily: "var(--heritage-font-label)" }}
              >
                {t.forFamily}
              </span>
              <p className="text-lg leading-relaxed" style={{ fontFamily: "var(--heritage-font-body)" }}>
                {t.forFamilyBody}
              </p>
            </div>
          </div>
        </section>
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
