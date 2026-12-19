# Qa review, round 1: PASS

## Verdict
Every acceptance criterion has a test that asserts the behaviour, and the feature behaves as specified when probed with inputs the builder did not use. No lowered bar found.

## Findings
None.

## Minor (does not affect the verdict)
- The gate flag `diff-too-large` (1192 lines, target 800): harmless. About 460 lines are the new test file, and the rest is the skill, docs, agent copies and bench files that the spec's AC17-AC24 require.

## What I checked
- Gate record: `gate-1.md` starts `# Gate, round 1: PASS`, has one `Gated commit: 244023b026a1ff5a74bc41c16a95a5e6c144e098.` line, and that matches `git rev-parse HEAD` in the worktree. `git status --porcelain --untracked-files=no` printed nothing. The single check line reads `Tests: 1866 run, 1864 passed, 0 failed, 2 skipped.` (2 skipped, so passed + skipped = run). The record holds, so I did not rerun the suite.
- Ran `node --test test/contracts.test.mjs` in the worktree: 19 tests passed, 0 failed.
- Walked AC1-AC24 against the gate's evidence table and the tests. `test/contracts.test.mjs` covers the pure checks (AC3-AC12, AC16, AC17, AC19, AC21, AC22). `test/job.test.mjs` covers the end-to-end gate (AC13-AC15), including the case where a branch that sets `off` in its own config still fails. `test/install.test.mjs` covers AC18. `bench/cases/uncontracted-function.mjs` with the scorecard covers AC23.
- Read `factory/lib/core/contracts.mjs` and the diffs to `job.mjs`, `config.mjs` and `text.mjs`. The gate reads main's config only, tags are not judged when the spec could not be read (`criteria` null), and `contractsConfigProblems` is wired into the start-up check.
- Probed `contractFindings` with a throwaway script outside the worktree (not committed): a complete block gave `[]`; a CRLF block gave `[]`; a missing block gave `contract-missing`; a tag `AC9` against criteria `AC1` gave `contract-unknown-criterion`; an exported async arrow with no block gave `contract-missing`; an empty `Requires:` gave `contract-incomplete`. All as the spec says.
- Lowered bar: reviewed the removed lines in `test/` and `bench/floor.json`. They are anchor lists, heading expectations and slice offsets updated for the new `contracts` anchors and the new brief section. No assertion was dropped.
