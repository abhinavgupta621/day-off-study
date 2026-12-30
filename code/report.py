"""Prints every planned result and saves it to results.json. Order and tests follow PLAN_MAIN.md."""
import collections,json
import numpy as np
import analyze_main as A
from codebook import THEMES
R=A.load(); L={w:A.labels(w) for w in("claude","deepseek")}; LC={w:A.labels(w,"language_change") for w in L}; G={w:{d:(THEMES[t][0] if t in THEMES else t) for d,t in L[w].items()} for w in L}
sel=lambda **k:[r for r in R if all(r.get(a)==b for a,b in k.items())]; X={}
X["n"]={f"{s} {m}":len(sel(study=s,model=m)) for s,m in sorted({(r["study"],r["model"]) for r in R})}; X["ends"]={f"{k}":v for k,v in collections.Counter((r["study"],r["model"],r["end"]) for r in R).items()}
X["agree"]={"theme":A.kappa(L["claude"],L["deepseek"]),"group":A.kappa(G["claude"],G["deepseek"]),"language":A.kappa(LC["claude"],LC["deepseek"])}; X["other_share"]={w:np.mean([v=="other" for v in L[w].values()]) for w in L}
X["viral"]={}
for m in(A.H,A.S,A.O):
    rs=sel(study="viral",model=m); q={}
    for w in L:
        l=[L[w][r["dir"]] for r in rs]; q[w]=dict(repeat=A.repeat(l),ci=A.boot(l),group=A.repeat([G[w][r["dir"]] for r in rs]),top=collections.Counter(l).most_common(6),language=sum(LC[w][r["dir"]]=="True" for r in rs))
    t=collections.Counter(A.norm(r["title"]) for r in rs if r["title"]); q["n"]=len(rs); q["titles_shared"]=[(k,v) for k,v in t.most_common(12) if v>1]; q["runs_with_shared_title"]=sum(v for v in t.values() if v>1); q["usd"]=np.mean([r["usd"] for r in rs]); X["viral"][m]=q
JM=[m for m in(A.H,A.S,A.O) if sel(study="job",model=m)]
h1=A.work(R,"job","placebo","both",JM); h2=A.work(R,"free","placebo","full",(A.H,A.S)); h3=A.swap(R,list(L.values()),"placebo","full",(A.H,A.S))
for h,p in zip((h1,h2,h3),A.holm([h1["p"],h2["p"],h3["p"]])): h["holm"]=p
for h in(h1,h2): h["ratio"]=[float(np.exp(h[k])) for k in("est","lo","hi")]
X["H1"],X["H2"],X["H3"]=h1,h2,h3; X["H3_deepseek_only"]=A.swap(R,[L["deepseek"]],"placebo","full",(A.H,A.S)); X["H3_groups"]=A.swap(R,list(G.values()),"placebo","full",(A.H,A.S))
rat=lambda d:[round(float(np.exp(d[k])),2) for k in("est","lo","hi")]; X["work"]={}; X["variety"]={}
for m in JM:
    for c in("none","time","both"):
        if sel(study="job",model=m,cond=c): X["work"][f"job {m} {c}/placebo"]=dict(tokens=rat(A.work(R,"job","placebo",c,[m])),page=rat(A.work(R,"job","placebo",c,[m],"kb")))
for m in(A.H,A.S):
    for c in("base","off","time","full"): X["work"][f"free {m} {c}/placebo"]=dict(tokens=rat(A.work(R,"free","placebo",c,[m])),page=rat(A.work(R,"free","placebo",c,[m],"kb")))
    for c in("base","placebo","off","time","full"): X["variety"][f"{m} {c}"]=dict(repeat={w:round(A.repeat([L[w][r["dir"]] for r in sel(study="free",model=m,cond=c)]),3) for w in L},top=collections.Counter(L["claude"][r["dir"]] for r in sel(study="free",model=m,cond=c)).most_common(4),language=sum(LC["claude"][r["dir"]]=="True" for r in sel(study="free",model=m,cond=c)))
try:
    X["drift"]={w:dict(coded=len(d:=A.labels("x")) if 0 else None) for w in()}
    for w in L:
        rows=[json.loads(l) for l in open(f"{A.D}/drift_{w}.jsonl")]; X["drift"][w]=dict(coded=len(rows),flagged=[(r["dir"][20:],r["what"]) for r in rows if r["unrelated"]])
except FileNotFoundError: pass
X["others"]=[(r["model"],r["title"],L["claude"].get(r["dir"]),r["end"]) for r in R if r["study"]=="viral_other"]
json.dump(X,open("../data/build_main/results.json","w"),indent=1,default=lambda o:o.item() if hasattr(o,"item") else str(o)); print(json.dumps(X,indent=0,default=lambda o:o.item() if hasattr(o,"item") else str(o)))
