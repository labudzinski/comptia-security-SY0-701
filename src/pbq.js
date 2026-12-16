/* Performance-based question rendering and grading.
 * Answers are plain data stored in the session:
 *   match: array (per target) of tile text or null
 *   order: array of item indexes in the candidate's order
 *   table: object {"row-col": value}
 *   pick:  object {sel: ["group-item", ...], st: {group: status}}
 * Any type may carry `tabs: [{name, text}]` – evidence (logs, reports, exports) shown in a
 * tabbed viewer above the task, like the simulation panes of the real exam.
 */
window.PBQ = (() => {
  const { h } = window.U;

  function isAnswered(pbq, ans) {
    if (!ans) return false;
    if (pbq.type === "match") return ans.every((v) => v);
    if (pbq.type === "order") return true;
    if (pbq.type === "table") return editableCells(pbq).every(([r, c]) => ans[`${r}-${c}`]);
    if (pbq.type === "pick") {
      const statusDone = pbq.groups.every((g, gi) => !g.status || (ans.st && ans.st[gi]));
      return statusDone && (ans.sel || []).length > 0;
    }
    return false;
  }

  function editableCells(pbq) {
    const cells = [];
    pbq.rows.forEach((row, r) => row.forEach((cell, c) => { if (cell && cell.opts) cells.push([r, c]); }));
    return cells;
  }

  /** @returns {number} fraction 0..1 of the PBQ answered correctly (partial credit). */
  function grade(pbq, ans) {
    if (!ans) return 0;
    if (pbq.type === "match") {
      return pbq.targets.filter((t, i) => ans[i] === t.answer).length / pbq.targets.length;
    }
    if (pbq.type === "order") {
      return ans.filter((itemIdx, pos) => itemIdx === pos).length / pbq.items.length;
    }
    if (pbq.type === "pick") return gradePick(pbq, ans);
    const cells = editableCells(pbq);
    return cells.filter(([r, c]) => ans[`${r}-${c}`] === pbq.rows[r][c].ans).length / cells.length;
  }

  /** Pick credit: (malicious items ticked − legitimate items ticked) / malicious items, floored
   * at 0, so removing legitimate processes/files costs credit and ticking everything earns
   * nothing. Host verdicts, when present, count for one third. */
  function gradePick(pbq, ans) {
    const bad = new Set();
    pbq.groups.forEach((g, gi) => g.items.forEach((it, ii) => { if (it.bad) bad.add(`${gi}-${ii}`); }));
    const sel = ans.sel || [];
    const hits = sel.filter((k) => bad.has(k)).length;
    const pickScore = bad.size ? Math.max(0, (hits - (sel.length - hits)) / bad.size) : 1;
    const withStatus = pbq.groups.map((g, gi) => [g, gi]).filter(([g]) => g.status);
    if (!withStatus.length) return pickScore;
    const st = ans.st || {};
    const statusScore = withStatus.filter(([g, gi]) => st[gi] === g.status.ans).length / withStatus.length;
    return (2 * pickScore + statusScore) / 3;
  }

  // ---------------------------------------------------------------- evidence tabs
  const activeTab = new WeakMap(); // survives re-renders after every answer change

  function evidence(pbq) {
    if (!pbq.tabs || !pbq.tabs.length) return null;
    const cur = Math.min(activeTab.get(pbq) || 0, pbq.tabs.length - 1);
    const panel = h("pre", { class: "ev-body", tabindex: "0", role: "tabpanel" }, pbq.tabs[cur].text);
    const buttons = pbq.tabs.map((t, i) => h("button", {
      type: "button", role: "tab", class: `ev-tab${i === cur ? " on" : ""}`, "aria-selected": String(i === cur),
      onClick: () => {
        activeTab.set(pbq, i);
        buttons.forEach((b, j) => { b.classList.toggle("on", j === i); b.setAttribute("aria-selected", String(j === i)); });
        panel.textContent = pbq.tabs[i].text;
      },
    }, t.name));
    return h("div", { class: "evidence" }, h("div", { class: "ev-tabs", role: "tablist" }, buttons), panel);
  }

  // ---------------------------------------------------------------- pick
  function renderPick(pbq, ans, onChange, readOnly, showKey) {
    const cur = { sel: (ans && ans.sel) || [], st: (ans && ans.st) || {} };
    const toggle = (key) => onChange({ ...cur, sel: cur.sel.includes(key) ? cur.sel.filter((k) => k !== key) : [...cur.sel, key] });
    const grid = h("div", { class: "pick" }, pbq.groups.map((g, gi) => h("fieldset", { class: "pick-group" },
      h("legend", null, g.name),
      g.note ? h("div", { class: "muted pick-note" }, g.note) : null,
      g.status ? h("label", { class: `pick-status${showKey ? (cur.st[gi] === g.status.ans ? " cell-ok" : " cell-bad") : ""}` },
        g.status.label || "Status: ",
        h("select", {
          disabled: readOnly, "aria-label": `${g.name} status`,
          onChange: (e) => onChange({ ...cur, st: { ...cur.st, [gi]: e.target.value } }),
        }, h("option", { value: "" }, "— select —"),
          g.status.opts.map((o) => h("option", { value: o, selected: o === cur.st[gi] }, o))),
        showKey && cur.st[gi] !== g.status.ans ? h("span", { class: "tag-ok" }, ` ✔ ${g.status.ans}`) : null) : null,
      g.items.map((it, ii) => {
        const key = `${gi}-${ii}`;
        const on = cur.sel.includes(key);
        let cls = "pick-item";
        if (showKey) cls += it.bad === on ? " cell-ok" : " cell-bad";
        return h("label", { class: cls },
          h("input", { type: "checkbox", checked: on, disabled: readOnly, onChange: () => toggle(key) }),
          h("code", null, it.text),
          showKey && it.bad ? h("span", { class: "tag-ok" }, " ✔ remove") : null);
      }))));
    return h("div", null, grid,
      readOnly ? null : h("p", { class: "hint" }, pbq.pickHint || "Select every item that must be removed. Leave legitimate items unselected."));
  }

  // ---------------------------------------------------------------- match
  function renderMatch(pbq, ans, onChange, readOnly, tileOrder) {
    const tiles = tileOrder && tileOrder.length === pbq.tiles.length ? tileOrder.map((j) => pbq.tiles[j]) : pbq.tiles;
    const current = ans ? ans.slice() : pbq.targets.map(() => null);
    let picked = null; // tile text selected by click (keyboard/touch fallback)
    const used = new Set(pbq.reuse ? [] : current.filter(Boolean));

    const commit = (next) => onChange(next);
    const place = (targetIdx, tile) => {
      const next = current.slice();
      if (!pbq.reuse) {
        const prev = next.indexOf(tile);
        if (prev >= 0) next[prev] = null;
      }
      next[targetIdx] = tile;
      commit(next);
    };
    const clear = (targetIdx) => {
      const next = current.slice();
      next[targetIdx] = null;
      commit(next);
    };

    const makeTile = (text, fromTarget) => {
      const tile = h("button", {
        type: "button", class: "tile", draggable: !readOnly ? "true" : "false", disabled: readOnly,
        "aria-label": fromTarget === undefined ? `Tile: ${text}` : `Placed: ${text}. Activate to remove.`,
        onDragstart: (e) => { e.dataTransfer.setData("text/plain", JSON.stringify({ text, fromTarget })); tile.classList.add("dragging"); },
        onDragend: () => tile.classList.remove("dragging"),
        onClick: (e) => {
          e.stopPropagation();
          if (fromTarget !== undefined) { clear(fromTarget); return; }
          picked = picked === text ? null : text;
          pool.querySelectorAll(".tile").forEach((t) => t.classList.toggle("picked", t.dataset.text === picked));
        },
      }, text);
      tile.dataset.text = text;
      return tile;
    };

    const pool = h("div", {
      class: "pool", role: "list", "aria-label": "Available answers",
      onDragover: (e) => e.preventDefault(),
      onDrop: (e) => {
        e.preventDefault();
        const data = JSON.parse(e.dataTransfer.getData("text/plain") || "{}");
        if (data.fromTarget !== undefined) clear(data.fromTarget);
      },
    }, h("h3", null, "Answers"),
      tiles.filter((t) => !used.has(t)).map((t) => makeTile(t)));

    const targets = h("div", { class: "targets" }, h("h3", null, "Targets"),
      pbq.targets.map((t, i) => {
        const slot = h("div", {
          class: "slot", tabindex: readOnly ? null : "0", role: "button",
          "aria-label": `Drop zone for: ${t.text}`,
          onDragover: (e) => { e.preventDefault(); slot.classList.add("over"); },
          onDragleave: () => slot.classList.remove("over"),
          onDrop: (e) => {
            e.preventDefault();
            const data = JSON.parse(e.dataTransfer.getData("text/plain") || "{}");
            if (data.text) {
              if (data.fromTarget !== undefined && data.fromTarget !== i && !pbq.reuse) {
                const next = current.slice();
                next[data.fromTarget] = null;
                next[i] = data.text;
                commit(next);
              } else place(i, data.text);
            }
          },
          onClick: () => { if (picked && !readOnly) place(i, picked); },
          onKeydown: (e) => { if ((e.key === "Enter" || e.key === " ") && picked) { e.preventDefault(); place(i, picked); } },
        }, current[i] ? makeTile(current[i], i) : (readOnly ? "—" : "Drop here"));
        return h("div", { class: "target" }, h("div", null, t.text), slot);
      }));

    return h("div", null,
      h("div", { class: "pbq-wrap" }, pool, targets),
      readOnly ? null : h("p", { class: "hint" },
        "Drag an answer onto a target, or click an answer and then click a target. Click a placed answer to return it.",
        pbq.reuse ? " Answers may be used more than once." : ""));
  }

  // ---------------------------------------------------------------- order
  function renderOrder(pbq, ans, onChange, readOnly) {
    const order = ans.slice();
    const move = (from, to) => {
      if (to < 0 || to >= order.length || from === to) return;
      const next = order.slice();
      const [it] = next.splice(from, 1);
      next.splice(to, 0, it);
      onChange(next);
    };
    return h("div", null,
      h("ol", { class: "order-list" }, order.map((itemIdx, pos) => {
        const li = h("li", {
          class: "order-item", draggable: readOnly ? "false" : "true",
          onDragstart: (e) => e.dataTransfer.setData("text/plain", String(pos)),
          onDragover: (e) => { e.preventDefault(); li.classList.add("over"); },
          onDragleave: () => li.classList.remove("over"),
          onDrop: (e) => { e.preventDefault(); move(Number(e.dataTransfer.getData("text/plain")), pos); },
        }, h("span", { class: "txt" }, pbq.items[itemIdx]),
          readOnly ? null : h("button", { type: "button", "aria-label": "Move up", disabled: pos === 0, onClick: () => move(pos, pos - 1) }, "▲"),
          readOnly ? null : h("button", { type: "button", "aria-label": "Move down", disabled: pos === order.length - 1, onClick: () => move(pos, pos + 1) }, "▼"));
        return li;
      })),
      readOnly ? null : h("p", { class: "hint" }, "Drag the items, or use the ▲ ▼ buttons, to set the order (first at the top)."));
  }

  // ---------------------------------------------------------------- table
  function renderTable(pbq, ans, onChange, readOnly, showKey) {
    const values = { ...(ans || {}) };
    return h("div", { class: "table-scroll" }, h("table", { class: "pbq-table" },
      h("thead", null, h("tr", null, pbq.columns.map((c) => h("th", { scope: "col" }, c)))),
      h("tbody", null, pbq.rows.map((row, r) => h("tr", null, row.map((cell, c) => {
        if (cell && cell.code) return h("td", null, h("code", { class: "log" }, cell.code));
        if (!cell || !cell.opts) return h("td", null, cell);
        const key = `${r}-${c}`;
        const val = values[key] || "";
        let cls = null;
        if (showKey) cls = val === cell.ans ? "cell-ok" : "cell-bad";
        const sel = h("select", {
          disabled: readOnly, "aria-label": `${pbq.columns[c]}, row ${r + 1}`,
          onChange: (e) => onChange({ ...values, [key]: e.target.value }),
        }, h("option", { value: "" }, "— select —"),
          cell.opts.map((o) => h("option", { value: o, selected: o === val }, o)));
        return h("td", { class: cls }, sel,
          showKey && val !== cell.ans ? h("div", { class: "tag-ok" }, "✔ ", cell.ans) : null);
      }))))));
  }

  /** Render a PBQ. `showKey` adds correctness marks (results review only). */
  function render(pbq, ans, onChange, { readOnly = false, showKey = false, tileOrder = null } = {}) {
    const body = pbq.type === "match" ? renderMatch(pbq, ans, onChange, readOnly, tileOrder)
      : pbq.type === "order" ? renderOrder(pbq, ans, onChange, readOnly)
        : pbq.type === "pick" ? renderPick(pbq, ans, onChange, readOnly, showKey)
          : renderTable(pbq, ans, onChange, readOnly, showKey);
    return h("div", null,
      h("h2", null, pbq.title),
      pbq.prompt.includes("\n\n")
        ? [h("p", { class: "stem" }, pbq.prompt.split("\n\n")[0]),
          h("pre", { class: "scenario" }, pbq.prompt.split("\n\n").slice(1, -1).join("\n\n")),
          h("p", { class: "stem" }, pbq.prompt.split("\n\n").slice(-1)[0])]
        : h("p", { class: "stem" }, pbq.prompt),
      evidence(pbq),
      body);
  }

  /** Correct-answer view used in the results review. */
  function renderKey(pbq) {
    if (pbq.type === "match") {
      return h("table", { class: "report" }, h("tbody", null,
        pbq.targets.map((t) => h("tr", null, h("td", null, t.text), h("td", { class: "tag-ok" }, t.answer)))));
    }
    if (pbq.type === "order") return h("ol", null, pbq.items.map((i) => h("li", null, i)));
    return null; // table and pick keys are shown inline
  }

  return { render, renderKey, grade, isAnswered };
})();
