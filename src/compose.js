/* Builds a randomized exam form from a pool, the way the real SY0-701 varies per candidate:
 *  - 2–6 PBQs, at least half of them simulations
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

  /** @returns {{items: object[], meta: object}} */
  function form(poolIdx) {
    const DATA = window.EXAM_DATA;
    const pbqPool = window.PBQS[poolIdx];
    const mrPool = window.MRQS[poolIdx];
    const qPool = DATA.pools[poolIdx];

    const pbqCount = between(PBQ_MIN, Math.min(PBQ_MAX, pbqPool.length));
    const mcCount = MAX_ITEMS - MC_PER_PBQ * pbqCount;
    const mrCount = between(MR_MIN, Math.min(MR_MAX, mrPool.length));
    const need = apportion(pbqCount + mcCount);

    // Simulations (log investigation, firewall, password policy, threat hunting) dominate the
    // real exam's PBQs, so at least half of the drawn PBQs are simulations.
    const idx = pbqPool.map((_, i) => i);
    const sims = shuffled(idx.filter((i) => pbqPool[i].sim));
    const rest = shuffled(idx.filter((i) => !pbqPool[i].sim));
    const simCount = Math.min(sims.length, between(Math.ceil(pbqCount / 2), pbqCount));
    const pbqs = shuffled([...sims.slice(0, simCount), ...rest].slice(0, pbqCount));
    pbqs.forEach((i) => { need[pbqPool[i].d] -= 1; });

    // multiple-response: prefer domains that still need items
    const mrs = [];
    const mrOrder = shuffled(mrPool.map((_, i) => i));
    for (const pass of [true, false]) {
      for (const i of mrOrder) {
        if (mrs.length >= mrCount || mrs.includes(i)) continue;
        if (!pass || need[mrPool[i].d] > 0) { mrs.push(i); need[mrPool[i].d] -= 1; }
      }
    }

    // Draw single-response questions by domain and fill shortages from other domains.
    const byDomain = {};
    shuffled(qPool).forEach((id) => { const d = DATA.questions[id].d; (byDomain[d] = byDomain[d] || []).push(id); });
    const target = mcCount - mrs.length;
    let singles = [];
    Object.keys(WEIGHTS).forEach((d) => {
      singles.push(...(byDomain[d] || []).splice(0, Math.max(0, need[d])));
    });
    if (singles.length > target) singles = shuffled(singles).slice(0, target);
    const spare = shuffled(Object.values(byDomain).flat());
    singles.push(...spare.slice(0, target - singles.length));

    const pbqItems = pbqs.map((p) => ({ k: "p", p, init: shuffled((pbqPool[p].items || pbqPool[p].tiles || []).map((_, j) => j)) }));
    const mcItems = shuffled([
      ...singles.map((id) => ({ k: "q", id, perm: shuffled([0, 1, 2, 3]) })),
      ...mrs.map((m) => ({ k: "m", m, perm: shuffled(mrPool[m].o.map((_, j) => j)) })),
    ]);
    return {
      items: [...pbqItems, ...mcItems],
      meta: { pbq: pbqItems.length, mr: mrs.length, single: singles.length },
    };
  }

  return { form, apportion };
})();
