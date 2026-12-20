# Gate, round 1: PASS

Checked against origin/main at 27ac20d.

Gated commit: 8fce6b9b0598b2b5f9966c3165873ff6268830be.

Diff: 14 files, +290 -34.

## Acceptance criteria evidence

| Criterion | Status | Evidence |
|---|---|---|
| AC1 | proven | `test/core.test.mjs` |
| AC2 | proven | `test/core.test.mjs` |
| AC3 | proven | `test/core.test.mjs` |
| AC4 | proven | `test/hosts.test.mjs` |
| AC5 | proven | `test/hosts.test.mjs` |
| AC6 | proven | `test/job.test.mjs` |
| AC7 | proven | `test/job.test.mjs` |
| AC8 | proven | `test/job.test.mjs` |
| AC9 | proven | `test/job.test.mjs` |
| AC10 | proven | `test/hosts.test.mjs` |
| AC11 | proven | `docs/configuration.md`, `factory/DESIGN.md` |
| AC12 | proven | `factory/DESIGN.md` |

Rule anchors (lesson L10): decideGateBase from the diff. The spec has no Boundary probes section.

## Function contracts

Mode `public`: 4 exported declarations checked in changed JavaScript and TypeScript files.

No findings.

## Checks

- PASS `npm test` (5m 28s). Exit code 0. Reused the builder's `node factory/bin/checks.mjs` run on this commit. Tests: 1875 run, 1873 passed, 0 failed, 2 skipped.

## Regression test

PASS: the regression test files fail on the base code and pass on the branch.

- Files: `test/contracts.test.mjs`, `test/core.test.mjs`, `test/hosts.test.mjs`, `test/job.test.mjs`
- Command: `node scripts/regression-test.mjs test/contracts.test.mjs test/core.test.mjs test/hosts.test.mjs test/job.test.mjs`
- On the branch: exit code 0
- On origin/main at 27ac20d: exit code 1

## Commit attribution

Checked 2 commit(s) the job added for `Factory-Job: 445-base-branch-comes-from-a-stale-origin-he` and a `Factory-Stage` that names a factory stage: 0 failed, 0 exempt.

## Re-route

Nothing added: the diff touches no surface this job lacks.

## Review panel

Rule: full. Reviewers: code, qa, security. Reason: a normal round.
Beyond the conflict: none.
Range for code: whole diff, origin/main...HEAD (first-review).
Range for qa: whole diff, origin/main...HEAD (first-review).
Range for security: whole diff, origin/main...HEAD (first-review).
