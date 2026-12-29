# Phase 0 — Risks, Privacy, Safeguarding & Open Decisions

---

## 1. Risk Register

*Likelihood / Severity scale: Low / Medium / High / Critical.*

| ID | Category | Risk | Likelihood | Severity | Mitigation | Owner |
|---|---|---|---|---|---|---|
| **R-01** | Safety / Clinical | Student enters self-harm or crisis text expecting a human to respond in real time. | Medium | **Critical** | Explicit notice on every free-text field (*"No one monitors your notes in real time"*); deterministic on-device crisis check triggers calm Help screen immediately; school-signed safeguarding protocol before pilot. | Product + Counsellor |
| **R-02** | Safety / Clinical | Digital emotional-awareness activity causes distress, rumination, or discomfort (seen in Thomson et al., 2025). | Medium | **High** | Optional, skippable, deletable check-ins; no punitive streaks; calm neutral wording; Help button on every screen; monitor reported discomfort in evaluation. | Product + Counsellor |
| **R-03** | Privacy / Legal | Non-compliance with India's **DPDP Act & Rules** for children (under-18 verifiable parental consent, prohibition on tracking/profiling/targeted ads). | Medium | **Critical** | Design Day 1 for DPDP compliance: hard parental-consent gate for ages 13–17, pseudonymous IDs, zero third-party tracking/ad SDKs, data minimization, export/delete flows. Obtain formal legal review on Rule 10 effective date and whether any school exemption applies (**do not assume one**). | Legal + Engineering |
| **R-04** | Privacy / Security | Shared family Android device exposes a student's private check-ins to parents/siblings. | High | **High** | Optional 4-digit app PIN / biometric lock, quick-lock button, encrypted SQLCipher storage, clear sign-out guidance; never put sensitive emotion words inside push notification previews. | Mobile Engineering |
| **R-05** | Privacy / Re-identification | Counsellor infers an individual student's scores from tiny classes or subtracting two filtered dashboard totals. | Medium | **High** | Hard `k ≥ 10` suppression + complement suppression in backend SQL/API; exclude individual check-ins and crisis triggers entirely from server/dashboard. | Backend Engineering |
| **R-06** | Safety / Content | Outdated or wrong crisis helpline numbers shipped in app. | Low | **Critical** | Verify Tele-MANAS and Childline from official government sources before **every** release; record verifier + date in `national_helpline` table; allow remote config updates with signature check. | Operations + Counsellor |
| **R-07** | Operational | Single-counsellor bottleneck delays content approval or creates weak single-reviewer oversight (`author != reviewer` impossible if only 1 person). | High | **Medium** | Start with a tight, fixed v1 content scope (16 emotions, 5 core pairs, ~40–60 practice scenarios + held-out test bank). Batch reviews weekly; track sign-off status in Content Editor; **do not release to students without qualified counsellor sign-off**. | Project Lead |
| **R-08** | Dataset / Ethics | Raw GoEmotions Reddit text (profanity, slurs, unredacted `/u/...` handles, adult themes) accidentally exposed to students or bundled in APK. | Low | **Critical** | Physical separation: raw dataset lives strictly outside mobile/web repos (never in `assets/`). CI guard rejects dataset filenames/hashes in app build. Scenarios authored fresh. | Engineering |
| **R-09** | Model / Accuracy | Phase 5 suggestion model mislabels teen emotions (Reddit≠India teens; BERT baseline 0.46 macro-F1; tiny test counts like `relief=11`, `nervousness=23`). | High | **High** | Keep model **OFF** behind feature flag in v1. If tested later: validate on counsellor-reviewed student sentences, cap at 3 *"Could it be...?"* suggestions, student decides, never run crisis check through ML. | ML Lead + Counsellor |
| **R-10** | Efficacy / Engagement | Low student engagement or no measurable skill gain (echoing *Eda*, *AffeCT*, *EmoTIC*, Matt et al., 2024). | Medium | **High** | 3–5 min sessions, co-design/test Phase 1 prototype with 5–8 students, spaced repetition for missed pairs, honest pre/post/4-week evaluation with comparison group; report null results transparently. | Product + Research |
| **R-11** | Technical / Access | App crashes or stalls on low-end Android phones (2–3 GB RAM) or poor school Wi-Fi. | Medium | **Medium** | Offline-first bundled core pack, lightweight animations, compact JSON deltas, test on real low-end Android hardware before pilot. | Mobile Engineering |
| **R-12** | Evaluation Integrity | Held-out pre/post/follow-up test items leak into practice quizzes, inflating apparent gains. | Low | **High** | Strict `pool` enum separation (`practice` vs `pre`/`post`/`followup`) enforced by DB constraint and automated unit tests. | Backend + QA |

