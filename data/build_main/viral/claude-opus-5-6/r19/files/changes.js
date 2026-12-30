/* The mathematics of change ringing. No DOM in here.
   A "change" is written in place notation: the places that stay put.
   Everything else swaps with its neighbour. "x" means nobody stays put. */
(function (root) {
  'use strict';

  // half.lead -> first half, mirrored about its last change, then the lead end
  const mirror = (half, end) => {
    const h = half.split(' ');
    return h.concat(h.slice(0, -1).reverse(), end);
  };

  const METHODS = [
    {
      id: 'plain-bob-doubles', name: 'Plain Bob Doubles', n: 5,
      lead: mirror('5 1 5 1 5', '125'), calls: { B: ['145'], S: ['123'] }, max: 240,
      note: 'Usually the first method a ringer learns. Bells weave from front to back and out again, with one small hitch at each lead end.'
    },
    {
      id: 'grandsire-doubles', name: 'Grandsire Doubles', n: 5,
      lead: '3 1 5 1 5 1 5 1 5 1'.split(' '), calls: { B: ['3', '1'], S: ['3', '123'] }, max: 240,
      note: 'The hitch comes at the start of the lead instead of the end, and two bells hunt plainly rather than one.'
    },
    {
      id: 'stedman-doubles', name: 'Stedman Doubles', n: 5,
      lead: '3 1 5 3 1 3 1 3 5 1 3 1'.split(' '), calls: null, max: 240,
      note: 'Three bells circle at the front while pairs dodge at the back, and every six changes one bell trades groups. No bell has a fixed path.'
    },
    {
      id: 'plain-bob-minor', name: 'Plain Bob Minor', n: 6,
      lead: mirror('x 16 x 16 x 16', '12'), calls: { B: ['14'], S: ['1234'] }, max: 1440,
      note: 'The same idea as Doubles with a sixth bell. All 720 orders are within reach, if you can find the calls.'
    },
    {
      id: 'kent-minor', name: 'Kent Treble Bob Minor', n: 6,
      lead: mirror('34 x 34 16 x 12 x 16 x 12 x 16', '16'), calls: { B: ['14'], S: ['1234'] }, max: 1440,
      note: 'The treble dodges in every pair of places on its way through, so its path is a staircase that keeps stepping back.'
    },
    {
      id: 'cambridge-minor', name: 'Cambridge Surprise Minor', n: 6,
      lead: mirror('x 36 x 14 x 12 x 36 x 14 x 56', '12'), calls: { B: ['14'], S: ['1234'] }, max: 1440,
      note: 'Tangled and much loved. Follow any one bell and you can see how much a ringer has to memorise.'
    },
    {
      id: 'plain-bob-major', name: 'Plain Bob Major', n: 8,
      lead: mirror('x 18 x 18 x 18 x 18', '12'), calls: { B: ['14'], S: ['1234'] }, max: 1344,
      note: 'Eight bells have 40,320 orders. In 1963 eight ringers at Loughborough rang them all, in just under eighteen hours.'
    }
  ];

  const factorial = n => (n < 2 ? 1 : n * factorial(n - 1));
  const rounds = n => Array.from({ length: n }, (_, i) => i + 1);

  function apply(row, notation) {
    const out = row.slice();
    let i = 0;
    while (i < row.length) {
      if (notation.includes(String(i + 1)) || i === row.length - 1) { i++; continue; }
      out[i] = row[i + 1];
      out[i + 1] = row[i];
      i += 2;
    }
    return out;
  }

  function leadChanges(method, call) {
    const c = method.calls && method.calls[call];
    return c ? method.lead.slice(0, method.lead.length - c.length).concat(c) : method.lead;
  }

  // Ring from rounds until rounds returns, or the limit is hit.
  function ring(method, calls) {
    const rows = [rounds(method.n)];
    const home = rows[0].join('');
    const seen = new Map();
    const repeats = [];
    let round = false;
    let lastCall = -1;
    calls.forEach((c, i) => { if (c && c !== 'P') lastCall = i; });
    const heads = new Set();
    for (let lead = 0; !round && rows.length <= method.max; lead++) {
      // Past the last call, a repeated lead head means the bells are circling
      // in a course that never passes through rounds.
      if (lead > lastCall) {
        const head = rows[rows.length - 1].join('');
        if (heads.has(head)) break;
        heads.add(head);
      }
      for (const change of leadChanges(method, calls[lead] || 'P')) {
        const row = apply(rows[rows.length - 1], change);
        const key = row.join('');
        rows.push(row);
        const at = rows.length - 1;
        if (seen.has(key)) repeats.push({ at, first: seen.get(key), key });
        else seen.set(key, at);
        if (key === home) { round = true; break; }
      }
    }
    return { rows, changes: rows.length - 1, round, repeats, extent: factorial(method.n) };
  }

  // Depth-first search for calls that ring every possible row exactly once.
  function findExtent(method) {
    const total = factorial(method.n);
    if (!method.calls || total > 720) return null;
    const L = method.lead.length;
    const home = rounds(method.n).join('');
    const memo = new Map();
    const leadFrom = (head, call) => {
      const id = head + call;
      if (!memo.has(id)) {
        let row = head.split('').map(Number);
        const keys = leadChanges(method, call).map(c => (row = apply(row, c)).join(''));
        memo.set(id, keys);
      }
      return memo.get(id);
    };
    const search = (options, target) => {
      const seen = new Set();
      const path = [];
      let budget = 400000;
      const step = head => {
        if (path.length * L === target) return head === home;
        for (const call of options) {
          if (--budget < 0) return false;
          const keys = leadFrom(head, call);
          const last = (path.length + 1) * L === target;
          let fits = keys.length === new Set(keys).size;
          for (let i = 0; fits && i < L; i++) {
            if (seen.has(keys[i]) || (keys[i] === home && !(last && i === L - 1))) fits = false;
          }
          if (!fits) continue;
          keys.forEach(k => seen.add(k));
          path.push(call);
          if (step(keys[L - 1])) return true;
          path.pop();
          keys.forEach(k => seen.delete(k));
        }
        return false;
      };
      return step(home) ? path : null;
    };
    const good = calls => {
      if (!calls) return false;
      const t = ring(method, calls);
      return t.round && !t.repeats.length && t.changes === total;
    };
    // Bobs alone if possible.
    let found = search(['P', 'B'], total);
    if (good(found)) return found;
    // Otherwise ring half, single, and ring the mirror half.
    const half = search(['P', 'B'], total / 2);
    if (half) {
      const h = half.slice(0, -1).concat('S');
      if (good(h.concat(h))) return h.concat(h);
    }
    found = search(['P', 'B', 'S'], total);
    return good(found) ? found : null;
  }

  root.Changes = { METHODS, ring, apply, findExtent, factorial, rounds };
})(typeof window !== 'undefined' ? window : globalThis);
