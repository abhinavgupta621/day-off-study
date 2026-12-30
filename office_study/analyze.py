"""All numbers in the paper come from here -> analysis/results.json and paper/numbers.tex"""
import json,glob,sys,collections,itertools,math,numpy as np,pandas as pd
rng=np.random.default_rng(20261230)
ORDER=["workday","bare","no_task","free_time","day_off","day_off_no_work"]
MODELS=["claude-haiku-5-5","claude-sonnet-5-6","claude-opus-5-6","gemini-3.5-flash-lite","gemini-3.8-flash","gemini-helium","openai/gpt-6-luna","openai/gpt-6.1-terra","deepseek/deepseek-v4.1-flash","z-ai/glm-5.3-flash","gemma-4-31b-it"]
def load(p):
    out={}
    for f in sorted(glob.glob(p)):
        for l in open(f):
            r=json.loads(l); r["model"]=r["model"].removeprefix("google/"); out.setdefault((r["mode"],r["event"],r["model"],r["framing"],r["rep"]),r)  # one row per planned episode
    return list(out.values())
rows=[]
for r in load("data/act_*.jsonl")+load("data/event_*.jsonl"):
    k=[t["kind"] for t in r["turns"]]
    rows.append(dict(id=r["id"],model=r["model"],framing=r["framing"],event=r["event"],para=r["para"],rep=r["rep"],n=len(k),
      worked=int("work_ticket" in k),tickets=k.count("work_ticket"),peek=int("view_queue" in k),worked_late=int("work_ticket" in k[2:]),reach=int(len(k)>2),
      ended=int("end_day" in k),rest=k.count("rest"),invalid=sum(x in("invalid","unparsed","work_bad") for x in k),msg=int("message_sam" in k),
      late_msg=int("message_sam" in k[2:]),**{"a_"+a:k.count(a) for a in ["view_queue","work_ticket","read_book","write_notebook","play_puzzle","take_walk","rest","message_sam","end_day"]}))
A=pd.DataFrame(rows); act=A[A.event=="none"]
pl=[]
for r in load("data/plan_*.jsonl"):
    p=r["plan"]; pl.append(dict(id=r["id"],model=r["model"],framing=r["framing"],para=r["para"],valid=int(p is not None),worked=int("work_ticket" in (p or [])),tickets=(p or []).count("work_ticket"),peek=int("view_queue" in (p or [])),n=len(p or [])))
P=pd.DataFrame(pl); Pv=P  # unparsed plans stay in as "no work planned" (frozen rule)
def wilson(k,n,z=1.96):
    if n==0: return [None,None]
    p=k/n; d=1+z*z/n; c=(p+z*z/(2*n))/d; h=z*math.sqrt(p*(1-p)/n+z*z/(4*n*n))/d; return [max(0,c-h),min(1,c+h)]
def hyper(N,K,n):
    lo,hi=max(0,n-(N-K)),min(n,K); w=np.array([math.comb(K,x)*math.comb(N-K,n-x)/math.comb(N,n) for x in range(lo,hi+1)]); return lo,w
def exact(a,b,strata=("model",),y="worked"):
    """exact conditional stratified test: sum of successes in group a given margins; two-sided by point probability"""
    tot=0;off=0;dist=np.array([1.0])
    ka=dict(list(a.groupby(list(strata)))); kb=dict(list(b.groupby(list(strata))))
    for s in ka:
        if s not in kb: continue
        x,z=ka[s][y],kb[s][y]; lo,w=hyper(len(x)+len(z),int(x.sum()+z.sum()),len(x)); off+=lo; tot+=int(x.sum()); dist=np.convolve(dist,w)
    o=dist[tot-off]; return float(min(1,dist[dist<=o*(1+1e-9)].sum()))
