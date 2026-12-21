# Privacy review, round 1: FAIL

## Verdict
Authors are dropped and the data flow matches GitHub's, but the new GitLab mapper keeps a file path from GitLab's reply with only a type check, and the path is then written to job files and a mistake record with no length or shape bound.

## Findings
### [major] Outside `position` path kept and shown with only a `typeof` check
- **Where:** factory/lib/core/gitlab.mjs:77-82
- **Evidence:** `notePlace` takes `new_path`/`old_path` with `typeof v === 'string'` and nothing else. `pullFeedback` (factory/lib/core/corrections.mjs:205) repeats `typeof l.path === 'string'`. `scanReviewComments` (factory/bin/job.mjs:4351) puts the path into a recorded mistake with no cap (only the text is cut at 120). `renderPullFeedback` (corrections.mjs:233) writes it into `pr-comments.md` inside a backtick span, so a path with a backtick or a newline breaks the heading. The GitLab reply is another service's output, not something the program wrote. A type check is not a bound.
- **Fix:** In `notePlace`, accept a path only if it matches a bounded pattern and length (for example no control characters or backticks, at most 300 characters), and otherwise use null. Add a test with an overlong and a newline-bearing path.
- **Repeats:** no

## Minor (does not affect the verdict)
- Comment bodies are kept in full in `pr-comments.md`. This is the existing GitHub behaviour, so it is not new here.
- Authors are not stored (`pullFeedback` drops `who`). No new third party receives data. Notes are read from the host the project already uses.

## What I checked
- Read `gate-1.md` (PASS, gated commit 30d5792f33a5e85484acd76328bdae3b52819f9a). I did not run tests. I questioned no test results.
- Read `git diff main...HEAD` for `factory/lib/core/gitlab.mjs` and `factory/lib/gitlab.mjs`.
- Read the consumers: `pullFeedback`, `renderPullFeedback` and `scanReviewComments`.
- Compared them with GitHub's `pullFeedback` in `factory/lib/github.mjs`.
- No absolute local paths reach any output.
