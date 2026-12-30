/* Sound-change engine for "Mother Tongue". Words are arrays of one-character segments. */
(function (G) {
  const V = 'aeiouöü';
  const isV = s => !!s && V.includes(s);
  const FRONT = 'ieöü';

  // Every change looks at the word as it was before the change, so all positions shift at once.
  const map = f => w => w.map((s, i) => { const r = f(s, i, w); return r === undefined ? s : r; }).filter(x => x !== '');
  const swap = (from, to, cond) => map((s, i, w) => {
    const k = from.indexOf(s);
    if (k >= 0 && (!cond || cond(w, i))) return to[k] || '';
  });
  const between = (w, i) => isV(w[i - 1]) && isV(w[i + 1]);
  const initial = (w, i) => i === 0;
  const final = (w, i) => i === w.length - 1;
  const before = set => (w, i) => !!w[i + 1] && set.includes(w[i + 1]);
  const vowels = w => w.filter(isV).length;

  // "groups" stop one language from getting two changes that fight over the same sounds.
  const R = (id, groups, text, apply) => ({ id, groups: groups.split(' '), text, apply });
  const RULES = [
    R('voice', 'stopV', 'p, t, k became b, d, g between vowels', swap('ptk', 'bdg', between)),
    R('lenite', 'voiced', 'b, d, g softened to v, ð, ğ between vowels', swap('bdg', 'vðğ', between)),
    R('spirant', 'stop', 'p, t, k became f, þ, x everywhere', swap('ptk', 'fþx')),
    R('devoice', 'voiced', 'b, d, g became p, t, k everywhere', swap('bdg', 'ptk')),
    R('findev', 'finC', 'b, d, g, v, z lost their voicing at the end of a word', swap('bdgvz', 'ptkfs', final)),
    R('pal', 'velar', 'k, g became č, j before i and e', swap('kg', 'čj', before(FRONT))),
    R('assib', 'dental', 't, d became ts, z before i and u', map((s, i, w) => {
      if (before('iuü')(w, i)) return s === 't' ? 'c' : s === 'd' ? 'z' : undefined;
    })),
    R('deb', 'sib', 's became h at the start of a word', swap('s', 'h', initial)),
    R('hdrop', 'h', 'h disappeared', swap('h', [''])),
    R('rhot', 'sib', 's became r between vowels', swap('s', 'r', between)),
    R('lr', 'liquid', 'l became r', swap('l', 'r')),
    R('rl', 'liquid', 'r became l', swap('r', 'l')),
    R('wv', 'glideW', 'w became v', swap('w', 'v')),
    R('wg', 'glideW', 'w became gw at the start of a word', map((s, i) => (s === 'w' && i === 0) ? 'G' : undefined)),
    R('yj', 'glideY', 'y became j', swap('y', 'j')),
    R('pf', 'stop', 'p became f', swap('p', 'f')),
    R('kh', 'velar', 'k became h at the start of a word', swap('k', 'h', initial)),
    R('sh', 'sib', 's became š before front vowels', swap('s', 'š', before(FRONT))),
    R('nasloss', 'finC', 'm, n disappeared at the end of a word', swap('mn', ['', ''], (w, i) => final(w, i) && vowels(w) > 1)),
    R('finstop', 'finC', 'stops and s disappeared at the end of a word', swap('ptkbdgs', [], final)),
    R('apoc', 'finV', 'a vowel at the end of a longer word was dropped', map((s, i, w) =>
      (isV(s) && i === w.length - 1 && vowels(w) > 1 && isV(w[i - 2])) ? '' : undefined)),
    R('raisefin', 'finV', 'e, o at the end of a word rose to i, u', swap('eo', 'iu', final)),
    R('schwa', 'finV', 'a, o at the end of a word became e', swap('ao', 'ee', (w, i) => final(w, i) && vowels(w) > 1)),
    R('umlaut', 'front', 'a, o, u were fronted to e, ö, ü when the next syllable had an i', map((s, i, w) => {
      const k = 'aou'.indexOf(s);
      if (k < 0) return;
      let j = i + 1;
      while (j < w.length && !isV(w[j])) j++;
      if (j > i + 1 && w[j] === 'i') return 'eöü'[k];
    })),
    R('ao', 'lowV', 'a became o', swap('a', 'o')),
    R('uo', 'highV', 'u became o', swap('u', 'o')),
    R('ei', 'midV', 'e became i', swap('e', 'i')),
    R('break', 'midV', 'e, o in the first syllable broke into ie, uo', map((s, i, w) => {
      if (w.findIndex(isV) !== i) return;
      return s === 'e' ? 'E' : s === 'o' ? 'O' : undefined;
    })),
    R('nasass', 'nas', 'n became m before p and b', swap('n', 'm', before('pbf'))),
    R('clus', 'clus', 'a nasal or s before a stop was lost', swap('mns', ['', '', ''], before('ptkbdg'))),
  ];
  const BY_ID = Object.fromEntries(RULES.map(r => [r.id, r]));
  // Changes that produce two sounds return a placeholder, expanded here.
  const EXPAND = { G: ['g', 'w'], E: ['i', 'e'], O: ['u', 'o'] };
  const step = (w, rule) => rule.apply(w).flatMap(s => EXPAND[s] || [s]);
  const derive = (word, laws) => laws.reduce((w, r) => step(w, r), word.split(''));
  const spell = w => w.join('').replace(/c/g, 'ts');
  const evolve = (word, laws) => spell(derive(word, laws));

  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const pick = (r, a) => a[Math.floor(r() * a.length)];
  const shuffle = (r, a) => {
    a = a.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  };

  const C = 'ppttkkkbdgssshmmnnllrrwy', VOW = 'aaaeeiiioouu', END = 'nmstkrld';
  function protoWord(r) {
    let w = r() < 0.12 ? '' : pick(r, C);
    w += pick(r, VOW);
    if (r() < 0.2) w += pick(r, ['mp', 'nt', 'nk', 'st', 'sk', 'np', 'mb', 'nd']);
    else w += pick(r, C);
    w += pick(r, VOW);
    const x = r();
    if (x < 0.22) w += pick(r, END);
    else if (x < 0.36) w += pick(r, C) + pick(r, VOW);
    return w;
  }

  const GLOSSES = ['water', 'stone', 'fire', 'mother', 'salt', 'river', 'night', 'bird', 'hand', 'tree', 'house', 'wolf', 'moon', 'seed', 'boat', 'honey', 'snow', 'eye', 'road', 'fish', 'goat', 'star', 'bread', 'wind'];

  // All proto-words one edit away from w, used to check how much the evidence pins w down.
  const PROTO = 'ptkbdgshmnlrwyaeiou';
  function neighbours(w) {
    const out = new Set();
    for (let i = 0; i <= w.length; i++) {
      for (const p of PROTO) {
        out.add(w.slice(0, i) + p + w.slice(i));
        if (i < w.length) out.add(w.slice(0, i) + p + w.slice(i + 1));
      }
      if (i < w.length) out.add(w.slice(0, i) + w.slice(i + 1));
    }
    out.delete(w);
    return [...out];
  }
  // Only plausible proto shapes count as rivals.
  const shape = w => /^[ptkbdgshmnlrwy]?[aeiou](([mns][ptkbd]|[ptkbdgshmnlrwy])[aeiou])+[nmstkrld]?$/.test(w);
  const signature = (w, langs) => langs.map(l => evolve(w, l.laws)).join('|');
  const isAmbiguous = (w, langs) => {
    const s = signature(w, langs);
    return neighbours(w).some(n => shape(n) && signature(n, langs) === s);
  };

  function attempt(r) {
    const words = [];
    const pool = Array.from({ length: 60 }, () => protoWord(r));
    const langs = [];
    const uses = {};
    for (let n = 0; n < 3; n++) {
      const taken = new Set(), laws = [];
      for (const rule of shuffle(r, RULES)) {
        if (laws.length === 5) break;
        if ((uses[rule.id] || 0) >= 1 && r() < 0.8) continue;
        if (rule.groups.some(g => taken.has(g))) continue;
        // The change has to be visible in this language's vocabulary to be learnable.
        const hits = pool.filter(p => { const w = derive(p, laws); return step(w, rule).join('') !== w.join(''); }).length;
        if (hits < 3) continue;
        rule.groups.forEach(g => taken.add(g));
        uses[rule.id] = (uses[rule.id] || 0) + 1;
        laws.push(rule);
      }
      langs.push({ laws });
    }
    // Choose eight words that show off the laws, with as few dead ends as possible.
    const fired = new Set();
    const info = pool.filter((w, i) => pool.indexOf(w) === i).map(w => {
      const f = [], forms = langs.map((l, li) => {
        let x = w.split('');
        for (const rule of l.laws) { const y = step(x, rule); if (y.join('') !== x.join('')) f.push(li + rule.id); x = y; }
        return spell(x);
      });
      return { w, f, forms };
    }).filter(o => o.forms.every(s => s.length >= 2) && o.forms.filter(s => s !== o.w).length >= 2 && new Set(o.forms).size >= 2);
    let budget = 1; // at most this many words whose original can't be uniquely recovered
    while (words.length < 8 && info.length) {
      let best = -1, score = -1;
      info.forEach((o, i) => {
        const s = o.f.filter(x => !fired.has(x)).length * 2 + o.f.length * 0.3 + new Set(o.forms).size + r();
        if (s > score) { score = s; best = i; }
      });
      const o = info.splice(best, 1)[0];
      o.amb = isAmbiguous(o.w, langs);
      if (o.amb && budget-- <= 0) continue;
      o.f.forEach(x => fired.add(x));
      words.push(o);
    }
    const total = langs.reduce((n, l) => n + l.laws.length, 0);
    return { words, langs, quality: words.length * 100 + fired.size - total };
  }

  function generate(seed) {
    const r = rng(seed * 2654435761);
    let best;
    for (let i = 0; i < 6; i++) {
      const p = attempt(r);
      if (!best || p.quality > best.quality) best = p;
      if (p.words.length === 8 && p.quality >= 799) break;
    }
    const gl = shuffle(r, GLOSSES);
    best.words = shuffle(r, best.words).sort((a, b) => a.w.length - b.w.length)
      .map((o, i) => ({ proto: o.w, gloss: gl[i], forms: o.forms, ambiguous: o.amb }));
    // Each language is named after its own descendant of the same ancestral word.
    const used = new Set();
    for (const l of best.langs) {
      let name;
      do { name = evolve(pick(r, 'tkpsmnlwdg') + pick(r, VOW) + pick(r, ['nt', 'l', 'r', 's', 'k', 'm']) + pick(r, VOW), l.laws); }
      while (used.has(name) || name.length < 3);
      used.add(name);
      l.name = name[0].toUpperCase() + name.slice(1);
    }
    return best;
  }

  G.MT = { RULES, BY_ID, step, derive, evolve, spell, generate, isAmbiguous };
})(window);
