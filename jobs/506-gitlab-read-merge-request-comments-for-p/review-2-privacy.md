# Privacy review, round 2: PASS

## Verdict
The round 1 finding is fixed: a path from GitLab's reply is now kept only when it is 1 to 300 characters with no control character or backtick, and a test covers it.

## Findings

## Minor (does not affect the verdict)
- Comment bodies are still kept in full, as GitHub's already are. This is unchanged from round 1.

## What I checked
- Read my round 1 review and `git diff 30d5792f33a5e85484acd76328bdae3b52819f9a..1178a9527479a1d49ba2b2305f9a3057e998a42e`. It changes `USABLE_PATH` and `notePlace` in `factory/lib/core/gitlab.mjs`, and adds test cases in `test/hosts.test.mjs`.
- The pattern bounds the length and rejects control characters, DEL and backticks, so the heading in `pr-comments.md` cannot break. An unusable new path falls back to the old path, then to null.
- Gate 2 is `# Gate, round 2: PASS` with gated commit 1178a9527479a1d49ba2b2305f9a3057e998a42e. I did not check the other record conditions, so I treat it as informational.
- Ran `node --test --test-name-pattern="gitlabPullFeedback never throws" test/hosts.test.mjs`: 1 test run, 1 passed, 0 failed.
- No absolute local paths reach any output, and no new third party receives data.
