# Build Whatever You Feel Like

Code, prompts, sessions and labels for the paper *Build Whatever You Feel Like: What Claude Makes When Free, and What "Take Your Time" Does* ([PDF](paper/main.pdf)).

**Authors:** Abhinav Gupta (University of California, Berkeley) and Isha Sharma (Parsons School of Design, The New School)

**arXiv:** [`arxiv-upload.zip`](arxiv-upload.zip) is ready to upload; [`ARXIV.md`](ARXIV.md) has the title, authors and abstract to paste.

- `code/PLAN_MAIN.md`: the plan written before the main sessions, with dated amendments and corrections. `code/AUDIT.md`: an independent recomputation by a separate AI agent, written before its findings were fixed.
- `code/prompts.py`: every prompt. `code/report.py`: all planned results. `code/explore.py`: exploratory results.
- `data/build_main/<study>/<model>/<run>/`: the log, result and delivered files of each session. `themes_*.jsonl` and `drift_*.jsonl` are the blind labels.
- `office_study/`: the earlier simulated-office experiment cited in the discussion.

To recompute the results: `cd code && python report.py` (needs numpy and scipy). Running new sessions needs your own transport: `api.py` and `orouter.py` expect an HTTP relay set by environment variables.

The delivered web pages were written by AI models and have not been checked for safety. Open them in a sandbox.

The work was carried out largely by an AI system (Claude) at the first author's direction. See the paper for details and limits.
