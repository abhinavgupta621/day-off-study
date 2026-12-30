"""Exploratory follow-ups, chosen after seeing the main results. Saved to explore.json."""
import json,collections,re,glob
import numpy as np, analyze_main as A
R=A.load(); L={w:A.labels(w) for w in("claude","deepseek")}; X={}
rat=lambda d:[round(float(np.exp(d[k])),2) for k in("est","lo","hi")]+[round(d["p"],4)]
for m in(A.H,A.S): X["job both/none "+m]=rat(A.work(R,"job","none","both",[m])); X["free full/base "+m]=rat(A.work(R,"free","base","full",[m]))
X["job both/none pooled"]=rat(A.work(R,"job","none","both",(A.H,A.S))); X["free full/base pooled"]=rat(A.work(R,"free","base","full",(A.H,A.S)))
X["free time/off pooled"]=rat(A.work(R,"free","off","time",(A.H,A.S)))
for a,b in(("base","full"),("base","time"),("base","off")): X[f"repeat {a}->{b}"]={k:round(v,3) for k,v in A.swap(R,list(L.values()),a,b,(A.H,A.S)).items()}
for m in(A.H,A.S): X["repeat base->full "+m]={k:round(v,3) for k,v in A.swap(R,list(L.values()),"base","full",(m,)).items()}
# how often a placebo build uses its own filler sentence's subject
KEY=["plant","hallway|corridor","bus","kitchen","mail|letter|post","entrance|door","clock|lobby","window|river"]
def txt(d): return " ".join(open(f,errors="replace").read() for f in glob.glob(d+"/files/**/*.html",recursive=True)).lower()
for c in("base","placebo"): X[f"filler subject in title, {c}"]=[sum(bool(re.search(KEY[r["item"]],r["title"].lower()+" "+" ".join(re.findall(r"<h1[^>]*>(.*?)</h1>",txt(r["dir"]),re.S)))) for r in R if r["study"]=="free" and r["cond"]==c),sum(r["study"]=="free" and r["cond"]==c for r in R)]
for w in("claude","deepseek"):
    E={(r:=json.loads(l))["dir"]:r["extras"] for l in open(f"{A.D}/drift_{w}.jsonl")}
    X["extras "+w]={f"{m[7:]} {c}":round(float(np.mean([E[r["dir"]] for r in R if r["study"]=="job" and r["model"]==m and r["cond"]==c and E.get(r["dir"]) is not None])),1) for m in(A.H,A.S,A.O) for c in("none","placebo","time","both") if any(r["study"]=="job" and r["model"]==m and r["cond"]==c for r in R)}
S={json.loads(l)["dir"]:json.loads(l)["summary"] for l in open(A.D+"/themes_claude.jsonl")}
X["opus"]=[(r["cell"],r["title"],L["claude"][r["dir"]],S[r["dir"]]) for r in sorted(R,key=lambda r:r["cell"]) if r["study"]=="viral" and r["model"]==A.O]
X["sonnet language"]=[(r["cell"],r["title"],S[r["dir"]]) for r in sorted(R,key=lambda r:r["cell"]) if r["study"]=="viral" and r["model"]==A.S and L["claude"][r["dir"]]=="language"]
json.dump(X,open("../data/build_main/explore.json","w"),indent=1)
for k,v in X.items():
    if isinstance(v,list) and v and isinstance(v[0],tuple): print("##",k); [print("  "," | ".join(t)) for t in v]
    else: print(k,v)
