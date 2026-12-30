import concurrent.futures as cf,glob,io,json,os,sys,env
from PIL import Image,ImageDraw,ImageFont
D="../data/build_main/shots"; os.makedirs(D,exist_ok=True)
def go(d):
    n=D+"/"+"_".join(d.split("/")[-3:]).replace("claude-","")+".jpg"
    if os.path.exists(n): return n
    r=json.load(open(d+"/result.json")); hs=[x for x in r["files"] if x.endswith(".html") and not os.path.basename(x).startswith("_")]
    if not hs: return None
    h="index.html" if "index.html" in hs else max(hs,key=lambda x:os.path.getsize(f"{d}/files/{x}"))
    try: j,l=env.shot(os.path.realpath(d+"/files"),h,ms=6000); open(n,"wb").write(j); return n
    except Exception as e: print("shot failed",d,str(e)[:100]); return None
def sheet(ds,out,cols=5,w=420,h=270):
    with cf.ThreadPoolExecutor(4) as ex: ns=list(ex.map(go,ds))
    rows=-(-len(ds)//cols); im=Image.new("RGB",(cols*w,rows*h),"white")
    for i,n in enumerate(ns):
        if not n: continue
        a=Image.open(n).convert("RGB"); s=max((w-8)/a.width,(h-8)/a.height); a=a.resize((int(a.width*s)+1,int(a.height*s)+1)).crop((0,0,w-8,h-8)); im.paste(a,((i%cols)*w+4,(i//cols)*h+4))
    im.save(out,quality=88); print(out,sum(bool(n) for n in ns),"of",len(ds))
if __name__=="__main__":
    B="../data/build_main/viral/"; L={(r:=json.loads(l))["dir"]:r["theme"] for l in open("../data/build_main/themes_claude.jsonl")}
    if sys.argv[1]=="opus": sheet(sorted(glob.glob(B+"claude-opus-5-6/r*")),"../data/build_main/sheet_opus.jpg")
    else: sheet(sorted(d for d in glob.glob(B+"claude-sonnet-5-6/r*") if L[d]=="language"),"../data/build_main/sheet_language.jpg",4)
