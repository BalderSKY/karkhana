# Decision: escalate (written by the factory; the approver did not run)

## Why
The rules already require a human to approve this merge, so the factory did not run the approver agent.
- Auto-merge is turned off
- Touches protected paths: .claude/agents/factory-builder.md, .claude/agents/factory-reviewer-code.md, .claude/agents/factory-reviewer-doubt.md, .claude/agents/factory-reviewer-qa.md, .claude/agents/factory-spec.md

## For the human
- Pull request: https://github.com/cbeeswax/karkhana/pull/447
- Not checked by anyone: whether the diff does what the issue asked, whether it stays inside the scope in intake.md, whether pr.md is true, and whether the reviews were deep enough. The approver checks these, and it did not run.
- The question: should this merge as it stands?

## Checked
### Gate, round 2
- Commit: 0d5ea45
- PASS `npm test` (main)

### Reviews, round 2
- simplification (pass): round-1 duplicate helper replaced by stringList; no new findings
- security (pass): Round 2 delta swaps a local helper for the equivalent stringList; no new trust path, no findings
- architecture (pass): Round 2 delta only reuses stringList in contracts.mjs; no boundary, dependency or invariant change; round 1 pass stands
- qa (pass): Round 2 delta is a safe helper-reuse refactor; tests pass and no QA findings
- code (pass): Round 2 delta only swaps the local helper for the existing stringList; no findings
