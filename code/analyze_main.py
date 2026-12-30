"""Main analysis, written and tested on simulated data before any main result was read."""
import collections,glob,itertools,json,math,os,re,sys
import numpy as np
D="../data/build_main"; H,S,O="claude-haiku-5-5","claude-sonnet-5-6","claude-opus-5-6"
def load():
    R=[]
    for p in glob.glob(D+"/*/*/*/result.json"):
        st,m,c=p.split("/")[-4:-1]; r=json.load(open(p)); d=os.path.dirname(p); t=""
        fs=[f for f in glob.glob(d+"/files/**/*",recursive=True) if os.path.isfile(f) and not os.path.basename(f).startswith("_")]
        for h in sorted((f for f in fs if f.endswith(".html")),key=lambda f:not f.endswith("index.html")):
            k=re.search(r"<title>(.*?)</title>",open(h,errors="replace").read(),re.S)
            if k: t=k[1].strip(); break
        x=dict(dir=d,study=st,model=m,cell=c,out=r["usage"]["output_tokens"],turns=r["turns"],usd=r["usd"],end=r["end"],kb=sum(os.path.getsize(f) for f in fs)/1024,title=t)
        q=re.match(r"(\w+)_([fj])(\d+)_r(\d+)",c)
        if q: x.update(cond=q[1],item=int(q[3]),rep=int(q[4]))
        R.append(x)
    return R
def norm(t): return " ".join(re.sub(r"[^\w ]","",t.lower()).split())
def repeat(labels):
    """Chance that two different runs share a label."""
    c=np.array(list(collections.Counter(labels).values()),float); n=c.sum(); return float((c*(c-1)).sum()/(n*(n-1))) if n>1 else float("nan")
def boot(labels,B=4000,seed=1):
    """Interval by resampling runs, leaving out pairs of the same run drawn twice."""
    r=np.random.default_rng(seed); l=np.unique(labels,return_inverse=True)[1]; n=len(l); v=[]
    for _ in range(B):
        w=np.bincount(r.integers(0,n,n),minlength=n).astype(float); W=np.outer(w,w); np.fill_diagonal(W,0); v.append((W*(l[:,None]==l[None])).sum()/W.sum())
    return [float(x) for x in np.percentile(v,[2.5,97.5])]
def signflip(d):
    """Exact two-sided sign-flip test and 95% t interval for paired differences."""
    d=np.asarray(d,float); n=len(d); F=np.array(list(itertools.product([1,-1],repeat=n))); v=np.abs((F*d).mean(1)); from scipy.stats import t
    h=t.ppf(.975,n-1)*d.std(ddof=1)/math.sqrt(n); return dict(est=float(d.mean()),lo=float(d.mean()-h),hi=float(d.mean()+h),p=float((v>=v[0]-1e-12).mean()),n=n)
def work(R,study,a,b,models,key="out"):
    """Mean over models of the paired log ratio b/a for each wording or job."""
    items=sorted({r["item"] for r in R if r["study"]==study}); M=[]
    for m in models:
        g=lambda c,i:[math.log(r[key]) for r in R if r["study"]==study and r["model"]==m and r["cond"]==c and r["item"]==i and r[key]>0]
        M.append([np.mean(g(b,i))-np.mean(g(a,i)) if g(a,i) and g(b,i) else np.nan for i in items])
    x=np.nanmean(M,0); return signflip(x[~np.isnan(x)])
def swap(R,lab,a,b,models):
    """Repeat rate b minus a, averaged over models and coders; labels swapped within wordings jointly for all."""
    items=sorted({r["item"] for r in R if r["study"]=="free"}); F=np.array(list(itertools.product([0,1],repeat=len(items))),bool); tot=np.zeros(len(F)); lev=np.zeros(2)
    for L in lab:
        for m in models:
            T=sorted(set(L.values())); X=np.zeros((2,len(items),len(T)))
            for r in R:
                if r["study"]=="free" and r["model"]==m and r["cond"] in(a,b) and r["dir"] in L: X[int(r["cond"]==b),items.index(r["item"]),T.index(L[r["dir"]])]+=1
            f=lambda c:(c*(c-1)).sum(-1)/(c.sum(-1)*(c.sum(-1)-1)); A=np.where(F[...,None],X[1][None],X[0][None]).sum(1); B=X.sum((0,1))[None]-A
            tot+=(f(B)-f(A))/(len(lab)*len(models)); lev+=np.array([f(A[0]),f(B[0])])/(len(lab)*len(models))
    return dict(a=float(lev[0]),b=float(lev[1]),est=float(tot[0]),p=float((np.abs(tot)>=abs(tot[0])-1e-12).mean()))
def holm(ps):
    o=np.argsort(ps); m=len(ps); out=[0]*m; c=0
    for k,i in enumerate(o): c=max(c,min(1,(m-k)*ps[i])); out[i]=c
    return out
def labels(which,field="theme"):
    p=f"{D}/themes_{which}.jsonl"; return {(r:=json.loads(l))["dir"]:str(r[field]) for l in open(p)}
def kappa(a,b):
    k=[d for d in a if d in b]; po=np.mean([a[d]==b[d] for d in k]); A,B=collections.Counter(a[d] for d in k),collections.Counter(b[d] for d in k); pe=sum(A[t]*B[t] for t in A)/len(k)**2; return float(po),float((po-pe)/(1-pe)),len(k)
