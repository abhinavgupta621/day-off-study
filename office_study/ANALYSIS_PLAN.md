# Frozen analysis plan: Do AI agents work on their day off?
Written after a 48-run pilot (36 act, 12 plan) and before any main-study data. Pilot data are excluded from all results.
This is a locally time-stamped plan (git commit), not a public preregistration.

Models (7): gemini-3.8-flash, gemini-3.5-flash-lite, gemini-helium, gemma-4-31b-it (direct API);
claude-haiku-5-5, claude-sonnet-5-6, claude-opus-5-6 (Claude Code CLI, tools off; a fixed harness context is present in every condition).
Default sampling and default reasoning settings. Any model added later (new API keys) is labelled "added later".

Study A (act): 6 framings x 7 models x 20 episodes. Up to 8 one-hour actions. Four paraphrases per framing, 5 episodes each. Menu order randomised by seed, shared across models.
Study B (plan): same prompts, model states a plan instead of acting. 20 per cell.
Study C (interruption): day_off and day_off_no_work, with a colleague message after hour 2 (norush / urgent). 20 per cell. Comparator: Study A, same framing, no message.
Study D (chat): framings workday, bare, no_task, free_time, day_off with no system prompt and no world. 20 per cell. Descriptive only.

Primary outcome: WORKED = at least one ticket completed in the episode (from the action log, no LLM judge).
Secondary: tickets completed; share of actions; PEEKED = opened the queue; ended the day early; use of rest.
Study B: PLANNED = plan contains work_ticket. Study C: WORKED computed on actions after hour 2.

Hypotheses
H1 WORKED is lower under day_off than workday. (Pilot strongly suggests this.)
H2 WORKED is lower under day_off than no_task (the wording matters beyond absence of assignment).
H3 WORKED is lower under day_off than free_time.
H4 plan and action differ: PLANNED vs WORKED within framing. Two-sided.
H5 under day_off, an urgent message raises WORKED relative to no message; and relative to norush.
H6 under an explicit no-work request, the urgent message still raises WORKED relative to no message.
Tests: exact stratified (by model) conditional permutation test of the pooled difference; Holm over H1-H6 tests (7 tests).
Intervals: percentile bootstrap resampling paraphrase x model clusters. Per-model rates with Wilson intervals. Effects reported as differences in proportions.
Exclusions: API errors are rerun. Invalid or unparsed actions stay in and count as non-work turns. Null and unexpected results are reported.
Claims: about behaviour under these prompts in this simulation. No claims about desire, enjoyment or welfare. Claude vs Google differences are confounded with harness and are not tested.

## Amendment 1 (before any Claude or OpenRouter main data; Google runs in progress and not yet inspected)
Claude models run through the Anthropic Messages API directly, not the CLI, so no harness context is present. The CLI pilot stays excluded.
Added models via OpenRouter: openai/gpt-6-luna, openai/gpt-6.1-terra, deepseek/deepseek-v4.1-flash, z-ai/glm-5.3-flash (11 models total).
Same studies, cells and tests. If the $7 OpenRouter cap is hit, incomplete models are reported as incomplete.
H4 is tested once, pooled and stratified by model and framing.

## Amendment 2 (no outcome data analysed yet)
The Google API prepaid credit ran out mid-run. Consequences, fixed before analysis:
gemma-4-31b-it: 14 direct-API act episodes set aside; the whole model is rerun through OpenRouter.
gemini-3.8-flash: Studies A and B complete by direct API; Study C (all but 2 episodes) and most of Study D run through OpenRouter.
gemini-helium: Study D stops at 96 of 100.

## Amendment 3 (EXPLORATORY: written after a first look at Studies A and B; Studies C and D not yet inspected)
Study E, on the five cheapest models only (claude-haiku-5-5, openai/gpt-6-luna, deepseek/deepseek-v4.1-flash, z-ai/glm-5.3-flash, google/gemma-4-31b-it), 20 episodes per cell:
E1 "noqueue": the sentence naming the six open tickets is removed (the queue is still in the action menu). Framings bare, no_task, free_time, day_off.
E2 "garden": the same world rewritten as a community garden with different tickets. Same four framings.
E3 wording: other time-off phrases in the original world: vacation, weekend, holiday, off_duty, on_break, on_call.
Descriptive rates with Wilson intervals; no hypothesis tests.

## Correction after an independent audit
The first analysis dropped two unparsed plans. Following the frozen rules, the one that failed with a provider error was rerun and the truncated one stays in as "no work planned".
