# Phase 1 — Self-Report & Definition of Done

**Phase:** 1 (Clickable UI Prototype + 5–8 Student Testing Script)  
**Status:** Complete draft — **stopping here for user approval before Phase 2** (no Flutter/FastAPI production code started).

---

## 1. What Was Built

1. **Zero-dependency, offline-first clickable UI prototype** under `prototype/`:
   - [index.html](../../prototype/index.html) — Mobile viewport frame (`390–412px`) with responsive full-screen fallback on real phones, persistent **Help** button on every screen, quick-lock icon, desktop facilitator sidebar, and native accessible `<dialog>` modals for Help and PIN lock.
   - [styles.css](../../prototype/styles.css) — Friendly, non-childish palette aimed at ages 13–18; `>= 44–48px` touch targets; visible focus rings; WCAG AA contrast focus; emotion family badges pairing **colour + shape + text label** (never colour alone); `@media (prefers-reduced-motion: reduce)` handling on the breathing pacer.
   - [data.js](../../prototype/data.js) — Draft *placeholder* content (**zero raw GoEmotions Reddit text**):
     - **16 emotions** in 4 families (core 10 from the 5 confusable pairs + provisional extra 6 tagged `D3`).
     - **5 confusable-pair micro-lessons** (`anger`/`annoyance`, `nervousness`/`fear`, `sadness`/`disappointment`, `embarrassment`/`remorse`, `joy`/`relief`).
     - **5 freshly authored Indian school-life practice scenarios** (multi-select, multiple valid answers, option-by-option explanations).
     - **4 coping toolbox items** (Box Breathing 4-4-4-4, 5-4-3-2-1 Grounding, Pause & Check Facts, Conversation Starters).
     - **Help contacts** (School counsellor placeholder, Tele-MANAS `14416` marked *verify*, Childline `1098` marked *verify*) + **deterministic demo crisis keywords** (no graphic self-harm methods).
   - [app.js](../../prototype/app.js) — Full client-side state machine with localStorage persistence (demo-only, resettable), XSS-escaped rendering, onboarding age-check (`<13` blocked, `13–17` VPC gate, `18` direct assent, separate optional research consent, optional 4-digit PIN demo), Emotion Library search/filter/detail, interactive lessons, multi-select quiz with spaced-repetition queue preview, optional skippable/deletable Check-In with local crisis-check trigger, interactive breathing pacer, non-punitive Progress view, and demo JSON export/delete.
2. **Student usability testing script:** [usability-test-script.md](usability-test-script.md) — Consent/ethics pre-gate, 20–25 min session guide, 6 tasks (`T1`–`T6`), tone & "anxiety" wording checks, plain-English adapted SUS check, mandatory discomfort check, and **blank** P1–P8 observation matrix.

## 2. How to Run From a Clean Clone

No build tools, package installs, or internet connection required:
1. Open `prototype/index.html` directly in Chrome, Edge, Firefox, or Safari (works offline over `file://`), **or** serve locally (e.g., `python -m http.server 8000` from `prototype/` on a dev laptop to test on an Android phone on the same local Wi-Fi).
2. On desktop, use the left **Facilitator Controls** panel to restart onboarding, jump to Home, or reset demo data between students.
3. On a mobile phone screen (`≤ 760px`), the facilitator sidebar hides automatically so students see the full-screen app layout.

## 3. What Was NOT Built (Intentionally, per Phase 1 Scope)

- No Flutter mobile app, FastAPI backend, PostgreSQL schema migrations, React admin/counsellor dashboard, or ML model.
- No real OTP/school parental-consent verification (Phase 1 uses an explicit demo checkbox).
- No real encrypted SQLCipher storage (prototype uses browser `localStorage` purely for throwaway demo state — explicitly warned NOT to type real private information).
- No usability test sessions have been run yet (observation matrix in `usability-test-script.md` is intentionally blank; zero fabricated feedback).
- No automated unit/widget test suite yet (planned for business logic starting Phase 2, targeting `≥ 80%` coverage).

## 4. Provisional Assumptions Carried Forward From Phase 0

Because Phase 1 was started using defaults, the following remain **easy to revise before Phase 2**:
- **D1:** Age band `13–18` (`<13` blocked; `13–17` VPC step).
- **D2:** English (`en-IN`) first.
- **D3:** Provisional extra 6 emotions (`admiration`, `amusement`, `curiosity`, `disgust`, `gratitude`, `pride`) tagged `"Extra (D3)"` in the prototype so students/counsellor can give swap feedback directly.
- **D7:** Optional 4-digit PIN offered during onboarding (demo PIN `1234`).

## 5. Open Risks & Items Requiring Human Review

- **Counsellor approval required:** Every emotion definition, "anxiety" wording note, scenario prompt/explanation, coping exercise, and crisis keyword list in `prototype/data.js` is **draft placeholder text** — do not release to students without qualified counsellor sign-off.
- **Unverified external items:** Tele-MANAS (`14416`), Childline (`1098`), India DPDP Act/Rule 10 effective date and VPC rules, and GoEmotions licence/full-row PII scan remain open items.
- **Offline web-standards check:** An automated web-guidance CLI lookup could not reach npm offline; prototype relies on standard baseline HTML5/CSS/ARIA (`<dialog>`, `aria-pressed`, `aria-current`, `aria-live`, `prefers-reduced-motion`). Browser visual/a11y testing on real target Android Chrome devices is recommended before Phase 2.
