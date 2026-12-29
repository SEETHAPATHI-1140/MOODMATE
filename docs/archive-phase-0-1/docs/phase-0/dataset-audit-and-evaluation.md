# Phase 0 — GoEmotions Dataset Audit & Evaluation Plan

> **No fabricated results rule:** This document audits only facts verified directly from the attached GoEmotions workbook (`Read Me` and `Emotions` sheets, plus prior inspection notes) and sets out the **protocol/plan** for evaluating MoodMate. No training runs, app scores, or study results have been performed yet.

---

## 1. Verified GoEmotions Workbook Audit

- **Source:** `https://github.com/google-research/google-research/tree/master/goemotions`
- **Sheets:** `Read Me`, `Train`, `Validation`, `Test`, `Emotions`
- **Columns (data sheets):** `Text`, `Emotions`, `Emotion IDs`, `Comment ID`
- **Data type:** Multi-label English Reddit comments (`27` emotions + `neutral` = `28` classes, IDs `0–27`).

### Split & Label Occurrence Summary (Verified)

| Split | Example Rows | % of Rows | Total Label Occurrences | Avg Labels / Row |
|---|---:|---:|---:|---:|
| Train | 43,410 | 80.00% | 51,103 | 1.1772 |
| Validation | 5,426 | 10.00% | 6,380 | 1.1758 |
| Test | 5,427 | 10.00% | 6,329 | 1.1662 |
| **Total** | **54,263** | **100.00%** | **63,812** | **1.1760** |

- **Arithmetic integrity check:** All `28` rows in `Emotions` satisfy `Train + Validation + Test = Total` (`0` mismatches).
- **`neutral` dominance:** `17,772` occurrences = **`27.85%` of all label occurrences**, **`32.75%` of all example rows**.
- **Non-neutral label occurrences:** `46,040`.
- **Extreme class imbalance:** `neutral` (`17,772`) vs `grief` (`96`) = **`185.125 : 1` ratio** (~185×).
- **Lowest 5 classes (`< 500` total):** `grief` (96), `pride` (142), `relief` (182), `nervousness` (208), `embarrassment` (375).
- **Next lowest (`< 1,000` total):** `remorse` (669), `fear` (764), `desire` (801).

### Complete Label Table (`Emotions` Sheet)

| ID | Emotion | Train | Validation | Test | Total | In Core 5 Pairs? |
|---:|---|---:|---:|---:|---:|---|
| 0 | admiration | 4,130 | 488 | 504 | 5,122 | Candidate extra |
| 1 | amusement | 2,328 | 303 | 264 | 2,895 | Candidate extra |
| 2 | anger | 1,567 | 195 | 198 | 1,960 | **Yes** (`anger`/`annoyance`) |
| 3 | annoyance | 2,470 | 303 | 320 | 3,093 | **Yes** (`anger`/`annoyance`) |
| 4 | approval | 2,939 | 397 | 351 | 3,687 | — |
| 5 | caring | 1,087 | 153 | 135 | 1,375 | — |
| 6 | confusion | 1,368 | 152 | 153 | 1,673 | — |
| 7 | curiosity | 2,191 | 248 | 284 | 2,723 | Candidate extra |
| 8 | desire | 641 | 77 | 83 | 801 | — |
| 9 | disappointment | 1,269 | 163 | 151 | 1,583 | **Yes** (`sadness`/`disappointment`) |
| 10 | disapproval | 2,022 | 292 | 267 | 2,581 | — |
| 11 | disgust | 793 | 97 | 123 | 1,013 | Candidate extra |
| 12 | embarrassment | 303 | 35 | 37 | 375 | **Yes** (`embarrassment`/`remorse`) |
| 13 | excitement | 853 | 96 | 103 | 1,052 | — |
| 14 | fear | 596 | 90 | 78 | 764 | **Yes** (`nervousness`/`fear`) |
| 15 | gratitude | 2,662 | 358 | 352 | 3,372 | Candidate extra |
| 16 | grief | 77 | 13 | 6 | 96 | — |
| 17 | joy | 1,452 | 172 | 161 | 1,785 | **Yes** (`joy`/`relief`) |
| 18 | love | 2,086 | 252 | 238 | 2,576 | — |
| 19 | nervousness | 164 | 21 | 23 | 208 | **Yes** (`nervousness`/`fear`) |
| 20 | optimism | 1,581 | 209 | 186 | 1,976 | — |
| 21 | pride | 111 | 15 | 16 | 142 | Candidate extra |
| 22 | realization | 1,110 | 127 | 145 | 1,382 | — |
| 23 | relief | 153 | 18 | 11 | 182 | **Yes** (`joy`/`relief`) |
| 24 | remorse | 545 | 68 | 56 | 669 | **Yes** (`embarrassment`/`remorse`) |
| 25 | sadness | 1,326 | 143 | 156 | 1,625 | **Yes** (`sadness`/`disappointment`) |
| 26 | surprise | 1,060 | 129 | 141 | 1,330 | — |
| 27 | neutral | 14,219 | 1,766 | 1,787 | 17,772 | N/A (not taught as emotion) |

