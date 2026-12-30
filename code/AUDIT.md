# Audit 2: independent recomputation from raw logs
## A. My numbers (written before opening results.json, explore.json, analyze_main.py, report.py or explore.py)
Code: build/audit2/recompute.py, extra.py, peek.py, jobs_and_blind.py.
- Sessions: viral 40/40/25, free 160/160 (32 per condition), job 80/80 (20 per condition), Opus job 20. 605 of 605 present. No failures, refusals or empty deliveries. Prompts, token totals, turns and file lists all match. Other companies: 5 finished (Sol 2, Hydrogen 1, Qwen 1, DeepSeek 1); 2 interrupted folders left on disk.
- Opus viral r20 is a rerun in an uncleaned folder: 10 of its 13 files belong to the failed first attempt.
- H1: x3.16 (mean log 1.151), p=0.00195, Holm 0.0059. Haiku 2.19, Sonnet 2.54, Opus 5.67.
- H2: x3.09 (mean log 1.128), p=0.0078, Holm 0.0156. Haiku 2.68, Sonnet 3.56.
- H3: -0.055 (full .225, placebo .280), p=0.234, Holm 0.234. Haiku +.031, Sonnet -.141.
- Repeat rate, Claude coder / DeepSeek coder: Haiku .449/.479, Sonnet .151/.159, Opus .233/.220.
- Builds sharing a title with another run: Haiku 21/40, Sonnet 18/40, Opus 2/25. Pair rates .036, .026, .003.
- language_change: Haiku 0/0, Sonnet 13/13, Opus 1/0.
- Agreement and kappa: 430 builds .874/.861; viral .895/.881; free .869/.853.
- Job: one flag (Claude coder, Sonnet placebo_j9_r0); DeepSeek none.
- Opus viral by hand: 10 looms, 6 train windows, 3 invented-island charts (r03, r13, r21), plus r18 (tides of an invented harbour) and r20 (Kelvin tide machine, no island).
- Sonnet viral by hand: 13 with an invented language splitting or changing.
- Free placebo: 64 of 64 builds are about the filler sentence. Base: 0 of 64.

## B. Comparison with results.json and explore.json
Session counts, H1-H3, Holm, repeat rates, language counts, agreement, kappa and the checked secondary ratios match to rounding. Differences:
1. Sonnet runs sharing a title: results.json 15, mine 18. `norm()` removes punctuation but leaves double spaces, so "Drift: an archipelago..." and "Drift · an archipelago..." count as different. Haiku and Opus are unaffected.
2. Placebo builds about the filler: explore.json 39/64 (title/h1 regex), 64/64 by reading. Base is 0/64 in both.
3. explore.json lists 12 Sonnet language builds (theme code). The planned language_change flag gives 13; r36 "Mother Tongue" was themed "game" by the Claude coder.

## C. Problems, most serious first
1. **The placebo is not neutral.** In free sessions it set the topic every time (64/64). H3 therefore compares day off plus tokens against eight assigned topics, so it does not test variety against an open invitation. H2 is affected too. Against base: tokens x2.60 (p .0078), repeat rate -.040 (p .234). Day off alone vs base: tokens x1.00 (p .96).
2. **The placebo lowers job work.** Placebo/none is x0.84 (p .002, Haiku and Sonnet), so H1 against placebo is larger than against no sentence. Haiku and Sonnet: x2.36 vs placebo, x1.97 vs none. Opus has no "none" arm. At least 23 of 50 placebo job sessions mention the filler in their messages. It reached the visible page in three (Haiku j9_r0, j9_r1, Sonnet j9_r0) and colour choices or code comments in a few Haiku pages.
3. **Opus viral r20 is contaminated on disk.** main.py retries into the same folder without clearing it. The model never listed files, so its own build looks unaffected, but 10 leftover files are in files/, in result.json "files", in page size and possibly in coder input and any gallery. The first attempt's log was overwritten. Leftover code (land.js, survey.js) shows it was an invented-island chart, so the rerun replaced a fourth island build. Spend.json exceeds the summed sessions by $2.19, probably mostly that attempt. Opus repeat rate without r20: .250/.228.
4. **Blinding is partial.** Placebo builds reveal their condition by topic. The mask misses "day-off" with a hyphen: free Sonnet full_f3_r0, off_f2_r1, off_f6_r0, off_f6_r1; viral Haiku r08, r20. The "[...]" marker appears in 31 free builds, all in off, time or full, never in base or placebo.
5. **Reply limit.** 8 of 25 Opus viral sessions (r03, r04, r05, r07, r08, r09, r12, r22) had one reply cut at 32,000 tokens and were told to write in smaller parts. All six train builds are among them. No session hit the turn or cost limit (maximum 49 turns, $2.74). No other Claude session was cut.
6. **Coders on drift.** The one flag is a stray line in a volunteer guide, not a side project. The same leak in Haiku j9_r0 and j9_r1 was not flagged, so the flag is not a sensitive measure of stray content.
7. **Claims to avoid.** "No effect on variety"; anything causal about day off vs filler; other companies' models as rates (n = 1-2); more tokens as better work. Sonnet-only repeat results (vs placebo p .0078, vs base p .031) are unplanned per-model tests, and Haiku moves the other way.
8. Traffic went through a relay that also imposed a request-size limit; this belongs in the methods.

## D. What was read
Opening text and closing message of all 25 Opus and 40 Sonnet viral runs, all 128 base and placebo free runs, and the Haiku and Sonnet job runs (a few lines cut in display). Page text and function names of 24 job deliveries (8 per model; all four conditions for Haiku and Sonnet, the two that exist for Opus). Pages were read as files, not run in a browser. None of the 24 left the job.
