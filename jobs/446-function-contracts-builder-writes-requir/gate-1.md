# Gate, round 1: PASS

Checked against origin/main at be208fa.

Gated commit: 244023b026a1ff5a74bc41c16a95a5e6c144e098.

Diff: 35 files, +1162 -30.

## Flags for reviewers

Not blocking. Confirm each one as a finding in your review, or explain why it is harmless.

- `diff-too-large`: 1192 changed lines, over the target of 800 (blocks over 1600). Check that the diff holds only what the spec asks for.

## Acceptance criteria evidence

| Criterion | Status | Evidence |
|---|---|---|
| AC1 | proven | `test/contracts.test.mjs` |
| AC2 | proven | `test/contracts.test.mjs`, `test/job.test.mjs` |
| AC3 | proven | `test/contracts.test.mjs` |
| AC4 | proven | `test/contracts.test.mjs` |
| AC5 | proven | `test/contracts.test.mjs` |
| AC6 | proven | `test/contracts.test.mjs` |
| AC7 | proven | `test/contracts.test.mjs` |
| AC8 | proven | `test/contracts.test.mjs` |
| AC9 | proven | `test/contracts.test.mjs` |
| AC10 | proven | `test/contracts.test.mjs` |
| AC11 | proven | `test/contracts.test.mjs` |
| AC12 | proven | `test/contracts.test.mjs`, `test/core.test.mjs`, `factory/lib/core/contracts.mjs` |
| AC13 | proven | `test/job.test.mjs` |
| AC14 | proven | `test/job.test.mjs` |
| AC15 | proven | `test/contracts.test.mjs`, `test/job.test.mjs` |
| AC16 | proven | `test/contracts.test.mjs`, `test/core.test.mjs` |
| AC17 | proven | `test/contracts.test.mjs`, `.claude/skills/function-contracts/SKILL.md` |
| AC18 | proven | `test/install.test.mjs` |
| AC19 | proven | `test/contracts.test.mjs`, `test/core.test.mjs` |
| AC20 | proven | `test/core.test.mjs` |
| AC21 | proven | `test/contracts.test.mjs`, `docs/configuration.md`, `docs/how-it-works.md`, `factory/DESIGN.md`, `docs/copilot.md`, `CLAUDE.md`, `AGENTS.md`, `README.md` |
| AC22 | proven | `test/contracts.test.mjs`, `factory/DESIGN.md` |
| AC23 | proven | `test/bench.test.mjs`, `bench/cases/uncontracted-function.mjs`, `bench/floor.json`, `bench/scorecard.json` |
| AC24 | proven | `bench/scorecard.json` |

Rule anchors (lesson L10): designTriggers, specCriteria, autoPick, frontPage, REVIEW_CONTRACT.md from the spec; specCriteria from the diff.

## Checks

- PASS `npm test` (4m 42s). Exit code 0. Reused the builder's `node factory/bin/checks.mjs` run on this commit. Tests: 1866 run, 1864 passed, 0 failed, 2 skipped.

## Commit attribution

Checked 4 commit(s) the job added for `Factory-Job: 446-function-contracts-builder-writes-requir` and a `Factory-Stage` that names a factory stage: 0 failed, 0 exempt.

## Re-route

Reviewer added: simplification, because the diff has 1192 changed lines (at least routing.simplification.minLines, 600).

## Review panel

Rule: full. Reviewers: code, qa, security, architecture, simplification. Reason: a normal round.
Beyond the conflict: none.
Range for code: whole diff, origin/main...HEAD (first-review).
Range for qa: whole diff, origin/main...HEAD (first-review).
Range for security: whole diff, origin/main...HEAD (first-review).
Range for architecture: whole diff, origin/main...HEAD (first-review).
Range for simplification: whole diff, origin/main...HEAD (first-review).
