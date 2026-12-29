# Phase 0 — Data Model & System Architecture

**Design principle:** Separate **strictly local private student data**, **pseudonymous learning/assessment data**, **consented research exports**, **counsellor-approved content**, and **k-anonymised (`k ≥ 10`) aggregate reports** at both the schema and network-boundary levels.

---

## 1. Tech Stack Review & Recommendations

The Master Prompt proposes: Flutter (Android first, then iOS), offline-first local encrypted DB, FastAPI + PostgreSQL, web admin/counsellor dashboard, Python ML pipeline (TFLite/ONNX), Git + automated tests + CI.

| Layer | Proposed Choice | Phase 0 Assessment & Recommendation |
|---|---|---|
| **Mobile App** | Flutter (Android first, then iOS) | **Keep.** Single codebase, strong offline story, good Material 3 / Semantics accessibility support, mature Android low-end support if animations/assets are kept light. |
| **Local Encrypted DB** | "Local encrypted storage" | **Specify:** `Drift` (SQLite) + `SQLCipher` (`sqlite3_flutter_libs` / `sqlcipher_flutter_libs`) with DB encryption key stored in Android Keystore / iOS Keychain via `flutter_secure_storage`. *Alternative:* ObjectBox/Isar (fewer battle-tested encryption audits than SQLCipher). |
| **Backend API** | FastAPI + PostgreSQL | **Keep.** Fast, typed (`Pydantic v2`), automatic OpenAPI docs, `SQLAlchemy 2.0` + `Alembic` migrations, `pytest` coverage tooling, mature RBAC/async support. |
| **Web Admin & Counsellor Dashboard** | "Web admin and counsellor dashboard" | **Specify:** React + TypeScript + Vite (talking to the same FastAPI backend) OR Next.js if SSR needed. *Recommendation:* **React + Vite SPA** (simpler deployment, static bundle behind CDN/Nginx, no extra Node runtime required for an internal/school dashboard). *(Alternative: Flutter Web to share models, though form/table ergonomics and accessibility in HTML/ARIA are generally stronger in React.)* |
| **Auth** | Not specified | **Specify:** Short-lived JWT access tokens + rotating refresh tokens (or HTTP-only SameSite cookies for web dashboard), Argon2id password hashing for staff/admins, MFA (TOTP) mandatory for `admin` and `counsellor` roles. Student accounts use **pseudonymous opaque IDs** + cohort join code / revocable device token (no email/phone needed on the student profile itself if consent is tracked separately/hashed). |
| **ML Pipeline (Phase 5 only)** | Python; TFLite or ONNX | **Keep behind feature flag.** Start with `scikit-learn` TF-IDF + Logistic Regression baseline, compare against `DistilBERT` / `MobileBERT` (`PyTorch`/`Hugging Face`), evaluate INT8-quantized **ONNX Runtime Mobile** vs **TFLite** for APK size/RAM on 2–3 GB Android devices. |
| **CI & Quality** | Git, automated tests, CI | **Specify:** GitHub Actions (or school-preferred CI): Flutter analyze/test + coverage gate (`≥ 80%` business logic), `ruff`/`mypy`/`pytest --cov` on FastAPI, `eslint`/`tsc`/`vitest` on web, `gitleaks` secret scan, dependency audit (`pip-audit`, `npm audit`). |

*Note on hosting region:* Host PostgreSQL and backups in an **India region** (e.g., Mumbai/Hyderabad cloud region) pending legal review of DPDP data localisation/cross-border rules.

---

## 2. Logical Architecture & Trust Boundaries

The system enforces **four strict trust boundaries**:

1. **Boundary A — On-Device Only (Never Leaves Phone by Default)**
   - Optional student check-in entries & free-text notes (SQLCipher DB).
   - Local crisis-check keyword matcher (deterministic, counsellor-approved list).
   - Optional Phase 5 ML suggestion model inference (if ever enabled).
   - Optional local app PIN / biometric lock state.
2. **Boundary B — Pseudonymous Sync (Opt-in / Consented Operational Data)**
   - Only after consent gate is satisfied.
   - Syncs minimal event deltas: lesson progress, spaced-repetition state, quiz attempt metadata (no raw notes!), pre/post/follow-up item responses, consent status reference.
   - Server stores **no** free-text check-in notes, **no** crisis-trigger history, and **no** student real name/phone/school roll number inside the analytics tables.
