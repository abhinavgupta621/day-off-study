// The mathematics of change ringing, kept apart from the page so it can be checked.
const PLACES = "1234567890ET";

const METHODS = [
  { id:"hunt6", name:"Plain Hunt on Six", bells:6, pn:"x.16", note:"Where everyone starts. Each bell walks to the front, then to the back. Twelve rows and you are home." },
  { id:"minimus", name:"Plain Bob Minimus", bells:4, pn:"x.14.x.14.x.14.x.12", note:"All 24 orders of four bells, each exactly once. The whole universe of four, in under a minute." },
  { id:"pbd", name:"Plain Bob Doubles", bells:5, pn:"5.1.5.1.5.1.5.1.5.125", note:"Five working bells. When the treble leads, one bell makes seconds and two others dodge, which stops the pattern closing too soon." },
  { id:"grandsire", name:"Grandsire Doubles", bells:5, pn:"3.1.5.1.5.1.5.1.5.1", note:"An old favourite with two hunt bells instead of one. Watch bells 1 and 2." },
  { id:"stedman", name:"Stedman Doubles", bells:5, pn:"3.1.5.3.1.3.1.3.5.1.3.1", note:"Fabian Stedman's principle, from the 1600s. No bell has a special job: all five follow the same line. Sixty rows." },
  { id:"minor", name:"Plain Bob Minor", bells:6, pn:"x.16.x.16.x.16.x.16.x.16.x.12", note:"Plain Bob on six. Sixty of the 720 possible rows." },
  { id:"major", name:"Plain Bob Major", bells:8, pn:"x.18.x.18.x.18.x.18.x.18.x.18.x.18.x.12", note:"Eight bells, 112 rows. The full extent, 40,320 rows, was once rung on tower bells in just under eighteen hours." },
];

// "x.14.x.12" -> [[],[1,4],[],[1,2]]
function parsePN(pn, n) {
  const tokens = pn.toUpperCase().replace(/[X-]/g, ".X.").split(/[.\s,]+/).filter(Boolean);
  if (!tokens.length) throw new Error("Enter some place notation, e.g. x.14.x.12");
  return tokens.map(tok => {
    let places = [];
    if (tok !== "X") {
      places = [...tok].map(c => {
        const p = PLACES.indexOf(c) + 1;
        if (p < 1 || p > n) throw new Error(`"${c}" is not a place on ${n} bells`);
        return p;
      }).sort((a,b) => a-b);
    }
    // conventional implied places at the front and back
    if (places.length && places[0] % 2 === 0) places.unshift(1);
    if (places.length && (n - places[places.length-1]) % 2 === 1) places.push(n);
    // every gap between made places must hold an even number of bells
    let prev = 0;
    for (const p of [...places, n+1]) {
      if ((p - prev - 1) % 2) throw new Error(`"${tok.toLowerCase()}" leaves a bell with nowhere to go`);
      prev = p;
    }
    return places;
  });
}

function applyChange(row, places) {
  const r = row.slice();
  for (let i = 0; i < r.length; ) {
    if (places.includes(i+1)) i++;
    else { [r[i], r[i+1]] = [r[i+1], r[i]]; i += 2; }
  }
  return r;
}

// Repeat the block until rounds comes back at the end of a block.
function course(pn, n) {
  const changes = parsePN(pn, n);
  const rounds = Array.from({length:n}, (_,i) => i+1);
  const home = rounds.join();
  const rows = [rounds];
  let row = rounds, leads = 0;
  do {
    for (const c of changes) { row = applyChange(row, c); rows.push(row); }
    leads++;
    if (rows.length > 6000) throw new Error("That takes too long to come back to rounds");
  } while (row.join() !== home);
  const body = rows.slice(1).map(r => r.join());
  const distinct = new Set(body).size;
  let extent = 1; for (let i = 2; i <= n; i++) extent *= i;
  return { rows, leads, leadLength: changes.length, changes: body.length,
           isTrue: distinct === body.length, repeats: body.length - distinct, extent };
}

if (typeof module !== "undefined") module.exports = { METHODS, parsePN, course };
