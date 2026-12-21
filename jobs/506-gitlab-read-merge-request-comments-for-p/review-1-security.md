# Security review, round 1: PASS

## Verdict
The change adds a read-only GitLab notes call and a pure mapper. It opens no new path for an attacker: the request path is built from a safe integer, the mapper never throws, and the existing bot, length and `/factory` filters apply unchanged.

## Findings
None.

## Minor (does not affect the verdict)
- Any commenter on the merge request can feed text into `pr-comments.md` and the retro, because `pullFeedback` has no role/trust filter. GitHub already behaves this way (#502) and the spec chose parity, so it is not new. The text is cut to 120 characters in the recorded mistake. If GitLab projects are public, consider a role filter later (`gitlabRole` exists).
- Bot detection by the token-bot username pattern is documented in DESIGN.md as a known gap. An automation account counts as a person until listed in `learning.ignoreAuthors`. This can only add noise, not bypass a check.
- Flags `unlisted-test-edit` in `test/contracts.test.mjs` and `test/core.test.mjs`: each is a changed `slice` index that follows from the one new Known-gaps bullet in DESIGN.md. The assertions are not weakened, so these are harmless.

## What I checked
- `gate-1.md`: first line `# Gate, round 1: PASS`, gated commit equals `git rev-parse HEAD` (30d5792f33a5e85484acd76328bdae3b52819f9a), the worktree is clean, and `npm test` reports 2024 run, 2022 passed, 0 failed, 2 skipped. The record holds, so I did not re-run the suite.
- Read `git diff origin/main...HEAD` for `factory/lib/gitlab.mjs` and `factory/lib/core/gitlab.mjs`, plus the test and DESIGN.md changes.
- The call: `pullPath(number)` with `job.pr.number`, which `reviewCommentScope` limits to a safe integer. The `glab api` call takes an argument array and sets no shell string. The query values are constants.
- Failure mode: a `glab` error throws a HostError. `scanReviewComments` in `factory/bin/job.mjs` catches it, skips the job, and records nothing.
- Mapper: it takes untrusted note JSON through `isPlain` and type checks, and anything malformed gives empty lists. System notes are dropped. No dependency was added.
- Read `pullFeedback` in `factory/lib/core/corrections.mjs`: authors are dropped, the output is only written to the job folder, and nothing is executed or interpolated into a shell.
