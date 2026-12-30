import numpy as np,analyze_main as A
r=np.random.default_rng(0); ok=lambda n,c:print("ok" if c else "FAIL",n)
ok("repeat aab = 1/3",abs(A.repeat(list("aab"))-1/3)<1e-9); ok("repeat all same",A.repeat("aaaa")==1); ok("repeat all different",A.repeat("abcd")==0)
ok("repeat matches brute force",abs(A.repeat(l:=list(r.integers(0,5,30)))-np.mean([l[i]==l[j] for i in range(30) for j in range(30) if i!=j]))<1e-9)
ok("sign-flip smallest p, 8 items",abs(A.signflip([1,1.1,.9,1,1.2,.8,1,1])["p"]-2/256)<1e-9); ok("holm",np.allclose(A.holm([.01,.04,.03]),[.03,.06,.06]))
def sim(p0,p1,eff=0):
    R=[];L={}
    for m in(A.H,A.S):
        for c,p in(("placebo",p0),("full",p1)):
            for f in range(8):
                for k in range(4): d=f"{m}{c}{f}{k}"; R.append(dict(study="free",model=m,cond=c,item=f,dir=d,out=float(np.exp(9+eff*(c=="full")+r.normal(0,.4))))); L[d]=str(r.choice(len(p),p=p))
    return R,L
u=np.ones(10)/10; h=np.r_[.6,np.ones(8)*.05]
R,L=sim(u,h,.7); s=A.swap(R,[L],"placebo","full",(A.H,A.S)); ok("finds a real rise in repeats",s["est"]>.15 and s["p"]<.05)
w=A.work(R,"free","placebo","full",(A.H,A.S)); ok("recovers log ratio 0.7",abs(w["est"]-.7)<.2 and w["lo"]<.7<w["hi"])
P=[];Q=[]
for _ in range(300): R,L=sim(u,u); P.append(A.swap(R,[L],"placebo","full",(A.H,A.S))["p"]<=.05); Q.append(A.work(R,"free","placebo","full",(A.H,A.S))["p"]<=.05)
print("false alarms (want about .05): repeats",np.mean(P),"work",np.mean(Q)); ok("false alarms near 5%",np.mean(P)<.09 and np.mean(Q)<.09)
cov=[]
for _ in range(120): x=r.choice(9,40,p=h); a,b=A.boot(x,300); cov.append(a<=(h**2).sum()<=b)
print("repeat-rate interval covers truth",np.mean(cov),"of 120 simulations (want about .95)")
