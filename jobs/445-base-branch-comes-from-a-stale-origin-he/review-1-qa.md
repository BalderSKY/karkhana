# Qa review, round 1: PASS

## Verdict
Every acceptance criterion has a test that asserts the behaviour (values, call logs, job `base`/`baseRef`, note line position), and the implementation matches the spec. No lowered bar: the only removed test lines are edits the spec lists under "Tests that change".

## Findings

## Minor (does not affect the verdict)
- `baseBranchOf` runs `git fetch --quiet origin <branch>` for a host answer even when `origin` is absent; that fetch then fails and the code falls back, which is the spec's behaviour (the host is only asked when `ask` is true).

## What I checked
- Gate record holds: `gate-1.md` first line `# Gate, round 1: PASS`, one `Gated commit: 8fce6b9b0598b2b5f9966c3165873ff6268830be.` equal to `git rev-parse HEAD`, `git status --porcelain --untracked-files=no` printed nothing, one `- PASS npm test` line with `Tests: 1875 run, 1873 passed, 0 failed, 2 skipped.` So I did not rerun the suite.
- Walked AC1 to AC12 against the diff (`git diff origin/main...HEAD`): `branchName` and `pickBaseBranch` in `factory/lib/core/host.mjs`, `defaultBranch` in the three adapters, `baseBranchOf` in `factory/lib/hosts.mjs`, `startJob` and `cut` call sites, docs row, DESIGN.md. Tests: AC1 to AC3 in `test/core.test.mjs`, AC4, AC5, AC10 in `test/hosts.test.mjs`, AC6 to AC9 in `test/job.test.mjs` (lines 10051, 10065, 10078, 10097).
- Reran `node --test test/core.test.mjs test/hosts.test.mjs`: 1157 tests, 1157 pass, 0 fail (includes the AC4, AC5, AC10 tests).
- Probed pinned values directly: `branchName('a.lock/b')` and `branchName('dév')` gave null, 255 chars gave 255-char string, and `pickBaseBranch({host:'trunk',originHead:'origin/old'}).note` printed exactly AC3's text; `pickBaseBranch([null])` and `{originHead:7,current:''}` both gave `main`/`default`.
- Lowered bar: removed test lines in the diff are the planned edits (`CODE_HOST_METHODS` gains `defaultBranch`, `loggedBody` pattern, release log expectation, known-gaps slice count and comment); none loosen an assertion.
- Gate's regression-test check passed (fails on base, passes on branch). The job tests ran through the gate's full run; a name-filtered rerun of `test/job.test.mjs` does not select its subtests, so I relied on the gate record for those.
