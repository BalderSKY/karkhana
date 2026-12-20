# Security review, round 1: PASS

## Verdict
The host-supplied branch name is validated by an allowlist before it reaches `git fetch`, a worktree ref or printed output, and every host failure falls back to today's rule. No exploitable path found.

## Findings
None.

## Minor (does not affect the verdict)
- The note prints `origin/HEAD`'s branch (`head`) without `branchName`; it comes from the local checkout's own ref, not from the host, so it is not an attacker-controlled boundary.
- A refused or unfetchable host answer falls back silently (documented in the spec's Known gaps bullet), so a host returning a bad name is not surfaced to the user.

## What I checked
- Gate record: `gate-1.md` first line is `# Gate, round 1: PASS`, `Gated commit: 8fce6b9b0598b2b5f9966c3165873ff6268830be.` equals `git rev-parse HEAD` in the worktree, `git status --porcelain --untracked-files=no` printed nothing, and the one check line reads `- PASS npm test ... Tests: 1875 run, 1873 passed, 0 failed, 2 skipped.` So the record holds and I did not re-run the suite.
- Range: whole diff `origin/main...HEAD` (gate line `Range for security: whole diff`), read in full for `factory/lib`, `factory/bin`.
- Trust boundary: `baseBranchOf` in `factory/lib/hosts.mjs` passes the host answer through `branchName` (`factory/lib/core/host.mjs`) before use. The allowlist `^[A-Za-z0-9._/-]{1,255}$` plus the leading `-`, `..`, `//`, `/.`, `.lock` and `HEAD` refusals excludes option injection (`-x`), refspec characters (`:`, `+`, `~`, `^`) and whitespace. The linear regex has no ReDoS risk.
- Command injection: `gitTry` uses `spawnSync('git', args)` with an argument array, no shell; the branch is a single argv element, and `gh` and `glab` calls use fixed argument arrays. Azure's request path uses fixed `project` and `repo` pieces from config.
- Fail closed: any throw from `host.defaultBranch()` is caught and read as no answer; an unfetchable host branch is dropped and the pick is made again without it; non-JSON `gh` output throws a `HostError`, which is caught.
- Config precedence: `cfg.baseBranch` wins with no host call, so an operator can pin the base.
- Dependencies: none added or upgraded; no secrets or logging of tokens in the diff.
- Printed note contains only the validated host branch and the local `origin/HEAD` name.

RESULT: verdict=pass summary="Host branch answer is allowlist-validated before git fetch and output, argv-array only, all failures fall back; no exploitable path"