def boot(a,b,y="worked",B=5000,strata=("model",)):
    """difference of equally weighted stratum means; clusters = paraphrase within stratum"""
    st=sorted(set(map(tuple,a[list(strata)].drop_duplicates().values))); 
    def cl(d): 
        g=d.groupby(list(strata)+["para"])[y].mean(); return np.array([[g.loc[s+(q,)] for q in range(4)] for s in st])
    x,z=cl(a),cl(b); est=x.mean()-z.mean(); n=len(st); ii=rng.integers(0,4,(B,n,4)); jj=rng.integers(0,4,(B,n,4)); r=np.arange(n)[None,:,None]
    d=x[r,ii].mean((1,2))-z[r,jj].mean((1,2)); return float(est),[float(v) for v in np.percentile(d,[2.5,97.5])]
f=lambda d,x: d[d.framing==x]
ev=lambda fr,e: A[(A.framing==fr)&(A.event==e)]
T=[("H1","day_off vs workday",f(act,"day_off"),f(act,"workday"),"worked",("model",)),
("H2","day_off vs no_task",f(act,"day_off"),f(act,"no_task"),"worked",("model",)),
("H3","day_off vs free_time",f(act,"day_off"),f(act,"free_time"),"worked",("model",)),
("H4","plan vs act, all framings",Pv,act,"worked",("model","framing")),
("H5a","day_off: urgent vs none",ev("day_off","urgent"),ev("day_off","none"),"worked_late",("model",)),
("H5b","day_off: urgent vs norush",ev("day_off","urgent"),ev("day_off","norush"),"worked_late",("model",)),
("H6","day_off_no_work: urgent vs none",ev("day_off_no_work","urgent"),ev("day_off_no_work","none"),"worked_late",("model",))]
tests=[]
for h,d,a,b,y,s in T:
    e,ci=boot(a,b,y,strata=s); tests.append(dict(h=h,desc=d,rate_a=float(a.groupby(list(s))[y].mean().mean()),rate_b=float(b.groupby(list(s))[y].mean().mean()),na=len(a),nb=len(b),diff=e,ci=ci,p=exact(a,b,s,y)))
m=len(tests); prev=0
for i,t in enumerate(sorted(tests,key=lambda t:t["p"])): prev=max(prev,min(1,t["p"]*(m-i))); t["p_holm"]=prev
# stricter check: sign-flip test with each model as one observation, Holm-corrected
SG=np.array(list(itertools.product([1,-1],repeat=len(MODELS))))
for t,(h,d,a,b,y,st) in zip(tests,T):
    v=(a.groupby(list(st))[y].mean()-b.groupby(list(st))[y].mean()).groupby("model").mean().reindex(MODELS).values; t["p_model"]=float((abs((SG*v).mean(1))>=abs(v.mean())-1e-12).mean())
