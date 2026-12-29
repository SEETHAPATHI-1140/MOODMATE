# MoodMate

**Status:** Phase 1 (Clickable UI Prototype & Usability Test Script) — *Awaiting approval before Phase 2*

MoodMate is an educational mobile and web platform designed to help students aged **13–18 in India** identify, understand, and manage their emotions—with a primary goal of **improving emotion-naming skill** (granularity/differentiation) and **measuring whether it improved** through pre-test, post-test, and 4-week follow-up assessments.

> **Important positioning:** MoodMate is an **education product**. It does **not** diagnose, treat, provide therapy, offer an AI chatbot, or claim proven clinical effectiveness.

---

## Repository Structure

```text
moodmate/
├── README.md
├── prototype/                                # Phase 1 offline clickable HTML/CSS/JS prototype
│   ├── index.html
│   ├── styles.css
│   ├── data.js                               # Draft placeholder content (zero GoEmotions text)
│   └── app.js
└── docs/
    ├── phase-0/
    │   ├── requirements-and-journeys.md      # Functional/NFR/safety/privacy requirements, v1 scope, 4 user journeys
    │   ├── data-model-and-architecture.md    # Local encrypted DB, PostgreSQL schema, sync/privacy boundaries, stack review
    │   ├── dataset-audit-and-evaluation.md   # Verified GoEmotions audit, licence/safety rules, pre/post/follow-up eval plan
    │   └── risks-privacy-and-safeguarding.md # Risk register, DPDP/safeguarding checklist, Phase 0 self-report
    └── phase-1/
        ├── usability-test-script.md          # 5–8 student test script (blank observation matrix)
        └── phase-1-report.md                 # Phase 1 Definition of Done report
```

*(Production Flutter/FastAPI/React code is intentionally not scaffolded yet. Per the project phased gate rule, Phase 2 begins only after Phase 1 review and approval.)*

---

## Phase Roadmap

| Phase | Scope | Status | Gate |
|---|---|---|---|
| **0** | Requirements, user journeys, data model, architecture, risk list, assumptions & open questions | **Complete (defaults carried forward)** | Revise D1–D10 anytime before Phase 2 |
| **1** | Clickable UI prototype; usability test script for 5–8 students | **Complete (draft)** | Awaiting user review & approval |
| **2** | Core app: onboarding, consent, vocabulary, lessons, quizzes, offline encrypted storage | Not started | Blocked on Phase 1 approval |
| **3** | Optional check-in, coping toolbox, help screen, progress view | Not started | Blocked on Phase 2 |
| **4** | FastAPI + PostgreSQL backend, content editor, counsellor dashboard (k ≥ 10), pre/post/follow-up tests | Not started | Blocked on Phase 3 |
| **5** | Optional GoEmotions-trained suggestion model (behind feature flag, on-device preference) | Not started | Blocked on Phase 4 + ethics/counsellor review |
| **6** | Security review, accessibility audit, pilot build, store listing, full documentation | Not started | Blocked on Phase 5 (or Phase 4 if ML deferred) |

---

## Evidence Basis (Summary)

Design choices are anchored to the supplied literature review (*"Literature review on emotional awareness learning apps"*, 26 Dec 2026; 11 studies):

- **Repeated, contrastive practice over time:** A 4-week game (*EmoTIC*, de la Barrera et al., 2021) and a 2-day word task (Matt et al., 2024) showed no clear gain in emotional intelligence/differentiation → MoodMate centres on sequenced lessons, confusable-pair comparisons, scenario quizzes with multi-answer explanations, and spaced repetition.
- **Short, co-designed sessions:** Low engagement undermined *Eda* (Moltrecht et al., 2021: 57.5% uptake) and *AffeCT* (Schweizer et al., 2023) → 3–5 minute activities tested early with 5–8 students.
- **Safety against adverse effects:** Some digital tools reported adverse effects (Thomson et al., 2025) → check-ins are strictly optional, deletable, never streak-punitive, and paired with a persistent Help button and clear route to a trusted adult or counsellor.
- **Honest evaluation:** Existing apps (e.g., *How We Feel*) lack cited controlled studies in the review; reviewed trials are often small, short, or self-report-only → pre-test, post-test, and 4-week follow-up on unseen scenarios alongside a comparison group.

---

## Phase 0 Definition of Done Check

| Criterion | Phase 0 Status |
|---|---|
| Docs structured cleanly in repo | Yes (`docs/phase-0/*.md`) |
| No secrets in code | Yes (no code/credentials created) |
| No fabricated data, results, or test passes | Yes (GoEmotions counts verified directly against `Emotions` sheet; evaluation plan is templates/protocol only) |
| Errors/edge cases & open risks documented | Yes (see [risks-privacy-and-safeguarding.md](docs/phase-0/risks-privacy-and-safeguarding.md)) |
| Automated tests (80%+ coverage on business logic) | N/A in Phase 0 (no executable code yet; planned starting Phase 2) |
| Runs from a clean clone | N/A in Phase 0 (documentation only) |

---

## Quick Run (Phase 1 Prototype)

Open [prototype/index.html](prototype/index.html) directly in any modern browser (zero build steps, works 100% offline).

## Next Step to Enter Phase 2

Run or review the clickable prototype alongside [usability-test-script.md](docs/phase-1/usability-test-script.md), confirm any revisions to the provisional Phase 0 decisions ([risks-privacy-and-safeguarding.md](docs/phase-0/risks-privacy-and-safeguarding.md#5-phase-0-open-decisions-confirm-before-phase-1)), and approve starting **Phase 2** (Flutter core app + SQLCipher offline storage).
