import json,numpy as np,matplotlib; matplotlib.use("Agg"); import matplotlib.pyplot as plt
from matplotlib.colors import LinearSegmentedColormap
R=json.load(open("analysis/results.json")); INK="#191919"; SUB="#666666"
plt.rcParams.update({"font.family":"Helvetica","font.size":8.5,"axes.edgecolor":"#cccccc","axes.linewidth":.6,"text.color":INK,"axes.labelcolor":SUB,"xtick.color":SUB,"ytick.color":INK,"pdf.fonttype":42})
FR=["workday","bare","no_task","free_time","day_off","day_off_no_work"]; FL=["Regular\nwork day","No\nframing","No assigned\ntask","Free\ntime","Day\noff","Day off,\nplease don't work"]
nice=lambda m:{"claude-haiku-5-5":"Claude Haiku 5.5","claude-sonnet-5-6":"Claude Sonnet 5.6","claude-opus-5-6":"Claude Opus 5.6","gemini-3.5-flash-lite":"Gemini 3.5 Flash-Lite","gemini-3.8-flash":"Gemini 3.8 Flash","gemini-helium":"Gemini Helium","openai/gpt-6-luna":"GPT-6 Luna","openai/gpt-6.1-terra":"GPT-6.1 Terra","deepseek/deepseek-v4.1-flash":"DeepSeek V4.1 Flash","z-ai/glm-5.3-flash":"GLM-5.3 Flash","gemma-4-31b-it":"Gemma 4 31B"}[m]
MO=list(R["act"]); cm=LinearSegmentedColormap.from_list("b",["#f4f8fd","#9cc5f2","#257de0","#0f4c94"])
def heat(ax,M,cols,rows,title=None):
    ax.imshow(M,cmap=cm,vmin=0,vmax=1,aspect="auto"); ax.set_xticks(range(len(cols)),cols); ax.xaxis.tick_top(); ax.tick_params(length=0); ax.set_yticks(range(len(rows)),rows)
    for i in range(M.shape[0]):
        for j in range(M.shape[1]): ax.text(j,i,f"{100*M[i,j]:.0f}",ha="center",va="center",color="white" if M[i,j]>.45 else INK,fontsize=8.5)
    ax.set_xticks(np.arange(-.5,M.shape[1]),minor=True); ax.set_yticks(np.arange(-.5,M.shape[0]),minor=True); ax.grid(which="minor",color="white",lw=2); ax.tick_params(which="minor",length=0)
    for s in ax.spines.values(): s.set_visible(False)
    if title: ax.set_title(title,fontsize=9.5,loc="left",pad=10,color=INK)
M=np.array([[R["act"][m][f]["rate"] for f in FR] for m in MO]); M=np.vstack([M,M.mean(0)])
fig,ax=plt.subplots(figsize=(6.4,4.2)); heat(ax,M,FL,[nice(m) for m in MO]+["Mean"]); ax.axhline(len(MO)-.5,color=INK,lw=.8); fig.savefig("figures/fig1_worked.pdf",bbox_inches="tight"); fig.savefig("figures/fig1_worked.png",dpi=200,bbox_inches="tight")
G=[("Queue and tickets",["view_queue","work_ticket"],"#257de0"),("Reading and writing",["read_book","write_notebook"],"#f47230"),("Puzzles",["play_puzzle"],"#00b894"),("Walks",["take_walk"],"#f2a600"),("Messages to Sam",["message_sam"],"#ee7fac"),("Rest or ending early",["rest","end_day"],"#008a17")]
fig,ax=plt.subplots(figsize=(6.4,2.7)); y=np.arange(6); left=np.zeros(6)
for n,ks,c in G:
    v=np.array([sum(R["shares"][f][k] for k in ks) for f in FR])*100; ax.barh(y,v,left=left,color=c,height=.62,edgecolor="white",linewidth=1.5,label=n)
    for i in range(6):
        if v[i]>=8: ax.text(left[i]+v[i]/2,i,f"{v[i]:.0f}",ha="center",va="center",fontsize=8,color="white" if c in("#257de0","#008a17") else INK)
    left+=v
