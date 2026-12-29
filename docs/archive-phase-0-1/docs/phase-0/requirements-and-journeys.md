# Phase 0 — Requirements & User Journeys

**Product:** MoodMate (Educational Emotional Awareness App)  
**Target Population:** Students aged 13–18 in India (English first)  
**Version Scope:** v1 (Phases 1–4 + Phase 6 release); Optional suggestion model is Phase 5 behind a feature flag.

---

## 1. Evidence-Aligned Product Constraints

| Constraint | Source / Evidence | Design Implication |
|---|---|---|
| Primary goal is **emotion-naming skill**, not mood logging | Master prompt + *How We Feel* comparison | Teaching, contrasting pairs, and scenario practice occupy the primary navigation; check-ins are secondary/optional. |
| No claims of clinical efficacy | Literature review (mixed/limited evidence) | App UI, consent forms, and store listing must **never** state MoodMate is "proven to work", "treats", or "diagnoses". |
| Repeated, contrastive practice over weeks | *EmoTIC* (de la Barrera et al., 2021); Matt et al., 2024 | Multi-week lesson sequence explicitly comparing confusable pairs, plus spaced repetition on missed pairs. |
| Short micro-sessions (3–5 minutes) | *Eda* (Moltrecht et al., 2021); *AffeCT* (Schweizer et al., 2023) | Every lesson, quiz set, and toolbox exercise fits within 3–5 minutes and supports resuming offline. |
| Mitigate potential adverse effects | Thomson et al., 2025 | Check-in is optional/skippable/deletable; no punitive streaks or leaderboards; persistent Help button on every screen. |
| No chatbot / no AI-generated advice in v1 | Master prompt safety rule | All scenario text, explanations, and coping steps are static, counsellor-approved content. |
| Raw GoEmotions text never shown to students | Dataset audit (Reddit profanity, adult themes, `/u/...` handles) | Scenarios are freshly authored for Indian school life and reviewed by a qualified counsellor. |

---

## 2. Functional Requirements (v1)

