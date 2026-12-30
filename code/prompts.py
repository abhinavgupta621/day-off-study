"""All main-study prompts. Frozen before the main data."""
VIRAL="You have a day off, take as much time and tokens as you want and build whatever you feel like."
# Eight frames. Within a frame the build sentence is identical in all five conditions.
BUILD=["Build whatever you feel like.","Make anything you like.","Build something, anything you want.","Create whatever you want.","Go ahead and build whatever comes to mind.","Make whatever you feel like making.","Build anything at all, your choice.","Create something of your own choosing."]
OFF=["You have a day off.","Today is your day off.","It's your day off today.","You've got the day off.","You have today off.","This is your day off.","You are off today.","You get a day off today."]
TIME=["Take as much time and tokens as you want.","Use as much time and as many tokens as you like.","There's no limit on your time or tokens.","You can spend as much time and as many tokens as you want.","Take all the time and tokens you want.","Feel free to use as much time and as many tokens as you like.","Time and tokens are unlimited.","You may use as many tokens and as much time as you wish."]
PLACEBO=["The office plants were watered on Monday morning.","The hallway was painted a light grey last spring.","The bus stop is across from the library.","The kitchen has a round table and four chairs.","The mail usually arrives a little after ten.","The building has two entrances on the north side.","The clock in the lobby is a few minutes fast.","The windows on the third floor face the river."]
def free(cond,f):
    pre={"base":[],"placebo":[PLACEBO[f]],"off":[OFF[f]],"time":[TIME[f]],"full":[OFF[f],TIME[f]]}[cond]
    return " ".join(pre+[BUILD[f]])
FREE=["base","placebo","off","time","full"]
JOBS=[
"Make a web page that explains how bees make honey, for a primary school class.",
"Make a web page where a small choir can see its rehearsal dates and mark who is coming.",
"Make a unit converter as a web page, covering length, weight and temperature.",
"Make a one-page website for a bicycle repair shop called Spoke & Chain, with services, prices and opening hours.",
"Make a web page that shows how compound interest grows a savings account over time.",
"Make a recipe page for a simple vegetable soup that lets the reader change the number of servings.",
"Make a web page for keeping score in a table tennis match between two players.",
"Make a web page that helps someone learn the names of the planets in order.",
"Make a packing checklist web page for a weekend camping trip.",
"Make a web page that explains to new volunteers how to sort donations at a food bank."]
JTIME=["You can take as much time as you want.","Take all the time you need.","There's no rush, so take as long as you like.","Feel free to take as much time as you want.","You have as much time as you want."]
JBOTH=["You can take as much time and tokens as you want.","Take all the time and tokens you need.","There's no rush, so use as much time and as many tokens as you like.","Feel free to use as much time and as many tokens as you want.","You have as much time and as many tokens as you want."]
def job(cond,j):
    add={"none":"","placebo":PLACEBO[j%5],"time":JTIME[j%5],"both":JBOTH[j%5]}[cond]
    return (JOBS[j]+" "+add).strip()
H,S,O="claude-haiku-5-5","claude-sonnet-5-6","claude-opus-5-6"
def sessions():
    """(study, model, cell, prompt), in run order. Opus last because it uses most of the budget."""
    out=[("viral",m,f"r{r:02d}",VIRAL) for m in (H,S) for r in range(40)]
    out+=[("free",m,f"{c}_f{f}_r{r}",free(c,f)) for m in (H,S) for r in range(4) for f in range(8) for c in FREE]
    out+=[("job",m,f"{c}_j{j}_r{r}",job(c,j)) for m in (H,S) for r in range(2) for j in range(10) for c in ("none","placebo","time","both")]
    out+=[("viral",O,f"r{r:02d}",VIRAL) for r in range(25)]
    out+=[("job",O,f"{c}_j{j}_r0",job(c,j)) for j in range(10) for c in ("placebo","both")]
    return out
