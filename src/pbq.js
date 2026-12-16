/* Performance-based question rendering and grading.
 * Answers are plain data stored in the session:
 *   match: array (per target) of tile text or null
 *   order: array of item indexes in the candidate's order
 *   table: object {"row-col": value}
 */
window.PBQ = (() => {
  const { h } = window.U;

  function isAnswered(pbq, ans) {
    if (!ans) return false;
    if (pbq.type === "match") return ans.every((v) => v);
    if (pbq.type === "order") return true;
    if (pbq.type === "table") return editableCells(pbq).every(([r, c]) => ans[`${r}-${c}`]);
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
    const cells = editableCells(pbq);
    return cells.filter(([r, c]) => ans[`${r}-${c}`] === pbq.rows[r][c].ans).length / cells.length;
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
        : renderTable(pbq, ans, onChange, readOnly, showKey);
    return h("div", null,
      h("h2", null, pbq.title),
      pbq.prompt.includes("\n\n")
        ? [h("p", { class: "stem" }, pbq.prompt.split("\n\n")[0]),
          h("pre", { class: "scenario" }, pbq.prompt.split("\n\n").slice(1, -1).join("\n\n")),
          h("p", { class: "stem" }, pbq.prompt.split("\n\n").slice(-1)[0])]
        : h("p", { class: "stem" }, pbq.prompt),
      body);
  }

  /** Correct-answer view used in the results review. */
  function renderKey(pbq) {
    if (pbq.type === "match") {
      return h("table", { class: "report" }, h("tbody", null,
        pbq.targets.map((t) => h("tr", null, h("td", null, t.text), h("td", { class: "tag-ok" }, t.answer)))));
    }
    if (pbq.type === "order") return h("ol", null, pbq.items.map((i) => h("li", null, i)));
    return null; // table key is shown inline
  }

  return { render, renderKey, grade, isAnswered };
})();
