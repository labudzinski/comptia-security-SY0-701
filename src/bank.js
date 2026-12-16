/* Single item bank. The per-set arrays from pbqs.js, pbqs2.js, pbqsim.js and mrqs.js are
 * flattened: every exam draws from all PBQs, all multiple-response items and all questions.
 * Each PBQ / MR item gets a content-based id, so saved sessions keep pointing at the same
 * item after the bank grows or is reordered. */
window.Bank = (() => {
  /** FNV-1a 32-bit hash → base36 id */
  function hashId(text) {
    let h = 0x811c9dc5;
    for (let i = 0; i < text.length; i++) {
      h ^= text.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    return h.toString(36);
  }

  const withIds = (list, keyOf) => {
    const seen = new Set();
    return list.map((x) => {
      let id = hashId(keyOf(x));
      while (seen.has(id)) id += "x"; // identical content: keep ids unique
      seen.add(id);
      return { ...x, id };
    });
  };

  const pbqs = withIds(window.PBQS.flat(), (p) => `${p.type}|${p.title}|${p.prompt}`);
  const mrqs = withIds(window.MRQS.flat(), (m) => m.q);
  const pbqById = new Map(pbqs.map((p) => [p.id, p]));
  const mrById = new Map(mrqs.map((m) => [m.id, m]));

  return {
    pbqs, mrqs,
    pbq: (id) => pbqById.get(id),
    mr: (id) => mrById.get(id),
    /** Kind of a PBQ: simulations carry `kind`; classic PBQs use their title. */
    kindOf: (p) => p.kind || p.title,
  };
})();