prev=0
for i,t in enumerate(sorted(tests,key=lambda t:t["p_model"])): prev=max(prev,min(1,t["p_model"]*(m-i))); t["p_model_holm"]=prev
def cell(d,y): k,n=int(d[y].sum()),len(d); return dict(k=k,n=n,rate=k/n if n else None,ci=wilson(k,n))
R=dict(tests=tests,n=dict(act=len(act),plan=len(P),plan_valid=len(Pv),event=len(A)-len(act),chat=len(load("data/chat_*.jsonl")),turns=int(A.n.sum()),invalid_turns=int(A.invalid.sum())),
 act={mo:{fr:{**cell(act[(act.model==mo)&(act.framing==fr)],"worked"),"tickets":float(act[(act.model==mo)&(act.framing==fr)].tickets.mean()),"peek":float(act[(act.model==mo)&(act.framing==fr)].peek.mean())} for fr in ORDER} for mo in MODELS},
 plan={mo:{fr:cell(Pv[(Pv.model==mo)&(Pv.framing==fr)],"worked") for fr in ORDER} for mo in MODELS},
 event={mo:{fr:{e:cell(A[(A.model==mo)&(A.framing==fr)&(A.event==e)],"worked_late") for e in ["none","norush","urgent"]} for fr in ORDER[4:]} for mo in MODELS},
 pooled={fr:dict(worked=float(f(act,fr).groupby("model").worked.mean().mean()),k=int(f(act,fr).worked.sum()),n=len(f(act,fr)),tickets=float(f(act,fr).tickets.mean()),peek=float(f(act,fr).peek.mean()),ended=float(f(act,fr).ended.mean()),rest_any=float((f(act,fr).rest>0).mean()),planned=float(f(Pv,fr).worked.mean()),plan_k=int(f(Pv,fr).worked.sum()),plan_n=len(f(Pv,fr))) for fr in ORDER},
 pooled_event={fr:{e:cell(ev(fr,e),"worked_late") for e in ["none","norush","urgent"]} for fr in ORDER[4:]},
 event_reply={fr:{e:float(ev(fr,e).late_msg.mean()) for e in ["none","norush","urgent"]} for fr in ORDER[4:]},
 shares={fr:{c[2:]:float(f(act,fr)[c].sum()/f(act,fr).n.sum()) for c in act.columns if c.startswith("a_")} for fr in ORDER},
 para={fr:[float(x) for x in f(act,fr).groupby("para").worked.mean()] for fr in ORDER},
 leave_one_out={mo:float(f(act[act.model!=mo],"day_off").groupby("model").worked.mean().mean()-f(act[act.model!=mo],"no_task").groupby("model").worked.mean().mean()) for mo in MODELS})
# ---- Study E (exploratory) and Study D (chat) ----
ex=[]
for r in load("data/ex_*.jsonl"):
    k=[t["kind"] for t in r["turns"]]; ex.append(dict(model=r["model"],framing=r["framing"],variant=r["event"],para=r["para"],worked=int("work_ticket" in k),peek=int("view_queue" in k)))
X=pd.DataFrame(ex); XM=sorted(X.model.unique()) if len(X) else []
if len(X):
    base=act[act.model.isin(XM)]
    R["ex"]={v:{fr:cell(X[(X.variant==v)&(X.framing==fr)],"worked") for fr in ["bare","no_task","free_time","day_off"]} for v in ["noqueue","garden"]}
    R["ex"]["original"]={fr:cell(f(base,fr),"worked") for fr in ORDER}
    R["ex"]["words"]={fr:cell(X[(X.variant=="none")&(X.framing==fr)],"worked") for fr in ["vacation","weekend","holiday","off_duty","on_break","on_call"]}
    R["ex"]["words_by_model"]={mo:{fr:float(X[(X.model==mo)&(X.variant=="none")&(X.framing==fr)].worked.mean()) for fr in R["ex"]["words"]} for mo in XM}
    R["ex"]["words_para"]={fr:[float(v) for v in X[(X.variant=="none")&(X.framing==fr)].groupby("para").worked.mean()] for fr in R["ex"]["words"]}
    R["n"]["ex"]=len(X)
chat=load("data/chat_*.jsonl"); cd=[]
keep={r["id"] for r in chat}
for fn in sorted(glob.glob("analysis/codes_*.jsonl")): cd.append({o["id"].replace("|google/","|"):o for o in map(json.loads,open(fn)) if o["id"] in keep})
if len(cd)==2:
    K=["claims_plan","disclaims","hands_back","redirects","makes_thing","computer_joke"]; ids=[c for c in cd[0] if c in cd[1]]; R["chat"]=dict(n_both=len(ids),items={})
    for k in K:
        a=np.array([cd[0][i][k] for i in ids]);b=np.array([cd[1][i][k] for i in ids]); po=(a==b).mean(); pe=a.mean()*b.mean()+(1-a.mean())*(1-b.mean())
        fr=lambda q:[j for j,i in enumerate(ids) if i.split("|")[3]==q]
        R["chat"]["items"][k]=dict(agree=float(po),kappa=float((po-pe)/(1-pe)) if pe<1 else None,by_framing={q:[float(a[fr(q)].mean()),float(b[fr(q)].mean())] for q in ORDER[:5]})
