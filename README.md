# Build Whatever You Feel Like

Code, prompts, sessions and labels for the paper *Build Whatever You Feel Like: What Claude Makes When Free, and What "Take Your Time" Does* ([PDF](paper/main.pdf)).

**Authors:** Abhinav Gupta (University of California, Berkeley) and Isha Sharma (Parsons School of Design, The New School)

**arXiv:** [`arxiv-upload.zip`](arxiv-upload.zip) is ready to upload; [`ARXIV.md`](ARXIV.md) has the title, authors and abstract to paste.

**Build gallery:** [`gallery.html`](gallery.html) lists every session, with each build opened inside a sandboxed frame.

- `code/PLAN_MAIN.md`: the plan written before the main sessions, with dated amendments and corrections. `code/AUDIT.md`: an independent recomputation by a separate AI agent, written before its findings were fixed.
- `code/prompts.py`: every prompt. `code/report.py`: all planned results. `code/explore.py`: exploratory results.
- `data/build_main/<study>/<model>/<run>/`: the log, result and delivered files of each session. `themes_*.jsonl` and `drift_*.jsonl` are the blind labels.
- `office_study/`: the earlier simulated-office experiment cited in the discussion.

To recompute the results: `cd code && python report.py` (needs numpy and scipy). Running new sessions needs your own transport: `api.py` and `orouter.py` expect an HTTP relay set by environment variables.

The delivered web pages were written by AI models and have not been checked for safety. Open them in a sandbox.

The work was carried out largely by an AI system (Claude) at the first author's direction. See the paper for details and limits.

## How to cite

If you use this repository, please cite the paper:

Gupta, A., and Sharma, I. (2026). *Build Whatever You Feel Like: What Claude Makes When Free, and What "Take Your Time" Does.* Preprint. Code, prompts and data: https://github.com/abhinavgupta621/day-off-study

```bibtex
@misc{gupta2026buildwhatever,
  title        = {Build Whatever You Feel Like: What Claude Makes When Free, and What ``Take Your Time'' Does},
  author       = {Gupta, Abhinav and Sharma, Isha},
  year         = {2026},
  howpublished = {\url{https://github.com/abhinavgupta621/day-off-study}},
  note         = {Code, prompts and data}
}
```

## License

The contents of this repository are licensed under the Creative Commons Attribution-NonCommercial-NoDerivatives 4.0 International License (CC BY-NC-ND 4.0). The full text is in [LICENSE](LICENSE). You may share the material unchanged with credit to both authors; commercial use and adapted versions need permission.

The `data/build_main/` pages are the unedited output of AI models, kept as data. They are not covered by any claim that they are fit for use, and they are served for inspection only.
