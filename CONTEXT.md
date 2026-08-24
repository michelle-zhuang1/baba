# Baba

Turns spoken interviews with the user's Mandarin-speaking father into a written memoir, one chapter at a time. Single-family v1 — see [ADR-0001](docs/adr/0001-scope-v1-to-single-family-use.md).

## Vocabulary

- **Session**: one interview sitting. Holds a `transcript` of alternating **turns** and a `status` (`in_progress` | `completed`). Created per visit to `/interview/[secret]`.
- **Turn**: one exchange unit in a transcript, `{ role: "dad" | "ai", text }`. "dad" turns come from Whisper transcription of recorded audio; "ai" turns are the interviewer's next question.
- **Chapter**: a memoir section keyed by a unique `themeKey` (e.g. a life topic), with parallel `contentZh`/`contentEn` text, an `orderIndex`, and the `sourceSessionIds` that fed it. Chapters are the durable output; sessions are ephemeral raw material.
- **Completeness**: `thin` | `developing` | `rich` — how developed a chapter's content is. Drives interviewer prioritization (thin/developing chapters get asked about before rich ones) and is set by the compile step, not the user.
- **Interviewer**: the Claude-driven persona that asks one Mandarin question at a time, digging for concrete detail before moving on. Prompted with the current chapter list + completeness so it knows what to probe next.
- **Compile**: the step (session `/complete`) where an LLM reads a finished session's transcript and the existing chapters and produces a **chapter decision**.
- **Chapter decision**: `create` (new chapter) or `update` (append/revise an existing one, matched by `chapterId`) — the compile step's sole output, applied deterministically by `applyChapterDecision`.
- **Secret**: a single shared bearer token per surface, not a per-user account. `INTERVIEW_SECRET` gates `/interview/[secret]` (recording), `BOOK_SECRET` gates `/book/[secret]` (reading). No accounts, no multi-tenancy — this is the ADR-0001 boundary.
- **Mock AI mode**: `MOCK_AI=true` swaps Claude/Whisper calls for canned responses (`lib/mock.ts`), for UI iteration without API cost.

## Shape of the system

```
/interview/[secret]  → record audio → POST /api/sessions/[id]/turn   → transcribe (Whisper) → next question (Claude)
                      → end session  → POST /api/sessions/[id]/complete → compile transcript → chapter decision → upsert chapter

/book/[secret]        → read-only chapter list (Supabase → getChapters)
```

- **Storage**: Supabase Postgres. Tables: `chapters`, `sessions`, `photos` (schema exists, no read/write path built yet — see Open work). `lib/db.ts` is the sole data-access layer.
- **AI providers**: Anthropic (interviewer questions + compile decisions, `lib/claude.ts`), OpenAI Whisper (transcription, `lib/whisper.ts`, `language: "zh"` hardcoded).
- **Auth**: `lib/auth.ts` — constant-time secret comparison, nothing else. There is no session/user auth model to speak of.

## Where v1 is headed

The interview → compile → book pipeline works end-to-end in code. v1's destination is a PRD for making this solid enough for **real, ongoing use with one family** — not a multi-tenant product. Tracked as GitHub issue #1 (wayfinder map); see `docs/agents/issue-tracker.md` for how issues are used here.

### Already decided
- Access is manual link-sharing (the two secrets above); no notifications/reminders in v1.
- Book output is web-only (`/book/[secret]`); no export or print-on-demand in v1.
- Photos are in scope for v1 (schema exists) — UI/API design is open (issue #3).
- Multi-family/tenancy, monetization, and growth are explicitly out of scope (ADR-0001).

### Open questions (active wayfinder tickets, issue #1's children)
- **#2** Raw audio retention policy — keep the dad's actual voice, or transcript-only (today's behavior)? Needs a rule that filters low-content answers ("mm", one-word replies) rather than a blanket policy.
- **#3** Photo support UI — `photos` table exists, no upload UI or API route yet. Blocked on the user's UI design references before `/prototype`-ing it.
- **#4** Chapter edit/correction mechanism — no way today to fix an AI-compiled chapter's mistakes short of re-interviewing. Who can edit, direct edit vs. flag-for-recompile, and whether edits are versioned are all open.
- **#5** Deployment/hosting — nothing is live anywhere yet. Credentials exist in `.env.local`; hosting target, secret delivery, and the dad's actual URL are unresolved.

### Not yet specified (no ticket yet)
- Cost/usage monitoring for Claude + Whisper spend.
- Backup/durability strategy for transcripts and chapters (this content is irreplaceable).
- A small interviewer-prompt tweak to slow down on emotionally/historically heavy topics — planned, not blocked on anything, just not yet done.

## Decisions

- [ADR-0001](docs/adr/0001-scope-v1-to-single-family-use.md) — scope v1 to solid, ongoing single-family use; defer multi-tenant/growth/monetization.
