# Build, round 1

## What changed
A job from a ticket and a release cut now ask the code host for its current default branch before they read the local `origin/HEAD`, which git never moves after a clone. The order and the mismatch note are pure functions in core; one helper, `baseBranchOf`, replaces the two copies of `baseBranch()`. When the host's branch is taken and `origin/HEAD` points elsewhere, `create` and `release.mjs cut` print the `git remote set-head origin <branch>` command.

- `factory/lib/core/host.mjs`: `branchName` (which host answers are plain enough to use) and `pickBaseBranch` (config, host, origin/HEAD, current branch, `main`, and the note).
- `factory/lib/core.mjs`: re-exports both.
- `factory/lib/github.mjs`: `defaultBranch()` through `gh repo view --json defaultBranchRef`, 30 s timeout, non-JSON output throws a HostError.
- `factory/lib/gitlab.mjs`: `defaultBranch()` from `GET projects/:id`'s `default_branch`.
- `factory/lib/azure.mjs`: `defaultBranch()` from the repository resource's `defaultBranch`, without `refs/heads/`.
- `factory/lib/hosts.mjs`: `baseBranchOf(cfg, host, ask)`, the one shared implementation; any throw from the host is no answer, and a host branch origin cannot fetch is dropped.
- `factory/bin/job.mjs`: `baseBranch()` deleted; `startJob` computes `remote` first and asks the host only for a ticket job; the note is the report's second line.
- `factory/bin/release.mjs`: `baseBranch()` deleted; `cut` uses `baseBranchOf` and prints the note before `Released`.
- `docs/configuration.md` and `factory/DESIGN.md`: the `baseBranch` row, the Code host sentence and the Known gaps bullet.
- `test/core.test.mjs`, `test/hosts.test.mjs`, `test/job.test.mjs`: the regression tests, the stub host's `repo view`, `loggedBody`'s pattern, the release host test's expected log, and the job.mjs regex-literal floor (see below).
- `test/contracts.test.mjs`: with test/core.test.mjs's "the design describes the return to design and its limits (#116)", it reads the Known gaps list counting from its end; AC12's new last bullet moves both windows by one.

## Checks
- Verified by hand: ran `node factory/bin/checks.mjs` on the final commit, exit 0, printed: "PASS  npm test  (328s)".

## Acceptance criteria
- AC1: met. Proven by `test/core.test.mjs` ("branchName: a plain branch name passes unchanged, anything git or a shell could misread is null (#445 AC1)").
- AC2: met. Proven by `test/core.test.mjs` ("pickBaseBranch: config, then a plain host answer, then origin/HEAD, the current branch and main, with the set-head note on a mismatch (#445 AC2, AC3)").
- AC3: met. Proven by `test/core.test.mjs` ("pickBaseBranch: config, then a plain host answer, then origin/HEAD, the current branch and main, with the set-head note on a mismatch (#445 AC2, AC3)").
- AC4: met. Proven by `test/hosts.test.mjs` ("defaultBranch: GitHub, GitLab and Azure DevOps name their default branch, null when they name none, and fail as a HostError (#445 AC4)") and `test/hosts.test.mjs` ("openTracker and openCodeHost give the chosen implementation with exactly the interface methods (#129 AC6)").
- AC5: met. Proven by `test/hosts.test.mjs` ("baseBranchOf: the setting wins without asking, a failing host is no answer, and the host is asked only when it may be (#445 AC5)").
- AC6: met. Proven by `test/job.test.mjs` ("base branch: a job from a ticket is cut from the host's default branch when origin/HEAD is stale, and says how to fix it (#445 AC6)").
- AC7: met. Proven by `test/job.test.mjs` ("base branch: a host with no answer, a refused name or a branch origin lacks falls back to origin/HEAD without a word (#445 AC7)").
- AC8: met. Proven by `test/job.test.mjs` ("base branch: the setting and a local job never ask the host (#445 AC8)"); the GitHub-off case is every existing job test under `makeRepo`'s `FACTORY_NO_GH=1`, which pass unchanged.
- AC9: met. Proven by `test/job.test.mjs` ("base branch: a release cut tags the host's default branch and says so when origin/HEAD is stale (#445 AC9)") and `test/job.test.mjs` ("release: with a host the tag is pushed and the release published on it, linking the pull request (#142)").
- AC10: met. Proven by `test/hosts.test.mjs` ("the two copies of baseBranch are gone: job.mjs and release.mjs both take baseBranchOf (#445 AC10)").
- AC11: met. Proven by `docs/configuration.md` and `factory/DESIGN.md`.
- AC12: met. Proven by `factory/DESIGN.md`.

## Reused instead of written
- `isPlain` for the facts argument, `gitTry` for the git reads and the proving fetch, the adapters' own `run`, `api` and `call` with their HostError handling, and `attempt` in the adapter tests.
- The existing stubs (`inChild`, `withGlab`, `withAzure`, `hostStub`/`makeHost`) for every test; only `hostStub` gained a `repo view` answer.

## Self-review
- Red on base, checked: with `factory/` and `docs/` checked out from `origin/main` and the new tests laid over them, `test/core.test.mjs` and `test/hosts.test.mjs` fail to load (printed: "does not provide an export named 'branchName'" and "... 'baseBranchOf'"), and the AC6 and AC9 job tests fail (printed: "ℹ fail 2"); restored with `git checkout HEAD`, all pass.
- The host's answer is bounded before it is printed or passed to git: `branchName` caps it at 255 plain ASCII characters and refuses a leading `-`, so it can never be read as a git option.
- `baseBranchOf` catches every throw from `defaultBranch`, not only a HostError, as the spec says; that hides an adapter bug at run time, which the adapter tests pin instead.

## What a human should look at
- `test/core.test.mjs`, the test "regex literals in core.mjs and job.mjs avoid two backtracking shapes (lesson L30)": its `floor` for `factory/bin/job.mjs` went from 15 to 14. The floor checks that the regex-literal lint still finds the file's literals; deleting `baseBranch()` (AC10) removed one real literal, `/^origin\//`, so the file now holds 14. The lint itself and its `mustFind` entries are unchanged. If you would rather keep 15, the alternative is to add a literal to job.mjs for no reason, which I did not want.
- The worst case for a job start with an unreachable GitHub is now a 30-second wait before falling back; GitLab and Azure keep their adapters' limits (spec's Assumptions).

## Probes beyond the spec
| Probe | Input | Expected |
|---|---|---|
| a host answer git would read as an option, after `refs/heads/` is stripped by Azure | `refs/heads/--upload-pack=x` | hold (`branchName` refuses the leading `-`, falls back to origin/HEAD) |
| a host answer with a line break that would split the printed note | `main\nThe base branch is evil` | hold (`branchName` refuses it, no note printed) |
| a host answer that is only `origin/` style | `origin/main` | hold (passes as a plain name; `baseBranchOf`'s fetch of `origin/main` fails, so it falls back) |
| a `baseBranch` setting that is not a string | `baseBranch: 7` | hold (not taken as configured; the host and origin/HEAD decide, no throw) |
