# Decision: escalate (written by the factory; the approver did not run)

## Why
The rules already require a human to approve this merge, so the factory did not run the approver agent.
- Auto-merge is turned off
- Touches protected paths: factory/DESIGN.md, factory/lib/core.mjs, factory/lib/core/gitlab.mjs, factory/lib/gitlab.mjs

## For the human
- Pull request: https://github.com/cbeeswax/karkhana/pull/507
- Not checked by anyone: whether the diff does what the issue asked, whether it stays inside the scope in intake.md, whether pr.md is true, and whether the reviews were deep enough. The approver checks these, and it did not run.
- The question: should this merge as it stands?

## Checked
### Gate, round 2
- Commit: 1178a95
- PASS `npm test` (main)

### Reviews, round 2
- security (pass): Round 2 delta only restricts GitLab diff-note paths to 1-300 characters without control characters or backticks, falling back to null. No new attack surface.
- code (pass): Round 2 delta (path filter for GitLab diff-note paths, with its Ensures line and test) is correct and commented; gate record holds; no findings.
- privacy (pass): GitLab diff-note paths are now bounded (1-300 chars, no control characters or backticks) and tested; round 1 finding fixed, no new privacy issues.
