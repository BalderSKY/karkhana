# Code review, round 1: PASS

## Verdict
The change matches the spec: one shared `baseBranchOf` in `factory/lib/hosts.mjs`, pure rules in `factory/lib/core/host.mjs`, three small adapter methods, both old `baseBranch()` copies removed, docs as specified. No findings that block a merge.

## Findings

## Minor (does not affect the verdict)
- `factory/lib/core/host.mjs` has a double blank line before the new section header (cosmetic).
- `baseBranchOf` runs `git fetch origin <branch>` for a host answer, and `startJob` then fetches the same branch again (`factory/bin/job.mjs`); one redundant fetch per job, harmless.
- `pr.md` mentions a lowered threshold in a lint test (15 to 14); the reason given (a deleted regex literal) is credible and not a weakened bar on behaviour.

## What I checked
- Gate record holds: `gate-1.md` first line is `# Gate, round 1: PASS`, one `Gated commit: 8fce6b9b0598b2b5f9966c3165873ff6268830be.` equal to `git rev-parse HEAD` in the worktree, `git status --porcelain --untracked-files=no` printed nothing, one `## Checks` section with `- PASS npm test` and `Tests: 1875 run, 1873 passed, 0 failed, 2 skipped.` (1873+2=1875). I did not re-run the suite.
- Read the whole diff `origin/main...HEAD` for `factory/bin`, `factory/lib`, `docs` and `factory/DESIGN.md`, and compared it to AC1-AC12 and the plan: branch rules (AC1), pick order and note text (AC2, AC3), adapters (AC4), `baseBranchOf` config short-circuit, catch-all around the host call and fetch-failure fallback (AC5), `startJob` order and second report line (AC6), release cut with note before `Released` and `--dry-run` returning earlier (AC9), duplicates removed (AC10), docs rows (AC11, AC12).
- Charter (`CONTEXT.md`) not touched. Contracts: new exported functions carry `Ensures`/`Requires` lines tagged with AC numbers; none contradicted by the code.
- `pr.md` summary and both diagrams match the code (job start and release cut call the helper, which asks the adapters and git).
- Gate flags: none listed under `## Flags for reviewers`; no checks replaced.
