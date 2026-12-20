# Spec check, round 1: CLEAR

## Verdict
The spec settles every decision a builder would otherwise guess at: where the branch comes from, the full fallback order, which host answers count, what a host branch origin lacks does, the exact note text and where it goes, and which existing tests change. Its claims about the code, the stubs and the docs hold when checked against the worktree.

## Sections checked
| Section | Checked | Raised |
|---|---|---|
| ## Goal | against the issue and intake scope (host call on all three hosts, fallback order, mismatch note, one shared implementation) | none |
| ## Root cause | Reproduction, Cause and Why the fix removes it, against both `baseBranch()` copies and `startJob` and `cut` | none |
| ## Decisions that are hard to reverse | five rows, each against the code it names | none |
| ## Acceptance criteria | AC1 to AC12, each against its Self-check row, the adapters, the stubs and the job and release flows | none |
| ## Out of scope | five items and their reasons | none |
| ## Plan | steps 1 to 8 | none |
| ## Tests that change | four changed rows and two none rows, searches re-run over `test/*.mjs` | none |
| ## Docs that change | both searches re-run and widened to README, docs, agent and skill files, CONTEXT and the review contract | none |
| ## Test plan | each criterion's test file and stub | none |
| ## Self-check | AC1 to AC12 rows traced through the code | none |
| ## Decision tables | both rows, Throws and Overlap | none |
| ## Assumptions | eight items and their reasons | none |

## Questions for a human
None.

## Gaps the spec writer should close
None.

## Claims checked
- Root cause holds. `baseBranch()` at `factory/bin/job.mjs` line 657 and its copy at `factory/bin/release.mjs` line 67 return `cfg.baseBranch`, else `git symbolic-ref --short refs/remotes/origin/HEAD` with `origin/` stripped, else `git branch --show-current`, else `main`; nothing else in `factory/` reads `origin/HEAD` (grep for `symbolic-ref` and `origin/HEAD` finds only these). `startJob` line 1557 takes the base before `remote` is computed and only then fetches `origin/<base>`; `cut` fetches and tags `origin/<base>`. The plan replaces both copies, so the fix lands on the cause, not the symptom.
- `gh repo view --json defaultBranchRef`, run in the worktree, printed `{"defaultBranchRef":{"name":"main"}}`, matching the spec's L68 record.
- `gh` in `factory/lib/env.mjs` passes a finite positive `timeout` to `execFileSync` and trims stdout, so a stub that prints nothing gives an empty string and `JSON.parse` throws, as AC4 and AC7 rely on. `run` in `factory/lib/github.mjs` wraps gh failures in `HostError` with stderr as `err`.
- GitLab's `api` in `factory/lib/gitlab.mjs` builds `['api', '-X', method, path, ...]`, returns null on empty output and has a 120 000 ms glab timeout; the REST client in `factory/lib/rest.mjs` has a 60 000 ms limit and throws `HostError` on a non-2xx status, as the Assumptions say.
- `hostStub` in `test/job.test.mjs` prints nothing for a call it does not know, logs every call as its args joined by spaces, and `makeHost` pushes only `main` and never sets `origin/HEAD`, so every existing host test falls back to the current branch `main` as today.
- The full-flow tests for GitLab and Azure in `test/job.test.mjs` also meet the new call: `GLAB_FLOW_STUB` answers `{}` for `projects/:id` and `AZURE_FLOW_STUB` answers `{}` for the repository GET, so `defaultBranch` gives null and the job falls back to `main`; neither test asserts the whole stub log, and the Jira flow test only checks `h.log()` with `includes`. The spec does not list them, and none needs a change.
- The only whole-log comparisons after a job start are covered: `loggedBody` gains `repo`, and the release host test's `startsWith` gains the `repo view` line (the stub logs that call before `release create`). The split test that compares log lengths runs with GitHub off. The `deepEqual` over a log near the deploy tests reads `deploys.log`, not the host.
- `/^Created job (\S+) on branch /m` in `factory/bin/worker.mjs` still finds the id when the note is the second line.
- The names `branchName`, `pickBaseBranch` and `baseBranchOf` appear nowhere in `factory/`, `test/` or `bench/` today, so no top-level const clashes (L121).
- `hosts.mjs` already imports from `./core.mjs` and `./env.mjs`, so `baseBranchOf` adds no import cycle beyond the existing adapter one.
- `docs/configuration.md` has a `label` row as the first row of its first table and no `baseBranch` row; the Code host row of `factory/DESIGN.md` ends with `Branches are pushed and deleted with git, outside it.`; the widened docs search found no other text describing how the base branch is chosen.
- Builder note, not a spec change. For gh output that is JSON but not an object (`null`, `[]`), reading `defaultBranchRef.name` throws a `TypeError` instead of giving null. `baseBranchOf` catches every throw, so the job still falls back; reading the field with optional chaining keeps AC4's wording (null when the field is missing) true for those outputs too.
- Accepted limit (not a gap): with several git remotes and no `gh repo set-default`, gh may refuse to pick a repository; the pull request calls already share that behaviour, and the new call falls back to `origin/HEAD` when it does.

## Lessons waiting for a check
| Lesson | Result | Reason |
|---|---|---|
| L30 | not applicable | The spec adds no regex to scanDiff or SCAN_PATTERNS; its one new regex in branchName is a single bounded character class over a host answer. |
| L68 | met | The spec ran the real gh command and the real git steps, and says plainly that the GitLab and Azure fields were taken from their references and only pinned against stubs, with a fallback if they differ. |