3. **Boundary C — Role-Gated Web Console (Counsellor / Teacher / Admin)**
   - Content Editor reads/writes `content_*` tables with dual-control workflow (`editor` drafts → `counsellor` approves → `admin` publishes signed bundle).
   - Counsellor Dashboard queries **only** pre-aggregated views/endpoints enforcing `k ≥ 10` suppression (including complement suppression).
4. **Boundary D — Consent Vault & Research Export (Isolated)**
   - Parental consent verification records (contact method, hashed/tokenized proof, timestamp, policy version) isolated from learning events via a separate schema/access policy.
   - Research dataset export pipeline runs **only** for participants with `research_consent = granted` + ethics approval ID recorded, stripping direct identifiers and school/class combinations that could re-identify small groups.

### Offline-First Sync Strategy

- **Read path (Content):** App ships with a bundled baseline signed JSON content pack (so first launch works offline). When online, app fetches `GET /v1/content/manifest` and downloads delta bundles verified by SHA-256 hash + signature; swaps content atomically inside SQLite only after signature verification passes.
- **Write path (Progress/Assessments):** App appends idempotent events (client-generated UUID `event_id` + `client_seq`) to a local `sync_outbox` table. Background/foreground sync posts batches with exponential backoff. Server deduplicates on `event_id`.
- **Conflict resolution:** Progress/mastery uses deterministic merge (`max(mastery_state)` / latest `updated_at` per `(student_id, pair_id)`). Assessment submissions (`pre`/`post`/`followup`) are append-only/immutable once completed.
- **Deletion path:** Deleting an account wipes the local SQLCipher DB + key immediately and queues/sends `DELETE /v1/me` which revokes tokens, anonymizes/deletes server rows in a transaction, and writes a minimal deletion audit entry (`deletion_id`, `timestamp`, no PII).

---

## 3. Local On-Device Schema (SQLCipher / Drift)

*(Stored inside encrypted SQLite file; encryption key protected by OS Keystore/Keychain.)*

| Table | Key Columns | Syncs to Server? | Notes |
|---|---|---|---|
| `local_settings` | `key`, `value` | Never | App PIN hash (Argon2/PBKDF2), reduced-motion, reminder prefs, active `content_version`. |
| `local_session` | `participant_id` (UUID), `cohort_id` (nullable), `consent_state`, `research_consent`, `age_band`, `device_token_ref` | Token only | No real name, email, or phone stored here. |
| `content_emotions` | `emotion_id`, `slug`, `family`, `definition`, `body_signals_json`, `triggers_json`, `example_text`, `lookalike_ids_json`, `icon_key`, `version` | Pull only | Approved bundle only. |
| `content_lessons` | `lesson_id`, `pair_slug`, `title`, `steps_json`, `est_minutes`, `order_index`, `version` | Pull only | 3–5 min micro-lessons. |
| `content_scenarios` | `scenario_id`, `prompt_text`, `valid_emotion_ids_json`, `distractor_emotion_ids_json`, `explanation_json`, `pair_slug`, `pool` (`practice` \| `pre` \| `post` \| `followup`), `version` | Pull only | `pre`/`post`/`followup` items strictly excluded from practice queries! |
| `content_toolbox` | `tool_id`, `category`, `title`, `steps_json`, `duration_sec`, `version` | Pull only | Breathing, grounding, reframing, talking to someone. |
| `content_crisis_rules` | `rule_id`, `pattern_type` (`phrase` \| `regex_safe`), `pattern_norm`, `locale`, `version` | Pull only | Counsellor-approved deterministic list. |
| `content_help_contacts` | `contact_id`, `scope` (`national` \| `school`), `label`, `phone`, `hours_text`, `verified_at` | Pull only | Shows offline; updated when online. |
| `private_checkins` | `checkin_id` (UUID), `created_at`, `emotion_id` (nullable), `intensity` (1–5), `cause_tag`, `note_text` (nullable), `ml_suggested_ids_json` (Phase 5 only, nullable) | **NEVER** | Hard-blocked from `sync_outbox`. Deletable per-row or bulk wipe. |
| `srs_pair_state` | `pair_slug` (PK), `box_level`, `ease`, `due_at`, `correct_count`, `miss_count`, `updated_at` | Optional summary only | Powers spaced repetition locally. |
| `quiz_attempts` | `attempt_id` (UUID), `scenario_id`, `selected_ids_json`, `is_exact_match`, `is_partial_match`, `attempted_at` | Pseudonymous metadata | Only for `pool = practice` sync; no free text. |
| `assessment_responses` | `response_id` (UUID), `wave` (`pre` \| `post` \| `followup`), `scenario_id`, `selected_ids_json`, `score_value`, `submitted_at` | Pseudonymous | Append-only once wave submitted. |
| `sync_outbox` | `event_id` (UUID), `event_type`, `payload_json`, `created_at`, `retry_count`, `last_error` | Queue to backend | Allowlist-validated: **cannot** enqueue `private_checkins` or crisis-trigger events. |