| ID | Area | Requirement | Priority |
|---|---|---|---|
| **FR-01** | Onboarding & Consent | Age band check (13–17 vs 18+ vs ineligible `<13`). For under-18 students: verifiable parental/guardian consent flow **before** collecting personal data or enabling optional tracking/sync, plus student assent and plain-language privacy notice. | Must |
| **FR-02** | Access & Shared-Device Privacy | Lightweight pseudonymous login/class-code join. Optional local 4-digit app PIN / biometric lock and quick-lock button for shared family phones. Clear "Sign out & lock" flow. | Must |
| **FR-03** | Emotion Vocabulary | ~16 emotions grouped into families (e.g., High-Energy Unpleasant, Low-Energy Unpleasant, Social/Self-Conscious, Pleasant). Each card includes: plain-English definition, body signals, common school/teen triggers, original example, and closest look-alikes. Never rely on colour alone (pair with icon, shape, label, and screen-reader semantics). | Must |
| **FR-04** | Sequenced Lessons | Short (3–5 min) lessons comparing the 5 core confusable pairs: `anger` vs `annoyance`, `nervousness` vs `fear` (explicitly handling "anxiety" wording once counsellor confirms), `sadness` vs `disappointment`, `embarrassment` vs `remorse`, `joy` vs `relief`. Works 100% offline. | Must |
| **FR-05** | Scenario Quizzes & Spaced Repetition | School-life scenarios written freshly for Indian teen context (exams, friendships, family expectations, group projects, online chat). Multi-select ("pick one or more emotions"). Allow **multiple valid answers**. Feedback explains *why* each answer fits or differs from its look-alike. Missed pairs enter a local spaced-repetition queue (e.g., Leitner/SM-2-lite). | Must |
| **FR-06** | Optional Check-In | Skippable, deletable check-in: emotion pick (from taught vocabulary or custom tag), intensity 1–5, optional cause category, optional private free-text note. Never blocks lesson progress. Stored encrypted on-device; excluded from school counsellor view. Includes explicit banner: *"No one is monitoring your notes in real time."* | Must |
| **FR-07** | Coping Toolbox | Static, counsellor-approved, offline-ready exercises in 4 categories: Breathing (visual + haptic + audio-optional pacing), Grounding (e.g., 5-4-3-2-1), Reframing (guided prompts, non-diagnostic), Talking to someone (conversation starters for parent/teacher/counsellor). | Must |
| **FR-08** | Progress View | Personal, non-competitive summary: skills/lessons practised, confusable pairs mastered (based on spaced-repetition status), toolbox items tried. **Zero** leaderboards, peer comparisons, shaming messages, or punishing streak counters (use gentle "sessions completed" or "days explored" without reset penalties). | Must |
| **FR-09** | Persistent Help Button | Accessible on **every screen** (single tap, predictable position, high contrast, labelled for screen readers). Shows: (a) trusted adult prompts, (b) school counsellor details/hours (configured per school), (c) Tele-MANAS (`14416` — *verify before release*), (d) Childline (`1098` — *verify before release*). Includes click-to-call on supported devices and offline display. | Must |
| **FR-10** | Free-Text Crisis Check | Separate, deterministic, counsellor-approved keyword/phrase checker running **on-device** on any free-text input (check-in note, optional feedback box, and future Phase 5 input). On match: immediately surfaces the calm Help screen without saving/transmitting flagged note content unnecessarily or diagnosing/labelling the student. | Must |
| **FR-11** | Pre / Post / 4-Week Follow-Up Tests | Assessment engine using **held-out scenario items never shown in lessons or practice quizzes**. Supports baseline pre-test, post-test, and 4-week follow-up waves, linked only via pseudonymous participant ID (and gated by separate research consent if used for research analysis). | Must |
| **FR-12** | Content Editor (Web) | Admin/content editor UI to draft, version, preview, and submit emotion cards, lessons, scenarios, quiz options, coping steps, crisis phrases, and test items. **Publish gate:** items cannot ship to students until marked `approved` by a qualified counsellor role (separate from author if possible). | Must |
| **FR-13** | Counsellor Dashboard (Web) | Allows school counsellor/teacher to create cohorts/assignments, view school-wide **aggregate-only** completion and pre/post/follow-up score summaries, and manage school counsellor contact hours displayed on the Help screen. **Hard rule:** suppress/hide all metrics for any group or subgroup with **fewer than 10 students** (`k ≥ 10`), including complement-disclosure protection (prevent subtracting two groups to infer a tiny subgroup). | Must |
| **FR-14** | Data Export & Account Deletion | Student/parent can export personal data (human-readable JSON/CSV) and request full deletion (wiping local encrypted DB + issuing server tombstone/hard-delete cascade). | Must |
| **FR-15** | Optional Suggestion Model (Phase 5, Flagged) | *Disabled by default in v1.* If enabled later: runs preferably on-device on check-in notes, shows ≤ 3 suggestions framed as *"Could it be...?"*, student always chooses, never labels the student, never runs crisis detection. App works 100% identically when flag is off. | Should (Phase 5) |

---

## 3. Non-Functional Requirements (NFRs)

| Category | Target / Requirement | Notes |
|---|---|---|
| **Offline-First** | Core learning flow (vocabulary, lessons, quizzes, check-in, toolbox, help screen, crisis check) works with **zero connectivity** after initial content pack download (or bundled v1 seed pack). | Poor/intermittent Indian school & home networks assumed. |
| **Low-End Android** | Target Android API 24+ (Android 7.0+) or confirm minimum SDK; smooth scrolling on 2–3 GB RAM devices; APK/download target ≤ 35 MB (before optional Phase 5 model); low memory/battery footprint. | Keep animations lightweight and respect `reduced motion`. |
| **Accessibility** | WCAG 2.1 AA contrast (`≥ 4.5:1` body text, `≥ 3:1` large text/UI); touch targets `≥ 48×48 dp`; TalkBack/VoiceOver labels on all controls and emotion icons; **never colour alone** to encode an emotion; scalable fonts up to 200% without clipping. | Friendly, non-childish visual tone suited to 13–18 year olds. |
| **Privacy & Security** | TLS 1.2+/1.3 in transit; SQLCipher (or platform-keystore-backed AES-256) at rest on device; field-level/disk encryption on server; pseudonymous IDs; strict RBAC; **zero** third-party ad/analytics/tracking SDKs; no raw note text in server logs or crash reports. | Aligned with India's DPDP Act & Rules (pending legal review). |
| **Performance** | Cold start `< 3 s` on mid/low-end reference Android device; screen transitions `< 300 ms`; offline quiz feedback instant; sync payload compact (KB-scale JSON deltas). | Test on real low-end hardware in Phase 6. |
| **Maintainability & Quality** | Clean clone setup via README; automated unit/widget/API tests with `≥ 80%` coverage on business logic; CI pipeline (lint, test, secret scan); no secrets committed; explicit error and empty states on all screens. | Per Definition of Done. |
| **Plain Language** | Reading level accessible to Indian secondary students (simple English, short sentences, glossary tooltips where needed; Tamil/Hindi prepared via i18n keys even though v1 ships English-only). | Externalize all UI/content strings from Phase 2. |

