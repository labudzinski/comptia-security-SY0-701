/* Score report (modelled on the CompTIA on-screen report) and study-mode answer review. */
window.Results = (() => {
  const { h } = window.U;
  const L = "ABCDEFGH";

  function scoreReport(s, sc) {
    const D = window.EXAM_DATA;
    const date = new Date(s.finishedAt || Date.now());
    return h("section", { class: "report-card" },
      h("div", { class: "report-head" }, "Score Report"),
      h("table", { class: "report-kv" }, h("tbody", null,
        [["Candidate", s.candidate || "Candidate"], ["Exam", "CompTIA Security+ (SY0-701)"], ["Practice form", `Pool ${s.poolIdx + 1}`],
          ["Exam date", date.toLocaleDateString()], ["Passing score", "750"], ["Your score", String(sc.scaled)]]
          .map(([k, v]) => h("tr", null, h("th", { scope: "row" }, k), h("td", null, v))),
        h("tr", null, h("th", { scope: "row" }, "Grade"), h("td", { class: sc.pass ? "pass" : "fail" }, sc.pass ? "PASS" : "FAIL")))),
      h("p", { class: "report-note" }, "The score scale ranges from 100 to 900. ", s.timeUp ? "The exam ended because time expired." : ""),
      h("h3", null, "Exam objectives in which you missed questions"),
      sc.objectives.length
        ? h("ul", { class: "obj-list" }, sc.objectives.map((o) => h("li", null, h("strong", null, o), " ", D.objectives[o] || "")))
        : h("p", null, "None — you answered every item correctly."),
      h("p", { class: "report-note" }, "Each objective listed had at least one item answered incorrectly or left incomplete."));
  }

  function studyPanel(s, sc) {
    const D = window.EXAM_DATA;
    return h("section", { class: "card" },
      h("h2", null, "Analiza (poza prawdziwym egzaminem)"),
      h("p", { class: "muted" },
        `Skład tego egzaminu: ${s.meta.pbq} PBQ, ${s.meta.single} pytań jednokrotnego wyboru, ${s.meta.mr} wielokrotnego wyboru — razem ${s.items.length}. `,
        `Wynik surowy: ${sc.earned.toFixed(1)} / ${sc.total} pkt (${Math.round(sc.pct * 100)}%).`),
      h("div", { class: "table-scroll" }, h("table", { class: "report" },
        h("thead", null, h("tr", null, ["Domena", "Pytania", "Wynik", ""].map((c) => h("th", null, c)))),
        h("tbody", null, Object.keys(D.domains).map((d) => {
          const r = sc.domains[d] || { earned: 0, total: 0, items: 0 };
          const pct = r.total ? Math.round((100 * r.earned) / r.total) : 0;
          return h("tr", null, h("td", null, D.domains[d]), h("td", null, r.items), h("td", null, `${pct}%`),
            h("td", null, h("div", { class: "bar" }, h("span", { style: `width:${pct}%` }))));
        })))),
      h("p", { class: "hint" }, "Skala 100–900 jest przybliżeniem liniowym (CompTIA nie publikuje przelicznika). PBQ = 3 pkt z punktacją częściową, pytania wielokrotnego wyboru są zaliczane tylko w całości."));
  }

  function reviewChoice(s, i, q) {
    const it = s.items[i];
    const multi = Array.isArray(q.a);
    const correctSet = multi ? q.a : [q.a];
    const ans = s.answers[i];
    const chosen = ans === undefined || ans === null ? [] : multi ? ans : [ans];
    const ok = window.Exam.credit(s, i) === 1;
    return h("div", { class: "rq" },
      h("div", { class: "item-head" },
        h("strong", null, `Item ${i + 1}${multi ? " (multiple response)" : ""} `,
          chosen.length ? h("span", { class: ok ? "tag-ok" : "tag-bad" }, ok ? "✔ correct" : "✘ incorrect") : h("span", { class: "tag-bad" }, "— not answered")),
        h("span", { class: "badge" }, `Objective ${q.obj}`, q.src !== "MR" ? ` · book ${q.src}` : "")),
      h("p", { class: "stem" }, q.q),
      it.perm.map((orig, pos) => h("div", { class: `opt-r ${correctSet.includes(orig) ? "correct" : chosen.includes(orig) ? "wrong" : ""}` },
        h("strong", null, L[pos], ". "), q.o[orig],
        chosen.includes(orig) ? h("em", { class: "muted" }, "  (your answer)") : null,
        q.e[orig] ? h("div", { class: "why" }, q.e[orig]) : null)));
  }

  function reviewPbq(s, i, p) {
    const it = s.items[i];
    const ans = s.answers[i] || (p.type === "order" ? it.init : undefined);
    const pct = Math.round(window.Exam.credit(s, i) * 100);
    return h("div", { class: "rq" },
      h("div", { class: "item-head" },
        h("strong", null, `Item ${i + 1} (PBQ) `, h("span", { class: pct === 100 ? "tag-ok" : "tag-bad" }, `${pct}% credit`)),
        h("span", { class: "badge pbq" }, `Objective ${p.obj}`)),
      h("h3", { class: "muted" }, "Your answer"),
      window.PBQ.render(p, ans, () => {}, { readOnly: true, showKey: true, tileOrder: it.init }),
      p.type !== "table" ? [h("h3", { class: "muted" }, "Correct answer"), window.PBQ.renderKey(p)] : null,
      h("p", { class: "why" }, p.x));
  }

  function answerReview(s, filter, onFilter) {
    const keep = (i) => {
      if (filter === "incorrect") return window.Exam.credit(s, i) < 1;
      if (filter === "flagged") return !!s.flags[i];
      if (filter === "unanswered") return !window.Exam.isAnswered(s, i);
      return true;
    };
    const list = s.items.map((_, i) => i).filter(keep);
    const btn = (key, label) => h("button", { class: `btn secondary${filter === key ? " active" : ""}`, onClick: () => onFilter(key) }, label);
    return h("section", { class: "card" },
      h("h2", null, "Przegląd odpowiedzi z wyjaśnieniami"),
      h("div", { class: "filters" }, btn("incorrect", "Błędne"), btn("flagged", "Oflagowane"), btn("unanswered", "Bez odpowiedzi"), btn("all", "Wszystkie")),
      h("p", { class: "muted" }, `${list.length} pozycji`),
      list.map((i) => {
        const data = window.Exam.itemData(s, i);
        return s.items[i].k === "p" ? reviewPbq(s, i, data) : reviewChoice(s, i, data);
      }));
  }

  return { scoreReport, studyPanel, answerReview };
})();