---

## 2. Privacy & Legal Compliance Verification Checklist (India — DPDP Act & Rules)

> **Unverified legal item — flag for formal legal review:** The Master Prompt summary notes that India's children's data rules (Rule 10) apply from **13 May 2027**. **Treat this date and exact implementation details as unverified until confirmed by qualified Indian legal counsel.** Build for strict compliance now regardless of effective date.

Questions for legal counsel before Phase 2/Phase 4:
1. **Verifiable Parental Consent (VPC) method:** What verification mechanism is acceptable for Indian school pilots where parents may lack DigiLocker or credit cards (e.g., signed physical school consent form logged by verified school admin + OTP callback)?
2. **School-based exemption scope:** Are optional mood check-ins and pre/post study measures covered by any educational exemption, or do they strictly require standalone VPC + separate research consent? *(Default assumption: assume **no** exemption applies until counsel confirms in writing.)*
3. **Data localisation & cloud hosting:** Confirm hosting requirements for Indian student/consent records (plan to host in an India cloud region by default).
4. **Retention & deletion timelines:** How long may immutable `consent` audit receipts and deleted-account tombstones be kept after a student/parent requests erasure?
5. **18+ transition:** What happens when a student who registered under 18 turns 18 during a pilot?
6. **Ethics / Institutional Review:** Confirm whether college/school ethics committee approval (IEC/IRB) is required before Phase 1 testing (5–8 students) and Phase 4/6 evaluation study.

---

## 3. Safeguarding & Helpline Verification Protocol (Template Gate)

Before **any** student pilot or public release:
- [ ] **School-signed safeguarding protocol** on file defining: (a) who the school counsellor/designated safeguarding lead is, (b) office hours & backup contact, (c) explicit confirmation that MoodMate does **not** monitor notes or dispatch emergencies, (d) offline procedure if a student discloses harm to staff.
- [ ] **Official helpline verification** (verify from official Indian government portals immediately prior to release; do NOT rely solely on prompt memory):
  - **Tele-MANAS:** `14416` — *UNVERIFIED IN PHASE 0 (verify active status, toll-free status, languages, 24×7 availability before shipping).*
  - **Childline:** `1098` — *UNVERIFIED IN PHASE 0 (verify active status and integration/routing status before shipping).*
- [ ] **Crisis keyword/phrase list:** Drafted, reviewed, and signed off by the qualified counsellor (covering English phrases + common Indian teen spellings/variants without storing/displaying self-harm methods).

---

## 4. Phase 0 Assumptions

1. **Age band:** Students aged 13–18 (ages 13–17 require verifiable parental consent; `< 13` blocked from onboarding).
2. **Country & v1 language:** India, English (`en-IN`) first; UI and content externalized for future Tamil/Hindi i18n without rework.
3. **Platform:** Flutter, Android first (low-end friendly, offline-first), iOS later.
4. **Counsellor availability:** At least one qualified counsellor is available to approve every emotion card, lesson, scenario, coping exercise, and crisis phrase list before release.
5. **Distribution model:** School-cohort-first pilot (with optional support for independent users later if VPC flow is verified).
6. **Dataset role:** GoEmotions used *only* for offline co-occurrence analysis and the optional, feature-flagged Phase 5 suggestion model — never displayed to students.
7. **Evaluation baseline:** Research evaluation uses a separate consent flag and requires ethics/school sign-off before collecting study data.
8. **Parent visibility boundary:** Parents grant/withdraw consent and can export/delete data, but do **not** read a teen's private on-device check-in notes (clearly disclosed in the consent notice).

---

## 5. Phase 0 Open Decisions (Confirm Before Phase 1)

