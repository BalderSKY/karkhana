## Summary

### What
When the factory starts a job from a ticket, or cuts a release, it now asks the code host (GitHub, GitLab or Azure DevOps) which branch is the repository's default, and builds from that. If the local checkout still points at an older default, the factory says so and prints the one git command that fixes it. When the host cannot answer, everything works exactly as before.

### Why
Without a `baseBranch` setting, the factory took the base branch from the checkout's `origin/HEAD`, which git writes once at clone time and never updates. After a repository's default branch was changed on the host, every new job was quietly cut from the old branch, and the mistake only showed after an intake run had already been paid for. Releases were tagged on the old branch the same way.

### How
- Each code host adapter gained one small call that returns the host's default branch.
- One shared helper replaces the two copies of the old lookup (one in job start, one in the release cut). The order is: the `baseBranch` setting, then the host's answer, then `origin/HEAD`, then the current branch, then `main`.
- The host's answer is only trusted when it is a plain branch name (ASCII letters, digits, `.`, `_`, `-`, `/`, nothing git would misread), and only when origin really has that branch; otherwise the factory falls back to the old rule. Any failure of the host call, of any kind, counts as no answer, so this change can never stop a job from starting where it started before.
- Only a job from a ticket asks the host; a local job keeps the old rule. The factory never moves `origin/HEAD` itself: rewriting a ref in someone's checkout is their call, so it prints `git remote set-head origin <branch>` instead.
- One test threshold moved: a lint test that counts regex literals in the job script went from at least 15 to at least 14, because the deleted lookup held one of them.

## Component diagram

```mermaid
flowchart LR
  create[Job start]:::changed --> pick[Base branch helper]:::added
  cut[Release cut]:::changed --> pick
  pick --> rules[Base branch rules]:::added
  pick --> adapters[Code host adapters]:::changed
  adapters --> host[(GitHub, GitLab or Azure DevOps)]:::unchanged
  pick --> git[(Local git checkout)]:::unchanged
```

## Sequence diagram

```mermaid
sequenceDiagram
  actor Maintainer
  Maintainer->>Job start: create a job from ticket 7
  Job start->>Base branch helper: which branch is the base?
  Base branch helper->>Code host: what is your default branch?
  Code host-->>Base branch helper: trunk
  Base branch helper->>Local git checkout: read origin/HEAD, fetch trunk
  Local git checkout-->>Base branch helper: origin/HEAD is old, trunk fetched
  Base branch helper-->>Job start: trunk, with a set-head note
  Job start-->>Maintainer: job created on trunk, and the git command to fix origin/HEAD
```

## Tests
- Automated: the branch-name check and the choice order, with every row the spec pins, including odd inputs (empty, too long, starting with `-`, non-ASCII, not a string).
- Automated: each of the three host adapters against its stand-in host: a normal answer, no branch named, garbage output, and a failing call.
- Automated: the shared helper skips the host when the setting is present or the host may not be asked, and survives a host call that crashes.
- Automated, on real throwaway git repositories with a stand-in GitHub: a job from a ticket is cut from the host's branch when `origin/HEAD` is stale and prints the fix; it falls back silently when the host gives no answer, a refused name, or a branch origin lacks; the setting and local jobs never ask the host; a release cut tags the host's branch and prints the fix.
- Checked by hand: the new tests fail on the code before this change.
- Not tested: real GitLab and Azure DevOps services; their answers are pinned only against stand-ins built from each service's API reference.
