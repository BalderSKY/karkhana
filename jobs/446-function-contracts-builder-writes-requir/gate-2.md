# Gate, round 2: PASS

Checked against origin/main at be208fa.

Gated commit: 0d5ea457ed873799f48a25a756df7c827aaf5860.

Diff: 35 files, +1159 -30.

## Flags for reviewers

Not blocking. Confirm each one as a finding in your review, or explain why it is harmless.

- `diff-too-large`: 1189 changed lines, over the target of 800 (blocks over 1600). Check that the diff holds only what the spec asks for.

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

- PASS `npm test` (4m 40s). Exit code 0. Reused the builder's `node factory/bin/checks.mjs` run on this commit. Tests: 1866 run, 1864 passed, 0 failed, 2 skipped.

## Commit attribution

Checked 5 commit(s) the job added for `Factory-Job: 446-function-contracts-builder-writes-requir` and a `Factory-Stage` that names a factory stage: 0 failed, 0 exempt.

## Re-route

Nothing added: the diff touches no surface this job lacks.

## Review panel

Rule: full. Reviewers: code, qa, security, architecture, simplification. Reason: a normal round.
Beyond the conflict: none.
Range for code: 244023b026a1ff5a74bc41c16a95a5e6c144e098..0d5ea457ed873799f48a25a756df7c827aaf5860 (delta since round 1).
Range for qa: 244023b026a1ff5a74bc41c16a95a5e6c144e098..0d5ea457ed873799f48a25a756df7c827aaf5860 (delta since round 1).
Range for security: 244023b026a1ff5a74bc41c16a95a5e6c144e098..0d5ea457ed873799f48a25a756df7c827aaf5860 (delta since round 1).
Range for architecture: 244023b026a1ff5a74bc41c16a95a5e6c144e098..0d5ea457ed873799f48a25a756df7c827aaf5860 (delta since round 1).
Range for simplification: 244023b026a1ff5a74bc41c16a95a5e6c144e098..0d5ea457ed873799f48a25a756df7c827aaf5860 (delta since round 1).