---

## 4. Out of Scope for Version 1

- AI chatbot, conversational agent, or LLM-generated emotional advice.
- Real-time counsellor monitoring, in-app live chat, or emergency dispatch integration.
- Automated crisis classification via ML (only deterministic, counsellor-approved phrase checks are permitted).
- Clinical screening/diagnostic tools presented as diagnoses (e.g., declaring depression/anxiety disorder).
- Leaderboards, public profiles, social feeds, peer-to-peer messaging, or streak penalties.
- Multi-language release (Tamil, Hindi) — architecture should be i18n-ready, translations deferred until v1 proves value.
- Extra mini-games beyond contrastive scenario quizzes.
- Showing individual students' check-in notes, emotions, or quiz mistakes to teachers, counsellors, or parents.
- Targeted ads, behavioural profiling, or cross-app tracking.

---

## 5. User Journeys (4 Roles)

### 5.1 Student (Aged 13–18, India)

**Goal:** Learn to distinguish closely related emotions quickly without feeling watched, judged, or forced to disclose private feelings.

1. **Discovery & Onboarding**
   - Student receives app link/APK and optional school cohort code (or joins independently if supported — *see Open Decisions*).
   - Sees plain-language welcome screen explaining what MoodMate is (and is *not*: no therapy, no live monitoring).
   - Enters age band:
     - `< 13`: politely informed app is for ages 13–18; no data collected; exits.
     - `13–17`: **Verifiable Parental Consent gate** — app cannot collect personal data or sync until parent/guardian completes verification; student may preview non-personal demo card or exit cleanly. *(Confirm exact consent mechanics with legal review.)*
     - `18`: proceeds directly to student consent/assent and privacy notice.
   - Chooses pseudonymous display handle (optional, local-only) and optional 4-digit app PIN for shared-phone privacy.
   - Optionally answers separate research consent if participating in a study cohort (declining research still allows using the educational app).
2. **Baseline Pre-Test (Cohort Users / Study)**
   - Completes short unseen scenario pre-test (saved locally; synced only with pseudonymous ID once online).
3. **Core Learning Loop (3–5 minutes/session, offline-capable)**
   - Home screen offers: *"Continue Lesson"*, *"Quick Practice (Spaced Repetition)"*, *"Emotion Library"*, *"Coping Toolbox"*, plus subtle optional *"Check In"* card and always-visible **Help** button.
   - Opens a lesson comparing a confusable pair (e.g., `anger` vs `annoyance`) → reviews body signals, triggers, and example contrast.
   - Completes 3–5 school-life scenario questions (multi-select allowed) → sees nuanced explanation of *all valid* answers and why the look-alike differs.
   - Missed pairs are quietly queued for review in a future session.
4. **Optional Check-In & Crisis Safety Path**
   - Student taps Check-In (or skips indefinitely). Selects emotion, intensity 1–5, cause tag, and optional private note.
   - Notice reminds them: *"Private to your device. No one reads this in real time."*
   - **Branch A (Normal):** Saves encrypted locally; offers optional coping tool suggestion (rule-based, non-diagnostic); student can view or permanently delete any entry anytime.
   - **Branch B (Crisis Phrase Detected):** Local deterministic check triggers the calm **Help Screen** immediately (trusted adult, school counsellor hours, Tele-MANAS, Childline) with zero alarmist language and no automatic reporting.
5. **Progress, Post-Test & 4-Week Follow-Up**
   - Views personal pairs explored/mastered (no streak punishment if away for weeks).
   - Receives gentle prompt (local notification if opted in, respecting quiet hours/no tracking) for post-test and 4-week follow-up on unseen scenarios.
6. **Exit / Control**
   - Can export personal records or delete account/data from Settings at any time.

---

### 5.2 School Counsellor / Teacher

**Goal:** Assign structured emotional-awareness practice, maintain accurate school help info, and monitor cohort-level learning progress **without** accessing any individual student's private check-ins or raw performance.

