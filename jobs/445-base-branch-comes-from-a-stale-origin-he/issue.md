# Base branch comes from a stale origin/HEAD after the remote's default branch changes

https://github.com/cbeeswax/karkhana/issues/445

**What happened:** in a project whose GitHub default branch changed from `feature/m0-extraction-validation` to `main`, the factory cut both job worktrees from the old branch. `baseBranch()` in `factory/bin/job.mjs` trusts the local `refs/remotes/origin/HEAD`, which git never updates after a clone, even when the remote's default branch changes. Intake caught it, because the code the issues referred to was missing, but only after a full intake run on each job.

**Expected:** when `baseBranch` is not set, the factory uses the code host's current default branch:
- `gh repo view --json defaultBranchRef` on GitHub;
- the matching call on GitLab and Azure DevOps.

It falls back to `origin/HEAD` only when the host is unreachable. At the least, it warns when `origin/HEAD` and the host disagree.

**Workaround:** run `git remote set-head origin <branch>`, or set `baseBranch` in `factory/factory.config.json`.
