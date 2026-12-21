# Gate, round 2: PASS

Checked against origin/main at 29fd5f5.

Gated commit: 1178a9527479a1d49ba2b2305f9a3057e998a42e.

Diff: 9 files, +150 -12.

## Flags for reviewers

Not blocking. Confirm each one as a finding in your review, or explain why it is harmless.

- `unlisted-test-edit` in test/contracts.test.mjs:457: 1 assertion line edited or removed in a test file the spec's ## Tests that change section does not list
- `unlisted-test-edit` in test/core.test.mjs:11831: 1 assertion line edited or removed in a test file the spec's ## Tests that change section does not list

## Acceptance criteria evidence

| Criterion | Status | Evidence |
|---|---|---|
| AC1 | proven | `test/hosts.test.mjs` |
| AC2 | proven | `test/hosts.test.mjs` |
| AC3 | proven | `test/hosts.test.mjs` |
| AC4 | proven | `test/hosts.test.mjs` |
| AC5 | proven | `test/hosts.test.mjs`, `factory/lib/gitlab.mjs` |
| AC6 | proven | `test/hosts.test.mjs` |
| AC7 | proven | `docs/learning.md`, `docs/configuration.md`, `factory/DESIGN.md` |
| AC8 | proven | `factory/DESIGN.md`, `test/contracts.test.mjs` |

Rule anchors (lesson L10): decideHostMerge from the diff. The spec has no Boundary probes section.

## Function contracts

Mode `public`: 1 public declaration checked in changed JavaScript, TypeScript, C#, Python, Java, Kotlin, Scala, Go, Rust, Ruby, PHP, C, C++ and Swift files.

No findings.

## Compiler strictness

Not checked, JavaScript is not type-checked: factory/lib/gitlab.mjs, test/contracts.test.mjs, test/core.test.mjs, test/hosts.test.mjs. Set "checkJs": true and "strict": true in a jsconfig.json or tsconfig.json, and run tsc in a check.

## Duplicated code

Mode `flag`, runs of 6 or more meaningful added lines, against 29 source file(s).

No added run repeats code already in the repository.

## Checks

- PASS `npm test` (5m 24s). Exit code 0. Reused the builder's `node factory/bin/checks.mjs` run on this commit. Tests: 2024 run, 2022 passed, 0 failed, 2 skipped.
  Per-test results: 2024 tests read from the node --test spec output: 2022 passed, 0 failed, 2 skipped.

## Acceptance criteria tests

Each quoted test is looked up among the tests this gate's checks ran.

| Criterion | Status | Quoted tests |
|---|---|---|
| AC1 | ran-passed | "gitlabPullFeedback shapes merge request notes as GitHub comments and line comments, leaving out system notes (#506)" passed |
| AC2 | ran-passed | "gitlabPullFeedback knows only an access token bot user as a bot, and an author with no user name is null (#506)" passed |
| AC3 | ran-passed | "gitlabPullFeedback never throws: junk gives empty lists, a system diff note is left out, a bad position gives null (#506)" passed |
| AC4 | ran-passed | "gitlab notes pass through the unchanged pullFeedback filter: people kept, the token bot and system note left out (#506)" passed |
| AC5 | ran-passed | "gitlab: the code host reads a merge request's notes as pull request feedback (#506)" passed |
| AC6 | ran-passed | "gitlab: the code host reads a merge request's notes as pull request feedback (#506)" passed |
| AC8 | ran-passed | "contracts: the documentation names the check (AC21, AC22)" passed |

## Commit attribution

Checked 3 commit(s) the job added for `Factory-Job: 506-gitlab-read-merge-request-comments-for-p` and a `Factory-Stage` that names a factory stage: 0 failed, 0 exempt.

## Re-route

Nothing added: the diff touches no surface this job lacks.

## Review panel

Rule: full. Reviewers: code, security, privacy. Reason: a normal round.
Beyond the conflict: none.
Range for code: 30d5792f33a5e85484acd76328bdae3b52819f9a..1178a9527479a1d49ba2b2305f9a3057e998a42e (delta since round 1).
Range for security: 30d5792f33a5e85484acd76328bdae3b52819f9a..1178a9527479a1d49ba2b2305f9a3057e998a42e (delta since round 1).
Range for privacy: 30d5792f33a5e85484acd76328bdae3b52819f9a..1178a9527479a1d49ba2b2305f9a3057e998a42e (delta since round 1).
