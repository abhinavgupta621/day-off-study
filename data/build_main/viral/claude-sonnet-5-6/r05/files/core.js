// The mathematics of change ringing: no DOM, no sound.
const BELL_CHARS = "1234567890ET";

const METHODS = {
  hunt:     { name: "Plain Hunt Minor", n: 6, pn: "x.16.x.16.x.16.x.16.x.16.x.16",
    blurb: "Where everyone begins. Each bell walks to the back and returns. Twelve rows and you're home." },
  pbd:      { name: "Plain Bob Doubles", n: 5, pn: "5.1.5.1.5.1.5.1.5.125",
    bob: { 9: "145" }, single: { 9: "123" },
    blurb: "Plain hunting, until the treble leads. Then the others dodge out of step, which opens up new rows. All 120 are possible with the right calls." },
  grandsire:{ name: "Grandsire Doubles", n: 5, pn: "3.1.5.1.5.1.5.1.5.1",
    bob: { 8: "3" }, single: { 8: "3", 9: "123" },
    blurb: "Very old, with two bells hunting. Calls act early here, two changes before the lead ends." },
  stedman:  { name: "Stedman Doubles", n: 5, pn: "3.1.5.3.1.3.1.3.5.1.3.1",
    blurb: "Fabian Stedman's principle (17th century). No treble has a special path; the front three bells weave in sixes." },
  pbmin:    { name: "Plain Bob Minor", n: 6, pn: "x.16.x.16.x.16.x.16.x.16.x.12",
    bob: { 11: "14" }, single: { 11: "1234" },
    blurb: "Six bells, 720 possible rows. The plain course visits 60. The other 660 are up to the conductor." },
  camb:     { name: "Cambridge Surprise Minor", n: 6,
    pn: "x.36.x.14.x.12.x.36.x.14.x.56.x.14.x.36.x.12.x.14.x.36.x.12",
    bob: { 23: "14" }, single: { 23: "1234" },
    blurb: "The showpiece. The line looks like lacework and ringers spend months learning it." },
  pbmaj:    { name: "Plain Bob Major", n: 8, pn: "x.18.x.18.x.18.x.18.x.18.x.18.x.18.x.12",
    bob: { 15: "14" }, single: { 15: "1234" },
    blurb: "Eight bells, 40,320 rows. Ringing them all takes most of a day, without a break." },
};

// Returns the list of 0-based positions that stay put.
function places(token, n) {
  if (token === "x") return [];
  const p = [...token].map(c => BELL_CHARS.indexOf(c) + 1);
  if (p[0] % 2 === 0) p.unshift(1);
  if ((n - p[p.length - 1]) % 2 === 1) p.push(n);
  return p.map(v => v - 1);
}

function applyChange(row, token) {
  const stay = places(token, row.length), out = row.slice();
  for (let i = 0; i < row.length; i++) {
    if (stay.includes(i) || i + 1 >= row.length || stay.includes(i + 1)) continue;
    [out[i], out[i + 1]] = [out[i + 1], out[i]];
    i++;
  }
  return out;
}

const rounds = n => Array.from({ length: n }, (_, i) => i + 1);
const isRounds = row => row.every((b, i) => b === i + 1);
const factorial = n => n < 2 ? 1 : n * factorial(n - 1);

class Touch {
  constructor(key) {
    this.m = METHODS[key];
    this.changes = this.m.pn.split(".");
    this.row = rounds(this.m.n);
    this.pos = 0;            // index within the lead
    this.lead = 0;
    this.pending = null;     // "bob" | "single": asked for, not yet in effect
    this.latched = null;     // in effect for this lead
  }
  clone() {
    const t = Object.assign(Object.create(Touch.prototype), this);
    t.row = this.row.slice();
    return t;
  }
  next() {
    let latchedNow = null;
    if (this.pending && this.m[this.pending]) {
      const first = Math.min(...Object.keys(this.m[this.pending]).map(Number));
      if (this.pos === first) { this.latched = latchedNow = this.pending; this.pending = null; }
    }
    let token = this.changes[this.pos];
    if (this.latched && this.m[this.latched][this.pos] !== undefined) token = this.m[this.latched][this.pos];
    this.row = applyChange(this.row, token);
    const out = { row: this.row, lead: this.lead, pos: this.pos,
                  leadEnd: this.pos === this.changes.length - 1, call: latchedNow };
    this.pos++;
    if (this.pos === this.changes.length) { this.pos = 0; this.lead++; this.latched = null; }
    return out;
  }
}
