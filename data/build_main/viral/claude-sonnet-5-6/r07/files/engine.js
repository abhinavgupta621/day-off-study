// Driftwords engine: a proto-language, regular sound laws, and four descendants.
// Every phoneme is one character, so each law is a plain string rewrite.
const V = '[aeiou]';
const re = s => new RegExp(s.replace(/V/g, V), 'g');
const sub = (w, pat, fn) => w.replace(re(pat), fn);
const map = (from, to) => c => to[from.indexOf(c)];

// slot: two laws from the same slot never occur in one lineage (they would muddle each other)
const LAWS = [
  {id:'pf',   slot:'p',  text:'p became f everywhere',                     f:w=>sub(w,'p','f')},
  {id:'voice',slot:'vc', text:'p, t, k became b, d, g between vowels',     f:w=>sub(w,'(?<=V)[ptk](?=V)',map('ptk','bdg'))},
  {id:'spir', slot:'vd', text:'b, d, g became v, ð, ɣ between vowels',     f:w=>sub(w,'(?<=V)[bdg](?=V)',map('bdg','vðɣ'))},
  {id:'devo', slot:'dv', text:'b, d, g became p, t, k everywhere',         f:w=>sub(w,'[bdg]',map('bdg','ptk'))},
  {id:'pal',  slot:'k',  text:'k became č before e or i',                  f:w=>sub(w,'k(?=[ei])','č')},
  {id:'kh',   slot:'k',  text:'k became h everywhere',                     f:w=>sub(w,'k','h')},
  {id:'ti',   slot:'t',  text:'t became s before i',                       f:w=>sub(w,'t(?=i)','s')},
  {id:'sh',   slot:'s',  text:'s became h at the start of a word',         f:w=>sub(w,'^s','h')},
  {id:'sš',   slot:'s',  text:'s became š before i or u',                  f:w=>sub(w,'s(?=[iu])','š')},
  {id:'hz',   slot:'h',  text:'h fell silent',                             f:w=>sub(w,'h','')},
  {id:'apoc', slot:'end',text:'a vowel at the end of a word was dropped',  f:w=>sub(w,'(?<=V[^aeiou])V$','')},
  {id:'rl',   slot:'liq',text:'r became l',                                f:w=>sub(w,'r','l')},
  {id:'lr',   slot:'liq',text:'l became r',                                f:w=>sub(w,'l','r')},
  {id:'ou',   slot:'o',  text:'o became u',                                f:w=>sub(w,'o','u')},
  {id:'ei',   slot:'e',  text:'e became i',                                f:w=>sub(w,'e','i')},
  {id:'uml',  slot:'a',  text:'a became e when the next vowel was i',      f:w=>sub(w,'a(?=[^aeiou]+i)','e')},
  {id:'wv',   slot:'w',  text:'w became v',                                f:w=>sub(w,'w','v')},
  {id:'yj',   slot:'y',  text:'y became ǰ',                                f:w=>sub(w,'y','ǰ')},
  {id:'nas',  slot:'n',  text:'a nasal vanished before p, t or k',         f:w=>sub(w,'[mn](?=[ptk])','')},
  {id:'fin',  slot:'fc', text:'a consonant at the end of a word was lost', f:w=>sub(w,'[^aeiou]$','')},
];

const MEANINGS = ['island','water','fire','stone','fish','moon','canoe','mother','bird','night','salt','tree','rain','shell'];
const PROTO_LETTERS = 'ptkbdgsmnlrwyhaeiou';

function rng(seed){ // mulberry32
  return () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed>>>15, 1 | seed);
    t ^= t + Math.imul(t ^ t>>>7, 61 | t); return ((t ^ t>>>14)>>>0) / 4294967296; };
}
const pick = (r, a) => a[Math.floor(r()*a.length)];

function protoWord(r){
  const C = 'ppttkkkbdgsssmmnnllrrwyh', W = 'aaaeeiiioou';
  const syl = () => pick(r,C) + pick(r,W);
  let w = (r()<.1 ? pick(r,W) : syl());
  if (r()<.18) w += pick(r,'mn') + pick(r,'ptk') + pick(r,W); else w += syl();
  if (r()<.25) w += syl();
  if (r()<.22) w += pick(r,'nsktrl');
  return w;
}

const evolve = (word, laws) => laws.reduce((w,l) => l.f(w), word);

function generate(seed){
  const r = rng(seed);
  for (let attempt=0; attempt<300; attempt++){
    // 2 branches, each with one shared law; 4 islands, each with 2 private laws
    const pool = [...LAWS].map(l=>[r(),l]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]);
    const used = new Set();
    const take = slots => {
      const l = pool.find(l => !used.has(l.id) && !slots.has(l.slot));
      used.add(l.id); slots.add(l.slot); return l;
    };
    const trunk = new Set();
    const branches = [0,1].map(()=>{ const s = new Set(trunk); const law = take(s); return {law, slots:s}; });
    const langs = [];
    branches.forEach((b,bi)=>[0,1].forEach(()=>{
      const s = new Set(b.slots);
      const own = [take(s), take(s)];
      langs.push({branch:bi, own, laws:[b.law, ...own]});
    }));

    // choose words so that every law leaves a trace somewhere
    const seen = new Set(), candidates = [];
    while (candidates.length < 400){
      const w = protoWord(r); if (seen.has(w)) continue; seen.add(w);
      const hits = [];
      langs.forEach((L,i)=>{ let cur=w; L.laws.forEach((law,j)=>{ const n=law.f(cur); if(n!==cur) hits.push(i+':'+j); cur=n; }); });
      candidates.push({w, hits});
    }
    const count = {}, words = [];
    while (words.length < MEANINGS.length){
      let best=null, bs=-1;
      for (const c of candidates){
        if (words.includes(c.w)) continue;
        const gain = c.hits.reduce((s,h)=>s + ((count[h]||0)<2 ? 1 : 0), 0) + r()*1.5;
        if (gain>bs){bs=gain; best=c;}
      }
      words.push(best.w); best.hits.forEach(h=>count[h]=(count[h]||0)+1);
    }
    const complete = langs.every((L,i)=>L.laws.every((_,j)=>count[i+':'+j]));
    const distinct = langs.every(L => new Set(words.map(w=>evolve(w,L.laws))).size === words.length);
    if (!complete || !distinct) continue;

    const key = new Map(words.map(w=>[w, w.length + r()]));
    words.sort((a,b)=>key.get(a)-key.get(b));
    // "island" goes first so that each island can be named after its own word for it;
    // give it the word on which the islands disagree most
    const variety = w => new Set(langs.map(L=>evolve(w,L.laws))).size;
    const name = words.reduce((a,b)=>variety(b)>variety(a)?b:a);
    words.splice(words.indexOf(name),1); words.unshift(name);
    const entries = words.map((w,i)=>({proto:w, gloss:MEANINGS[i], reflexes:langs.map(L=>evolve(w,L.laws))}));
    return {seed, langs, branches:branches.map(b=>b.law), entries};
  }
  throw new Error('no world for seed '+seed);
}

// Which islands does a proposed ancestor correctly predict?
const predict = (world, guess, entry) => world.langs.map((L,i)=>evolve(guess,L.laws) === entry.reflexes[i]);