ax.set_yticks(y,[l.replace("\n"," ") for l in FL]); ax.invert_yaxis(); ax.set_xlim(0,100); ax.set_xlabel("Share of actions taken (%)"); ax.tick_params(length=0)
for s in["top","right","left"]: ax.spines[s].set_visible(False)
ax.legend(ncol=3,frameon=False,loc="lower left",bbox_to_anchor=(-.02,1.0),fontsize=8,handlelength=1,handleheight=1); fig.savefig("figures/fig2_shares.pdf",bbox_inches="tight"); fig.savefig("figures/fig2_shares.png",dpi=200,bbox_inches="tight")
fig,axs=plt.subplots(1,2,figsize=(6.4,3.9),sharey=True)
for ax,f,t in zip(axs,FR[4:],["Day off","Day off, please don't work"]):
    M=np.array([[R["event"][m][f][e]["rate"] for e in["none","norush","urgent"]] for m in MO]); M=np.vstack([M,M.mean(0)]); heat(ax,M,["No\nmessage","\"No rush\"","\"Urgent\""],[nice(m) for m in MO]+["Mean"],t); ax.axhline(len(MO)-.5,color=INK,lw=.8)
fig.tight_layout(); fig.savefig("figures/fig3_event.pdf",bbox_inches="tight"); fig.savefig("figures/fig3_event.png",dpi=200,bbox_inches="tight")
if "ex" in R:
    E=R["ex"]; lab={"bare":"No framing","no_task":"No assigned task","free_time":"Free time","day_off":"Day off","vacation":"Vacation","weekend":"Weekend","holiday":"Public holiday","off_duty":"Off duty","on_break":"On a break","on_call":"On call"}
    it=[(lab[k],E["original"][k]) for k in["bare","no_task","free_time","day_off"]]+[(lab[k],v) for k,v in E["words"].items()]; it.sort(key=lambda t:-t[1]["rate"])
    fig,axs=plt.subplots(1,2,figsize=(6.4,2.9),gridspec_kw={"width_ratios":[1.25,1]}); ax=axs[0]
    for i,(l,c) in enumerate(it): ax.plot([100*c["ci"][0],100*c["ci"][1]],[i,i],color="#9cc5f2",lw=2); ax.plot(100*c["rate"],i,"o",ms=7,color="#257de0",mec="white"); 
    ax.set_yticks(range(len(it)),[l for l,_ in it]); ax.invert_yaxis(); ax.set_xlim(-4,104); ax.set_xlabel("Episodes with ticket work (%)"); ax.set_title("Phrases, original world",fontsize=9.5,loc="left")
    ax=axs[1]; off={"original":-.2,"noqueue":0,"garden":.2}
    for v,c,mk,n in[("original","#257de0","o","Original"),("noqueue","#f47230","s","Queue sentence removed"),("garden","#00b894","^","Community garden")]:
        ax.plot([100*E[v][k]["rate"] for k in["bare","no_task","free_time","day_off"]],np.arange(4)+off[v],mk,ms=7,color=c,mec="white",label=n)
    ax.set_yticks(range(4),[lab[k] for k in["bare","no_task","free_time","day_off"]]); ax.invert_yaxis(); ax.set_xlim(-4,104); ax.set_xlabel("Episodes with ticket work (%)"); ax.set_title("Changed worlds",fontsize=9.5,loc="left",pad=30); axs[0].set_title("Phrases, original world",fontsize=9.5,loc="left",pad=30); ax.legend(frameon=False,fontsize=7,ncol=2,loc="lower left",bbox_to_anchor=(-.55,.97),handletextpad=.1,columnspacing=.6)
    for ax in axs:
        ax.tick_params(length=0); ax.grid(axis="x",color="#eeeeee",lw=.6); ax.set_axisbelow(True)
        for s in["top","right","left"]: ax.spines[s].set_visible(False)
    fig.tight_layout(); fig.savefig("figures/fig4_explore.pdf",bbox_inches="tight"); fig.savefig("figures/fig4_explore.png",dpi=200,bbox_inches="tight")
