// Sound-change engine. Words are strings, one character per sound.
(function (root) {
'use strict';
const VOWELS = 'aeiouöüə';
const isV = c => !!c && VOWELS.includes(c);
const isC = c => !!c && !VOWELS.includes(c);
const nV = w => [...w].filter(isV).length;

// Apply a per-sound mapping, all positions judged against the input simultaneously.
function each(w, fn) {
  const a = [...w];
  return a.map((c, i) => { const r = fn(c, a[i - 1], a[i + 1], i, a); return r === undefined ? c : r; }).join('');
}
const map = (from, to) => c => { const i = from.indexOf(c); return i < 0 ? undefined : to[i]; };

// group: a daughter never takes two laws from the same group.
const LAWS = [
  { id:'initspir', group:'ptk', name:'Initial spirantisation', f:'p t k > f þ x / #_', say:'Voiceless stops become fricatives at the start of a word.',
    run:w => each(w, (c,p) => p ? undefined : map('ptk','fþx')(c)) },
  { id:'intervoice', group:'ptk', name:'Intervocalic voicing', f:'p t k > b d g / V_V', say:'Voiceless stops become voiced between vowels.',
    run:w => each(w, (c,p,n) => isV(p)&&isV(n) ? map('ptk','bdg')(c) : undefined) },
  { id:'lenite', group:'bdg', name:'Lenition', f:'b d g > v ð ɣ / V_V', say:'Voiced stops soften between vowels.',
    run:w => each(w, (c,p,n) => isV(p)&&isV(n) ? map('bdg','vðɣ')(c) : undefined) },
  { id:'devoice', group:'fin', name:'Final devoicing', f:'b d g > p t k / _#', say:'Voiced stops lose their voice at the end of a word.',
    run:w => each(w, (c,p,n) => n ? undefined : map('bdg','ptk')(c)) },
  { id:'palatal', group:'pal', name:'Palatalisation', f:'k g > č ž / _{i e j}', say:'Velars move forward before front vowels and j.',
    run:w => each(w, (c,p,n) => n&&'iej'.includes(n) ? map('kg','čž')(c) : undefined) },
  { id:'assib', group:'assib', name:'Assibilation', f:'t d > c z / _{i j}', say:'Dentals become sibilants before i and j (c sounds like “ts”).',
    run:w => each(w, (c,p,n) => n&&'ij'.includes(n) ? map('td','cz')(c) : undefined) },
  { id:'rhotac', group:'s', name:'Rhotacism', f:'s > r / V_V', say:'s becomes r between vowels, as it did in Latin.',
    run:w => each(w, (c,p,n) => c==='s'&&isV(p)&&isV(n) ? 'r' : undefined) },
  { id:'debucc', group:'s', name:'Debuccalisation', f:'s > h / #_V', say:'Initial s weakens to h, as it did in Greek.',
    run:w => each(w, (c,p,n) => c==='s'&&!p&&isV(n) ? 'h' : undefined) },
  { id:'hloss', group:'h', name:'Loss of h', f:'h > ∅', say:'h disappears everywhere.',
    run:w => w.replace(/h/g,'') },
  { id:'apocope', group:'final', name:'Apocope', f:'V > ∅ / C_#', say:'A final vowel drops, if the word has another.',
    run:w => nV(w)>1 && isV(w.at(-1)) && isC(w.at(-2)) ? w.slice(0,-1) : w },
  { id:'finalc', group:'final', name:'Loss of final consonants', f:'C > ∅ / _#', say:'Word-final consonants are dropped.',
    run:w => isC(w.at(-1)) && nV(w)>0 ? w.slice(0,-1) : w },
  { id:'umlaut', group:'umlaut', name:'i-umlaut', f:'a o u > e ö ü / _C(C){i j}', say:'A back vowel is pulled forward by an i or j in the next syllable.',
    run:w => each(w, (c,p,n,i,a) => {
      const trig = x => x==='i'||x==='j';
      return isC(n) && (trig(a[i+2]) || (isC(a[i+2]) && trig(a[i+3]))) ? map('aou','eöü')(c) : undefined; }) },
  { id:'nraise', group:'nas', name:'Pre-nasal raising', f:'e o > i u / _{m n}', say:'Mid vowels rise before nasals.',
    run:w => each(w, (c,p,n) => n==='m'||n==='n' ? map('eo','iu')(c) : undefined) },
  { id:'lower', group:'low', name:'Lowering', f:'i u > e o / _{r h}', say:'High vowels lower before r and h.',
    run:w => each(w, (c,p,n) => n==='r'||n==='h' ? map('iu','eo')(c) : undefined) },
  { id:'aoshift', group:'ao', name:'Rounding of a', f:'a > o', say:'Every a becomes o.',
    run:w => w.replace(/a/g,'o') },
  { id:'eraise', group:'e', name:'Great merger of e', f:'e > i', say:'Every e becomes i.',
    run:w => w.replace(/e/g,'i') },
  { id:'liquid', group:'liq', name:'Liquid merger', f:'l > r', say:'l merges into r.',
    run:w => w.replace(/l/g,'r') },
  { id:'wv', group:'w', name:'Hardening of w', f:'w > v', say:'w becomes v.',
    run:w => w.replace(/w/g,'v') },
  { id:'jfort', group:'j', name:'Fortition of j', f:'j > ž / #_', say:'Initial j hardens.',
    run:w => each(w, (c,p) => c==='j'&&!p ? 'ž' : undefined) },
  { id:'nasloss', group:'nasf', name:'Loss of final nasals', f:'m n > ∅ / _#', say:'Nasals vanish at the end of a word.',
    run:w => 'mn'.includes(w.at(-1)) && nV(w)>0 ? w.slice(0,-1) : w },
  { id:'assim', group:'clus', name:'Cluster assimilation', f:'C₁C₂ > C₂C₂', say:'The first of two consonants copies the second.',
    run:w => each(w, (c,p,n) => isC(c)&&isC(n)&&!'jw'.includes(n) ? n : undefined) },
  { id:'metath', group:'clus', name:'r-metathesis', f:'VrC > rVC', say:'r jumps ahead of its vowel when a consonant follows.',
    run:w => w.replace(/([^aeiouöüə])([aeiouöü])r(?=[^aeiouöüə])/g,'$1r$2') },
  { id:'syncope', group:'sync', name:'Syncope', f:'V > ∅ / VC_CV', say:'An unstressed middle vowel drops out of longer words.',
    run:w => { const m = w.match(/^([^aeiouöü]*[aeiouöü][^aeiouöü])[aeiouöü]([^aeiouöü][aeiouöü].*)$/); return m ? m[1]+m[2] : w; } },
];
const BY_ID = Object.fromEntries(LAWS.map(l => [l.id, l]));

function derive(word, laws) {
  const steps = []; let w = word;
  for (const l of laws) { const n = l.run(w); if (n !== w) { steps.push({ law:l, from:w, to:n }); w = n; } }
  return { out:w, steps };
}
const evolve = (w, laws) => laws.reduce((x, l) => l.run(x), w);

function rng(seed) { // mulberry32
  let a = seed >>> 0;
  return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

const ONSET = 'ppttkkkbdgssshmmnnllrrwj', CODA = 'nmrlsn', FINAL = 'nsrltkmdg', NUC = 'aaaeeiiioouu';
function protoWord(r) {
  const pick = s => s[Math.floor(r() * s.length)];
  const syl = r() < 0.25 ? 3 : 2;
  let w = '';
  for (let i = 0; i < syl; i++) {
    let o = pick(ONSET), v = pick(NUC);
    while ((o==='j'&&v==='i') || (o==='w'&&v==='u')) v = pick(NUC);
    w += o + v;
    if (i < syl - 1 && r() < (syl === 3 ? 0.08 : 0.28)) w += pick(CODA);
    else if (i === syl - 1 && r() < 0.28) w += pick(FINAL);
  }
  return w;
}

// Other proto-words one sound away that history would make indistinguishable.
function rivals(word, langs) {
  const target = langs.map(l => evolve(word, l.laws)).join('|');
  const alpha = 'ptkbdgshmnlrwjaeiou', found = new Set();
  const test = x => { if (x !== word && plausible(x) && langs.map(l => evolve(x, l.laws)).join('|') === target) found.add(x); };
  for (let i = 0; i <= word.length; i++) {
    for (const c of alpha) {
      if (i < word.length) test(word.slice(0,i) + c + word.slice(i+1));
      test(word.slice(0,i) + c + word.slice(i));
    }
    if (i < word.length) test(word.slice(0,i) + word.slice(i+1));
  }
  return [...found];
}
function plausible(w) {
  if (/[aeiou]{2}/.test(w) || /[^aeiou]{3}/.test(w) || /^[^aeiou]{2}/.test(w) || /[^aeiou]{2}$/.test(w)) return false;
  if (/ji|wu|[jwh]$|[jwhpbkgdt][^aeiou]/.test(w)) return false;
  return /[aeiou]/.test(w);
}

const MEANINGS = ['water','fire','stone','moon','mother','dog','river','salt','night','hand','tree','bird','honey','wolf','snow','bread','eye','star','boat','seed','horn','smoke','sister','road','rain','ash','bone','wind','nest','song','roof','net'];

function shuffle(a, r) { for (let i = a.length-1; i > 0; i--) { const j = Math.floor(r()*(i+1)); [a[i],a[j]] = [a[j],a[i]]; } return a; }

function pickLaws(r, count, used) {
  // Prefer laws the sister languages have used less, so the three really diverge.
  const pool = shuffle(LAWS.slice(), r).sort((a,b) => (used[a.id]||0) - (used[b.id]||0) + (r()-0.5)*1.6);
  const groups = new Set(), out = [];
  for (const l of pool) {
    if (out.length === count) break;
    if (groups.has(l.group)) continue;
    groups.add(l.group); out.push(l); used[l.id] = (used[l.id]||0) + 1;
  }
  return shuffle(out, r);
}

const LEVELS = { apprentice:{ laws:3, words:8 }, scholar:{ laws:5, words:10 }, philologist:{ laws:7, words:12 } };

function generate(seed, level) {
  const cfg = LEVELS[level], r = rng(seed * 31 + cfg.laws);
  const used = {};
  const langs = [0,1,2].map(() => ({ laws: pickLaws(r, cfg.laws, used) }));
  const cands = [];
  const seen = new Set();
  for (let i = 0; i < 900 && cands.length < 500; i++) {
    const w = protoWord(r);
    if (seen.has(w)) continue; seen.add(w);
    const d = langs.map(l => derive(w, l.laws));
    if (d.filter(x => x.out !== w).length < 2) continue;
    if (d.some(x => x.out.length < 2 || x.steps.length > 4)) continue;
    cands.push({ w, fired: d.flatMap((x,k) => x.steps.map(s => k + ':' + s.law.id)) });
  }
  // Greedy choice: each law should show itself at least twice; avoid unrecoverable words.
  const shown = {}, chosen = [];
  while (chosen.length < cfg.words && cands.length) {
    let best = -1, bs = -Infinity;
    const sample = [];
    for (let i = 0; i < cands.length; i++) {
      let s = r() * 0.8;
      for (const k of cands[i].fired) s += !shown[k] ? 3 : shown[k] === 1 ? 2 : 0.1;
      sample.push([s, i]);
    }
    sample.sort((a,b) => b[0]-a[0]);
    for (const [s,i] of sample.slice(0,12)) {
      const c = cands[i];
      if (c.riv === undefined) c.riv = rivals(c.w, langs);
      const score = s - c.riv.length * 2.5;
      if (score > bs) { bs = score; best = i; }
    }
    const c = cands.splice(best,1)[0];
    c.fired.forEach(k => shown[k] = (shown[k]||0) + 1);
    chosen.push(c);
  }
  const meanings = shuffle(MEANINGS.slice(), r);
  const words = shuffle(chosen, r).map((c,i) => ({ proto:c.w, meaning:meanings[i], rivals:c.riv, forms:langs.map(l => evolve(c.w, l.laws)) }));
  // Each daughter is named by its own reflex of the ancestral word for "speech".
  let speech, names;
  for (let i = 0; i < 300; i++) {
    speech = protoWord(r);
    names = langs.map(l => evolve(speech, l.laws));
    if (new Set(names).size === 3 && names.every(n => n.length > 2)) break;
  }
  langs.forEach((l,i) => l.name = names[i][0].toUpperCase() + names[i].slice(1));
  return { seed, level, langs, words, speech };
}

root.Drift = { generate, evolve, derive, rivals, LAWS, BY_ID };
})(typeof window !== 'undefined' ? window : globalThis);
