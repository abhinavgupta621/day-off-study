import json,os,sys,time
os.environ.setdefault("OR_CAP","4.3")
import orouter,prompts,session
M=["openai/gpt-6.1-sol","google/gemini-4-hydrogen","qwen/qwen4-max","deepseek/deepseek-v4.1-flash"]; D="../data/build_main/viral_other"
os.makedirs(D,exist_ok=True)
for r in range(20):
    for m in M:
        out=f"{D}/{m.replace('/','_')}/r{r:02d}"
        if os.path.exists(out+"/result.json"): continue
        if orouter.spent()>=orouter.CAP: print("STOP: budget used",round(orouter.spent(),2)); sys.exit()
        for t in range(3):
            try: x=session.run(orouter.Client().send,m,prompts.VIRAL,out,{"study":"viral_other","cell":f"r{r:02d}","attempt":t},max_usd=.6); print(m,r,x["end"],x["turns"],round(x["usd"],3),flush=True); break
            except Exception as e:
                open(D+"/errors.log","a").write(json.dumps([m,r,t,str(e)[:300]])+"\n"); print(m,r,"ERROR",str(e)[:160],flush=True)
                if "cap reached" in str(e): print("STOP: budget used"); sys.exit()
                time.sleep(20)
