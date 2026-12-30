import concurrent.futures as cf,fcntl,json,os,sys
import api,prompts,session
CAP=float(os.environ.get("CLAUDE_CAP","84")); D="../data/build_main"; os.makedirs(D,exist_ok=True); L=D+"/spend.json"
def spent(add=0):
    with open(L+".lock","w") as lf:
        fcntl.flock(lf,fcntl.LOCK_EX); v=(json.load(open(L)) if os.path.exists(L) else 0)+add
        if add: json.dump(v,open(L,"w"))
        return v
def one(s):
    st,m,c,p=s; out=f"{D}/{st}/{m}/{c}"
    if os.path.exists(out+"/result.json"): return "skip"
    if spent()>=CAP: return "cap"
    acc=[0]
    def send(b):
        d=api.send(b); x=session.cost(m,d["usage"]); acc[0]+=x; spent(x); return d
    for t in range(2):
        try: r=session.run(send,m,p,out,{"study":st,"cell":c,"attempt":t}); return f"{st} {m[7:]} {c} {r['end']} {r['turns']} {r['usd']:.3f}"
        except Exception as e:
            open(D+"/errors.log","a").write(json.dumps([st,m,c,t,str(e)[:300]])+"\n")
            if "credit balance" in str(e): return "NO CREDIT"
    return f"ERROR {st} {m} {c}"
if __name__=="__main__":
    st,mk,w=sys.argv[1],sys.argv[2],int(sys.argv[3]); S=[s for s in prompts.sessions() if s[0]==st and mk in s[1]]
    with cf.ThreadPoolExecutor(w) as ex:
        for r in ex.map(one,S): print(r,flush=True)
    print("DONE",st,mk,len(S),"spent",round(spent(),2))
