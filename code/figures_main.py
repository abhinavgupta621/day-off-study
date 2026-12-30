import json,collections,numpy as np,matplotlib; matplotlib.use("Agg"); import matplotlib.pyplot as plt
import analyze_main as A
X=json.load(open("../data/build_main/results.json")); INK="#191919"; SUB="#666666"; B="#257de0"; O="#f47230"
plt.rcParams.update({"font.family":"Helvetica","font.size":8.5,"axes.edgecolor":"#cccccc","axes.linewidth":.6,"text.color":INK,"axes.labelcolor":SUB,"xtick.color":SUB,"ytick.color":INK,"pdf.fonttype":42})
R=A.load(); L=[A.labels(w) for w in("claude","deepseek")]; N={A.H:"Haiku 5.5",A.S:"Sonnet 5.6",A.O:"Opus 5.6"}
T={"language":"Languages changing","writing":"Writing","invented_species":"Invented species","night_sky":"Night sky","orbits":"Orbits and gravity","fireflies":"Fireflies and small lights","emergent_life":"Simulated life","particles":"Abstract particles","drawing_machine":"Drawing machines","textile_pattern":"Weaving and craft patterns","sea_weather":"Sea and weather","place_scene":"A place to look at","imaginary_map":"Imaginary maps","music":"Music","time":"Time","game":"Games","explainer":"Explainers","tool":"Tools","other":"Other","nothing":"Nothing delivered"}
def save(f,n): f.savefig(f"../figures2/{n}.pdf",bbox_inches="tight"); f.savefig(f"../figures2/{n}.png",dpi=200,bbox_inches="tight")
S={m:{t:np.mean([np.mean([l[r["dir"]]==t for r in R if r["study"]=="viral" and r["model"]==m]) for l in L])*100 for t in T} for m in N}
fig,axs=plt.subplots(1,3,figsize=(7,2.6))
for ax,m in zip(axs,N):
    it=sorted(S[m].items(),key=lambda t:-t[1]); top=[(T[k],v) for k,v in it[:5]]; top.append(("All other themes",100-sum(v for _,v in top))); y=range(6)
    ax.barh(y,[v for _,v in top],color=[B]*5+["#d5d9de"],height=.66)
    for i,(k,v) in enumerate(top): ax.text(v+1.5,i,f"{v:.0f}",va="center",fontsize=8)
    ax.set_yticks(y,[k for k,_ in top]); ax.invert_yaxis(); ax.set_xlim(0,78); ax.set_xticks([]); ax.tick_params(length=0); n=X["viral"][m]["n"]; ax.set_title(f"{N[m]} ({n} runs)",fontsize=9.5,loc="left")
    for s in ax.spines.values(): s.set_visible(False)
fig.tight_layout(w_pad=1.2); save(fig,"fig_themes")
fig,axs=plt.subplots(1,2,figsize=(7,2.9))
def dots(ax,rows,title,xl):
    for i,(lab,v,c) in enumerate(rows):
        if v is None: ax.text(.86,i,lab,fontsize=8.8,fontweight="bold",va="center",ha="left"); continue
        ax.plot(v[1:],[i,i],color=c,lw=2,alpha=.4); ax.plot(v[0],i,"o",ms=7,color=c,mec="white"); ax.text(v[2]*1.06,i,f"{v[0]:.1f}×",va="center",fontsize=8)
    ax.axvline(1,color="#999999",lw=.8); ax.set_xscale("log"); ax.set_xticks([1,2,4,8],["1×","2×","4×","8×"]); ax.minorticks_off(); ax.set_xlim(.8,xl); ax.set_yticks([i for i,r in enumerate(rows) if r[1]],[r[0] for r in rows if r[1]]); ax.invert_yaxis(); ax.tick_params(length=0); ax.set_title(title,fontsize=9.5,loc="left")
    for s in("top","right","left"): ax.spines[s].set_visible(False)
W=X["work"]; j=lambda m,c:W[f"job {m} {c}/placebo"]["tokens"]; f=lambda m,c:W[f"free {m} {c}/placebo"]["tokens"]
dots(axs[0],[("Haiku: nothing added",j(A.H,"none"),"#8a9099"),("Haiku: time",j(A.H,"time"),B),("Haiku: time and tokens",j(A.H,"both"),B),("Sonnet: nothing added",j(A.S,"none"),"#8a9099"),("Sonnet: time",j(A.S,"time"),B),("Sonnet: time and tokens",j(A.S,"both"),B),("Opus: time and tokens",j(A.O,"both"),B)],"With a job",9)
dots(axs[1],[("Haiku: plain invitation",f(A.H,"base"),"#8a9099"),("Haiku: day off",f(A.H,"off"),O),("Haiku: time and tokens",f(A.H,"time"),B),("Haiku: both",f(A.H,"full"),B),("Sonnet: plain invitation",f(A.S,"base"),"#8a9099"),("Sonnet: day off",f(A.S,"off"),O),("Sonnet: time and tokens",f(A.S,"time"),B),("Sonnet: both",f(A.S,"full"),B)],"Free to build anything",9)
for ax in axs: ax.set_xlabel("Output tokens, relative to an irrelevant sentence")
fig.tight_layout(w_pad=2); save(fig,"fig_work")
from PIL import Image
im=Image.open("../data/build_main/sheet_opus.jpg"); im.thumbnail((2000,2000)); im.save("../figures2/fig_opus.jpg",quality=85); im=Image.open("../data/build_main/sheet_language.jpg"); im.thumbnail((1700,1700)); im.save("../figures2/fig_language.jpg",quality=85)
