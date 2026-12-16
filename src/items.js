/* Multiple-choice item rendering: single response (radio) and multiple response (checkbox). */
window.Items = (() => {
  const { h } = window.U;
  const LETTERS = "ABCDEFGH";

  /** Shared modal used by the exam driver. buttons: [{label, primary, onClick}] */
  function modal(title, text, buttons) {
    const bg = h("div", { class: "modal-bg", role: "dialog", "aria-modal": "true", "aria-labelledby": "modal-title" });
    const close = () => bg.remove();
    bg.appendChild(h("div", { class: "modal" },
      h("div", { class: "modal-head", id: "modal-title" }, title),
      h("div", { class: "modal-body" }, [].concat(text).map((t) => (t instanceof Node ? t : h("p", null, t)))),
      h("div", { class: "modal-foot" }, buttons.map((b) => h("button", {
        class: `vbtn${b.primary ? " primary" : ""}`, onClick: () => { close(); if (b.onClick) b.onClick(); },
      }, b.label)))));
    document.body.appendChild(bg);
    bg.querySelector(".modal-foot button").focus();
    return close;
  }

  /**
   * @param {object} q question ({q, o, a}) – a is a number (single) or an array (multiple)
   * @param {number[]} perm display order of original option indexes
   * @param {number|number[]|undefined} ans current answer (original indexes)
   * @param {number[]} struck struck-out original indexes
   * @param {{onAnswer: Function, onStrike: Function}} cb
   */
  function render(q, perm, ans, struck, cb) {
    const multi = Array.isArray(q.a);
    const required = multi ? q.a.length : 1;
    const chosen = multi ? (ans || []) : ans;

    const toggle = (orig) => {
      if (!multi) { cb.onAnswer(orig); return; }
      if (chosen.includes(orig)) { cb.onAnswer(chosen.filter((o) => o !== orig)); return; }
      if (chosen.length >= required) {
        modal("Maximum Responses Selected",
          `You have already selected ${required} responses. To select a different response, first deselect one of your current selections.`,
          [{ label: "OK", primary: true }]);
        return;
      }
      cb.onAnswer([...chosen, orig]);
    };

    return h("div", { class: "item" },
      h("div", { class: "stem" }, q.q),
      h("div", { class: "options", role: multi ? "group" : "radiogroup", "aria-label": "Answer options" },
        perm.map((orig, pos) => {
          const selected = multi ? chosen.includes(orig) : chosen === orig;
          const isStruck = (struck || []).includes(orig);
          return h("label", {
            class: `option${selected ? " selected" : ""}${isStruck ? " struck" : ""}`,
            onContextmenu: (e) => { e.preventDefault(); cb.onStrike(orig); },
          },
            h("input", {
              type: multi ? "checkbox" : "radio", name: "answer", checked: selected,
              onClick: (e) => { e.preventDefault(); toggle(orig); },
            }),
            h("span", { class: "letter" }, `${LETTERS[pos]}.`),
            h("span", { class: "text" }, q.o[orig]));
        })));
  }

  return { render, modal, LETTERS };
})();
