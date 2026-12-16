/* "Only PBQ" practice: one performance-based question at a time, scored right after Submit,
 * with the answer key and explanation; then Next PBQ or End practice.
 * Draws PBQs not yet attempted first, then the ones with the lowest best score.
 * Progress (best score per PBQ id) is kept in localStorage. */
window.Practice = (() => {
  const { h, store, shuffled, fmtTime } = window.U;
  const KEY = "secplus701.pbqpractice.v1";
  const SUGGESTED_MS = 8 * 60 * 1000; // a PBQ should take about 5–10 minutes on the exam

  let ui = null;      // { show, frame, home } from the app shell
  let run = null;     // { results: [{id, title, credit}], current }
  let tick = null;

  const progress = () => store.get(KEY, { best: {} });
  const saveBest = (id, credit) => {
    const p = progress();
    p.best = { ...p.best, [id]: Math.max(credit, p.best[id] ?? 0) };
    store.set(KEY, p);
  };

  /** Unseen PBQs first (random), then the weakest ones; never the one just done. */
  function drawNext(lastId) {
    const { pbqs } = window.Bank;
    const best = progress().best;
    const pool = pbqs.filter((p) => p.id !== lastId);
    const unseen = pool.filter((p) => !(p.id in best));
    if (unseen.length) return shuffled(unseen)[0];
    const minScore = Math.min(...pool.map((p) => best[p.id]));
    return shuffled(pool.filter((p) => best[p.id] === minScore))[0];
  }

  function stopTimer() {
    if (tick) clearInterval(tick);
    tick = null;
  }

  function startTimer(startedAt) {
    stopTimer();
    tick = setInterval(() => {
      const el = document.getElementById("pbq-elapsed");
      if (!el) { stopTimer(); return; }
      const ms = Date.now() - startedAt;
      el.textContent = fmtTime(ms);
      el.classList.toggle("over", ms > SUGGESTED_MS);
    }, 1000);
  }

  function header(extra) {
    const done = run.results.length;
    return h("header", { class: "vue-header" },
      h("div", { class: "vue-title" },
        h("div", { class: "exam-name" }, "CompTIA Security+ (SY0-701) — PBQ practice"),
        h("div", { class: "cand-name" }, `Completed in this session: ${done}`)),
      h("div", { class: "vue-status" }, extra));
  }

  function screen(title, statusExtra, body, buttons) {
    return h("div", { class: "vue" },
      header(statusExtra),
      h("div", { class: "vue-toolbar" }, h("div", { class: "tb-left" }, title)),
      h("main", { class: "vue-content" }, body),
      h("nav", { class: "vue-footer" }, h("div", { class: "nav-left" },
        h("button", { class: "vbtn", onClick: endPractice }, "End practice")),
      h("div", { class: "nav-right" }, buttons)));
  }

  // ------------------------------------------------------------------ task
  function showTask(pbq) {
    const init = shuffled((pbq.items || pbq.tiles || []).map((_, j) => j));
    const cur = { pbq, init, ans: pbq.type === "order" ? init : undefined, startedAt: Date.now() };
    run.current = cur;
    const holder = h("div", null);
    const paint = () => holder.replaceChildren(window.PBQ.render(pbq, cur.ans, (val) => { cur.ans = val; paint(); }, { tileOrder: init }));
    paint();
    const submit = () => {
      if (window.PBQ.isAnswered(pbq, cur.ans)) { showResult(); return; }
      window.Items.modal("Incomplete", "You have not completed every part of this item. Submit it anyway?",
        [{ label: "Submit", primary: true, onClick: showResult }, { label: "Return" }]);
    };
    ui.show(screen(`Item ${run.results.length + 1} — performance-based`,
      h("div", { class: "stat" }, h("span", { class: "ico", "aria-hidden": "true" }, "⏱"),
        h("span", null, "Elapsed "), h("strong", { id: "pbq-elapsed", class: "elapsed" }, "00:00:00")),
      holder,
      [h("button", { class: "vbtn primary", onClick: submit }, "Submit ▶")]));
    startTimer(cur.startedAt);
  }

  // ------------------------------------------------------------------ result
  function showResult() {
    stopTimer();
    const { pbq, ans, init, startedAt } = run.current;
    const credit = window.PBQ.grade(pbq, ans);
    const pct = Math.round(credit * 100);
    run.results = [...run.results, { id: pbq.id, title: pbq.title, credit, ms: Date.now() - startedAt }];
    saveBest(pbq.id, credit);
    const cls = pct === 100 ? "tag-ok" : "tag-bad";
    ui.show(screen("Result",
      h("div", { class: "stat" }, h("strong", { class: cls }, `${pct}%`)),
      h("div", { class: "rq" },
        h("div", { class: "item-head" },
          h("strong", null, "Score: ", h("span", { class: cls }, `${pct}%`),
            h("span", { class: "muted" }, ` · time ${fmtTime(Date.now() - startedAt)}`)),
          h("span", { class: "badge pbq" }, `Objective ${pbq.obj}`)),
        h("h3", { class: "muted" }, "Your answer (✔ = correct value)"),
        window.PBQ.render(pbq, ans, () => {}, { readOnly: true, showKey: true, tileOrder: init }),
        !["table", "pick"].includes(pbq.type) ? [h("h3", { class: "muted" }, "Correct answer"), window.PBQ.renderKey(pbq)] : null,
        h("p", { class: "why" }, pbq.x)),
      [h("button", { class: "vbtn primary", onClick: () => showTask(drawNext(pbq.id)) }, "Next PBQ ▶")]));
  }

  // ------------------------------------------------------------------ summary
  function endPractice() {
    stopTimer();
    const res = run.results;
    const total = window.Bank.pbqs.length;
    const best = progress().best;
    const seen = Object.keys(best).filter((id) => window.Bank.pbq(id)).length;
    const avg = res.length ? Math.round(100 * res.reduce((a, r) => a + r.credit, 0) / res.length) : 0;
    ui.show(h("main", { class: "screen" }, h("section", { class: "card" },
      h("h1", null, "PBQ practice — summary"),
      h("dl", { class: "kv" },
        h("dt", null, "PBQs in this session"), h("dd", null, res.length),
        h("dt", null, "Average score"), h("dd", null, res.length ? `${avg}%` : "—"),
        h("dt", null, "PBQs attempted (all sessions)"), h("dd", null, `${seen} of ${total}`)),
      res.length ? h("div", { class: "table-scroll" }, h("table", { class: "report" },
        h("thead", null, h("tr", null, ["#", "PBQ", "Time", "Score"].map((c) => h("th", null, c)))),
        h("tbody", null, res.map((r, i) => h("tr", null,
          h("td", null, i + 1), h("td", null, r.title), h("td", null, fmtTime(r.ms)),
          h("td", { class: r.credit === 1 ? "tag-ok" : "tag-bad" }, `${Math.round(r.credit * 100)}%`)))))) : null,
      h("div", { class: "btn-row" },
        h("button", { class: "btn", onClick: () => start(ui) }, "New PBQ session"),
        h("button", { class: "btn secondary", onClick: () => ui.home() }, "Home")))));
  }

  /** Summary line for the home page. */
  function stats() {
    const best = progress().best;
    const ids = Object.keys(best).filter((id) => window.Bank.pbq(id));
    const avg = ids.length ? Math.round(100 * ids.reduce((a, id) => a + best[id], 0) / ids.length) : 0;
    return { seen: ids.length, total: window.Bank.pbqs.length, avgBest: avg };
  }

  function start(shell) {
    ui = shell;
    run = { results: [], current: null };
    showTask(drawNext(null));
  }

  return { start, stats, reset: () => store.del(KEY) };
})();