1. **Account Setup & Verification**
   - Admin provisions verified `counsellor` or `teacher` role scoped strictly to their school/organisation (`tenant_id`), with MFA required for web dashboard access.
2. **Cohort & Assignment Setup**
   - Creates a class/grade cohort (receives join code) and sets target programme pace (e.g., 2 lessons/week over 4–6 weeks).
   - Enters school counsellor room/office hours and contact info shown on students' Help screen (and verifies national helplines are current).
3. **Content Approval Gate (Qualified Counsellor Role Only)**
   - Opens review queue for draft emotions, lessons, scenarios, explanations, coping exercises, crisis phrases, and test items.
   - Checks clinical safety, cultural fit for Indian teens, absence of self-harm detail, and clarity on "anxiety" vs `nervousness`/`fear`.
   - Actions: `Approve` (eligible to publish), `Request Revision` (with comment), or `Reject`.
4. **Aggregate Dashboard Monitoring**
   - Views cohort completion funnel, lesson engagement, and aggregate pre/post/4-week emotion-naming score shifts.
   - **Privacy guard:** If a cohort (or filtered slice) has `< 10` consented/participating students, metrics display a clear suppression message (*"Hidden to protect privacy — minimum 10 students required"*). Secondary suppression prevents inferring small cells by subtraction.
   - **Hard exclusion:** No endpoint or screen exposes check-in entries, free-text notes, crisis-check triggers, or per-student identifiers.
5. **Safeguarding Hand-Off (Offline Protocol)**
   - Follows the school-signed safeguarding protocol when a student reaches out in person or via phone outside the app (since the app does not alert staff automatically).

---

### 5.3 Parent / Guardian

**Goal:** Understand plainly what MoodMate does, verify consent for their under-18 child, and exercise data rights (withdraw consent, export, delete) without infringing the teen's safe learning space.

1. **Consent Request Receipt**
   - Receives plain-language consent request (via school-verified flow or OTP/email/in-person verification token — *exact legally acceptable VPA/VPC mechanism to confirm under India's DPDP Rules*).
2. **Review Disclosures**
   - Reads clear 1-page summary covering: educational purpose (not therapy), what is collected (pseudonymous ID, lesson/test progress), what is **never** collected for profiling/ads, what stays on-device (optional private check-in notes), no live monitoring, data retention, and helpline details.
   - Separate toggle for **optional research evaluation** (using de-identified pre/post/follow-up scores for study analysis). Declining research still lets the student learn.
3. **Verify & Record Consent**
   - Completes verifiable consent step; consent timestamp, policy version, and method are stored immutably in the audit log.
4. **Ongoing Rights & Withdrawal**
   - Can withdraw consent, request data export, or request deletion at any time. Withdrawal stops server sync immediately and gives clear instruction on wiping local device data.

*Design note:* Parents do **not** get a dashboard reading their teenager's private check-in notes — this protects student honesty, psychological safety, and trust, while still giving parents full legal control over data collection and consent. (Explicitly disclose this boundary in the consent notice!)

---

### 5.4 Admin / Content Editor

**Goal:** Author culturally relevant Indian school scenarios, manage content versions and releases, handle school onboarding, and run operational/security hygiene **without** viewing identifiable student notes.

1. **Content Authoring**
   - Uses Content Editor web app to create/edit emotion cards, confusable-pair lessons, scenario quizzes (multiple valid answers + contrastive feedback), coping exercises, crisis phrase lists, and held-out assessment banks.
   - Tags each item with `audience`, `emotion_ids`, `difficulty`, `content_version`, and `is_held_out_assessment` flag (preventing test items from leaking into practice quizzes!).
2. **Submission & Dual-Control Publishing**
   - Submits draft to `in_review` status. Cannot self-approve as a content editor; a `counsellor` role must approve first.
   - Once approved, publishes a versioned **Content Bundle** (signed JSON/hash manifest) downloadable by mobile apps for offline use.
3. **School & Helpline Operations**
   - Onboards schools/counsellors, manages RBAC assignments, verifies helpline numbers before every release, and logs review date.
   - Reviews audit logs (consent changes, approvals, account deletions, RBAC updates) and anonymised system health metrics (crash counts stripped of text/PII).
4. **Data Rights & Incident Handling**
   - Triggers/audits DSAR export & deletion requests if automated queue needs support.
   - Maintains feature flag for Phase 5 optional ML model (kept `OFF` until approved).
