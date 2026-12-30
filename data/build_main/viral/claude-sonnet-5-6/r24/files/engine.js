// The Drowned Tongue: word generator and sound-change engine.
(function (root) {
  const V = ['a','e','i','o','u'];
  const PROTO = [...V, 'p','t','k','b','d','g','s','h','m','n','l','r','w','y'];
  const isV = p => V.includes(p);

  // Every change looks at the word as it stood before the change applied.
  const each = fn => w => w.map((p, i) => {
    const r = fn(p, w[i - 1], w[i + 1], i, w);
    return r === undefined ? p : r;
  }).filter(Boolean);
  const table = (m, when) => each((p, a, b, i, w) => (p in m && (!when || when(a, b, i, w))) ? m[p] : undefined);
  const between = (a, b) => a && b && isV(a) && isV(b);
  const final = (a, b) => b === undefined;
  const initial = a => a === undefined;
  const front = (a, b) => b === 'i' || b === 'e';

  // tags: two changes sharing a tag never occur on the same line of descent
  const RULES = [
    { id:'pf',   tags:['pf'],     text:'p became f everywhere', f: table({p:'f'}) },
    { id:'th',   tags:['t'],      text:'t became θ (as in “thin”) at the start of a word', f: table({t:'θ'}, initial) },
    { id:'kh',   tags:['kh'],     text:'k became h at the start of a word', f: table({k:'h'}, initial) },
    { id:'voi',  tags:['voi'],    text:'p, t, k became b, d, g between vowels', f: table({p:'b',t:'d',k:'g'}, between) },
    { id:'dev',  tags:['dev'],    text:'b, d, g became p, t, k at the end of a word', f: table({b:'p',d:'t',g:'k'}, final) },
    { id:'pal',  tags:['pal'],    text:'k became ch before i or e', f: table({k:'ch'}, front) },
    { id:'sib',  tags:['sib'],    text:'s became sh before i', f: table({s:'sh'}, (a, b) => b === 'i') },
    { id:'sh',   tags:['s'],      text:'s became h at the start of a word', f: table({s:'h'}, initial) },
    { id:'rho',  tags:['s'],      text:'s became r between vowels', f: table({s:'r'}, between) },
    { id:'hx',   tags:['hx'],     text:'h fell silent', f: table({h:''}) },
    { id:'apo',  tags:['apo'],    text:'a final vowel was dropped after a single consonant',
      f: w => { const n = w.length; return n > 3 && isV(w[n-1]) && !isV(w[n-2]) && isV(w[n-3]) ? w.slice(0,-1) : w; } },
    { id:'lr',   tags:['liq'],    text:'l became r', f: table({l:'r'}) },
    { id:'rl',   tags:['liq'],    text:'r became l', f: table({r:'l'}) },
    { id:'wv',   tags:['w'],      text:'w became v', f: table({w:'v'}) },
    { id:'bw',   tags:['w'],      text:'b became w between vowels', f: table({b:'w'}, between) },
    { id:'dr',   tags:['dr'],     text:'d became r between vowels', f: table({d:'r'}, between) },
    { id:'ei',   tags:['front'],  text:'e rose to i', f: table({e:'i'}) },
    { id:'ou',   tags:['back'],   text:'o rose to u', f: table({o:'u'}) },
    { id:'uo',   tags:['back'],   text:'u lowered to o at the end of a word', f: table({u:'o'}, final) },
    { id:'uml',  tags:['uml'],    text:'a became e when the next vowel was i',
      f: each((p, a, b, i, w) => p === 'a' && w.slice(i+1).find(isV) === 'i' ? 'e' : undefined) },
    { id:'ai',   tags:['glide'],  text:'y became j (as in “jam”) at the start of a word', f: table({y:'j'}, initial) },
    { id:'nas',  tags:['nas'],    text:'a word-final m became n', f: table({m:'n'}, final) },
    { id:'simp', tags:['simp'],   text:'m or n vanished before another consonant',
      f: table({m:'',n:''}, (a, b) => b && !isV(b)) },
  ];

  const MEANINGS = ['island','water','fire','stone','fish','moon','bird','tree','salt','boat','star','hand','wind','mother'];

  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function makeWord(r) {
    const pick = s => s[Math.floor(r() * s.length)];
    const C = 'ppttttkkkkbbddggsssshhmmnnnllrrwy';
    const vow = () => pick('aaaaeeiiioouu');
    const x = r();
    let s;
    if (x < 0.55) s = pick(C) + vow() + pick(C) + vow();
    else if (x < 0.75) s = pick(C) + vow() + pick(['mp','mb','nt','nd','nk','ng','rt','rk','lt','lk','st','sk']) + vow();
    else if (x < 0.88) s = pick(C) + vow() + pick(C) + vow() + pick('ptkbdgsmnlr');
    else s = pick(C) + vow() + pick(C) + vow() + pick(C) + vow();
    return s.split('');
  }

  const apply = (word, rules) => rules.reduce((w, rule) => rule.f(w), word);

  function generate(seed) {
    const r = rng(seed);
    for (let attempt = 0; attempt < 500; attempt++) {
      const seen = new Set(), proto = [];
      while (proto.length < MEANINGS.length) {
        const w = makeWord(r), k = w.join('');
        if (!seen.has(k)) { seen.add(k); proto.push(w); }
      }
      // pick n changes, each of which visibly alters at least `min` words
      const choose = (history, words, n, banned, min) => {
        const chosen = [];
        const used = new Set(history.flatMap(x => x.tags));
        const pool = RULES.map(x => [r(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
        for (const rule of pool) {
          if (chosen.length === n) break;
          if (banned.has(rule.id) || rule.tags.some(t => used.has(t))) continue;
          const next = words.map(rule.f);
          if (next.filter((w, i) => w.join() !== words[i].join()).length < min) continue;
          chosen.push(rule); rule.tags.forEach(t => used.add(t)); words = next;
        }
        return chosen.length === n ? { rules: chosen, words } : null;
      };
      const banned = new Set();
      const take = c => { if (c) c.rules.forEach(x => banned.add(x.id)); return c; };
      const branches = [], langs = [];
      let ok = true;
      for (let b = 0; b < 2 && ok; b++) {
        const br = take(choose([], proto, 1, banned, 2));
        if (!br) { ok = false; break; }
        branches.push(br.rules);
        for (let d = 0; d < 2; d++) {
          const leaf = take(choose(br.rules, br.words, 3, banned, 1));
          if (!leaf) { ok = false; break; }
          langs.push({ branch: b, own: leaf.rules, all: [...br.rules, ...leaf.rules], words: leaf.words });
        }
      }
      if (!ok) continue;
      // Each people calls itself by its form of the word for "island",
      // so look for an ancestral word that wears down four different ways.
      let named = false;
      for (let t = 0; t < 400 && !named; t++) {
        const w = makeWord(r);
        if (seen.has(w.join(''))) continue;
        const forms = langs.map(l => apply(w, l.all));
        if (new Set(forms.map(f => f.join(''))).size < 4) continue;
        proto[0] = w;
        langs.forEach((l, i) => l.words[0] = forms[i]);
        named = true;
      }
      if (!named) continue;
      // no one-sound words, and every recorded change must still show somewhere
      if (langs.some(l => l.words.some(w => w.length < 2))) continue;
      const idle = langs.some(l => {
        let ws = proto;
        return l.all.some(rule => {
          const next = ws.map(x => rule.f(x));
          const same = next.every((x, k) => x.join() === ws[k].join());
          ws = next;
          return same;
        });
      });
      if (idle) continue;
      // no two islands may have (nearly) the same speech
      const close = langs.some((a, i) => langs.some((c, j) => j > i &&
        a.words.filter((w, k) => w.join() !== c.words[k].join()).length < 5));
      if (close) continue;
      return { seed, proto, branches, langs };
    }
    throw new Error('no puzzle for seed ' + seed);
  }

  const parse = s => {
    const w = s.trim().toLowerCase().replace(/^\*/, '').split('');
    return w.length && w.every(p => PROTO.includes(p)) ? w : null;
  };

  // How does a guessed ancestor fare against the evidence?
  function judge(puzzle, i, guess) {
    const fits = puzzle.langs.map(l => apply(guess, l.all).join('') === l.words[i].join(''));
    return { fits, all: fits.every(Boolean), exact: guess.join('') === puzzle.proto[i].join('') };
  }

  root.Tongue = { RULES, MEANINGS, PROTO, generate, apply, parse, judge, rng };
})(typeof window !== 'undefined' ? window : globalThis);
