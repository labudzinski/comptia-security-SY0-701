/* Exam driver modelled on the Pearson VUE test delivery screens used for CompTIA exams:
 * header (exam name, candidate, time remaining, item x of y), toolbar (Flag for Review),
 * footer (Previous / Next, Review Screen) and the Item Review Screen
 * (Review All / Review Incomplete / Review Flagged / End Review). */
window.Exam = (() => {
  const { h, store, fmtTime } = window.U;
  const KEY = "secplus701.session.v3";
  const BASE_MINUTES = 90;
  const ESL_EXTRA_MINUTES = 30; // CompTIA ESL accommodation for non-native English speakers
  /** Exam length in minutes for a session (sessions created before the flag existed: 90). */
  const minutesFor = (s) => BASE_MINUTES + (s && s.esl ? ESL_EXTRA_MINUTES : 0);
  const PBQ_WEIGHT = 3;

  // ------------------------------------------------------------------ model
  function create(candidate, esl = false) {
    const { items, meta } = window.Compose.form();
    return {
      v: 3, hid: Date.now(), candidate, esl: !!esl, items, meta, answers: {}, flags: {}, strikes: {},
      cur: 0, view: "item", filter: null, seenReview: false, startedAt: null, endAt: null,
    };
  }

  const load = () => {
    const s = store.get(KEY, null);
    return s && s.v === 3 ? s : null;
  };
  const save = (s) => store.set(KEY, s);
  const clear = () => store.del(KEY);

  function itemData(s, i) {
    const it = s.items[i];
    if (it.k === "q") return window.EXAM_DATA.questions[it.id];
    if (it.k === "m") return window.Bank.mr(it.m);
    return window.Bank.pbq(it.p);
  }

  /** True when every item of a stored session still exists in the bank (reports of old attempts). */
  const isIntact = (s) => s.items.every((_, i) => !!itemData(s, i));

  function isAnswered(s, i) {
    const it = s.items[i];
    const ans = s.answers[i];
    if (it.k === "q") return ans !== undefined && ans !== null;
    if (it.k === "m") return Array.isArray(ans) && ans.length === itemData(s, i).a.length;
    return window.PBQ.isAnswered(itemData(s, i), ans);
  }

  /** Fraction of the item earned (PBQs give partial credit; MC items are all-or-nothing). */
  function credit(s, i) {
    const it = s.items[i];
    const data = itemData(s, i);
    const ans = s.answers[i];
    if (it.k === "q") return ans === data.a ? 1 : 0;
    if (it.k === "m") {
      return Array.isArray(ans) && ans.length === data.a.length && data.a.every((x) => ans.includes(x)) ? 1 : 0;
    }
    return window.PBQ.grade(data, ans);
  }

  function score(s) {
    let earned = 0, total = 0;
    const domains = {};
    const missed = new Set();
    s.items.forEach((it, i) => {
      const data = itemData(s, i);
      const weight = it.k === "p" ? PBQ_WEIGHT : 1;
      const c = credit(s, i);
      earned += c * weight;
      total += weight;
      const d = (domains[data.d] = domains[data.d] || { earned: 0, total: 0, items: 0 });
      d.earned += c * weight; d.total += weight; d.items += 1;
      if (c < 1) missed.add(data.obj);
    });
    const scaled = Math.round(100 + (800 * earned) / total);
    const objectives = [...missed].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
    return { scaled, pass: scaled >= 750, earned, total, pct: earned / total, domains, objectives };
  }

  // ------------------------------------------------------------------ driver
  let timer = null;
  let ctx = null; // { root, s, onFinish, where }

  function start(root, s, onFinish) {
    ctx = { root, s, onFinish, where: null };
    if (!s.startedAt) {
      s.startedAt = Date.now();
      s.endAt = s.startedAt + minutesFor(s) * 60 * 1000;
    }
    save(s);
    clearInterval(timer);
    timer = setInterval(tick, 1000);
    document.onkeydown = onKey;
    render();
    tick();
  }

  function stop() {
    clearInterval(timer);
    timer = null;
    document.onkeydown = null;
  }

  function tick() {
    if (!ctx) return;
    const left = ctx.s.endAt - Date.now();
    const el = document.getElementById("timer");
    if (el) {
      el.textContent = fmtTime(left);
      el.classList.toggle("low", left < 5 * 60 * 1000);
    }
    if (left <= 0) {
      stop();
      window.Items.modal("Time Expired", "The time allowed for this exam has expired. Your responses have been recorded.",
        [{ label: "OK", primary: true, onClick: () => endExam(true) }]);
    }
  }

  function update(mut) {
    mut(ctx.s);
    save(ctx.s);
    render();
  }

  function finish(timeUp) {
    stop();
    const s = { ...ctx.s, finishedAt: Math.min(Date.now(), ctx.s.endAt), timeUp: !!timeUp };
    clear();
    ctx = null;
    document.querySelectorAll(".modal-bg").forEach((m) => m.remove());
    return s;
  }

  function endExam(timeUp) {
    const cb = ctx.onFinish;
    cb(finish(timeUp));
  }

  function visible(s) {
    const all = s.items.map((_, i) => i);
    if (s.filter === "flagged") return all.filter((i) => s.flags[i]);
    if (s.filter === "incomplete") return all.filter((i) => !isAnswered(s, i));
    return all;
  }

  const toReview = () => update((x) => { x.view = "review"; x.seenReview = true; x.filter = null; });

  function go(delta) {
    const s = ctx.s;
    const list = visible(s);
    const target = delta > 0 ? list.find((i) => i > s.cur) : list.filter((i) => i < s.cur).pop();
    if (target === undefined) {
      if (delta > 0) toReview();
      return;
    }
    update((x) => { x.cur = target; });
  }

  function onKey(e) {
    if (!ctx || document.querySelector(".modal-bg") || ctx.s.view !== "item" || !e.altKey) return;
    const map = { KeyN: () => go(1), KeyP: () => go(-1), KeyF: () => update((x) => { x.flags[x.cur] = !x.flags[x.cur]; }) };
    if (map[e.code]) { e.preventDefault(); map[e.code](); }
  }

  // ------------------------------------------------------------------ views
  function header(s) {
    const examName = "CompTIA Security+ (SY0-701)";
    return h("header", { class: "vue-header" },
      h("div", { class: "vue-title" },
        h("div", { class: "exam-name" }, examName),
        h("div", { class: "cand-name" }, s.candidate || "Candidate")),
      h("div", { class: "vue-status" },
        h("div", { class: "stat" }, h("span", { class: "ico", "aria-hidden": "true" }, "⏱"),
          h("span", null, "Time Remaining "), h("strong", { id: "timer", role: "timer" }, fmtTime(s.endAt - Date.now()))),
        s.view === "item"
          ? h("div", { class: "stat" }, h("span", { class: "ico", "aria-hidden": "true" }, "▤"),
            h("strong", null, `${s.cur + 1} of ${s.items.length}`))
          : null));
  }

  function toolbar(s) {
    const it = s.items[s.cur];
    const flagged = !!s.flags[s.cur];
    return h("div", { class: "vue-toolbar" },
      h("div", { class: "tb-left" },
        s.view === "item" && it.k === "p"
          ? h("button", {
            class: "tbtn", onClick: () => window.Items.modal("Reset", "Do you want to reset this item? All of your responses for this item will be cleared.", [
              { label: "Yes", primary: true, onClick: () => update((x) => { delete x.answers[x.cur]; }) }, { label: "No" }]),
          }, "↺ Reset") : null),
      s.view === "item"
        ? h("button", {
          class: `tbtn flag${flagged ? " on" : ""}`, "aria-pressed": String(flagged), title: "Alt+F",
          onClick: () => update((x) => { x.flags[x.cur] = !x.flags[x.cur]; }),
        }, h("span", { class: "flag-ico", "aria-hidden": "true" }, flagged ? "⚑" : "⚐"), " Flag for Review")
        : null);
  }

  function itemBody(s, i) {
    const it = s.items[i];
    const data = itemData(s, i);
    if (it.k === "p") {
      const ans = data.type === "order" ? (s.answers[i] || it.init) : s.answers[i];
      return window.PBQ.render(data, ans, (val) => update((x) => { x.answers[i] = val; }), { tileOrder: it.init });
    }
    return window.Items.render(data, it.perm, s.answers[i], s.strikes[i], {
      onAnswer: (val) => update((x) => { x.answers[i] = val; }),
      onStrike: (orig) => update((x) => {
        const cur = x.strikes[i] || [];
        x.strikes[i] = cur.includes(orig) ? cur.filter((o) => o !== orig) : [...cur, orig];
      }),
    });
  }

  function renderItem(s) {
    const i = s.cur;
    const hasPrev = visible(s).some((j) => j < i);
    return [
      h("main", { class: "vue-content", "aria-label": `Item ${i + 1}` }, itemBody(s, i)),
      h("nav", { class: "vue-footer", "aria-label": "Exam navigation" },
        h("div", { class: "nav-left" },
          s.seenReview ? h("button", { class: "vbtn", onClick: toReview }, "Review Screen") : null),
        h("div", { class: "nav-right" },
          h("button", { class: "vbtn", disabled: !hasPrev, title: "Alt+P", onClick: () => go(-1) }, "◀ Previous"),
          h("button", { class: "vbtn", title: "Alt+N", onClick: () => go(1) }, "Next ▶"))),
    ];
  }

  function renderReview(s) {
    const incomplete = s.items.filter((_, i) => !isAnswered(s, i)).length;
    const flagged = s.items.filter((_, i) => s.flags[i]).length;
    const open = (i, filter) => update((x) => { x.view = "item"; x.cur = i; x.filter = filter; });
    const first = (pred) => s.items.findIndex((_, i) => pred(i));
    const endReview = () => window.Items.modal("End Review", [
      incomplete ? h("p", { class: "warn" }, `You have ${incomplete} incomplete item(s).`) : null,
      "You have chosen to end the review. If you click Yes, you will NOT be able to return to the review screen or to any of the items. Your exam will be scored.",
      "Are you sure you want to end the exam?",
    ].filter(Boolean), [{ label: "Yes", primary: true, onClick: () => endExam(false) }, { label: "No" }]);

    return [
      h("main", { class: "vue-content review" },
        h("h1", null, "Item Review Screen"),
        h("p", null, "The following is a summary of your answers. You may review your items in four different ways. The buttons at the bottom of the screen let you review all of your items, review your incomplete items, review the items you flagged for review, or end the review. You may also click an item number to go directly to that item."),
        h("div", { class: "review-sum" },
          h("span", null, `Total items: ${s.items.length}`),
          h("span", null, `Incomplete: ${incomplete}`),
          h("span", null, "⚑ Flagged: ", flagged)),
        h("div", { class: "review-list" }, s.items.map((_, i) => h("button", {
          class: "rv-row", onClick: () => open(i, null),
        },
          h("span", { class: "rv-flag", "aria-label": s.flags[i] ? "Flagged" : null }, s.flags[i] ? "⚑" : ""),
          h("span", { class: "rv-num" }, `Item ${i + 1}`),
          h("span", { class: "rv-state" }, isAnswered(s, i) ? "" : "Incomplete"))))),
      h("nav", { class: "vue-footer", "aria-label": "Review navigation" },
        h("div", { class: "nav-left" }),
        h("div", { class: "nav-right" },
          h("button", { class: "vbtn", onClick: () => open(0, null) }, "Review All"),
          h("button", { class: "vbtn", disabled: !incomplete, onClick: () => open(first((i) => !isAnswered(s, i)), "incomplete") }, "Review Incomplete"),
          h("button", { class: "vbtn", disabled: !flagged, onClick: () => open(first((i) => s.flags[i]), "flagged") }, "Review Flagged"),
          h("button", { class: "vbtn primary", onClick: endReview }, "End Review"))),
    ];
  }

  function render() {
    const s = ctx.s;
    if (s.view === "item" && s.filter && !visible(s).length) s.filter = null;
    const where = `${s.view}:${s.cur}`;
    const keep = ctx.where === where;
    const scroller = ctx.root.querySelector(".vue-content");
    const y = keep && scroller ? scroller.scrollTop : 0;
    ctx.where = where;
    ctx.root.replaceChildren(h("div", { class: "vue" }, header(s), toolbar(s),
      ...(s.view === "review" ? renderReview(s) : renderItem(s))));
    const next = ctx.root.querySelector(".vue-content");
    if (next) next.scrollTop = y;
  }

  return { minutesFor, ESL_EXTRA_MINUTES, create, load, save, clear, start, stop, score, itemData, isAnswered, isIntact, credit, PBQ_WEIGHT };
})();