| # | Decision Area | Current Assumption | Why It Changes Design | Options to Confirm |
|---|---|---|---|---|
| **D1** | **Student age & `< 13` handling** | 13–18 (`13–17` needs VPC) | Affects consent screens, reading level, and parental gate | Confirm 13–18 (or narrow to e.g. 14–17 high school only?) |
| **D2** | **Country & v1 languages** | India, English first | Sets DPDP rules, helplines, and i18n effort | English only for v1, or bilingual (Tamil / Hindi) from start? |
| **D3** | **Exact 16-emotion taxonomy & "anxiety" wording** | Core 10 (5 pairs) + candidate extra 6 (`admiration`, `amusement`, `curiosity`, `disgust`, `gratitude`, `pride`) | Defines vocabulary cards, icon set, lesson plan, and test bank | Keep extra 6, or swap in `confusion`, `caring`, `excitement`, `optimism`, `love`, `surprise`, `grief`? Confirm how counsellor wants "anxiety" mapped to `nervousness`/`fear`. |
| **D4** | **Onboarding model (school-only vs open app store)** | School-cohort-first | Shapes VPC method (school-logged paper/OTP vs consumer self-serve OTP) & counsellor Help contact | School-code-only for v1, or also individual teen sign-up? |
| **D5** | **Counsellor availability & dual-control** | One counsellor available | Blocks release without approval; determines if `author != reviewer` is feasible | Confirm who writes scenarios vs who approves; plan review SLA. |
| **D6** | **Parent VPC verification method** | TBD pending legal review | Changes Phase 2 onboarding screens and backend `consent` endpoints | Signed school form logged by staff, email/SMS OTP, or other counsel-approved method? |
| **D7** | **Shared-device & offline defaults** | Optional 4-digit PIN, zero auto-sync of check-ins | Affects UX friction on Phase 1 prototype | Make PIN optional prompt during onboarding, or always-on? |
| **D8** | **Platform & web dashboard stack** | Flutter Android-first + React/Vite web dashboard | Sets repo toolchain and Phase 1–4 effort | Confirm Flutter + React/Vite + FastAPI/PostgreSQL. |
| **D9** | **Dataset role / Phase 5 timing** | Optional suggestions only, OFF by default | Avoids wasting v1 build time on low-accuracy ML before core lessons are tested | Confirm Phase 5 stays strictly deferred until v1 pilot results exist. |
| **D10** | **Evaluation cohort size & comparison group** | Two-group pre/post/4-week | Determines whether `k ≥ 10` works smoothly and school recruitment needs | Do you already have partner school(s)/classes for Phase 1 (5–8 students) & pilot? |

---

## 6. Phase 0 Self-Report

### What Was Produced
- Project documentation structure in `moodmate/README.md` and `moodmate/docs/phase-0/`:
  - `requirements-and-journeys.md` — Evidence-aligned constraints, FR-01..FR-15, NFRs, v1 out-of-scope, 4 detailed user journeys.
  - `data-model-and-architecture.md` — Tech stack review/recommendations, 4 trust boundaries, offline-first sync design, SQLCipher local schema, PostgreSQL backend schema with `k ≥ 10` suppression, REST API outline, security checklist.
  - `dataset-audit-and-evaluation.md` — Verified GoEmotions `Emotions` arithmetic (all 28 classes, splits, ratios, core 10 + candidate 6 subset stats), Reddit PII/safety/missing-anxiety audit, evaluation study outline.
  - `risks-privacy-and-safeguarding.md` — 12-item risk register, DPDP legal review questions, safeguarding/helpline verification template, assumptions, and 10 open decisions.

### What Was NOT Produced (Intentionally, per Phase 0 Gate)
- No Flutter, FastAPI, React, or Python ML code (waiting for Phase 0 approval).
- No clickable UI prototype or student test script (scheduled for Phase 1).
- No automated tests, CI workflows, or database migrations (scheduled starting Phase 2/4).
- No full-row programmatic scan of all `54,263` GoEmotions rows in the `.xlsx` (only `Read Me` and `Emotions` summary verified numerically; full row-level scan for `/u/...` and profanity/self-harm keywords belongs in the Phase 5/analysis Python script, since Python was unavailable in this environment).
- No fabricated metrics, model benchmarks, legal conclusions, or helpline confirmations.

### Open Risks Blocking Release (Not Blocking Phase 1 UI Prototype)
1. Official verification of Tele-MANAS (`14416`) and Childline (`1098`).
2. Formal legal review of India's DPDP Act / Rule 10 effective date and acceptable VPC method.
3. Written sign-off from a qualified school counsellor on emotion taxonomy, "anxiety" wording, crisis phrases, and school safeguarding protocol.
4. GoEmotions licence check and attribution verification before any ML/analysis artifacts are published.
