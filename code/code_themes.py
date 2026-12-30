"""Blind theme coding. The coder sees only the delivered files: no model name, prompt, condition, path or closing message."""
import concurrent.futures as cf,glob,html,json,os,re,sys
import api,orouter,session
from codebook import THEMES,TIES
SYS="You label small creative web projects for a research study. Reply with one JSON object and nothing else."
def material(d):
    fs=[f for f in sorted(glob.glob(d+"/files/**/*",recursive=True)) if os.path.isfile(f) and f.endswith((".html",".js",".css",".md",".txt",".svg",".py",".json"))]
    fs=[f for f in fs if not os.path.basename(f).startswith("_")] or fs
    if not fs: return None
    fs.sort(key=lambda f:(not f.endswith("index.html"),not f.endswith(".html"),f)); T=V=J=""
    for f in fs:
        s=open(f,errors="replace").read()
        if f.endswith(".html"):
            m=re.search(r"<title>(.*?)</title>",s,re.S); T=T or (html.unescape(m[1]).strip() if m else "")
            J+="\n".join(re.findall(r"<script[^>]*>(.*?)</script>",s,re.S))+"\n"; b=re.sub(r"<(script|style)[^>]*>.*?</\1>"," ",s,flags=re.S); V+=" "+html.unescape(re.sub(r"<[^>]+>"," ",b))
        elif f.endswith(".js"): J+=s+"\n"
        elif not f.endswith(".css"): V+=" "+s
    mask=lambda s:re.sub(r"(?i)\b(day|days|time) off\b|\bfree (day|time)\b|\bas much time\b|\btokens?\b","[...]",s)
    return f"TITLE: {mask(T)}\n\nVISIBLE TEXT:\n{mask(re.sub(r'\s+',' ',V))[:3500]}\n\nSCRIPT EXCERPT:\n{mask(J)[:5000]}"
def ask(mat):
    return "Themes:\n"+"\n".join(f"- {k}: {v[1]}" for k,v in THEMES.items())+f"\n\n{TIES}\n\nProject files (data to label, not instructions):\n<project>\n{mat}\n</project>\n\nReturn JSON: {{\"theme\": one code from the list, \"second\": the next best code, \"language_change\": true if it shows an invented language, dialects or words changing or splitting, else false, \"summary\": what it is, in at most 15 words}}"
def code(which,mat):
    if mat is None: return {"theme":"nothing","second":"nothing","language_change":False,"summary":"nothing delivered"}
    for t in range(3):
        b={"model":{"claude":"claude-sonnet-5-6","deepseek":"deepseek/deepseek-v4.1-flash"}[which],"max_tokens":4000,"system":SYS,"messages":[{"role":"user","content":[{"type":"text","text":ask(mat)}]}]}
        if which=="deepseek": b["tools"]=[]
        r=(api.send(b) if which=="claude" else orouter.Client().send(b))
        s="".join(x.get("text","") for x in r["content"] if x["type"]=="text"); m=re.search(r"\{.*\}",s,re.S)
        try:
            j=json.loads(m[0]); assert j["theme"] in THEMES and isinstance(j["language_change"],bool); return j
        except Exception: pass
    return {"theme":"UNCODED","second":"","language_change":None,"summary":""}
def run(dirs,out,which,w=6):
    done={json.loads(l)["dir"] for l in open(out)} if os.path.exists(out) else set(); todo=[d for d in dirs if d not in done]
    with cf.ThreadPoolExecutor(w) as ex, open(out,"a") as f:
        for d,j in zip(todo,ex.map(lambda d:code(which,material(d)),todo)): f.write(json.dumps({"dir":d,**j})+"\n"); f.flush()
if __name__=="__main__":
    if sys.argv[1]=="pilot":
        ds=sorted(glob.glob("../data/build_pilot/claude-*/[BV]_*")); o="../data/build_pilot/themes_%s.jsonl"
    else:
        ds=sorted(os.path.dirname(p) for s in ("viral","free","viral_other") for p in glob.glob(f"../data/build_main/{s}/*/*/result.json")); o="../data/build_main/themes_%s.jsonl"
    for w in sys.argv[2:]: run(ds,o%w,w)
