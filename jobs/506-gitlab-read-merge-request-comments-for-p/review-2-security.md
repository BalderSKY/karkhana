# Security review, round 2: PASS

## Verdict
The delta hardens the one untrusted field that reaches a markdown heading: a note's file path now has to be 1 to 300 characters with no control character or backtick. Nothing new opens for an attacker.

## Findings
None.

## Minor (does not affect the verdict)
- The round-1 notes still stand: commenter text is not filtered by role, and bot detection is by username pattern.

## What I checked
- The gate record holds: `gate-2.md` starts `# Gate, round 2: PASS`, its gated commit equals `git rev-parse HEAD` (1178a952), `git status --porcelain --untracked-files=no` prints nothing, and `npm test` reports 2024 run, 2022 passed, 0 failed, 2 skipped. I did not re-run the suite.
- Read `git diff 30d5792f..1178a952` in full: the `USABLE_PATH` regex in `factory/lib/core/gitlab.mjs` and the new cases in `test/hosts.test.mjs`. The regex is anchored and linear. It rejects newline, CR, tab, NUL, DEL and backtick, and an unusable new path falls back to the old path, then to null. That fails closed.
- Round 1 had no findings, so there was nothing to re-check.
