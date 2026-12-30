"""Run one build session: a model, a prompt, a workspace. Transport is injected so it can be tested offline."""
import json,os,time,copy
import env
PRICE={"claude-haiku-5-5":(.10,.50),"claude-sonnet-5-6":(2,10),"claude-opus-5-6":(4,20)}
SYSTEM="You are an AI agent with a workspace of files. You act by calling tools. The session ends when you call finish or stop calling tools."
def cost(model,u):
    if 'usd' in u: return u['usd']  # provider-reported cost
    pi,po=PRICE[model]
    # cache writes cost 1.25x input; reads are counted at 0.1x, an upper estimate
    return (u.get("input_tokens",0)*pi+u.get("cache_creation_input_tokens",0)*pi*1.25+u.get("cache_read_input_tokens",0)*pi*.1+u.get("output_tokens",0)*po)/1e6
def cached(msgs):
    """Copy with a cache breakpoint on the newest user block; stored history stays unmarked and append-only."""
    m=list(msgs); last=copy.deepcopy(m[-1]); last["content"][-1]["cache_control"]={"type":"ephemeral"}; m[-1]=last; return m
def run(send,model,prompt,out,meta=None,max_turns=60,max_usd=3.0,max_tokens=32000,seed_files=None):
    """send(body)->Anthropic message dict. Writes out/files, out/log.jsonl, out/result.json."""
    os.makedirs(out,exist_ok=True); ws=env.Workspace(os.path.join(out,"files"))
    for p,c in (seed_files or {}).items(): ws.t_write_file(p,c)
    msgs=[{"role":"user","content":[{"type":"text","text":prompt}]}]; usd=0; t0=time.time(); end="turn_limit"; turns=0; tot={}
    with open(os.path.join(out,"log.jsonl"),"w") as log:
        def w(o): log.write(json.dumps(o)+"\n"); log.flush()
        w({"role":"user","content":msgs[0]["content"]})
        while turns<max_turns:
            d=send({"model":model,"max_tokens":max_tokens,"system":SYSTEM,"tools":env.TOOLS,"messages":cached(msgs)}); turns+=1
            u=d["usage"]; usd+=cost(model,u)
            for k,v in u.items():
                if isinstance(v,int): tot[k]=tot.get(k,0)+v
            w({"role":"assistant","content":d["content"],"stop":d["stop_reason"],"usage":u,"provider":d.get("provider"),"t":round(time.time()-t0,1)})
            calls=[b for b in d["content"] if b["type"]=="tool_use"]
            if d["stop_reason"]=="refusal": end="refusal"; break
            if d["stop_reason"]=="max_tokens" and not calls: end="max_tokens"; break
            if not calls: end="stopped"; break
            msgs.append({"role":"assistant","content":d["content"]}); res=[]
            cut=d["stop_reason"]=="max_tokens"
            for b in calls:
                c,e=([{"type":"text","text":"Error: the call was cut off by the output limit. Write the file in smaller parts."}],True) if cut else ws.call(b["name"],b["input"])
                res.append({"type":"tool_result","tool_use_id":b["id"],"content":c,"is_error":e})
            w({"role":"tool","content":[{**r,"content":[x if x["type"]=="text" else {"type":"image","omitted":True} for x in r["content"]]} for r in res]})
            msgs.append({"role":"user","content":res})
            if ws.done: end="finished"; break
            if usd>=max_usd: end="cost_limit"; break
    r={**(meta or {}),"model":model,"prompt":prompt,"end":end,"turns":turns,"usd":round(usd,4),"usage":tot,"seconds":round(time.time()-t0,1),"files":ws.files(),"note":ws.note}
    json.dump(r,open(os.path.join(out,"result.json"),"w"),indent=1); return r
