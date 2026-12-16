/* App shell. Exam-day sequence as delivered for CompTIA exams:
 * Welcome → Tutorial → CompTIA Candidate Agreement → Exam (90 min) → Survey → Score Report. */
(() => {
  const { h, store, randInt } = window.U;
  const DATA = window.EXAM_DATA;
  const root = document.getElementById("app");
  const HISTORY_KEY = "secplus701.history.v2";
  const PREFS_KEY = "secplus701.prefs";
  const POOLS = DATA.pools.length;

  const prefs = store.get(PREFS_KEY, { theme: "light", candidate: "" });
  const savePrefs = () => store.set(PREFS_KEY, prefs);
  const applyPrefs = () => { document.documentElement.dataset.theme = prefs.theme; };
  applyPrefs();
  const history = () => store.get(HISTORY_KEY, []);

  const REPO_URL = "https://github.com/labudzinski/comptia-security-SY0-701";
  const GITHUB_PATH = "M12 .5C5.65.5.5 5.65.5 12a11.5 11.5 0 0 0 7.86 10.92c.58.1.79-.25.79-.56v-2c-3.2.7-3.87-1.37-3.87-1.37-.53-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.71 1.26 3.37.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.41-2.69 5.38-5.26 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z";

  /** GitHub mark linking to the project repository (built with SVG DOM, no innerHTML). */
  function githubLink() {
    const NS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("width", "22");
    svg.setAttribute("height", "22");
    svg.setAttribute("aria-hidden", "true");
    const path = document.createElementNS(NS, "path");
    path.setAttribute("d", GITHUB_PATH);
    path.setAttribute("fill", "currentColor");
    svg.appendChild(path);
    return h("a", { class: "gh-link", href: REPO_URL, target: "_blank", rel: "noopener noreferrer", title: "Repozytorium na GitHub", "aria-label": "Repozytorium na GitHub" }, svg);
  }


  function show(...nodes) {
    window.Exam.stop();
    document.querySelectorAll(".modal-bg").forEach((m) => m.remove());
    root.replaceChildren(...nodes);
    window.scrollTo(0, 0);
  }

  /** Pearson-style frame for the pre/post exam screens. */
  function frame(title, body, footerButtons) {
    return h("div", { class: "vue" },
      h("header", { class: "vue-header" },
        h("div", { class: "vue-title" }, h("div", { class: "exam-name" }, "CompTIA Security+ (SY0-701)"),
          h("div", { class: "cand-name" }, prefs.candidate || "Candidate"))),
      h("div", { class: "vue-toolbar" }, h("div", { class: "tb-left" }, title)),
      h("main", { class: "vue-content" }, body),
      h("nav", { class: "vue-footer" }, h("div", { class: "nav-left" }), h("div", { class: "nav-right" }, footerButtons)));
  }

  /** Draw a pool the candidate has not used yet; fall back to any pool. */
  function drawPool() {
    const used = new Set(history().map((r) => r.poolIdx));
    const fresh = [...Array(POOLS).keys()].filter((i) => !used.has(i));
    const pool = fresh.length ? fresh : [...Array(POOLS).keys()];
    return pool[randInt(pool.length)];
  }

  // ------------------------------------------------------------------ home
  function home() {
    const active = window.Exam.load();
    const hist = history();
    const best = (i) => hist.filter((r) => r.poolIdx === i).reduce((m, r) => Math.max(m, r.scaled), 0);
    const nameInput = h("input", { type: "text", value: prefs.candidate, maxlength: "60", placeholder: "Imię i nazwisko (opcjonalnie)", class: "text-in",
      onInput: (e) => { prefs.candidate = e.target.value.trim(); savePrefs(); } });
    show(h("header", { class: "topbar" }, h("div", { class: "title" }, "CompTIA Security+ SY0-701 — symulator egzaminu"),
      h("div", { class: "topbar-actions" }, githubLink(),
        h("button", { class: "btn ghost", onClick: () => { prefs.theme = prefs.theme === "dark" ? "light" : "dark"; savePrefs(); applyPrefs(); } }, "◐ Motyw"))),
    h("main", { class: "screen" },
      active ? h("section", { class: "card notice" },
        h("h2", null, "Egzamin w toku"),
        h("p", null, `Pula ${active.poolIdx + 1}. Czas płynie dalej, tak jak na prawdziwym egzaminie — nie można go wstrzymać.`),
        h("div", { class: "btn-row" },
          h("button", { class: "btn", onClick: () => (active.startedAt ? runExam(active) : welcome(active)) }, "Wznów egzamin"),
          h("button", { class: "btn secondary", onClick: () => { if (confirm("Porzucić egzamin w toku? Odpowiedzi zostaną utracone.")) { window.Exam.clear(); home(); } } }, "Porzuć"))) : null,
      h("section", { class: "card" },
        h("h1", null, "Egzamin próbny CompTIA Security+ (SY0-701)"),
        h("p", null, "Każde uruchomienie losuje nowy formularz egzaminu z wybranej puli: liczbę PBQ (2–6), a od niej liczbę pytań jednokrotnego i wielokrotnego wyboru. Każdy PBQ zajmuje miejsce 3 pytań, więc egzamin ma od 78 do 86 pozycji (maksimum to 90). Co najmniej połowa PBQ to symulacje jak na egzaminie: analiza logów i wskazanie hosta źródłowego/zainfekowanych/czystych, konfiguracja reguł firewalla, polityka haseł na podstawie danych użytkowników, threat hunting z usuwaniem złośliwych procesów i plików. Wagi domen są jak w SY0-701."),
        h("dl", { class: "kv" },
          h("dt", null, "Przebieg"), h("dd", null, "Welcome → Tutorial → Candidate Agreement → egzamin → ankieta → Score Report"),
          h("dt", null, "Czas"), h("dd", null, "90 minut, nie można go zatrzymać"),
          h("dt", null, "Zaliczenie"), h("dd", null, "750 w skali 100–900"),
          h("dt", null, "Pule"), h("dd", null, `${POOLS} rozłącznych pul, razem ${DATA.questions.length} pytań (ok. ${Math.round(DATA.questions.length / POOLS)} pytań + ${Math.min(...window.PBQS.map((p) => p.length))}–${Math.max(...window.PBQS.map((p) => p.length))} PBQ + 8 pytań wielokrotnego wyboru w każdej)`)),
        h("label", { class: "field" }, "Kandydat: ", nameInput),
        h("div", { class: "btn-row" },
          h("button", { class: "btn", disabled: !!active, onClick: () => welcome(window.Exam.create(drawPool(), prefs.candidate)) }, "🎲 Losuj pulę i rozpocznij"),
          h("label", { class: "muted", style: "align-self:center" }, "lub pula: ",
            h("select", { disabled: !!active, onChange: (e) => { if (e.target.value !== "") welcome(window.Exam.create(Number(e.target.value), prefs.candidate)); } },
              h("option", { value: "" }, "—"),
              [...Array(POOLS).keys()].map((i) => h("option", { value: i }, `Pula ${i + 1}`)))))),
      historyCard(hist, best),
      h("p", { class: "hint" }, "Materiał nie jest powiązany z CompTIA ani Pearson VUE. Postęp zapisuje się lokalnie w przeglądarce.")));
  }

  function historyCard(hist, best) {
    return h("section", { class: "card" },
      h("h2", null, "Twoje wyniki"),
      h("div", null, [...Array(POOLS).keys()].map((i) => h("span", { class: "set-pill" },
        `Pula ${i + 1}: `, best(i) ? h("strong", { class: best(i) >= 750 ? "tag-ok" : "tag-bad" }, best(i)) : h("span", { class: "muted" }, "—")))),
      hist.length ? h("div", { class: "table-scroll", style: "margin-top:12px" }, h("table", { class: "report" },
        h("thead", null, h("tr", null, ["Data", "Pula", "Skład", "Wynik", "", ""].map((c) => h("th", null, c)))),
        h("tbody", null, hist.slice().reverse().map((r) => h("tr", null,
          h("td", null, new Date(r.date).toLocaleString()),
          h("td", null, r.poolIdx + 1),
          h("td", null, r.meta ? `${r.meta.pbq} PBQ / ${r.meta.single + r.meta.mr} MC` : ""),
          h("td", null, r.scaled),
          h("td", { class: r.scaled >= 750 ? "tag-ok" : "tag-bad" }, r.scaled >= 750 ? "PASS" : "FAIL"),
          h("td", null, r.session ? h("button", { class: "btn secondary", onClick: () => results(r.session, null) }, "Raport") : null)))))) : h("p", { class: "muted" }, "Brak podejść."),
      hist.length ? h("div", { class: "btn-row" }, h("button", { class: "btn secondary", onClick: () => { if (confirm("Usunąć całą historię wyników?")) { store.del(HISTORY_KEY); home(); } } }, "Wyczyść historię")) : null);
  }

  // ------------------------------------------------------------------ pre-exam
  function welcome(session) {
    window.Exam.save(session);
    show(frame("Welcome", h("div", { class: "doc" },
      h("h1", null, `Welcome, ${session.candidate || "Candidate"}`),
      h("p", null, "You are about to take the CompTIA Security+ (SY0-701) practice examination."),
      h("table", { class: "report-kv" }, h("tbody", null,
        [["Exam", "CompTIA Security+ (SY0-701)"], ["Number of items", "Maximum of 90"], ["Time allowed", "90 minutes"], ["Passing score", "750 (on a scale of 100–900)"]]
          .map(([k, v]) => h("tr", null, h("th", { scope: "row" }, k), h("td", null, v))))),
      h("p", null, "Click Next to begin the tutorial.")),
    [h("button", { class: "vbtn", onClick: () => { window.Exam.clear(); home(); } }, "Exit"),
      h("button", { class: "vbtn primary", onClick: () => tutorial(session, 0) }, "Next ▶")]));
  }

  const TUTORIAL = [
    ["Navigation", ["Click Next ▶ to move to the next item and ◀ Previous to return to the previous item.", "The time remaining and your position in the exam (for example 5 of 84) are shown in the upper-right corner. The clock cannot be paused.", "Keyboard shortcuts: Alt+N (Next), Alt+P (Previous), Alt+F (Flag for Review)."]],
    ["Item types", ["Multiple choice (single response): select ONE answer with the radio buttons.", "Multiple choice (multiple response): the item states how many answers to select, for example (Choose two.). Select exactly that number using the check boxes.", "Performance-based items: drag and drop, ordering, or completing a configuration. They usually appear at the beginning of the exam and may award partial credit. Use Reset to clear your work on such an item.", "Right-click an answer option to strike it out; right-click again to restore it."]],
    ["Flag for Review and the Review Screen", ["Click Flag for Review in the upper-right corner to mark an item you want to return to. The flag fills in when it is selected.", "After the last item, the Item Review Screen lists every item and shows which are Incomplete or Flagged. You can Review All, Review Incomplete, Review Flagged, or click an item number.", "Click End Review to finish. After you confirm, you cannot return to any item."]],
  ];

  function tutorial(session, page) {
    const [title, lines] = TUTORIAL[page];
    show(frame(`Tutorial — ${page + 1} of ${TUTORIAL.length}`, h("div", { class: "doc" },
      h("h1", null, title), h("ul", null, lines.map((l) => h("li", null, l))),
      page === 1 ? h("div", { class: "demo" },
        h("p", { class: "muted" }, "Example (Choose two.):"),
        ["Option one", "Option two", "Option three"].map((t) => h("label", { class: "option" }, h("input", { type: "checkbox" }), h("span", { class: "text" }, t)))) : null),
    [page > 0 ? h("button", { class: "vbtn", onClick: () => tutorial(session, page - 1) }, "◀ Previous") : null,
      h("button", { class: "vbtn primary", onClick: () => (page + 1 < TUTORIAL.length ? tutorial(session, page + 1) : agreement(session)) }, "Next ▶")]));
  }

  function agreement(session) {
    const no = () => window.Items.modal("Candidate Agreement",
      "You have selected NO. If you do not accept the terms of the Candidate Agreement, the exam will end and you will not be able to take it. Do you want to end the exam?",
      [{ label: "Yes, end", primary: true, onClick: () => { window.Exam.clear(); home(); } }, { label: "Return" }]);
    show(frame("CompTIA Candidate Agreement", h("div", { class: "doc" },
      h("h1", null, "Candidate Agreement (practice summary)"),
      h("p", null, "Before the exam begins you must accept the Candidate Agreement. On the real exam the full CompTIA Candidate Agreement is shown here. Its key points:"),
      h("ul", null,
        h("li", null, "Exam content is confidential. You may not copy, disclose or discuss exam items with anyone."),
        h("li", null, "You will not use unauthorized materials, devices or assistance during the exam."),
        h("li", null, "Violations may result in invalidation of results, revocation of certifications and a ban from future exams.")),
      h("p", null, h("strong", null, "Do you accept the terms of the agreement?")),
      h("p", { class: "muted" }, "Selecting Yes starts the exam and the 90-minute clock.")),
    [h("button", { class: "vbtn", onClick: no }, "No"),
      h("button", { class: "vbtn primary", onClick: () => runExam(session) }, "Yes")]));
  }

  // ------------------------------------------------------------------ exam
  function runExam(session) {
    show();
    window.Exam.start(root, session, (done) => {
      const sc = window.Exam.score(done);
      const entry = { date: Date.now(), poolIdx: done.poolIdx, scaled: sc.scaled, meta: done.meta, session: done };
      const all = [...history(), entry];
      // keep full sessions only for the 10 latest attempts (localStorage budget)
      const trimmed = all.map((r, i) => (i < all.length - 10 ? { ...r, session: null } : r));
      if (!store.set(HISTORY_KEY, trimmed)) store.set(HISTORY_KEY, trimmed.map((r) => ({ ...r, session: null })));
      survey(done);
    });
  }

  function survey(session) {
    const q = (text, opts) => h("fieldset", { class: "survey" }, h("legend", null, text),
      opts.map((o) => h("label", { class: "option" }, h("input", { type: "radio", name: text }), h("span", { class: "text" }, o))));
    show(frame("Exam Survey", h("div", { class: "doc" },
      h("h1", null, "Exam Survey"),
      h("p", { class: "muted" }, "Your exam has ended. Please answer the following optional questions. Responses do not affect your score."),
      q("How many months of IT security experience do you have?", ["None", "Less than 12", "12–24", "More than 24"]),
      q("How did you prepare for this exam?", ["Self-study", "Instructor-led training", "Online course", "On-the-job experience"])),
    [h("button", { class: "vbtn primary", onClick: () => results(session, null) }, "Next ▶")]));
  }

  // ------------------------------------------------------------------ results
  function results(session, filter) {
    const sc = window.Exam.score(session);
    show(h("header", { class: "topbar" }, h("div", { class: "title" }, "CompTIA Security+ (SY0-701) — Score Report"),
      h("div", { class: "topbar-actions" }, githubLink(),
        h("button", { class: "btn ghost", onClick: () => window.print() }, "🖨 Drukuj"))),
    h("main", { class: "screen" },
      window.Results.scoreReport(session, sc),
      window.Results.studyPanel(session, sc),
      h("div", { class: "btn-row", style: "margin-bottom:18px" },
        h("button", { class: "btn", onClick: () => results(session, filter ? null : "incorrect") }, filter ? "Ukryj przegląd" : "Przegląd odpowiedzi z wyjaśnieniami"),
        h("button", { class: "btn secondary", onClick: home }, "Strona główna")),
      filter ? window.Results.answerReview(session, filter, (f) => results(session, f)) : null));
  }

  try {
    if (!DATA || !window.PBQS || !window.MRQS) throw new Error("exam data missing");
    home();
  } catch (err) {
    console.error(err);
    root.replaceChildren(h("main", { class: "screen" }, h("div", { class: "card notice" }, "Nie udało się uruchomić egzaminu: ", err.message)));
  }
})();
