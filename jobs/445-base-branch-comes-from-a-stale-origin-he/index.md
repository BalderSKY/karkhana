## Job 445-base-branch-comes-from-a-stale-origin-he: Base branch comes from a stale origin/HEAD after the remote's default branch changes

**Stage:** merged | **Kind:** bug | **Risk:** medium | **Spec rounds:** 1 | **Review rounds:** 1 | **Gate failures:** 0

### Timeline

- 2026-12-20T04:46:28.261Z intake
- 2026-12-20T04:47:26.822Z spec: Confirmed: baseBranch() in job.mjs and release.mjs trusts the local origin/HEAD and never asks the code host; fix asks the host first on GitHub, GitLab and Azure, falls back to origin/HEAD, and notes…
- 2026-12-20T04:55:06.888Z grill
- 2026-12-20T04:58:11.293Z build
- 2026-12-20T05:13:07.007Z gate
- 2026-12-20T05:25:01.780Z review
- 2026-12-20T05:26:28.321Z approve
- 2026-12-20T05:26:30.663Z needs-human: Approval needed: Auto-merge is turned off. Touches protected paths: factory/DESIGN.md, factory/bin/job.mjs, factory/bin/release.mjs, factory/lib/azure.mjs, factory/lib/core.mjs. The approver did not …
- 2026-12-20T05:36:56.364Z merged: merged by human

### Last gate on 8fce6b9

- `npm test`: passed

### Reviews

- Round 1: security pass, code pass, qa pass

**Decided:** approval decided by code; merged by human

**Record:** https://github.com/cbeeswax/karkhana/tree/factory-records/jobs/445-base-branch-comes-from-a-stale-origin-he

### Files

- [build-1.md](build-1.md)
- [decision.md](decision.md)
- [gate-1.md](gate-1.md)
- [grill-1.md](grill-1.md)
- [intake.md](intake.md)
- [issue.md](issue.md)
- [pr.md](pr.md)
- [review-1-code.md](review-1-code.md)
- [review-1-qa.md](review-1-qa.md)
- [review-1-security.md](review-1-security.md)
- [spec-1.md](spec-1.md)
- [spec.md](spec.md)
- [job.json](job.json)
