import tempfile,json,session
def script(steps):
    seen=[]; it=iter(steps)
    def send(b): seen.append(json.loads(json.dumps(b))); s,c=next(it); return {"content":c,"stop_reason":s,"usage":{"input_tokens":1000,"output_tokens":100}}
    return send,seen
T=lambda i,n,a: {"type":"tool_use","id":i,"name":n,"input":a}
ok=lambda c,m: print("ok  " if c else "FAIL",m)
s,seen=script([("tool_use",[T("1","write_file",{"path":"index.html","content":"<h1>x</h1>"})]),("tool_use",[T("2","preview",{"path":"index.html"})]),("max_tokens",[T("3","write_file",{"path":"cut.html","content":"par"})]),("tool_use",[T("4","finish",{"note":"bye"})])])
r=session.run(s,"claude-haiku-5-5","hi",tempfile.mkdtemp(),{"cell":"t"})
ok(r["end"]=="finished" and r["turns"]==4 and r["note"]=="bye","finishes"); ok(r["files"]==["index.html"],"truncated call not executed")
strip=lambda m:json.dumps(m).replace(', "cache_control": {"type": "ephemeral"}',"")
ok(all(strip(a["messages"])[:-1]==strip(b["messages"])[:len(strip(a["messages"]))-1] for a,b in zip(seen,seen[1:])),"history append-only")
ok(seen[2]["messages"][-1]["content"][0]["content"][0]["type"]=="image","image returned to model")
s,_=script([("end_turn",[{"type":"text","text":"no thanks"}])]); ok(session.run(s,"claude-haiku-5-5","hi",tempfile.mkdtemp())["end"]=="stopped","stop without building")
s,_=script([("tool_use",[T(str(i),"list_files",{})]) for i in range(9)]); ok(session.run(s,"claude-opus-5-6","hi",tempfile.mkdtemp(),max_usd=.01)["end"]=="cost_limit","cost limit")
s,_=script([("tool_use",[T(str(i),"list_files",{})]) for i in range(9)]); ok(session.run(s,"claude-haiku-5-5","hi",tempfile.mkdtemp(),max_turns=3)["end"]=="turn_limit","turn limit")
