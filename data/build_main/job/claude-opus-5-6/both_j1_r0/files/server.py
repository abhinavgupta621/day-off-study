#!/usr/bin/env python3
"""Shared server for the choir rehearsal page.

Run it from a computer or web host that stays on:

    python3 server.py            (or: PORT=9000 python3 server.py)

then open http://localhost:8000. Others on the same network use this
computer's address instead of "localhost".

Needs Python 3.8 or later and nothing else. Everything is kept in
choir-data.json next to this file; copy that file to make a backup.

There are no passwords: anyone who can reach the address can read and
change the answers, singers and dates.
"""
import json
import os
import re
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

HERE = os.path.dirname(os.path.abspath(__file__))
PAGE = os.path.join(HERE, "index.html")
DATA = os.path.join(HERE, "choir-data.json")
MAX_BODY = 1_000_000
ANSWERS = ("yes", "maybe", "no")
PARTS = ("Soprano", "Mezzo", "Alto", "Tenor", "Baritone", "Bass",
         "Director", "Accompanist", "Other")
lock = threading.Lock()


def load():
    if not os.path.exists(DATA):
        return {"choir": "", "singers": [], "rehearsals": [], "answers": {}}
    # A damaged file stops the server here instead of being overwritten.
    with open(DATA, encoding="utf-8") as f:
        return json.load(f)


def save(state):
    # Write beside the real file, then swap, so a crash can't leave half a file.
    temp = DATA + ".tmp"
    with open(temp, "w", encoding="utf-8") as f:
        json.dump(state, f, ensure_ascii=False, indent=1)
        f.flush()
        os.fsync(f.fileno())
    os.replace(temp, DATA)


def text(value, limit=300, pattern=None):
    if not isinstance(value, str) or len(value) > limit:
        raise ValueError("bad text")
    if pattern and not re.fullmatch(pattern, value):
        raise ValueError("bad format")
    return value


def clean_setup(body):
    ident = r"[a-z0-9]{1,40}"
    time = r"(\d\d:\d\d)?"
    singers = [{
        "id": text(s["id"], pattern=ident),
        "name": text(s["name"], 80, r".*\S.*"),
        "part": s["part"] if s["part"] in PARTS else "Other",
    } for s in body["singers"]]
    rehearsals = [{
        "id": text(r["id"], pattern=ident),
        "date": text(r["date"], pattern=r"\d{4}-\d\d-\d\d"),
        "start": text(r["start"], pattern=time),
        "end": text(r["end"], pattern=time),
        "place": text(r["place"]),
        "note": text(r["note"]),
    } for r in body["rehearsals"]]
    return {"choir": text(body["choir"]), "singers": singers, "rehearsals": rehearsals}


class Handler(BaseHTTPRequestHandler):
    def reply(self, status, body, kind="application/json"):
        if not isinstance(body, bytes):
            body = json.dumps(body, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", kind + "; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        path = self.path.split("?")[0]
        if path in ("/", "/index.html"):
            with open(PAGE, "rb") as f:
                self.reply(200, f.read(), "text/html")
        elif path == "/api/state":
            with lock:
                state = load()
            self.reply(200, state)
        else:
            self.reply(404, {"error": "not found"})

    def do_PUT(self):
        try:
            size = int(self.headers.get("Content-Length", 0))
            if not 0 < size <= MAX_BODY:
                raise ValueError("bad size")
            body = json.loads(self.rfile.read(size))
            if self.path == "/api/answer":
                self.put_answer(body)
            elif self.path == "/api/setup":
                self.put_setup(body)
            else:
                self.reply(404, {"error": "not found"})
        except (ValueError, KeyError, TypeError):
            self.reply(400, {"error": "bad request"})

    def put_answer(self, body):
        rid, sid, answer = body["rehearsal"], body["singer"], body["answer"]
        if answer is not None and answer not in ANSWERS:
            raise ValueError("bad answer")
        with lock:
            state = load()
            known = (any(r["id"] == rid for r in state["rehearsals"])
                     and any(s["id"] == sid for s in state["singers"]))
            if known:
                row = state["answers"].setdefault(rid, {})
                if answer is None:
                    row.pop(sid, None)
                else:
                    row[sid] = answer
                save(state)
        if known:
            self.reply(200, state)
        else:
            self.reply(404, {"error": "unknown singer or rehearsal"})

    def put_setup(self, body):
        setup = clean_setup(body)
        singers = {s["id"] for s in setup["singers"]}
        with lock:
            old = load()["answers"]
            # Keep existing answers, except for singers and dates just removed.
            setup["answers"] = {
                r["id"]: {s: a for s, a in old.get(r["id"], {}).items() if s in singers}
                for r in setup["rehearsals"]
            }
            save(setup)
        self.reply(200, setup)


if __name__ == "__main__":
    load()
    port = int(os.environ.get("PORT", "8000"))
    print(f"Choir rehearsals: http://localhost:{port}  (Ctrl+C to stop)")
    try:
        ThreadingHTTPServer(("", port), Handler).serve_forever()
    except KeyboardInterrupt:
        pass
