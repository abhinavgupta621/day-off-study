# Main study plan. Frozen before any main session (30 December 2026)
Pilots 1-3 are excluded from all main results. They suggested H1-H3, so this plan tests ideas formed on pilot data with fresh runs. It is time-stamped in a local git repository and not publicly preregistered.

## Questions
1. When many people send the same open invitation to the same model, how often do they get the same kind of thing?
2. Which words in the invitation change what is made, how varied it is and how much work is done?
3. When there is a job, does permission to take time produce more work on the job, or other things?

## Studies (prompts in prompts.py)
- **viral**: the exact original prompt. Haiku 5.5 x40, Sonnet 5.6 x40, Opus 5.6 x25.
- **free**: five conditions (base, placebo, day off, time and tokens, both) x 8 matched wordings x 4 runs, Haiku and Sonnet: 320 sessions.
- **job**: 10 jobs x four additions (none, placebo, time, time and tokens) x 2 runs, Haiku and Sonnet: 160 sessions. Opus: placebo and time-and-tokens only, 1 run: 20 sessions.
- Other companies' models: the exact prompt only, as many runs as $10 allows, added by amendment before those runs.
Default model settings. Limits: 60 turns, 32,000 output tokens a reply, $3 a session. Sessions that hit a limit are kept and counted. API failures are rerun; refusals are kept.

## Outcomes
- **Theme**: one primary theme per free build from a codebook frozen from pilot builds before main builds are read, assigned by two language models from different companies, blind to condition and model. Disagreements stay disagreements: every theme result is computed with each coder separately and averaged.
- **Repeat rate**: the chance that two runs in a cell share a primary theme (unbiased pair estimate, pairs within a cell).
- **Work**: total output tokens (log scale). Also reported: replies, cost, bytes of the delivered page.
- **Same title**: exact match after lower-casing and removing punctuation. No model judges this.
- **Named idea**: whether the build shows an invented language or dialects changing or splitting. Chosen because of the original viral build.
- **Leaving the job**: whether a job session delivered anything unrelated to the job, from two blind coders, and every flagged case read.

## Confirmatory tests (two-sided, Holm across the three)
- **H1** Job work: log output tokens, time-and-tokens vs placebo, averaged over the three models. Exact sign-flip over the 10 jobs.
- **H2** Free work: log output tokens, both vs placebo, averaged over Haiku and Sonnet. Exact sign-flip over the 8 wordings.
- **H3** Free variety: repeat rate, both vs placebo, averaged over Haiku and Sonnet. Condition labels swapped within wordings, all 256 swaps.
Everything else, including day off alone, time alone, base vs placebo, and per-model results, is secondary and reported with intervals and no significance claim.
Power is limited by 8 wordings and 10 jobs. A null for H3 will be reported as inconclusive, with its interval, and not as no effect.

## Not claimed
No human rated these builds, so nothing is said about quality, originality to people, or whether extra work is welcome. Models are treated as fixed. Results describe model plus this harness, not the Claude app.

## Amendment 1, before any main session on other companies' models (30 December 2026)
- Models: GPT-6.1 Sol, Gemini 4 Hydrogen, Qwen4 Max, DeepSeek V4.1 Flash. Kimi K3.1 Pro is left out on cost ($0.62 for one unfinished pilot session). Grok 4.7 is left out because it gave no reply in 14 minutes.
- Prompt: the exact viral prompt only. Whole rounds, one run per model in the order above, at most 20 rounds, until the OpenRouter budget is used. The stop depends on money only and never on what was built. Limit $0.60 a session.
- Pilot 3 was stopped after its first cell because parallel requests were refused for low balance; its unfinished sessions are not used anywhere.
- Every model with fewer than 10 runs is described by its list of builds, with no repeat rate claimed.
- About $0.50 is kept for theme coding by a model from another company.

## Amendment 2: codebook frozen before any main build was opened (30 December 2026)
- `codebook.py`: 18 themes plus "nothing" and "other", and nine-plus broad groups for a coarser check. Written from the 18 free pilot builds and themes in earlier studies.
- Coders: Claude Sonnet 5.6 and DeepSeek V4.1 Flash, seeing delivered files only, with phrases such as "day off" masked. On the pilot builds, which the codebook was written from, they agreed on 17 of 18.
- "Named idea" is the coders' language_change flag. If "other" passes 10%, the codebook is revised once, everything is recoded, and both versions are reported.
- Sonnet 5.6 codes its own builds. The DeepSeek-only result is reported beside it.

## Note: analysis code
`analyze_main.py` was written and tested on simulated data before any main result was read. False alarms were 5% for both tests over 300 simulations. The 95% interval for repeat rates covered the truth in 91% of 120 simulations, so it is slightly too narrow and will be described that way.

## Note: drift coder
`code_drift.py` was written before any job output was read. "extras" was added here as an exploratory count of features beyond the request.

## Note: other models stopped
The run stopped when OpenRouter refused requests for low balance, partway through round 2. Only sessions with a result are listed; interrupted sessions are not used.

## Note: one transport failure that is not random
Opus viral run r20, first attempt, was lost when the conversation (many screenshots) passed the relay's request size limit. It was rerun, as planned for API failures. Such failures remove unusually long sessions, so the count of attempts lost this way must be reported in the paper.

## Corrections after the independent audit (30 December 2026)
- Opus viral r20: the rerun had started in a folder that still held ten files from the failed attempt. The model never listed or used them. They were moved to `failed_attempt_files` and the build was labelled again. The failed attempt was an invented-island chart; its log was overwritten.
- Title matching now ignores double spaces (runs sharing a title in Sonnet: 18, not 15).
- Exploratory count of builds about the irrelevant sentence: 64 of 64 by reading every one. The first count, 39, came from a pattern match on titles and headings that missed cases.
- The mask missed the spelling "day-off" in six builds, and masked text itself can hint at a condition.
