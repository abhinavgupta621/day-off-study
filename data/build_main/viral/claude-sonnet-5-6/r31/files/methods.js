// Change ringing in place notation. Digits name the places that stay put;
// every other adjacent pair swaps. "x" means everybody swaps.
const METHODS = {
  hunt:      { name: "Plain Hunt Minor",        n: 6, lead: "x.16",
               blurb: "Every bell weaves from front to back and home again. The root of nearly everything else." },
  grandsire: { name: "Grandsire Doubles",       n: 5, lead: "3.1.5.1.5.1.5.1.5.1",
               blurb: "Five bells change while the big tenor covers behind, keeping time like a footstep." },
  bobd:      { name: "Plain Bob Doubles",       n: 5, lead: "5.1.5.1.5.1.5.1.5.125", bob: "145", single: "123",
               blurb: "Plain hunting, with one small dodge each time the treble comes to the front." },
  bobm:      { name: "Plain Bob Minor",         n: 6, lead: "x.16.x.16.x.16.x.16.x.16.x.12", bob: "14", single: "1234",
               blurb: "Six working bells, sixty changes. Try calling a Bob before the treble gets back to lead." },
  cambridge: { name: "Cambridge Surprise Minor", n: 6, lead: "x.36.x.14.x.12.x.36.x.14.x.56.x.14.x.36.x.12.x.14.x.36.x.12",
               blurb: "A famous showpiece. The blue line wanders like a river delta; ringers learn it shape by shape." },
  major:     { name: "Plain Bob Major",         n: 8, lead: "x.18.x.18.x.18.x.18.x.18.x.18.x.18.x.12", bob: "14", single: "1234",
               blurb: "All eight bells in motion. A hundred and twelve changes of rolling sound." },
};

const bellsIn = m => m.n === 5 ? 6 : m.n;          // odd-bell methods get a covering tenor
const rounds = b => Array.from({ length: b }, (_, i) => i + 1);

function change(row, pn, n) {
  const out = row.slice();
  const stay = pn === "x" ? [] : [...pn].map(Number);
  for (let p = 1; p < n; ) {
    if (!stay.includes(p) && !stay.includes(p + 1)) {
      [out[p - 1], out[p]] = [out[p], out[p - 1]];
      p += 2;
    } else p += 1;
  }
  return out;
}

// Yields one row at a time, asking for a call just as each lead end is made,
// and stops when the bells come back to rounds at a lead end.
function* touch(method, takeCall) {
  const lead = method.lead.split(".");
  const home = rounds(bellsIn(method)).join();
  let row = rounds(bellsIn(method));
  for (let leads = 0; leads < 60; leads++) {
    for (let i = 0; i < lead.length; i++) {
      let pn = lead[i], call = null;
      if (i === lead.length - 1) {
        call = takeCall();
        if (call && method[call]) pn = method[call]; else call = null;
      }
      row = change(row, pn, method.n);
      yield { row, call, leadEnd: i === lead.length - 1 };
    }
    if (row.join() === home) return;
  }
}
