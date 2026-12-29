/* MoodMate — Phase 1 Clickable Prototype Application Logic
 * Runs 100% offline in the browser with zero external requests.
 * Uses localStorage strictly for prototype demo persistence (easily reset).
 * All user-entered strings are escaped before HTML insertion.
 */

(() => {
  "use strict";

  const DATA = window.MOODMATE_DATA;
  const STORAGE_KEY = "moodmate_phase1_prototype_v1";

  const defaultState = () => ({
    onboarded: false,
    onboardingStep: "welcome", // welcome | age | blocked | parent | assent | pin
    ageBand: null,             // under13 | 13_17 | 18
    parentConsentDone: false,
    studentAssent: false,
    researchConsent: false,
    pinEnabled: false,
    pinCode: "1234",
    route: "home",             // home | library | emotion | lesson | quiz | checkin | toolbox | progress
    routeParam: null,
    history: [],
    libraryFamily: "all",
    libraryQuery: "",
    lessonStep: 0,
    quizIndex: 0,
    quizSelected: [],
    quizSubmitted: false,
    completedLessons: [],
    pairStatus: {},            // pairSlug -> 'practised' | 'review'
    checkins: [],              // local-only demo entries
    toolboxTried: [],
    crisisBannerActive: false,
    pendingDraftNote: null,
    lastCrisisDemoNotice: false
  });

  let state = loadState();
  let breathTimer = null;
  let breathPhaseIdx = 0;

  const mainEl = document.getElementById("app-main");
  const bottomNavEl = document.getElementById("bottom-nav");
  const headerTitleEl = document.getElementById("header-title");
  const btnBack = document.getElementById("btn-back");
  const btnLock = document.getElementById("btn-lock");
  const btnHelp = document.getElementById("btn-help");
  const helpDialog = document.getElementById("help-dialog");
  const helpDialogBody = document.getElementById("help-dialog-body");
  const lockDialog = document.getElementById("lock-dialog");
  const srAnnouncer = document.getElementById("sr-announcer");
  const facStatus = document.getElementById("fac-status");

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      return Object.assign(defaultState(), JSON.parse(raw));
    } catch {
      return defaultState();
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors in restricted browsing modes
    }
  }

  function announce(msg) {
    if (!srAnnouncer) return;
    srAnnouncer.textContent = "";
    setTimeout(() => { srAnnouncer.textContent = msg; }, 20);
  }

  function setFacStatus(msg) {
    if (facStatus) facStatus.textContent = msg;
  }

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function getEmotion(id) {
    return DATA.emotions.find(e => e.id === id);
  }

  function getFamily(id) {
    return DATA.families.find(f => f.id === id);
  }

  function famTagHtml(familyId) {
    const fam = getFamily(familyId);
    if (!fam) return "";
    return `<span class="fam-tag fam-${escapeHtml(fam.id)}"><span class="shape-dot shape-${escapeHtml(fam.shape)}" aria-hidden="true"></span>${escapeHtml(fam.label)}</span>`;
  }

  function stopBreathing() {
    if (breathTimer) {
      clearInterval(breathTimer);
      breathTimer = null;
    }
  }

  function navigate(route, param = null, pushHistory = true) {
    stopBreathing();
    if (pushHistory && state.onboarded && (state.route !== route || state.routeParam !== param)) {
      state.history.push({ route: state.route, param: state.routeParam });
      if (state.history.length > 20) state.history.shift();
    }
    state.route = route;
    state.routeParam = param;
    if (route === "lesson") state.lessonStep = 0;
    if (route === "quiz") {
      state.quizSelected = [];
      state.quizSubmitted = false;
      if (typeof param === "string") {
        const idx = DATA.scenarios.findIndex(s => s.pairSlug === param);
        if (idx >= 0) state.quizIndex = idx;
      }
    }
    saveState();
    render();
    mainEl.scrollTop = 0;
    mainEl.focus({ preventScroll: true });
  }

  function goBack() {
    stopBreathing();
    if (!state.onboarded) {
      const order = ["welcome", "age", "parent", "assent", "pin"];
      const idx = order.indexOf(state.onboardingStep);
      if (state.onboardingStep === "blocked") {
        state.onboardingStep = "age";
      } else if (state.onboardingStep === "assent" && state.ageBand === "18") {
        state.onboardingStep = "age";
      } else if (idx > 0) {
        state.onboardingStep = order[idx - 1];
      }
      saveState();
      render();
      return;
    }
    const prev = state.history.pop();
    if (prev) {
      navigate(prev.route, prev.param, false);
    } else {
      navigate("home", null, false);
    }
  }

  function openHelpDialog(triggeredByCrisis = false) {
    const crisisIntro = triggeredByCrisis
      ? `<div class="card card-notice" role="alert" style="margin-bottom:12px;">
           <strong>Support is here right now</strong>
           <p class="small" style="margin:6px 0 0;">It sounds like things might feel really heavy. No one inside MoodMate reads your notes in real time — reaching out to a trusted person or helpline can help.</p>
         </div>`
      : `<p class="muted">You do not have to figure out big feelings alone. MoodMate does <strong>not</strong> monitor notes in real time — use these options anytime you want human support.</p>`;

    const contactsHtml = DATA.helpContacts.map(c => {
      const verifyBadge = c.verified === false
        ? ` <span class="pill pill-draft">Verify before release</span>`
        : "";
      const phoneBtn = c.phone
        ? `<a class="phone-link" href="tel:${escapeHtml(c.phone)}">Call ${escapeHtml(c.phone)}</a>`
        : `<p class="small" style="margin-top:6px;"><strong>${escapeHtml(c.actionLabel || "")}</strong></p>`;
      return `
        <div class="help-contact-card">
          <div class="row wrap" style="gap:6px;margin-bottom:4px;">
            <strong>${escapeHtml(c.title)}</strong>${verifyBadge}
          </div>
          <p class="small muted" style="margin:0;">${escapeHtml(c.subtitle)}</p>
          ${phoneBtn}
          ${c.note ? `<p class="small muted" style="margin:6px 0 0;">${escapeHtml(c.note)}</p>` : ""}
        </div>`;
    }).join("");

    helpDialogBody.innerHTML = `
      ${crisisIntro}
      <div class="card" style="margin-bottom:10px;">
        <h3 style="margin-bottom:4px;">Talk to a trusted adult</h3>
        <p class="small muted" style="margin:0;">A parent, older sibling, guardian, favourite teacher, or school counsellor. You can simply say: <em>"I'm having a rough day and want someone to listen."</em></p>
      </div>
      ${contactsHtml}
      <p class="small muted" style="margin-top:8px;">All help details stay available offline. Helpline numbers above are placeholders until verified officially before release.</p>
      ${triggeredByCrisis ? `<button type="button" class="btn-secondary full" id="btn-help-back-safe">Back to MoodMate</button>` : ""}
    `;

    const backSafe = document.getElementById("btn-help-back-safe");
    if (backSafe) backSafe.addEventListener("click", () => helpDialog.close());

    if (!helpDialog.open) helpDialog.showModal();
    announce(triggeredByCrisis ? "Support screen opened." : "Help and support opened.");
  }

  function detectCrisisPhrase(text) {
    const norm = String(text || "").toLowerCase().trim();
    if (!norm) return false;
    return DATA.crisisDemoKeywords.some(k => norm.includes(k));
  }

  function updateChrome() {
    if (!state.onboarded) {
      bottomNavEl.hidden = true;
      btnLock.hidden = true;
      btnBack.hidden = state.onboardingStep === "welcome";
      headerTitleEl.textContent = "MoodMate Setup";
      return;
    }

    bottomNavEl.hidden = false;
    btnLock.hidden = !state.pinEnabled;
    const topLevel = ["home", "library", "quiz", "toolbox", "progress"];
    btnBack.hidden = topLevel.includes(state.route) && state.history.length === 0;

    const titleMap = {
      home: "MoodMate",
      library: "Emotion Words",
      emotion: "Emotion Card",
      lesson: "Pair Lesson",
      quiz: "Practice Quiz",
      checkin: "Private Check-In",
      toolbox: "Coping Toolbox",
      progress: "My Progress"
    };
    headerTitleEl.textContent = titleMap[state.route] || "MoodMate";

    bottomNavEl.querySelectorAll(".nav-item").forEach(btn => {
      const target = btn.getAttribute("data-nav");
      const active =
        state.route === target ||
        (state.route === "emotion" && target === "library") ||
        (state.route === "lesson" && target === "home");
      btn.setAttribute("aria-current", active ? "page" : "false");
    });
  }

  /* ===================== ONBOARDING VIEWS ===================== */

  function renderOnboarding() {
    switch (state.onboardingStep) {
      case "welcome":
        mainEl.innerHTML = `
          <div class="stack">
            <div class="card card-accent">
              <span class="pill" style="margin-bottom:8px;">Ages 13–18 · India (English first)</span>
              <h1>Name what you feel, more clearly.</h1>
              <p class="muted">Short 3–5 minute lessons and everyday school scenarios to help you tell close emotions apart — like <strong>anger</strong> vs <strong>annoyance</strong>, or <strong>nervousness</strong> vs <strong>fear</strong>.</p>
            </div>
            <div class="card">
              <h3>What MoodMate is (and is not)</h3>
              <ul class="clean-list small">
                <li><strong>Educational learning app</strong> — built for practice, not grades.</li>
                <li><strong>Works offline</strong> — no ads, no tracking, no leaderboards.</li>
                <li><strong>Not therapy or diagnosis</strong> — and no one reads your notes in real time.</li>
              </ul>
            </div>
            <button type="button" class="btn-primary full" id="ob-start">Get started</button>
            <button type="button" class="btn-text full" id="ob-skip-demo">Preview Home Screen (Facilitator Shortcut)</button>
          </div>`;
        document.getElementById("ob-start").addEventListener("click", () => {
          state.onboardingStep = "age";
          saveState();
          render();
        });
        document.getElementById("ob-skip-demo").addEventListener("click", () => {
          state.onboarded = true;
          state.ageBand = state.ageBand || "13_17";
          state.studentAssent = true;
          saveState();
          setFacStatus("Jumped to Home screen (demo shortcut).");
          render();
        });
        break;

      case "age":
        mainEl.innerHTML = `
          <div class="stack">
            <div class="step-dots" aria-label="Setup step 1 of 4">
              <span class="step-dot active"></span><span class="step-dot"></span><span class="step-dot"></span><span class="step-dot"></span>
            </div>
            <h1>How old are you?</h1>
            <p class="muted">This helps us show the right permission step. We don't ask for your exact birthday or full name.</p>
            <button type="button" class="card card-interactive" data-age="under13">
              <strong>Under 13</strong>
              <p class="small muted" style="margin:4px 0 0;">Not yet eligible for MoodMate v1.</p>
            </button>
            <button type="button" class="card card-interactive" data-age="13_17">
              <strong>13 to 17 years old</strong>
              <p class="small muted" style="margin:4px 0 0;">Parent or guardian permission is needed before saving data.</p>
            </button>
            <button type="button" class="card card-interactive" data-age="18">
              <strong>18 years old</strong>
              <p class="small muted" style="margin:4px 0 0;">You can review the notice and agree directly.</p>
            </button>
          </div>`;
        mainEl.querySelectorAll("[data-age]").forEach(btn => {
          btn.addEventListener("click", () => {
            const band = btn.getAttribute("data-age");
            state.ageBand = band;
            if (band === "under13") state.onboardingStep = "blocked";
            else if (band === "13_17") state.onboardingStep = "parent";
            else state.onboardingStep = "assent";
            saveState();
            render();
          });
        });
        break;

      case "blocked":
        mainEl.innerHTML = `
          <div class="stack">
            <div class="card">
              <h1>MoodMate is made for ages 13–18</h1>
              <p class="muted">Thanks for checking it out! Right now we don't collect any data or create accounts for students under 13.</p>
              <p class="small muted">If you'd like to talk to someone about feelings, tap the <strong>Help</strong> button at the top anytime.</p>
            </div>
            <button type="button" class="btn-secondary full" id="ob-back-age">Go back</button>
          </div>`;
        document.getElementById("ob-back-age").addEventListener("click", goBack);
        break;

      case "parent":
        mainEl.innerHTML = `
          <div class="stack">
            <div class="step-dots" aria-label="Setup step 2 of 4">
              <span class="step-dot done"></span><span class="step-dot active"></span><span class="step-dot"></span><span class="step-dot"></span>
            </div>
            <h1>Parent / Guardian Permission</h1>
            <p class="muted">Because you are under 18, a parent or guardian must approve before any progress is synced. <em>(Simulated in this prototype — exact verification method pending legal review.)</em></p>
            <div class="card">
              <h3>What your parent sees</h3>
              <ul class="clean-list small">
                <li>MoodMate is educational, free of ads, and never tracks or profiles you.</li>
                <li>Only pseudonymous lesson/quiz progress is synced (if in a school cohort).</li>
                <li><strong>Private check-in notes stay on your phone</strong> — parents and teachers cannot read them.</li>
                <li>Parents can withdraw consent or delete the account anytime.</li>
              </ul>
            </div>
            <label class="card row" style="cursor:pointer;">
              <input type="checkbox" id="chk-parent-demo" ${state.parentConsentDone ? "checked" : ""} style="width:22px;height:22px;">
              <span class="small"><strong>Demo simulation:</strong> Mark parent/guardian consent as verified (e.g., via school form or OTP).</span>
            </label>
            <button type="button" class="btn-primary full" id="ob-parent-next" ${state.parentConsentDone ? "" : "disabled"}>Continue to your choice</button>
          </div>`;
        const chkParent = document.getElementById("chk-parent-demo");
        const btnParentNext = document.getElementById("ob-parent-next");
        chkParent.addEventListener("change", () => {
          state.parentConsentDone = chkParent.checked;
          btnParentNext.disabled = !chkParent.checked;
          saveState();
        });
        btnParentNext.addEventListener("click", () => {
          state.onboardingStep = "assent";
          saveState();
          render();
        });
        break;

      case "assent":
        mainEl.innerHTML = `
          <div class="stack">
            <div class="step-dots" aria-label="Setup step 3 of 4">
              <span class="step-dot done"></span><span class="step-dot done"></span><span class="step-dot active"></span><span class="step-dot"></span>
            </div>
            <h1>Plain-Language Privacy Notice</h1>
            <div class="card">
              <ul class="clean-list small">
                <li>Your optional check-in notes stay <strong>encrypted on your phone only</strong>.</li>
                <li><strong>No one watches your notes live.</strong> Use the Help button anytime.</li>
                <li>Your school counsellor only ever sees <strong>group totals for 10+ students</strong> — never your individual answers.</li>
                <li>You can export or delete your data anytime from Progress.</li>
              </ul>
            </div>
            <label class="card row" style="cursor:pointer;">
              <input type="checkbox" id="chk-assent" ${state.studentAssent ? "checked" : ""} style="width:22px;height:22px;">
              <span class="small">I understand MoodMate is for learning (not therapy) and agree to try it. <strong>(Required)</strong></span>
            </label>
            <label class="card row" style="cursor:pointer;">
              <input type="checkbox" id="chk-research" ${state.researchConsent ? "checked" : ""} style="width:22px;height:22px;">
              <span class="small"><strong>Optional:</strong> Include my anonymous pre/post scores in the study to test whether MoodMate helps. Saying no still gives full app access.</span>
            </label>
            <button type="button" class="btn-primary full" id="ob-assent-next" ${state.studentAssent ? "" : "disabled"}>Continue</button>
          </div>`;
        const chkAssent = document.getElementById("chk-assent");
        const chkRes = document.getElementById("chk-research");
        const btnAssentNext = document.getElementById("ob-assent-next");
        chkAssent.addEventListener("change", () => {
          state.studentAssent = chkAssent.checked;
          btnAssentNext.disabled = !chkAssent.checked;
          saveState();
        });
        chkRes.addEventListener("change", () => {
          state.researchConsent = chkRes.checked;
          saveState();
        });
        btnAssentNext.addEventListener("click", () => {
          state.onboardingStep = "pin";
          saveState();
          render();
        });
        break;

      case "pin":
        mainEl.innerHTML = `
          <div class="stack">
            <div class="step-dots" aria-label="Setup step 4 of 4">
              <span class="step-dot done"></span><span class="step-dot done"></span><span class="step-dot done"></span><span class="step-dot active"></span>
            </div>
            <h1>Share this phone with family?</h1>
            <p class="muted">You can turn on an optional 4-digit lock so private check-in notes stay yours. <em>(Demo PIN is <strong>1234</strong> — you can change this setting later.)</em></p>
            <button type="button" class="btn-primary full" id="ob-pin-on">Turn on optional 4-digit PIN (Demo: 1234)</button>
            <button type="button" class="btn-secondary full" id="ob-pin-skip">Skip for now — go to Home</button>
          </div>`;
        document.getElementById("ob-pin-on").addEventListener("click", () => {
          state.pinEnabled = true;
          state.onboarded = true;
          state.route = "home";
          saveState();
          announce("Setup complete with PIN enabled.");
          render();
        });
        document.getElementById("ob-pin-skip").addEventListener("click", () => {
          state.pinEnabled = false;
          state.onboarded = true;
          state.route = "home";
          saveState();
          announce("Setup complete.");
          render();
        });
        break;
    }
  }

  /* ===================== APP SCREENS ===================== */

  function renderHome() {
    const nextLesson = DATA.lessons.find(l => !state.completedLessons.includes(l.id)) || DATA.lessons[0];
    const reviewPairs = Object.entries(state.pairStatus).filter(([, s]) => s === "review");

    mainEl.innerHTML = `
      <div class="stack">
        <div class="card card-accent">
          <div class="row-between" style="margin-bottom:6px;">
            <span class="pill">Up next · ${escapeHtml(nextLesson.estMinutes)} min</span>
            ${state.completedLessons.includes(nextLesson.id) ? `<span class="pill pill-ok">Completed</span>` : ""}
          </div>
          <h1>${escapeHtml(nextLesson.title)}</h1>
          <p class="muted">${escapeHtml(nextLesson.summary)}</p>
          <button type="button" class="btn-primary full" id="home-open-lesson">Open Lesson</button>
        </div>

        ${reviewPairs.length > 0 ? `
          <button type="button" class="card card-interactive card-notice" id="home-review-due">
            <strong>Quick review ready (${reviewPairs.length})</strong>
            <p class="small" style="margin:4px 0 0;">A missed pair is ready for another calm practice run — no penalties.</p>
          </button>` : ""}

        <div class="card row-between">
          <div>
            <h3>Optional Check-In</h3>
            <p class="small muted" style="margin:0;">Private to this device. Skip anytime — never required to learn.</p>
          </div>
          <button type="button" class="btn-secondary" id="home-open-checkin">Check in</button>
        </div>

        <div>
          <div class="row-between" style="margin-bottom:8px;">
            <h2>Confusable Pair Lessons</h2>
            <span class="small muted">${state.completedLessons.length}/${DATA.lessons.length} done</span>
          </div>
          <div class="stack">
            ${DATA.lessons.map(l => {
              const done = state.completedLessons.includes(l.id);
              const review = state.pairStatus[l.pairSlug] === "review";
              const badge = done
                ? `<span class="pill pill-ok">Explored</span>`
                : review
                  ? `<span class="pill pill-draft">Review</span>`
                  : `<span class="pill">${escapeHtml(l.estMinutes)} min</span>`;
              return `
                <button type="button" class="card card-interactive" data-lesson="${escapeHtml(l.id)}">
                  <div class="row-between">
                    <strong>${escapeHtml(l.title)}</strong>
                    ${badge}
                  </div>
                  <p class="small muted" style="margin:4px 0 0;">${escapeHtml(l.summary)}</p>
                </button>`;
            }).join("")}
          </div>
        </div>
      </div>`;

    document.getElementById("home-open-lesson").addEventListener("click", () => navigate("lesson", nextLesson.id));
    document.getElementById("home-open-checkin").addEventListener("click", () => navigate("checkin"));
    const revBtn = document.getElementById("home-review-due");
    if (revBtn) revBtn.addEventListener("click", () => navigate("quiz", reviewPairs[0][0]));
    mainEl.querySelectorAll("[data-lesson]").forEach(btn => {
      btn.addEventListener("click", () => navigate("lesson", btn.getAttribute("data-lesson")));
    });
  }

  function renderLibrary() {
    const q = state.libraryQuery.trim().toLowerCase();
    const filtered = DATA.emotions.filter(e => {
      const famOk = state.libraryFamily === "all" || e.family === state.libraryFamily;
      const qOk = !q || e.name.toLowerCase().includes(q) || e.definition.toLowerCase().includes(q);
      return famOk && qOk;
    });

    mainEl.innerHTML = `
      <div class="stack">
        <div>
          <h1>Emotion Words (16)</h1>
          <p class="muted small">Draft vocabulary (core 10 + 6 provisional D3 words). Every family has a distinct shape + label — never colour alone.</p>
        </div>
        <div>
          <label class="sr-only" for="lib-search">Search emotions</label>
          <input id="lib-search" class="text-input" type="search" placeholder="Search e.g. nervousness, relief…" value="${escapeHtml(state.libraryQuery)}">
        </div>
        <div class="chip-row" role="group" aria-label="Filter by emotion family">
          <button type="button" class="chip" data-fam="all" aria-pressed="${state.libraryFamily === "all"}">All (16)</button>
          ${DATA.families.map(f => `
            <button type="button" class="chip" data-fam="${escapeHtml(f.id)}" aria-pressed="${state.libraryFamily === f.id}">
              <span class="shape-dot shape-${escapeHtml(f.shape)}" aria-hidden="true"></span>
              ${escapeHtml(f.label)}
            </button>`).join("")}
        </div>
        ${filtered.length === 0 ? `
          <div class="card">
            <p class="muted" style="margin:0;">No emotions match that search. Try clearing the filter.</p>
          </div>` : `
          <div class="emotion-grid">
            ${filtered.map(e => `
              <button type="button" class="emotion-tile" data-emo="${escapeHtml(e.id)}">
                <div>
                  ${famTagHtml(e.family)}
                  <div class="tile-title" style="margin-top:8px;">${escapeHtml(e.name)}</div>
                </div>
                <span class="small muted">${e.isCore ? "Core pair" : "Extra (D3)"}</span>
              </button>`).join("")}
          </div>`}
      </div>`;

    const searchEl = document.getElementById("lib-search");
    searchEl.addEventListener("input", () => {
      state.libraryQuery = searchEl.value;
      saveState();
      renderLibrary();
      const refocused = document.getElementById("lib-search");
      if (refocused) {
        refocused.focus();
        refocused.setSelectionRange(refocused.value.length, refocused.value.length);
      }
    });

    mainEl.querySelectorAll("[data-fam]").forEach(btn => {
      btn.addEventListener("click", () => {
        state.libraryFamily = btn.getAttribute("data-fam");
        saveState();
        renderLibrary();
      });
    });

    mainEl.querySelectorAll("[data-emo]").forEach(btn => {
      btn.addEventListener("click", () => navigate("emotion", btn.getAttribute("data-emo")));
    });
  }

  function renderEmotionDetail() {
    const emo = getEmotion(state.routeParam) || DATA.emotions[0];
    mainEl.innerHTML = `
      <div class="stack">
        <div class="card">
          <div class="row wrap" style="gap:8px;margin-bottom:8px;">
            ${famTagHtml(emo.family)}
            ${emo.isCore ? `<span class="pill">Core 5 pairs</span>` : `<span class="pill pill-draft">Provisional D3</span>`}
          </div>
          <h1>${escapeHtml(emo.name)}</h1>
          <p>${escapeHtml(emo.definition)}</p>
        </div>

        <div class="card">
          <h3>Body clues</h3>
          <ul class="clean-list small">${emo.bodySignals.map(b => `<li>${escapeHtml(b)}</li>`).join("")}</ul>
        </div>

        <div class="card">
          <h3>Common school triggers</h3>
          <ul class="clean-list small">${emo.triggers.map(t => `<li>${escapeHtml(t)}</li>`).join("")}</ul>
        </div>

        <div class="card">
          <h3>Example</h3>
          <p class="small" style="margin:0;">${escapeHtml(emo.example)}</p>
        </div>

        <div class="card card-accent">
          <h3>Closest look-alikes</h3>
          <p class="small muted">${escapeHtml(emo.contrastNote)}</p>
          <div class="row wrap">
            ${emo.lookAlikes.map(id => {
              const target = getEmotion(id);
              return target
                ? `<button type="button" class="btn-secondary" data-emo="${escapeHtml(id)}">Compare: ${escapeHtml(target.name)}</button>`
                : "";
            }).join("")}
          </div>
        </div>
      </div>`;

    mainEl.querySelectorAll("[data-emo]").forEach(btn => {
      btn.addEventListener("click", () => navigate("emotion", btn.getAttribute("data-emo")));
    });
  }

  function renderLesson() {
    const lesson = DATA.lessons.find(l => l.id === state.routeParam) || DATA.lessons[0];
    const totalSteps = lesson.steps.length;
    const stepIdx = Math.min(state.lessonStep, totalSteps - 1);
    const step = lesson.steps[stepIdx];
    const isLast = stepIdx === totalSteps - 1;

    mainEl.innerHTML = `
      <div class="stack">
        <div class="row-between">
          <div class="step-dots" aria-label="Lesson step ${stepIdx + 1} of ${totalSteps}">
            ${lesson.steps.map((_, i) => `<span class="step-dot ${i < stepIdx ? "done" : i === stepIdx ? "active" : ""}"></span>`).join("")}
          </div>
          <span class="small muted">${stepIdx + 1}/${totalSteps}</span>
        </div>

        <div>
          <span class="pill" style="margin-bottom:6px;">${escapeHtml(lesson.estMinutes)} min lesson</span>
          <h1>${escapeHtml(lesson.title)}</h1>
        </div>

        <div class="card">
          <h2>${escapeHtml(step.heading)}</h2>
          ${step.body ? `<p>${escapeHtml(step.body)}</p>` : ""}
          ${step.bullets ? `<ul class="clean-list small">${step.bullets.map(b => `<li>${escapeHtml(b)}</li>`).join("")}</ul>` : ""}
          ${step.compareLeft && step.compareRight ? `
            <div class="compare-grid" style="margin-top:8px;">
              <div class="compare-box">
                <strong>${escapeHtml(step.compareLeft.label)}</strong>
                <p class="small" style="margin:4px 0 0;">${escapeHtml(step.compareLeft.text)}</p>
              </div>
              <div class="compare-box">
                <strong>${escapeHtml(step.compareRight.label)}</strong>
                <p class="small" style="margin:4px 0 0;">${escapeHtml(step.compareRight.text)}</p>
              </div>
            </div>` : ""}
        </div>

        <div class="row">
          ${stepIdx > 0 ? `<button type="button" class="btn-ghost" id="lesson-prev" style="flex:1;">Back</button>` : ""}
          <button type="button" class="btn-primary" id="lesson-next" style="flex:2;">
            ${isLast ? "Finish & Try Scenario" : "Next"}
          </button>
        </div>
      </div>`;

    const prevBtn = document.getElementById("lesson-prev");
    if (prevBtn) prevBtn.addEventListener("click", () => {
      state.lessonStep = Math.max(0, state.lessonStep - 1);
      saveState();
      renderLesson();
    });

    document.getElementById("lesson-next").addEventListener("click", () => {
      if (!isLast) {
        state.lessonStep += 1;
        saveState();
        renderLesson();
      } else {
        if (!state.completedLessons.includes(lesson.id)) {
          state.completedLessons.push(lesson.id);
        }
        saveState();
        announce(`Completed ${lesson.title}. Opening practice quiz.`);
        navigate("quiz", lesson.pairSlug);
      }
    });
  }

  function renderQuiz() {
    const sc = DATA.scenarios[state.quizIndex % DATA.scenarios.length];
    const pickedAny = state.quizSelected.length > 0;
    const hitValid = state.quizSelected.some(id => sc.validIds.includes(id));

    mainEl.innerHTML = `
      <div class="stack">
        <div class="row-between">
          <span class="pill">Practice Scenario ${state.quizIndex + 1}/${DATA.scenarios.length}</span>
          <span class="small muted">Draft item</span>
        </div>

        <div class="card">
          <p style="font-size:1.02rem;font-weight:500;margin-bottom:8px;">${escapeHtml(sc.prompt)}</p>
          <p class="small muted" style="margin:0;"><strong>Pick one or more emotions</strong> — several answers can be valid.</p>
        </div>

        <div class="stack" role="group" aria-label="Choose one or more emotions">
          ${sc.options.map(id => {
            const emo = getEmotion(id);
            const selected = state.quizSelected.includes(id);
            return `
              <button type="button" class="quiz-option" data-opt="${escapeHtml(id)}" aria-pressed="${selected}" ${state.quizSubmitted ? "disabled" : ""}>
                <span>${escapeHtml(emo ? emo.name : id)}</span>
                <span class="check-box" aria-hidden="true">${selected ? "✓" : ""}</span>
              </button>`;
          }).join("")}
        </div>

        ${!state.quizSubmitted ? `
          <button type="button" class="btn-primary full" id="quiz-submit" ${pickedAny ? "" : "disabled"}>Check My Choices</button>
          <p class="small muted" style="text-align:center;margin:0;">Practice only — pre/post/4-week tests use separate unseen scenarios.</p>
        ` : `
          <div class="card stack" role="region" aria-label="Feedback">
            <h3 style="margin:0;">${hitValid ? "Nice catch — here's how each word fits" : "Good try — look at the differences"}</h3>
            ${sc.options.map(id => {
              const emo = getEmotion(id);
              const isValid = sc.validIds.includes(id);
              const wasSelected = state.quizSelected.includes(id);
              return `
                <div class="feedback-card ${isValid ? "feedback-valid" : "feedback-miss"}">
                  <div class="row-between" style="margin-bottom:2px;">
                    <strong>${escapeHtml(emo ? emo.name : id)} ${wasSelected ? "(You picked)" : ""}</strong>
                    <span class="small">${isValid ? "Valid fit" : "Look-alike / less fit"}</span>
                  </div>
                  <p class="small" style="margin:0;">${escapeHtml(sc.explanations[id] || "")}</p>
                </div>`;
            }).join("")}
            <button type="button" class="btn-primary full" id="quiz-next">Next Scenario</button>
          </div>
        `}
      </div>`;

    if (!state.quizSubmitted) {
      mainEl.querySelectorAll("[data-opt]").forEach(btn => {
        btn.addEventListener("click", () => {
          const id = btn.getAttribute("data-opt");
          if (state.quizSelected.includes(id)) {
            state.quizSelected = state.quizSelected.filter(x => x !== id);
          } else {
            state.quizSelected.push(id);
          }
          renderQuiz();
        });
      });

      document.getElementById("quiz-submit").addEventListener("click", () => {
        state.quizSubmitted = true;
        const ok = state.quizSelected.some(id => sc.validIds.includes(id));
        state.pairStatus[sc.pairSlug] = ok ? "practised" : "review";
        saveState();
        announce(ok ? "Feedback shown. Valid emotion selected." : "Feedback shown. Pair added for gentle review.");
        renderQuiz();
      });
    } else {
      document.getElementById("quiz-next").addEventListener("click", () => {
        state.quizIndex = (state.quizIndex + 1) % DATA.scenarios.length;
        state.quizSelected = [];
        state.quizSubmitted = false;
        saveState();
        renderQuiz();
        mainEl.scrollTop = 0;
      });
    }
  }

  function renderCheckin() {
    mainEl.innerHTML = `
      <div class="stack">
        <div class="card card-notice">
          <strong>Private to your device</strong>
          <p class="small" style="margin:4px 0 0;">No one is monitoring your notes in real time. Check-ins are completely optional and deletable anytime.</p>
        </div>

        <button type="button" class="btn-text" id="ci-skip" style="align-self:flex-start;padding-left:0;">Skip check-in &amp; go back</button>

        ${state.lastCrisisDemoNotice ? `
          <div class="card card-notice" role="region" aria-label="Draft handling">
            <strong>Draft paused after Help check</strong>
            <p class="small" style="margin:4px 0 8px;">Your demo text triggered the local Help screen. Choose whether to keep it privately on this device or discard it.</p>
            <div class="row">
              <button type="button" class="btn-secondary" id="ci-discard-draft" style="flex:1;">Discard Draft</button>
              <button type="button" class="btn-ghost" id="ci-keep-draft" style="flex:1;">Keep Locally</button>
            </div>
          </div>` : ""}

        <form class="card stack" id="ci-form">
          <h2 style="margin:0;">Quick Check-In (Optional)</h2>
          <div>
            <label class="field-label" for="ci-emotion">Closest emotion (optional)</label>
            <select id="ci-emotion" class="select-input">
              <option value="">Not sure yet</option>
              ${DATA.emotions.map(e => `<option value="${escapeHtml(e.id)}">${escapeHtml(e.name)}</option>`).join("")}
            </select>
          </div>
          <div>
            <span class="field-label">Intensity (1 = mild, 5 = very strong)</span>
            <div class="scale-row" role="group" aria-label="Emotion intensity from 1 to 5">
              ${[1, 2, 3, 4, 5].map(n => `<button type="button" class="scale-btn" data-int="${n}" aria-pressed="${n === 3}">${n}</button>`).join("")}
            </div>
          </div>
          <div>
            <label class="field-label" for="ci-cause">What sparked it? (optional)</label>
            <select id="ci-cause" class="select-input">
              <option value="School / Exams">School / Exams</option>
              <option value="Friends">Friends</option>
              <option value="Family">Family</option>
              <option value="Body / Tiredness">Body / Tiredness</option>
              <option value="Online / Phone">Online / Phone</option>
              <option value="Other / Just arrived">Other / Just arrived</option>
            </select>
          </div>
          <div>
            <label class="field-label" for="ci-note">Private note (do not enter real sensitive details in this test)</label>
            <textarea id="ci-note" class="textarea-input" placeholder="Optional note — try 'test' or facilitator demo phrase 'unsafe right now' to preview the calm Help check."></textarea>
          </div>
          <button type="submit" class="btn-primary full">Save Privately on Device</button>
        </form>

        <div class="stack">
          <div class="row-between">
            <h2 style="margin:0;">Saved Local Entries (${state.checkins.length})</h2>
            ${state.checkins.length > 0 ? `<button type="button" class="btn-text" id="ci-clear-all" style="min-height:40px;">Delete All</button>` : ""}
          </div>
          ${state.checkins.length === 0 ? `<p class="small muted">No entries saved. You never have to log check-ins to use MoodMate.</p>` :
            state.checkins.map(item => {
              const emo = getEmotion(item.emotionId);
              return `
                <div class="card">
                  <div class="row-between">
                    <strong>${escapeHtml(emo ? emo.name : "Not sure yet")} · ${escapeHtml(item.intensity)}/5</strong>
                    <button type="button" class="btn-danger" data-del-ci="${escapeHtml(item.id)}" style="min-height:38px;padding:4px 10px;font-size:0.82rem;">Delete</button>
                  </div>
                  <p class="small muted" style="margin:4px 0 0;">${escapeHtml(item.cause)} · ${escapeHtml(item.timeLabel)}</p>
                  ${item.note ? `<p class="small" style="margin:6px 0 0;">${escapeHtml(item.note)}</p>` : ""}
                </div>`;
            }).join("")}
        </div>
      </div>`;

    let selectedIntensity = 3;
    mainEl.querySelectorAll("[data-int]").forEach(btn => {
      btn.addEventListener("click", () => {
        selectedIntensity = Number(btn.getAttribute("data-int"));
        mainEl.querySelectorAll("[data-int]").forEach(b => b.setAttribute("aria-pressed", String(b === btn)));
      });
    });

    document.getElementById("ci-skip").addEventListener("click", () => navigate("home"));

    const discardBtn = document.getElementById("ci-discard-draft");
    if (discardBtn) discardBtn.addEventListener("click", () => {
      state.pendingDraftNote = null;
      state.lastCrisisDemoNotice = false;
      saveState();
      renderCheckin();
    });

    const keepBtn = document.getElementById("ci-keep-draft");
    if (keepBtn) keepBtn.addEventListener("click", () => {
      if (state.pendingDraftNote) {
        state.checkins.unshift(state.pendingDraftNote);
        state.pendingDraftNote = null;
      }
      state.lastCrisisDemoNotice = false;
      saveState();
      renderCheckin();
    });

    document.getElementById("ci-form").addEventListener("submit", e => {
      e.preventDefault();
      const note = document.getElementById("ci-note").value.trim();
      const entry = {
        id: "ci-" + Date.now(),
        emotionId: document.getElementById("ci-emotion").value,
        intensity: selectedIntensity,
        cause: document.getElementById("ci-cause").value,
        note,
        timeLabel: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
      };

      // Separate deterministic local crisis check — never logs trigger text externally
      if (detectCrisisPhrase(note)) {
        state.pendingDraftNote = entry;
        state.lastCrisisDemoNotice = true;
        saveState();
        renderCheckin();
        openHelpDialog(true);
        return;
      }

      state.checkins.unshift(entry);
      saveState();
      announce("Private check-in saved on this device.");
      renderCheckin();
    });

    mainEl.querySelectorAll("[data-del-ci]").forEach(btn => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-del-ci");
        state.checkins = state.checkins.filter(x => x.id !== id);
        saveState();
        announce("Entry deleted.");
        renderCheckin();
      });
    });

    const clearAll = document.getElementById("ci-clear-all");
    if (clearAll) clearAll.addEventListener("click", () => {
      state.checkins = [];
      saveState();
      announce("All local check-ins deleted.");
      renderCheckin();
    });
  }

  function renderToolbox() {
    mainEl.innerHTML = `
      <div class="stack">
        <div>
          <h1>Coping Toolbox</h1>
          <p class="muted small">Calm, offline exercises reviewed by a counsellor before release. Pick what helps — nothing here is mandatory.</p>
        </div>

        <div class="card">
          <div class="row-between" style="margin-bottom:8px;">
            <h2 style="margin:0;">Box Breathing (4–4–4–4)</h2>
            <span class="pill">2 min</span>
          </div>
          <div class="breath-stage">
            <div class="breath-circle" id="breath-circle" aria-live="polite">Ready</div>
            <p class="small muted" id="breath-label" style="margin:0;text-align:center;">Tap Start for a gentle 4-second rhythm.</p>
            <button type="button" class="btn-primary" id="breath-toggle">Start Breathing Pacer</button>
          </div>
        </div>

        ${DATA.toolbox.filter(t => t.type !== "breathing").map(t => `
          <div class="card">
            <div class="row-between" style="margin-bottom:4px;">
              <h3 style="margin:0;">${escapeHtml(t.title)}</h3>
              <span class="pill">${escapeHtml(t.duration)}</span>
            </div>
            <p class="small muted">${escapeHtml(t.description)}</p>
            <ul class="clean-list small">${t.steps.map(s => `<li>${escapeHtml(s)}</li>`).join("")}</ul>
            <button type="button" class="btn-secondary full" data-tried="${escapeHtml(t.id)}" style="margin-top:8px;">
              ${state.toolboxTried.includes(t.id) ? "Tried ✓" : "Mark as tried"}
            </button>
          </div>`).join("")}
      </div>`;

    const circle = document.getElementById("breath-circle");
    const label = document.getElementById("breath-label");
    const toggle = document.getElementById("breath-toggle");
    const phases = [
      { text: "Inhale", hint: "Breathe in slowly (4 s)…", expand: true },
      { text: "Hold", hint: "Hold gently (4 s)…", expand: true },
      { text: "Exhale", hint: "Breathe out softly (4 s)…", expand: false },
      { text: "Pause", hint: "Rest comfortably (4 s)…", expand: false }
    ];

    toggle.addEventListener("click", () => {
      if (breathTimer) {
        stopBreathing();
        circle.textContent = "Ready";
        circle.classList.remove("expand");
        label.textContent = "Paused. Take it at your own pace.";
        toggle.textContent = "Start Breathing Pacer";
        return;
      }
      if (!state.toolboxTried.includes("tool-breathing")) {
        state.toolboxTried.push("tool-breathing");
        saveState();
      }
      breathPhaseIdx = 0;
      const runPhase = () => {
        const p = phases[breathPhaseIdx % phases.length];
        circle.textContent = p.text;
        label.textContent = p.hint;
        circle.classList.toggle("expand", p.expand);
        breathPhaseIdx += 1;
      };
      runPhase();
      breathTimer = setInterval(runPhase, 4000);
      toggle.textContent = "Stop Pacer";
    });

    mainEl.querySelectorAll("[data-tried]").forEach(btn => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-tried");
        if (!state.toolboxTried.includes(id)) {
          state.toolboxTried.push(id);
          saveState();
        }
        renderToolbox();
      });
    });
  }

  function renderProgress() {
    const lessonPct = Math.round((state.completedLessons.length / DATA.lessons.length) * 100);
    const practisedCount = Object.values(state.pairStatus).filter(v => v === "practised").length;
    const reviewCount = Object.values(state.pairStatus).filter(v => v === "review").length;

    mainEl.innerHTML = `
      <div class="stack">
        <div>
          <h1>My Progress</h1>
          <p class="muted small">Personal practice only — no rankings, no leaderboards, and no streaks that punish taking a break.</p>
        </div>

        <div class="card stack">
          <div class="row-between">
            <h3 style="margin:0;">Confusable-pair lessons</h3>
            <strong>${state.completedLessons.length}/${DATA.lessons.length}</strong>
          </div>
          <div class="meter-track" role="progressbar" aria-valuenow="${lessonPct}" aria-valuemin="0" aria-valuemax="100" aria-label="Lessons completed">
            <div class="meter-fill" style="width:${lessonPct}%;"></div>
          </div>
          <p class="small muted" style="margin:0;">Come back whenever you have 3–5 minutes.</p>
        </div>

        <div class="card">
          <h3>Practice pairs</h3>
          <p class="small muted" style="margin:0 0 8px;">Practised: <strong>${practisedCount}</strong> · Ready to revisit: <strong>${reviewCount}</strong></p>
          <div class="stack">
            ${DATA.lessons.map(l => {
              const st = state.pairStatus[l.pairSlug] || "not_yet";
              const label = st === "practised" ? "Practised" : st === "review" ? "Revisit soon" : "Not tried yet";
              const cls = st === "practised" ? "pill-ok" : st === "review" ? "pill-draft" : "";
              return `<div class="row-between"><span class="small">${escapeHtml(l.title)}</span><span class="pill ${cls}">${label}</span></div>`;
            }).join("")}
          </div>
        </div>

        <div class="card">
          <h3>Toolbox tools tried</h3>
          <p class="small muted" style="margin:0;">${state.toolboxTried.length}/${DATA.toolbox.length} explored</p>
        </div>

        <div class="card stack">
          <h3 style="margin:0;">Privacy &amp; Device Controls</h3>
          <button type="button" class="btn-secondary full" id="prog-toggle-pin">
            ${state.pinEnabled ? "Turn OFF 4-digit App PIN" : "Turn ON 4-digit App PIN (Demo: 1234)"}
          </button>
          <button type="button" class="btn-ghost full" id="prog-export">Export My Demo Data (JSON)</button>
          <button type="button" class="btn-danger full" id="prog-delete">Delete All Local Data &amp; Reset</button>
        </div>
      </div>`;

    document.getElementById("prog-toggle-pin").addEventListener("click", () => {
      state.pinEnabled = !state.pinEnabled;
      saveState();
      announce(state.pinEnabled ? "App PIN turned on." : "App PIN turned off.");
      render();
    });

    document.getElementById("prog-export").addEventListener("click", () => {
      const exportBlob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(exportBlob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "moodmate-prototype-export.json";
      a.click();
      URL.revokeObjectURL(url);
      setFacStatus("Downloaded moodmate-prototype-export.json.");
    });

    document.getElementById("prog-delete").addEventListener("click", () => {
      localStorage.removeItem(STORAGE_KEY);
      state = defaultState();
      setFacStatus("Local prototype data wiped.");
      announce("All local data deleted.");
      render();
    });
  }

  function render() {
    updateChrome();
    if (!state.onboarded) {
      renderOnboarding();
      return;
    }
    switch (state.route) {
      case "home": renderHome(); break;
      case "library": renderLibrary(); break;
      case "emotion": renderEmotionDetail(); break;
      case "lesson": renderLesson(); break;
      case "quiz": renderQuiz(); break;
      case "checkin": renderCheckin(); break;
      case "toolbox": renderToolbox(); break;
      case "progress": renderProgress(); break;
      default: renderHome();
    }
  }

  /* ===================== GLOBAL WIRE-UP ===================== */

  btnBack.addEventListener("click", goBack);
  btnHelp.addEventListener("click", () => openHelpDialog(false));
  document.getElementById("btn-close-help").addEventListener("click", () => helpDialog.close());

  btnLock.addEventListener("click", () => {
    document.getElementById("unlock-pin-input").value = "";
    document.getElementById("unlock-error").hidden = true;
    lockDialog.showModal();
  });

  document.getElementById("btn-unlock-submit").addEventListener("click", () => {
    const val = document.getElementById("unlock-pin-input").value.trim();
    const err = document.getElementById("unlock-error");
    if (val === state.pinCode) {
      lockDialog.close();
      announce("Unlocked.");
    } else {
      err.textContent = "Incorrect PIN. Try demo PIN 1234.";
      err.hidden = false;
    }
  });

  document.getElementById("btn-unlock-help").addEventListener("click", () => {
    lockDialog.close();
    openHelpDialog(false);
  });

  bottomNavEl.querySelectorAll(".nav-item").forEach(btn => {
    btn.addEventListener("click", () => navigate(btn.getAttribute("data-nav")));
  });

  // Facilitator controls (desktop sidebar)
  document.getElementById("btn-jump-onboarding").addEventListener("click", () => {
    state.onboarded = false;
    state.onboardingStep = "welcome";
    saveState();
    setFacStatus("Restarted onboarding flow.");
    render();
  });

  document.getElementById("btn-jump-home").addEventListener("click", () => {
    state.onboarded = true;
    navigate("home", null, false);
    setFacStatus("Opened Home screen.");
  });

  document.getElementById("btn-reset-demo").addEventListener("click", () => {
    stopBreathing();
    localStorage.removeItem(STORAGE_KEY);
    state = defaultState();
    setFacStatus("Prototype reset to fresh state.");
    render();
  });

  render();
})();
