# Code review, round 1: PASS

## Verdict
The build meets AC1 to AC8: a small pure function plus a one-line adapter change that follows the existing `gitlabPullView` and issue-notes patterns. No blocker or major findings.

## Findings

## Minor (does not affect the verdict)
- `docs/configuration.md` (the `learning.ignoreAuthors` row) adds ", such as GitLabDuo, GitLab Duo's code reviewer" beyond the sentence AC7 gives verbatim. It is harmless and arguably helpful, but it is not what the spec's AC7 text says.
- Gate flags `unlisted-test-edit` in test/contracts.test.mjs:457 and test/core.test.mjs:11831: both only shift the `gaps.slice` offsets by one because AC8 appends a Known-gaps bullet. They are forced by the spec and harmless.
- The line `pullFeedback: (number) => gitlabPullFeedback(listOf(api(...)))` is long. It matches the style of the neighbouring lines.

## What I checked
- Gate record: `gate-1.md` first line is `# Gate, round 1: PASS`. Its Gated commit 30d5792f33a5e85484acd76328bdae3b52819f9a equals `git rev-parse HEAD` in the worktree, and `git status --porcelain --untracked-files=no` printed nothing. The `## Checks` line reads `PASS npm test ... Tests: 2024 run, 2022 passed, 0 failed, 2 skipped`, so the record holds and I did not re-run the suite.
- Read the whole diff against origin/main. `gitlabPullFeedback` matches the AC1 to AC3 rules: system notes are dropped first, `DiffNote` goes to `lines`, and the path and line fall back from the new side to the old side. It never throws, because `isPlain` guards each entry. The bot regex matches the Decisions table.
- The adapter reuses the existing `api`, `listOf`, `PER_PAGE` and `all: true`, in the same query shape as the issue-notes read at line 76. `api` throws, which gives AC6. The comment text matches AC5. The export is added to `core.mjs`.
- DESIGN.md, learning.md and configuration.md edits match AC7 and AC8. The pr.md summary and diagrams match the code.
- The duplicated-code section reports none. No suppressions, skipped tests or lowered thresholds.
