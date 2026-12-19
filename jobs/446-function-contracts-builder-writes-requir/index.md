## Job 446-function-contracts-builder-writes-requir: Function contracts: builder writes Requires/Ensures on functions that matter, and the factory checks them

**Stage:** merged | **Kind:** feature | **Risk:** medium | **Spec rounds:** 3 | **Review rounds:** 2 | **Gate failures:** 1

### Timeline

- 2026-12-19T07:41:51.159Z intake
- 2026-12-19T07:43:42.875Z design: Not implemented yet; accept narrowed to skill + agent rules + JS/TS gate check + contracts config + bench case; C#/Python gate parsing cut as one follow-up; AC id format and bench replay floor need s…
- 2026-12-19T07:48:12.056Z spec
- 2026-12-19T08:09:15.343Z grill
- 2026-12-19T08:16:32.736Z spec: spec has gaps: see grill-1.md
- 2026-12-19T08:18:12.938Z grill
- 2026-12-19T08:20:32.843Z spec: factory accepted the recommended answers
- 2026-12-19T08:21:40.038Z grill
- 2026-12-19T08:23:17.610Z needs-human: Plan review: read spec.md and approve it, or give feedback, before any code is written.
- 2026-12-19T15:17:44.314Z build: plan approved by human
- 2026-12-19T15:45:09.319Z gate
- 2026-12-19T15:45:10.797Z build: gate failed (1)
- 2026-12-19T15:51:02.191Z gate
- 2026-12-19T15:51:03.831Z review
- 2026-12-19T15:52:44.463Z build: rework after review: simplification
- 2026-12-19T15:58:21.802Z gate
- 2026-12-19T15:58:23.557Z review
- 2026-12-19T15:59:21.650Z approve
- 2026-12-19T15:59:24.173Z needs-human: Approval needed: Auto-merge is turned off. Touches protected paths: .claude/agents/factory-builder.md, .claude/agents/factory-reviewer-code.md, .claude/agents/factory-reviewer-doubt.md, .claude/agent…
- 2026-12-19T16:09:59.931Z merged: merged by human

### Last gate on 0d5ea45

- `npm test`: passed

### Reviews

- Round 1: security pass, simplification fail, qa pass, architecture pass, code pass
- Round 2: simplification pass, security pass, architecture pass, qa pass, code pass

**Decided:** approval decided by code; plan approved by a human; merged by human

**Record:** https://github.com/cbeeswax/karkhana/tree/factory-records/jobs/446-function-contracts-builder-writes-requir

### Files

- [build-1.md](build-1.md)
- [build-2.md](build-2.md)
- [decision.md](decision.md)
- [design-1.md](design-1.md)
- [design-2.md](design-2.md)
- [design-3.md](design-3.md)
- [design.md](design.md)
- [feedback-1.md](feedback-1.md)
- [gate-1.md](gate-1.md)
- [gate-2.md](gate-2.md)
- [grill-1.md](grill-1.md)
- [grill-2.md](grill-2.md)
- [grill-3.md](grill-3.md)
- [intake.md](intake.md)
- [issue.md](issue.md)
- [pr.md](pr.md)
- [review-1-architecture.md](review-1-architecture.md)
- [review-1-code.md](review-1-code.md)
- [review-1-qa.md](review-1-qa.md)
- [review-1-security.md](review-1-security.md)
- [review-1-simplification.md](review-1-simplification.md)
- [review-2-architecture.md](review-2-architecture.md)
- [review-2-code.md](review-2-code.md)
- [review-2-qa.md](review-2-qa.md)
- [review-2-security.md](review-2-security.md)
- [review-2-simplification.md](review-2-simplification.md)
- [spec-1.md](spec-1.md)
- [spec-2.md](spec-2.md)
- [spec-3.md](spec-3.md)
- [spec.md](spec.md)
- [job.json](job.json)