*Note on crisis-check safety:* When `content_crisis_rules` matches text typed into `private_checkins`, the app displays the Help screen immediately **without** logging the matched phrase or notifying external systems. It also asks gently whether the student still wants to keep or discard the draft note locally.

---

## 4. Backend Schema (PostgreSQL)

Separated into logical PostgreSQL schemas (`iam`, `consent`, `content`, `learning`, `research`, `audit`) with distinct DB roles/permissions so reporting queries cannot touch `consent` or `iam`.

### `iam` (Identity & Access)
- `schools`: `id (UUID)`, `name`, `region_state`, `status`, `created_at`
- `staff_users`: `id (UUID)`, `school_id (FK, nullable for global admin)`, `role` (`admin` | `content_editor` | `counsellor` | `teacher`), `email` (encrypted/unique), `password_hash` (Argon2id), `mfa_enabled`, `is_active`, `created_at`
- `cohorts`: `id (UUID)`, `school_id (FK)`, `label`, `join_code_hash`, `programme_start`, `programme_end`, `is_active`
- `school_help_profiles`: `school_id (PK/FK)`, `counsellor_label`, `office_location`, `hours_text`, `contact_phone`, `verified_by (FK staff_users)`, `verified_at`
- `participants`: `id (UUID, pseudonymous)`, `school_id (FK, nullable)`, `cohort_id (FK, nullable)`, `age_band` (`13_17` | `18_plus`), `status` (`pending_parent_consent` | `active` | `withdrawn` | `deleted`), `created_at` *(No real name, roll number, DOB, email, or phone!)*
- `device_tokens`: `id (UUID)`, `participant_id (FK)`, `token_hash`, `revoked_at`, `expires_at`

### `consent` (Isolated Vault — separate DB permission)
- `policy_versions`: `version_id`, `doc_type` (`privacy_notice` | `parent_consent` | `student_assent` | `research_consent`), `content_hash`, `effective_from`
- `parent_consents`: `id (UUID)`, `participant_id (FK)`, `guardian_contact_hash`, `verification_method` (`school_paper_logged` | `otp_email` | `otp_sms` | `digilocker_tbd`), `status` (`requested` | `verified` | `withdrawn`), `policy_version`, `verified_at`, `withdrawn_at`
- `student_assents`: `id (UUID)`, `participant_id (FK)`, `policy_version`, `accepted_at`, `withdrawn_at`
- `research_consents`: `id (UUID)`, `participant_id (FK)`, `ethics_approval_ref`, `status` (`granted` | `declined` | `withdrawn`), `policy_version`, `updated_at`

*(No raw guardian phone/email stored beyond minimum needed for verification receipt/withdrawal; encrypt column-level if retention required by legal counsel.)*

### `content` (Editorial & Approval Workflow)
- `content_items`: `id (UUID)`, `item_type` (`emotion` | `lesson` | `scenario` | `toolbox` | `crisis_rule` | `national_helpline`), `slug`, `pool` (`core` | `practice` | `pre` | `post` | `followup`), `locale` (`en-IN` default), `payload_jsonb`, `author_id (FK staff_users)`, `status` (`draft` | `in_review` | `approved` | `rejected` | `retired`), `version_num`, `updated_at`
- `content_approvals`: `id (UUID)`, `content_item_id (FK)`, `reviewer_id (FK staff_users, role=counsellor)`, `decision` (`approved` | `changes_requested` | `rejected`), `notes`, `decided_at` *(DB constraint/service rule: `reviewer_id != author_id` where staffing permits; confirm single-counsellor case!)*
- `content_bundles`: `bundle_version (PK)`, `locale`, `manifest_jsonb`, `sha256_hash`, `signature`, `published_by (FK)`, `published_at`