### Candidate 16-Emotion Subset Coverage (Pending Counsellor Confirmation)

- **Core 10** (directly from the 5 confusable pairs in the prompt): `anger`, `annoyance`, `nervousness`, `fear`, `sadness`, `disappointment`, `embarrassment`, `remorse`, `joy`, `relief` → **`12,244` occurrences** (`19.19%` of all labels, `26.59%` of non-neutral labels).
- **Candidate Extra 6** (for balanced valence/families — *open decision*): `admiration`, `amusement`, `curiosity`, `disgust`, `gratitude`, `pride` → **`15,267` occurrences** (`23.92%` of all labels, `33.16%` of non-neutral labels).
- **Combined 16-emotion subset:** **`27,511` occurrences** (`43.11%` of all labels, `59.75%` of non-neutral labels).
- **Alternative swaps worth discussing with the counsellor:** `confusion`, `caring`, `excitement`, `optimism`, `love`, `surprise`, or `grief` (very teen-relevant, though tiny in GoEmotions with only 96 examples).

---

## 2. Critical Data Limitations & Hygiene Issues

1. **Adult social media domain & unsafe text:** Real Reddit comments containing profanity, slurs, sexual references, violence/self-harm mentions, and political hostility. **Hard rule:** NEVER display raw GoEmotions text to students or ship it inside the mobile app.
2. **Incomplete PII redaction:** While placeholders like `[NAME]` and `[RELIGION]` appear, inspection of the `Train` preview found unredacted Reddit handles (`/u/...`) inside comment text. Before any Phase 5 offline model training/analysis, run an automated regex scrub and log residual PII checks. *(Full-row scan of all 54,263 rows was NOT performed in Phase 0; required at the start of Phase 5 / analysis script.)*
3. **Missing `"anxiety"` label:** GoEmotions has no `anxiety` class. The closest labels are `nervousness` (208 total; 23 test!) and `fear` (764 total; 78 test). Lesson text and emotion cards must use counsellor-approved wording clarifying how everyday worry/nervousness/anxiety differs from immediate fear/danger — and never use GoEmotions counts as a diagnostic proxy for anxiety.
4. **Severe scarcity in key taught pairs:** `relief` (11 test rows!), `nervousness` (23 test rows!), `pride` (16 test rows!), and `embarrassment` (37 test rows!) mean test-set F1 scores will have very wide confidence intervals and high noise.
5. **Cultural & linguistic mismatch:** Reddit text is predominantly US/Western adult slang and sarcasm — far removed from how 13–18 year old Indian students write (e.g., exam stress, hostel/family phrases, Indian English idioms, code-mixing).
6. **Licence & attribution check (Action Required before Phase 5/Release):** Confirm the exact licence terms on Google Research's GoEmotions repository (typically Apache 2.0 for code/dataset metadata — *verify directly before redistributing anything derived from it*), record full attribution (Demszky et al., 2020, *"GoEmotions: A Dataset of Fine-Grained Emotions"*), and document dataset use in project docs.