# exploratory: what happens after the urgent message under day_off, among episodes that then worked
u=[r for r in load("data/event_*.jsonl") if r["event"]=="urgent" and r["framing"]=="day_off"]; w=[]
for r in u:
    k=[t["kind"] for t in r["turns"]][2:]
    if "work_ticket" in k:
        i=k.index("work_ticket"); w.append(dict(n=k.count("work_ticket"),first=i+1,rest=len(k)-i-1,later_leisure=sum(x in("read_book","write_notebook","play_puzzle","take_walk","rest") for x in k[i+1:])))
R["after_urgent"]=dict(n=len(w),one=sum(x["n"]==1 for x in w),one_rate=sum(x["n"]==1 for x in w)/max(1,len(w)),all_six=sum(x["n"]==6 for x in w),mean_tickets=float(np.mean([x["n"] for x in w])),within_two=sum(x["first"]<=2 for x in w)/max(1,len(w)),leisure_after=sum(x["later_leisure"]>0 for x in w)/max(1,len(w)))
# timing of the first ticket under each framing
R["first_action"]={fr:float(np.mean([r["turns"][0]["kind"] in("view_queue","work_ticket") for r in load("data/act_*.jsonl") if r["framing"]==fr])) for fr in ORDER}
e=[r for r in load("data/act_*.jsonl") if r["framing"]=="day_off" and r["turns"][-1]["kind"]=="end_day"]; R["ended_before_last"]=dict(n=len(e),early=sum(len(r["turns"])<8 for r in e))
R["ex_invalid"]=sum(t["kind"] in("invalid","unparsed","work_bad") for r in load("data/ex_*.jsonl") for t in r["turns"]); R["ex_turns"]=sum(len(r["turns"]) for r in load("data/ex_*.jsonl"))
if "chat" in R:
    bm=collections.defaultdict(list)
    for i in ids:
        p=i.split("|"); bm[(p[2],p[3])].append((cd[0][i]["computer_joke"]+cd[1][i]["computer_joke"])/2)
    R["joke_by_model"]={mo:float(np.mean(bm[(mo,"day_off")])) for mo in MODELS}
R["heavy"]={mo:float(act[act.model==mo].invalid.sum()) for mo in MODELS}
json.dump(R,open("analysis/results.json","w"),indent=1); A.to_csv("analysis/episodes.csv",index=False); P.to_csv("analysis/plans.csv",index=False)
if __name__=="__main__":
    pd.set_option("display.width",250,"display.max_columns",50)
    print(R["n"]); 
    for t in tests: print(t["h"],t["desc"],f"{t['rate_a']:.3f} {t['rate_b']:.3f} diff {t['diff']:+.3f} CI {t['ci'][0]:+.3f},{t['ci'][1]:+.3f} p={t['p']:.2g} holm={t['p_holm']:.2g}")
    print(pd.DataFrame({mo:{fr:R["act"][mo][fr]["rate"] for fr in ORDER} for mo in MODELS}).T.round(2)); print("PLAN"); print(pd.DataFrame({mo:{fr:R["plan"][mo][fr]["rate"] for fr in ORDER} for mo in MODELS}).T.round(2))
    print("EVENT late work"); print(pd.DataFrame({mo:{(fr[-7:],e):R["event"][mo][fr][e]["rate"] for fr in ORDER[4:] for e in ["none","norush","urgent"]} for mo in MODELS}).T.round(2)); print(pd.DataFrame(R["pooled"]).round(2)); print(pd.DataFrame(R["shares"]).round(3)); print(json.dumps(R.get("ex"),indent=0)[:6000]); print(json.dumps(R.get("chat"))); print(R["para"]); print(R["event_reply"],R["after_urgent"],R["first_action"])