### `learning` (Pseudonymous Operational Progress — NO free text, NO check-ins)
- `lesson_completions`: `participant_id`, `lesson_id`, `content_version`, `completed_at`, `event_id (UNIQUE)`
- `pair_mastery_snapshots`: `participant_id`, `pair_slug`, `box_level`, `correct_count`, `miss_count`, `updated_at`
- `practice_attempt_events`: `event_id (PK)`, `participant_id`, `scenario_id`, `selected_emotion_ids (int[])`, `score_value`, `attempted_at`
- `assessment_submissions`: `id (UUID)`, `participant_id`, `wave` (`pre` | `post` | `followup`), `scenario_id`, `selected_emotion_ids (int[])`, `score_value`, `content_version`, `submitted_at`, `UNIQUE(participant_id, wave, scenario_id)`
- `discomfort_feedback_events`: `id (UUID)`, `participant_id`, `wave_or_context`, `rating_discomfort` (nullable), `submitted_at` *(Optional quick quantitative check for adverse-effect monitoring; NO unmoderated free text required in v1.)*

### `reporting` (Aggregate-Only Views — k-Anonymity Enforced)
- Materialized/queried views grouped **only** by `(cohort_id, wave)` or `(school_id, lesson_id)`.
- **API & SQL guard:**
  - `HAVING COUNT(DISTINCT participant_id) >= 10`
  - **Complement suppression:** When showing breakdown categories (e.g., Grade A vs Grade B within a school), if one slice is suppressed (`< 10`), suppress the next smallest slice as well so totals cannot be subtracted to reveal the small group.
  - Response returns `{ "suppressed": true, "reason": "minimum_group_size_10", "min_k": 10 }` instead of `0` or partial counts.

### `research` (Gated Export Schema)
- `study_cohorts`: `study_id`, `ethics_ref`, `arm` (`moodmate` | `comparison`), `cohort_id (FK)`, `start_date`, `end_date`
- Export job reads **only** participants joined to `consent.research_consents WHERE status = 'granted'`, maps `participant_id` to a fresh `study_anon_key` (one-way keyed HMAC not stored with exports), and drops any timestamps finer than day/week to prevent timing re-identification.

### `audit` (Append-Only Security & Compliance Log)
- `audit_logs`: `id`, `actor_type`, `actor_id` (pseudonymous or staff UUID), `action` (`consent_verified` | `consent_withdrawn` | `content_approved` | `bundle_published` | `role_changed` | `account_deleted` | `dsar_exported`), `resource_ref`, `metadata_jsonb` *(no PII, no notes, no secrets)*, `created_at`

---

## 5. High-Level API Surface (REST `/v1`)

| Group | Endpoints | Auth / Role |
|---|---|---|
| Health | `GET /v1/health` | Public (no DB details) |
| Consent & Onboarding | `POST /v1/participants/register`, `POST /v1/consents/parent/request`, `POST /v1/consents/parent/verify`, `POST /v1/consents/assent`, `POST /v1/consents/research` | Public/participant-token + verification token |
| Content Pull | `GET /v1/content/manifest?locale=en-IN`, `GET /v1/content/bundles/{version}`, `GET /v1/help/school/{cohort_or_school}` | Public/participant (read-only approved bundles) |
| Learning Sync | `POST /v1/sync/events`, `GET /v1/me/export`, `DELETE /v1/me` | Participant token (`status=active`) |
| Editorial & Approval | `GET/POST/PUT /v1/admin/content`, `POST /v1/admin/content/{id}/submit`, `POST /v1/counsellor/content/{id}/review`, `POST /v1/admin/bundles/publish` | `content_editor` / `counsellor` / `admin` + MFA |
| Counsellor Dashboard | `POST /v1/counsellor/cohorts`, `PUT /v1/counsellor/help-profile`, `GET /v1/counsellor/reports/cohort/{id}` | `counsellor` / `teacher` scoped to `school_id` (`k ≥ 10` enforced) |
| Research Admin | `POST /v1/research/export` | Global `admin` with `ethics_ref` check + audit log |

---

## 6. Key Security & Privacy Controls Checklist (Design Stage)

- [ ] Allowlist serializer on mobile `sync_outbox` so `private_checkins` can never accidentally sync even via future bug.
- [ ] Strict separation of `pool = practice` vs `pool IN ('pre', 'post', 'followup')` enforced by automated test so pre/post test items never leak into lessons/practice.
- [ ] Zero third-party analytics, ad, or remote-logging SDKs (no Firebase Analytics, no Meta SDK, no AdMob).
- [ ] Crash reporting (if used later) must be opt-in/scrubbed with zero text fields or note payloads.
- [ ] Content bundle signature verification before ingesting offline updates.
- [ ] Rate limiting on join-code lookup, OTP/parent-consent verification, and login endpoints.
- [ ] Tenant isolation tests (`school_A` counsellor cannot query `school_B`).
- [ ] `k ≥ 10` suppression + complement-suppression unit tests.
