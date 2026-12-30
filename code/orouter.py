"""OpenRouter transport: same session loop, messages translated to the chat-completions format.
Difference from the Claude runs: tool messages cannot carry images there, so a preview image follows as a user message."""
import fcntl,json,os,sys,time,threading,urllib.error,urllib.request
import api
CAP=float(os.environ.get("OR_CAP","4.5")); LEDGER="../data/build_pilot/or_spend.json"; _l=threading.Lock()
def spent(add=0):
    with _l, open(LEDGER+".lock","w") as lf:
        fcntl.flock(lf,fcntl.LOCK_EX)
        v=(json.load(open(LEDGER)) if os.path.exists(LEDGER) else 0)+add
        if add: json.dump(v,open(LEDGER,"w"))
        return v
STOP={"stop":"end_turn","tool_calls":"tool_use","length":"max_tokens","content_filter":"refusal"}
class Client:
    """One per session: keeps the raw assistant messages so reasoning details are returned unchanged."""
    def __init__(s): s.raw=[]
    def convert(s,body):
        out=[{"role":"system","content":body["system"]}]; k=0
        for m in body["messages"]:
            if m["role"]=="assistant": out.append(s.raw[k]); k+=1; continue
            imgs=[]
            for b in m["content"]:
                if b["type"]=="text": out.append({"role":"user","content":b["text"]})
                else:
                    out.append({"role":"tool","tool_call_id":b["tool_use_id"],"content":"\n".join(x["text"] for x in b["content"] if x["type"]=="text") or "(image follows)"})
                    imgs+=[x for x in b["content"] if x["type"]=="image"]
            if imgs: out.append({"role":"user","content":[{"type":"text","text":"Preview screenshot:"}]+[{"type":"image_url","image_url":{"url":f"data:{i['source']['media_type']};base64,{i['source']['data']}"}} for i in imgs]})
        return out
    def send(s,body):
        if spent()>=CAP: raise RuntimeError("OpenRouter pilot cap reached")
        b={"model":body["model"],"max_tokens":body["max_tokens"],"messages":s.convert(body),"usage":{"include":True},"stream":False,
           "tools":[{"type":"function","function":{"name":t["name"],"description":t["description"],"parameters":t["input_schema"]}} for t in body["tools"]]}
        o,tok=api._open(); data=json.dumps({"provider":"openrouter","body":b}).encode()
        for i in range(5):
            try:
                with o.open(urllib.request.Request(os.environ["RELAY_URL"],data,{"Content-Type":"application/json","x-relay-token":tok}),timeout=780) as r: d=json.loads(r.read())
                if "choices" in d and d["choices"][0].get("finish_reason")!="error": break
                err=str(d)[:300]
            except urllib.error.HTTPError as e:
                err=f"HTTP {e.code} "+e.read()[:300].decode(errors="replace")
                if e.code not in(408,429,500,502,503,504,524,529): raise RuntimeError(err)
            except (urllib.error.URLError,TimeoutError,ConnectionError,OSError,ValueError) as e: err=str(e)
            if i==4: raise RuntimeError(err)
            time.sleep(4*2**i)
        c=d["choices"][0]; m=c["message"]; u=d.get("usage",{}); usd=u.get("cost") or 0; spent(usd)
        s.raw.append({k:v for k,v in m.items() if k in("role","content","tool_calls","reasoning_details") and v is not None}); s.raw[-1].setdefault("content","")
        con=[{"type":"text","text":m["content"]}] if m.get("content") else []; bad=False
        for t in m.get("tool_calls") or []:
            try: a=json.loads(t["function"]["arguments"] or "{}"); assert isinstance(a,dict)
            except Exception: a={}; bad=True
            con.append({"type":"tool_use","id":t["id"],"name":t["function"]["name"],"input":a})
        sr=STOP.get(c.get("finish_reason"),c.get("finish_reason"))
        if m.get("tool_calls") and sr=="end_turn": sr="tool_use"
        if bad and sr!="max_tokens": sr="bad_json"
        return {"content":con,"stop_reason":sr,"provider":d.get("provider"),"usage":{"input_tokens":u.get("prompt_tokens",0),"output_tokens":u.get("completion_tokens",0),"usd":usd}}
