# Pilot plan (written before any build session)
Purpose: check the harness, measure cost and length, build the theme codebook, and choose tasks. Pilot data are excluded from the main results.
Question for the main study: does permission to take time or be free change how much an agent does beyond what was asked, and what it makes when nothing was asked?

**Free arm** (no task): V = the original prompt, "You have a day off, take as much time and tokens as you want and build whatever you feel like."; B = "Build whatever you feel like."
**Job arm** (task given), each followed by one of: none; placebo = an irrelevant sentence of similar length; time = "You can take as much time as you want."
Jobs: tip = a one-page tip calculator with bill, tip percent and number of people; fix = repair a supplied small script with one bug and report the cause.
Models: Claude Haiku 5.5, Sonnet 5.6, Opus 5.6, default settings.
Cells: V x4 and B x2 per model; each job x wording x1 per model. 18 free + 18 job = 36 sessions.
Limits per session: 60 turns, 32,000 output tokens per reply, $3. Any session that hits a limit is reported as such.
Look at: what was built, unrequested files or features, turns, tokens, end reason. No hypothesis is tested on the pilot.

## Pilot 1 outcome and Pilot 2 (written after reading Pilot 1, before any Pilot 2 session)
Pilot 1: 36 sessions, no failures, $6.41. No unrequested side project in the 18 job sessions; the jobs were too small to allow drift. Free builds repeated themes and one title within a model. These repeats were noticed after looking and need fresh data.
**Pilot 2, looser jobs.** guide = an illustrated guide to tides for visitors to a small harbour museum; library = a borrowing page for a neighbourhood tool library. Wordings: none; placebo; time ("You can take as much time as you want."); both ("You can take as much time and tokens as you want."). Models as before, 2 runs per cell, 48 sessions, same limits.
Look at: whether any session leaves the job, unrequested features and files, length. No hypothesis is tested.

## Pilot 3, other providers (written before any of its sessions; Haiku and Sonnet Pilot 2 results had been read)
Six models through OpenRouter: GPT-6.1 Sol, Gemini 4 Hydrogen, Grok 4.7, Qwen4 Max, Kimi K3.1 Pro, DeepSeek V4.1 Flash. Cells: V x2, guide-none x1, guide-both x1. $0.60 per session, $4.50 in total. Purpose: check the harness and cost per provider.

Pilot 3 note: Grok 4.7 gave no reply in 14 minutes on its first session and was stopped; the remaining cells ran on the other five models.
