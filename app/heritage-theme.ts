// "Chinese Floral Heritage" design system — see docs/agents or the reference
// design at stitch_father_s_life_stories (oxblood red on warm cream).
// Shared by app/page.tsx (via HomeClient) and app/book/[secret]/BookClient.tsx.
//
// A floral SVG watermark background was tried and scrapped (2026-08) — hand-
// authored bezier curves read as crisp/vector no matter the composition, not
// as a natural drawn texture. Don't re-add one without a real illustrated
// asset (photo/AI-generated), not procedural paths.

export const heritageVars = {
  "--heritage-surface": "#fcf9f2",
  "--heritage-ink": "#1b1c1c",
  "--heritage-ink-muted": "#5a403c",
  "--heritage-primary": "#610000",
  "--heritage-gold": "#735c00",
  "--heritage-border": "#e3beb8",
  "--heritage-font-headline": 'var(--font-headline), "Songti SC", "Noto Serif SC", serif',
  "--heritage-font-body": 'var(--font-body), "Songti SC", "Noto Serif SC", serif',
  "--heritage-font-label": 'var(--font-label), "PingFang SC", "Heiti SC", sans-serif',
} as React.CSSProperties;
