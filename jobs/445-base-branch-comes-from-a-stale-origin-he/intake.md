# Intake: Base branch comes from a stale origin/HEAD after the remote's default branch changes

**Decision:** accept
**Type:** bug
**Risk:** medium
**Pain:** low
**Surfaces:** logic, docs

## Summary
When `baseBranch` is not set, the factory takes the base branch from the local `refs/remotes/origin/HEAD`, which git writes at clone time and never updates. After a remote's default branch changes, every job is cut from the old branch and the mistake only shows once an intake run has been paid for. The fix asks the code host for its current default branch first and keeps `origin/HEAD` as the fallback when the host cannot answer.

## Scope
- In:
  - A "default branch" call on the code host interface, for all three hosts: GitHub (`gh repo view --json defaultBranchRef`), GitLab (the project's `default_branch`) and Azure DevOps (the repository's `defaultBranch`, with `refs/heads/` removed).
  - The order when `baseBranch` is unset: the host's default branch, then `origin/HEAD`, then the current branch, then `main`. A configured `baseBranch` still wins and makes no host call.
  - No host call when the code host is off or there is no `origin` remote (local jobs keep today's behaviour).
  - A host that is unreachable, unauthenticated or returns nothing usable falls back to `origin/HEAD` and does not stop the job.
  - A visible note in the command's report when the host and `origin/HEAD` disagree, naming both branches and the `git remote set-head origin <branch>` fix.
  - The same rule in `factory/bin/release.mjs`, which carries its own copy of `baseBranch()`; the two should share one implementation so they cannot drift.
  - The choice itself as a pure function in `factory/lib/core/` with tests, per the repository rule that code decides; job tests through the existing host stubs (`FACTORY_GH`, `FACTORY_GLAB`, `FACTORY_AZURE`).
  - Docs: wherever the base branch rule is described (`factory/DESIGN.md`, `docs/`), kept true.
- Out:
  - Repairing the local `origin/HEAD` automatically (`git remote set-head`). The factory would be rewriting a ref in the user's checkout; the note tells them how.
  - Re-basing jobs that were already cut from the wrong branch. `job.base` is fixed when the job starts.
  - Bitbucket or other hosts the factory has no adapter for.

## Where it lands
- `factory/bin/job.mjs`: `baseBranch()` (line 657), called once from `startJob` (line 1557), which then fetches `origin/<base>` and cuts the worktree from it.
- `factory/bin/release.mjs`: the duplicate `baseBranch()` (line 67), called from `cut` (line 94).
- `factory/lib/github.mjs` (`githubCodeHost`), `factory/lib/gitlab.mjs` (`gitlabCodeHost`), `factory/lib/azure.mjs` (`azureCodeHost`): one new method each. `factory/lib/hosts.mjs` holds `openCodeHost`, `HostError` and `attempt`, which already give the "failed call becomes a fallback" shape.
- `factory/lib/core/` (likely `config.mjs` or `routing.mjs`) and `factory/lib/core.mjs`: the pure choice and its export.
- `test/core.test.mjs`, `test/hosts.test.mjs`, `test/job.test.mjs` or a shard, and the release tests.
- `factory/DESIGN.md` and `docs/`, where they state the rule.

Expected size: well under the 800-line target.

## What was checked
- Confirmed by reading: both `baseBranch()` copies return `cfg.baseBranch`, else `git symbolic-ref --short refs/remotes/origin/HEAD`, else the current branch, else `main`. Neither asks the host. No code host adapter has a default-branch call today.
- Confirmed: `startJob` only fetches `origin/<base>` after choosing `base`, so a stale `origin/HEAD` is never corrected.
- Not reproduced by running: no repository with a changed default branch was set up. That git leaves `origin/HEAD` alone after clone is documented git behaviour, and the code path has no other source for the branch.

## Risks and open questions
- This choice decides the base of every job and the target of every release, so a wrong answer from a host adapter is worse than the bug. The fallback must be taken on any failure, and an empty or odd answer (an empty repository, a branch name that is not on `origin`) must count as a failure.
- It adds one host call to each job start and each release cut. It needs a bounded wait so an unreachable host does not hang job creation; the spec should check what timeout the existing host calls already have.
- Existing job tests that stub the host will see a new call. Stubs that log calls and assert order may need updating, which could add to the diff.
- When the host and `origin/HEAD` disagree, the host's branch may not have been fetched yet. `startJob` already fetches `origin/<base>` before it resolves `baseRef`, and falls back to a local `<base>` if the remote ref is missing; the spec should say what happens when neither exists.
- Changes under `factory/` go to a human for approval.
- For the spec to settle, not a blocker: whether the mismatch note is only in the command's report or also in the job's history.
