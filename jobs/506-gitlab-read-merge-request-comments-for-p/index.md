## Job 506-gitlab-read-merge-request-comments-for-p: GitLab: read merge request comments for pull request feedback (#502 follow-up)

**Stage:** merged | **Kind:** feature | **Risk:** medium | **Spec rounds:** 1 | **Review rounds:** 2 | **Gate failures:** 0

### Timeline

- 2026-12-21T08:20:17.149Z intake
- 2026-12-21T08:21:38.455Z design: GitLab code host pullFeedback is a confirmed null stub; reading merge request notes into the shape core already filters is a contained adapter change with tests and doc updates
- 2026-12-21T08:23:27.545Z spec
- 2026-12-21T08:26:31.904Z grill
- 2026-12-21T08:28:50.756Z build
- 2026-12-21T08:48:36.818Z gate
- 2026-12-21T08:48:38.462Z review
- 2026-12-21T08:49:06.997Z build: rework after review: privacy
- 2026-12-21T08:55:46.784Z gate
- 2026-12-21T08:55:48.677Z review
- 2026-12-21T08:56:16.950Z approve
- 2026-12-21T08:56:19.567Z needs-human: Approval needed: Auto-merge is turned off. Touches protected paths: factory/DESIGN.md, factory/lib/core.mjs, factory/lib/core/gitlab.mjs, factory/lib/gitlab.mjs. The approver did not run: the rules a…
- 2026-12-21T12:14:43.329Z merged: merged by human

### Last gate on 1178a95

- `npm test`: passed

### Reviews

- Round 1: code pass, security pass, privacy fail
- Round 2: security pass, code pass, privacy pass

**Decided:** approval decided by code; merged by human

**Record:** https://github.com/cbeeswax/karkhana/tree/factory-records/jobs/506-gitlab-read-merge-request-comments-for-p

### Files

- [build-1.md](build-1.md)
- [build-2.md](build-2.md)
- [decision.md](decision.md)
- [design-1.md](design-1.md)
- [design.md](design.md)
- [evidence-1.json](evidence-1.json)
- [evidence-2.json](evidence-2.json)
- [gate-1.md](gate-1.md)
- [gate-2.md](gate-2.md)
- [grill-1.md](grill-1.md)
- [intake.md](intake.md)
- [issue.md](issue.md)
- [pr.md](pr.md)
- [review-1-code.md](review-1-code.md)
- [review-1-privacy.md](review-1-privacy.md)
- [review-1-security.md](review-1-security.md)
- [review-2-code.md](review-2-code.md)
- [review-2-privacy.md](review-2-privacy.md)
- [review-2-security.md](review-2-security.md)
- [spec-1.md](spec-1.md)
- [spec.md](spec.md)
- [job.json](job.json)
