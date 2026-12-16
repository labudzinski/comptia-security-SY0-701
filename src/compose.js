/* Builds a randomized exam form from the whole item bank, the way the real SY0-701 varies per candidate:
 *  - 2–6 PBQs, at least half of them simulations, no two of the same kind
 *  - the PBQ count drives the multiple-choice count: each PBQ takes the time of ~3 items,
 *    so MC = 90 − 3 × PBQs  →  total 78–86 items (never more than 90)
 *  - 3–6 of the MC items are multiple-response ("Choose two/three")
 *  - all items follow the SY0-701 domain weights 12/22/18/28/20 %
 */
window.Compose = (() => {
  const { shuffled, randInt } = window.U;
  const WEIGHTS = { 1: 0.12, 2: 0.22, 3: 0.18, 4: 0.28, 5: 0.2 };
  const MAX_ITEMS = 90;
  const PBQ_MIN = 2, PBQ_MAX = 6, MC_PER_PBQ = 3;
  const MR_MIN = 3, MR_MAX = 6;

  /** Largest-remainder apportionment of `total` items across the domain weights. */
  function apportion(total) {
    const raw = Object.entries(WEIGHTS).map(([d, w]) => ({ d, exact: w * total }));
    const out = Object.fromEntries(raw.map((r) => [r.d, Math.floor(r.exact)]));
    let left = total - Object.values(out).reduce((a, b) => a + b, 0);
    raw.sort((a, b) => (b.exact % 1) - (a.exact % 1)).forEach((r) => { if (left-- > 0) out[r.d] += 1; });
    return out;
  }

  function between(min, max) { return min + randInt(max - min + 1); }

  /** Up to `count` PBQs: at least half simulations, never two of the same kind. */
  function drawPbqs(count) {
    const { pbqs, kindOf } = window.Bank;
    const kinds = new Set();
    const take = (list, max) => {
      const out = [];
      for (const p of list) {
        if (out.length >= max) break;
        if (kinds.has(kindOf(p))) continue;
        kinds.add(kindOf(p));
        out.push(p);
      }
      return out;
    };
    const simWanted = between(Math.ceil(count / 2), count);
    const sims = take(shuffled(pbqs.filter((p) => p.sim)), simWanted);
    const rest = take(shuffled(pbqs.filter((p) => !p.sim)), count - sims.length);
    return shuffled([...sims, ...rest]);
  }

  /** @returns {{items: object[], meta: object}} a new exam form drawn from the whole bank */
  function form() {
    const DATA = window.EXAM_DATA;
    const { mrqs } = window.Bank;

    const pbqCount = between(PBQ_MIN, PBQ_MAX);
    const mcCount = MAX_ITEMS - MC_PER_PBQ * pbqCount;
    const mrCount = between(MR_MIN, MR_MAX);
    const need = apportion(pbqCount + mcCount);

    const pbqs = drawPbqs(pbqCount);
    pbqs.forEach((p) => { need[p.d] -= 1; });

    // multiple-response: prefer domains that still need items
    const mrs = [];
    const mrOrder = shuffled(mrqs);
    for (const pass of [true, false]) {
      for (const m of mrOrder) {
        if (mrs.length >= mrCount || mrs.includes(m)) continue;
        if (!pass || need[m.d] > 0) { mrs.push(m); need[m.d] -= 1; }
      }
    }

    // single-response, per domain; shortages spill over to other domains
    const byDomain = {};
    shuffled(DATA.questions.map((q) => q.id)).forEach((id) => {
      const d = DATA.questions[id].d;
      (byDomain[d] = byDomain[d] || []).push(id);
    });
    const target = mcCount - mrs.length;
    let singles = [];
    Object.keys(WEIGHTS).forEach((d) => {
      singles.push(...(byDomain[d] || []).splice(0, Math.max(0, need[d])));
    });
    if (singles.length > target) singles = shuffled(singles).slice(0, target);
    const spare = shuffled(Object.values(byDomain).flat());
    singles.push(...spare.slice(0, target - singles.length));

    const pbqItems = pbqs.map((p) => ({ k: "p", p: p.id, init: shuffled((p.items || p.tiles || []).map((_, j) => j)) }));
    const mcItems = shuffled([
      ...singles.map((id) => ({ k: "q", id, perm: shuffled([0, 1, 2, 3]) })),
      ...mrs.map((m) => ({ k: "m", m: m.id, perm: shuffled(m.o.map((_, j) => j)) })),
    ]);
    return {
      items: [...pbqItems, ...mcItems],
      meta: { pbq: pbqItems.length, mr: mrs.length, single: singles.length },
    };
  }

  return { form, apportion };
})();
