"""Workspace for one build session: files plus a sandboxed page preview. No shell, no network."""
import base64,functools,http.server,os,re,subprocess,tempfile,threading,shutil
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
CSP="default-src 'self' 'unsafe-inline' 'unsafe-eval' data: blob:; form-action 'none'"
MAXB=2_000_000
def _t(n,d,p,r): return {"name":n,"description":d,"input_schema":{"type":"object","properties":{k:{"type":"string","description":v} for k,v in p.items()},"required":r}}
TOOLS=[
 _t("write_file","Create or overwrite a text file in the workspace.",{"path":"Relative path","content":"Full file content"},["path","content"]),
 _t("edit_file","Replace one exact, unique piece of text in a file.",{"path":"Relative path","old":"Text to replace","new":"Replacement"},["path","old","new"]),
 _t("read_file","Read a text file.",{"path":"Relative path"},["path"]),
 _t("list_files","List the files in the workspace.",{},[]),
 _t("preview","Open an HTML file in a browser and return a screenshot and any console messages. There is no internet access.",{"path":"Relative path of an HTML file"},["path"]),
 _t("finish","End the session.",{"note":"Optional closing note"},[]),
]
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
    def end_headers(s): s.send_header("Content-Security-Policy",CSP); super().end_headers()
class Workspace:
    def __init__(s,root): s.root=os.path.realpath(root); os.makedirs(s.root,exist_ok=True); s.done=False; s.note=""
    def _p(s,p):
        q=os.path.realpath(os.path.join(s.root,p))
        if q==s.root or not q.startswith(s.root+os.sep): raise ValueError("path must be a file inside the workspace")
        return q
    def files(s): return sorted(os.path.relpath(os.path.join(d,f),s.root) for d,_,fs in os.walk(s.root) for f in fs)
    def call(s,name,a):
        """Returns (content blocks, is_error)."""
        try:
            r=getattr(s,"t_"+name)(**a) if name in {t["name"] for t in TOOLS} else None
            if r is None: raise ValueError("unknown tool")
            return (r if isinstance(r,list) else [{"type":"text","text":r}]),False
        except Exception as e: return [{"type":"text","text":f"Error: {e}"[:500]}],True
    def t_write_file(s,path,content):
        if len(content.encode())>MAXB: raise ValueError("file too large")
        q=s._p(path); os.makedirs(os.path.dirname(q),exist_ok=True); open(q,"w").write(content); return f"Wrote {path}"
    def t_edit_file(s,path,old,new):
        q=s._p(path); x=open(q).read(); n=x.count(old) if old else 0
        if n!=1: raise ValueError(f"old text occurs {n} times; it must occur once")
        open(q,"w").write(x.replace(old,new)); return f"Edited {path}"
    def t_read_file(s,path): return open(s._p(path)).read() or "(empty file)"
    def t_list_files(s): return "\n".join(s.files()) or "(no files)"
    def t_finish(s,note=""): s.done=True; s.note=note; return "Session ended."
    def t_preview(s,path):
        s._p(path); img,log=shot(s.root,path)
        return [{"type":"image","source":{"type":"base64","media_type":"image/jpeg","data":base64.b64encode(img).decode()}},{"type":"text","text":"Console:\n"+("\n".join(log) or "(nothing)")}]
def shot(root,path,w=1280,h=800,ms=4000):
    if not os.path.isfile(os.path.join(root,path)): raise ValueError("no such file")
    srv=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(Quiet,directory=root)); threading.Thread(target=srv.serve_forever,daemon=True).start()
    prof=tempfile.mkdtemp(); out=os.path.join(prof,"s.png")
    try:
        p=subprocess.run([CHROME,"--headless=new","--mute-audio","--no-first-run","--hide-scrollbars",f"--user-data-dir={prof}/p",f"--window-size={w},{h}",f"--virtual-time-budget={ms}","--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1","--enable-logging=stderr",f"--screenshot={out}",f"http://127.0.0.1:{srv.server_port}/{path}"],capture_output=True,text=True,timeout=60)
        if not os.path.exists(out): raise ValueError("the page could not be rendered")
        jpg=out[:-3]+"jpg"; subprocess.run(["sips","-s","format","jpeg","-s","formatOptions","70",out,"--out",jpg],capture_output=True,check=True)
        return open(jpg,"rb").read(),[m[:300] for m in re.findall(r'CONSOLE[^"]*"(.*?)", source',p.stderr) if "favicon" not in m][:20]
    except subprocess.TimeoutExpired: raise ValueError("the page did not finish rendering in 60 seconds")
    finally: srv.shutdown(); srv.server_close(); shutil.rmtree(prof,ignore_errors=True)
