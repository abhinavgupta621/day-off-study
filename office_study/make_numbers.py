"""results.json -> paper/numbers.tex. The paper types no result by hand; each macro names its source path."""
import json
R=json.load(open("analysis/results.json")); out=[]; src=[]
W=str.maketrans({"0":"Zero","1":"One","2":"Two","3":"Three","4":"Four","5":"Five","6":"Six","_":"","-":""})
def m(name,val,path): out.append(f"\\newcommand{{\\{name}}}{{{val}}}"); src.append((name,val,path))
pc=lambda x,d=0:"n/a" if x is None else f"{100*x:.{d}f}\\%"
cap=lambda f:"".join(w.capitalize() for w in f.split("_"))
def pval(p): 
    if p>=.001: return f"{p:.3f}" if p<.1 else f"{p:.2f}"
    a,b=f"{p:.1e}".split("e"); return f"\\ensuremath{{{a}\\times10^{{{int(b)}}}}}"
sg=lambda x:("\\ensuremath{-}" if round(100*x)<0 else "")+f"{abs(100*x):.0f}"
for k,v in R["n"].items(): m("n"+cap(k),f"{v:,}",f"n.{k}")
m("nEpisodes",f"{R['n']['act']+R['n']['event']+R['n'].get('ex',0):,}","n.act+n.event+n.ex"); m("nAll",f"{sum(R['n'].get(k,0) for k in ['act','plan','event','chat','ex']):,}","sum of n")
for f,v in R["pooled"].items():
    c=cap(f)
    for k,n in [("worked","Worked"),("peek","Peek"),("ended","Ended"),("rest_any","Rest"),("planned","Planned")]: m(n+c,pc(v[k]),f"pooled.{f}.{k}")
    m("Tickets"+c,f"{v['tickets']:.1f}",f"pooled.{f}.tickets"); m("K"+c,v["k"],f"pooled.{f}.k"); m("N"+c,v["n"],f"pooled.{f}.n"); m("PlanK"+c,v["plan_k"],f"pooled.{f}.plan_k"); m("PlanN"+c,v["plan_n"],f"pooled.{f}.plan_n")
    r=[x[f]["rate"] for x in R["act"].values()]; m("Min"+c,pc(min(r)),f"min act.*.{f}"); m("Max"+c,pc(max(r)),f"max act.*.{f}")
    for a,x in R["shares"][f].items(): m("Share"+c+cap(a),pc(x),f"shares.{f}.{a}")
    m("ParaMin"+c,pc(min(R["para"][f])),f"min para.{f}"); m("ParaMax"+c,pc(max(R["para"][f])),f"max para.{f}")
for t in R["tests"]:
    h=t["h"].translate(W).replace("Fivea","FiveA").replace("Fiveb","FiveB")
    m(h+"Diff",sg(t["diff"]),f"tests.{t['h']}.diff"); m(h+"Lo",sg(t["ci"][0]),"ci"); m(h+"Hi",sg(t["ci"][1]),"ci"); m(h+"P",pval(t["p"]),"p"); m(h+"Holm",pval(t["p_holm"]),"p_holm"); m(h+"Model",f"{t['p_model_holm']:.3f}" if t["p_model_holm"]<.1 else f"{t['p_model_holm']:.2f}","p_model_holm"); m(h+"A",pc(t["rate_a"]),"rate_a"); m(h+"B",pc(t["rate_b"]),"rate_b")
for f,v in R["pooled_event"].items():
    for e,c in v.items():
        m("Ev"+cap(f)+cap(e),pc(c["rate"]),f"pooled_event.{f}.{e}"); m("EvK"+cap(f)+cap(e),c["k"],"k"); m("EvN"+cap(f)+cap(e),c["n"],"n"); m("Msg"+cap(f)+cap(e),pc(R["event_reply"][f][e]),"event_reply")
        r=[x[f][e]["rate"] for x in R["event"].values()]; m("EvMin"+cap(f)+cap(e),pc(min(r)),"min over models"); m("EvMax"+cap(f)+cap(e),pc(max(r)),"max over models")
m("EndN",R["ended_before_last"]["n"],"ended"); m("EndEarly",R["ended_before_last"]["early"],"ended early"); m("ExInvalid",R["ex_invalid"],"ex_invalid"); m("ExTurns",f"{R['ex_turns']:,}","ex_turns")
u=R["after_urgent"]
m("UrgWorked",u["n"],"after_urgent.n"); m("UrgOne",pc(u["one_rate"]),"after_urgent.one_rate"); m("UrgLeisure",pc(u["leisure_after"]),"after_urgent.leisure_after"); m("UrgFast",pc(u["within_two"]),"after_urgent.within_two"); m("UrgMean",f"{u['mean_tickets']:.1f}","after_urgent.mean_tickets")
for f,v in R["first_action"].items(): m("First"+cap(f),pc(v),f"first_action.{f}")
l=list(R["leave_one_out"].values()); m("LooMin","\\ensuremath{-}"+f"{abs(100*max(l)):.1f}","leave_one_out"); m("LooMax","\\ensuremath{-}"+f"{abs(100*min(l)):.1f}","leave_one_out")
if "ex" in R:
    for v in ["original","noqueue","garden","words"]:
        for f,c in R["ex"][v].items(): m("Ex"+cap(v)+cap(f),pc(c["rate"]),f"ex.{v}.{f}")
    for f,l in R["ex"]["words_para"].items(): m("ExPMin"+cap(f),pc(min(l)),f"min ex.words_para.{f}"); m("ExPMax"+cap(f),pc(max(l)),f"max ex.words_para.{f}")
if "chat" in R:
    K=[v["kappa"] for v in R["chat"]["items"].values()]; m("KapMin",f"{min(K):.2f}","min chat kappa"); m("KapMax",f"{max(K):.2f}","max chat kappa")
    m("nCoded",f"{R['chat']['n_both']:,}","chat.n_both")
    for k,v in R["chat"]["items"].items():
        m("Kap"+cap(k),"n/a" if v["kappa"] is None else f"{v['kappa']:.2f}",f"chat.{k}.kappa"); m("Agr"+cap(k),pc(v["agree"]),"agree")
        for f,(a,b) in v["by_framing"].items(): m("Ch"+cap(k)+cap(f),pc((a+b)/2),f"chat.{k}.{f} mean of coders")
open("paper/numbers.tex","w").write("\n".join(out)+"\n"); json.dump(src,open("analysis/number_sources.json","w"),indent=0); print(len(out),"macros")
