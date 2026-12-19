# Architecture review, round 1: PASS

## Verdict
The change follows design.md: a pure check in a new `factory/lib/core/contracts.mjs`, wired into `runGate` beside the build-note check, re-exported through `core.mjs`, configured from main's config only, and kept out of `scanDiff` so the history replay is untouched. Boundaries, dependency direction and the "off" switch hold on every path I traced.

## Findings
None.

## Minor (does not affect the verdict)
- The gate flag `diff-too-large` (1192 lines over 800) is harmless: about 460 lines are `test/contracts.test.mjs`, ~310 the new module, and the rest are the regenerated bench files, Copilot agent copies and documentation lines the spec asks for. I found no unrelated change.
- Departures from design.md, all small and explained in build-1.md: the brief section sits after the charter rather than "before the lessons" (the lessons come later in the brief, so the cache-prefix intent holds); `factory-reviewer-code` also lists the skill (spec round 3); `specCriteria` is now re-exported from `core.mjs` because `job.mjs` may import only from there; `noteEvidence` returns the spec text so the gate reads it once.
- The new surface is small (`contractsMode`, `contractsConfigProblems`, `contractSourcePaths`, `contractFindings`, `renderContracts`), and `contracts` plus `contractFindings` are added to `slop.probes.anchors` as the design says.

## What I checked
- Read `gate-1.md`: first line `# Gate, round 1: PASS`, one `Gated commit: 244023b0...`, and `git rev-parse HEAD` in the worktree prints the same sha. The checks line reads `Tests: 1866 run, 1864 passed, 0 failed, 2 skipped.`, so I relied on the record and ran no suite. I did not run `git status --porcelain`, so I treat the record as holding only for the committed content I read.
- Read `design.md`, `build-1.md` and the whole diff for `factory/bin/job.mjs`, `factory/lib/core.mjs`, `core/config.mjs`, `core/text.mjs`, `install.mjs`, `bench/adapter.mjs` and `bench/bench.mjs` (`git diff origin/main...HEAD`), plus the header and imports of `contracts.mjs`.
- Dependencies: `contracts.mjs` imports only `base`, `config`, `gate`, `paths` and `spec-checks` inside `core/`, and `text.mjs` imports `contractsMode` from `config.mjs`, which it already imported. This creates no cycle and nothing low-level depends on a high-level module. Callers (`job.mjs`, `bench/adapter.mjs`) import through `core.mjs`.
- Invariants: the check runs under main's `cfg`, so a branch config cannot turn it off. A bad `contracts` value stops every `job.mjs` command through `contractsConfigProblems`, and `contractsMode` reads a typo as `public`. A finding is `set: 'main'` in `failure.findings`, so the stall brake sees it. The gate reads text with `citedBlobs` at the gated commit, which is the same path the citation check uses.
- Reuse: no second way to read committed text, no new dependency, `parseDiff`, `matchesAny` and `SOURCE_EXTENSIONS` reused.
- Next change (C#/Python presence checks): the design keeps the key a plain string and adds languages in code, and the tag check is already language-neutral, so it absorbs that change without a config change.
- Install: `install.mjs` copies the skill regardless of `--no-skills`, which the install test covers.