---

## 3. Permissible Uses of GoEmotions

- **(a) Exploratory co-occurrence / confusion analysis:** Study which labels frequently co-occur on the same comment (offline Python notebook in analysis phase) to inform *hypotheses* about confusable emotion pairs for counsellor review.
- **(b) Optional Phase 5 suggestion model (feature-flagged off by default):**
  - Keep the official `Train / Validation / Test` splits intact (no leaking/re-splitting).
  - Baseline: TF-IDF + Logistic Regression (multi-label One-vs-Rest).
  - Candidate model: fine-tuned `DistilBERT` or `MobileBERT` with **class weights / focal loss** and **tuned per-label decision thresholds** on `Validation` only.
  - Expected ceiling warning: GoEmotions paper's BERT baseline macro-F1 is **0.46** (per prompt), so expect frequent errors — frame UX as *"Could it be...?"* (max 3 suggestions; student decides).
  - Mandatory **separate evaluation** on counsellor-reviewed, student-style Indian English sentences (never rely on Reddit test metrics alone).
  - On-device inference preferred (`TFLite` or `ONNX`) so notes never leave the phone.
  - **Prohibited:** NEVER use this model for crisis/self-harm detection, clinical labelling, or displaying raw Reddit examples.

---

## 4. Evaluation Plan Outline (No Results Fabricated)

**Study design goal:** Test whether using MoodMate improves **emotion-naming skill** relative to a comparison group over time.

| Element | Planned Specification | Status / Gate |
|---|---|---|
| **Ethics & Consent** | School permission + ethics/IRB review (where applicable) + **separate research consent** + parental consent for under-18s. | Must complete before collecting study data |
| **Design** | Two-group pre-test / post-test / 4-week follow-up comparison (MoodMate group vs comparison group — e.g., waitlist or standard school session). Ideally cluster-assigned by class/section to reduce contamination, with sample size power check *before* recruitment. | Confirm school feasibility |
| **Measurement Waves** | **T0 (Pre-test):** before first lesson. **T1 (Post-test):** end of programme (e.g., Week 4–6). **T2 (Follow-up):** 4 weeks after T1. | Build wave support in Phase 4 |
| **Primary Outcome** | **Emotion-naming score on unseen scenarios** (`pool = pre / post / followup`, never shown in lessons or practice quizzes). Parallel forms or counterbalanced item sets reviewed by counsellor to avoid pure memorisation effects. Pre-define scoring rubric for multi-answer items (e.g., exact match, partial credit / F1-like overlap, penalty for confusable-pair swap). | Item authoring + counsellor review needed |
| **Secondary Outcomes** | (1) Usability — **System Usability Scale (SUS)** (minor-appropriate wording check); (2) **Completion rate** (lessons/quizzes started vs finished); (3) **Qualitative feedback** (brief student + counsellor interviews/surveys); (4) **Reported discomfort / adverse effects** (explicit item asking whether activities felt upsetting, unhelpful, or overwhelming — directly addressing Thomson et al., 2025). | Prepare instruments in Phase 1 / Phase 4 |
| **Analysis Plan (Pre-Specified)** | Primary comparison: group × time change (e.g., mixed model or ANCOVA controlling for T0 score and school/class cluster if powered). Report effect sizes + 95% confidence intervals alongside p-values. Handle attrition transparently (intention-to-treat + completer sensitivity). Never claim efficacy unless data supports it. | Define before T0 begins |
| **Reporting Safeguard** | Report null or negative findings honestly. Suppress any subgroup cell `< 10` students in shared school reports. | Enforced |

### Usability Testing Script Plan (Phase 1 Preview)
- Target: **5–8 students** aged 13–18 (with parental consent/assent and school/ethics clearance).
- Purpose: Test clickable UI prototype (vocabulary card, one confusable-pair lesson, one scenario quiz, Help button, optional Check-In skip/delete) for clarity, tone ("friendly, not childish"), touch targets, and 3–5 min pacing **before** writing production code.
