# Spec check, round 1: REVISE

## Verdict
The spec settles the mapping, the bot rule, the failure path and the docs, and its criteria hold when run through `gitlab.mjs`, `corrections.mjs` and the glab stub. Three small gaps remain: a Plan step that names the wrong import list, one stale phrase in `factory/DESIGN.md`, and docs that do not name GitLab's own AI reviewer. The builder can close all three.

## Sections checked
| Section | Checked | Raised |
|---|---|---|
| ## Goal | against issue.md and intake.md scope | none |
| ## Decisions that are hard to reverse | each row against note N25 and the code | none |
| ## Security lens | three answers against scanReviewComments and glab() | none |
| ## Privacy lens | three answers against pullFeedback, scanReviewComments and renderPullFeedback | gap 3 |
| ## Acceptance criteria | AC1 to AC8 with the NOTES fixture, each against its Self-check row and the code | gap 2, gap 3 |
| ## Out of scope | five items and their reasons | none |
| ## Plan | steps 1 to 6 | gap 1 |
| ## Tests that change | reran the grep over test and bench/cases | none |
| ## Docs that change | reran and widened the search to README, AGENTS, docs, .claude, DESIGN, REVIEW_CONTRACT | gap 2 |
| ## Self-check | AC1 to AC8 rows | none |
| ## Decision tables | three rows and the criteria they cite | none |
| ## Tool probes | both rows; reran the node regex probe | none |
| ## Assumptions | five items and their reasons | none |

## Questions for a human
None.

## Gaps the spec writer should close
- **Gap:** Plan step 1 says to import `gitlabPullFeedback` "beside `gitlabPullView` in the import list" of `test/core.test.mjs`, but `test/core.test.mjs` imports no GitLab function. `gitlabPullView` and `gitlabRole` are imported only in `test/hosts.test.mjs` (lines 22 and 23), and their pure test is there too (line 763). The `NOTES` fixture is also needed by both the AC1 to AC4 test and the AC5 test, which the Plan puts in two different files.
  **Answer:** Put the AC1 to AC4 test in `test/hosts.test.mjs` beside the `gitlabPullView` test, import `gitlabPullFeedback` there after `gitlabPullView` (one name per line), and declare `NOTES` once as a top-level const in that file, after checking that nothing else declares that name (lesson L121). Otherwise keep the test in `test/core.test.mjs` and declare `NOTES` inside each test that uses it.
  **Evidence:** `test/hosts.test.mjs:22`, `test/hosts.test.mjs:763`; `grep -n gitlab test/core.test.mjs` finds nothing.
  **Needs a human:** no
  **Builder can close:** yes
- **Gap:** AC7 changes only the parenthetical and the Known gap sentence of the pull request feedback paragraph at `factory/DESIGN.md:121`. Its first sentence would still say the commands "ask the code host for the pull request's comments, reviews and first 100 line comments", which is false for GitLab once it reads every note.
  **Answer:** In the same paragraph, change `comments, reviews and first 100 line comments` to `comments, reviews and line comments`. The amended Known gap sentence already says the 100 limit is GitHub's.
  **Evidence:** `factory/DESIGN.md:121` as it reads today; lesson L51.
  **Needs a human:** no
  **Builder can close:** yes
- **Gap:** The docs added by AC7 and AC8 tell a GitLab project to list "other automation" in `learning.ignoreAuthors`, but they name no account. GitLab's own AI code reviewer (GitLab Duo Code Review, which posts diff notes as the `GitLabDuo` user on GitLab.com) is the GitLab counterpart of `copilot-pull-request-reviewer`, which the GitHub default list already ignores. Its notes are long, its name does not match the token-bot pattern, so with this spec every Duo review note on a factory merge request is recorded as a `human-review-comment` mistake and sends the job to the retro.
  **Answer:** In the `learning.ignoreAuthors` row sentence that AC7 adds to `docs/configuration.md`, add `such as GitLabDuo, GitLab Duo's code reviewer` after `list any other automation account here`. The builder checks the account name against GitLab's Duo Code Review documentation first and leaves the example out if it cannot confirm it. Leave `DEFAULT_CONFIG.learning.ignoreAuthors` unchanged, because the issue asks for the filter unchanged.
  **Evidence:** default list in `docs/configuration.md:28`; issue.md asks that `learning.ignoreAuthors` stay unchanged. This is the conventional default.
  **Needs a human:** no
  **Builder can close:** yes

## Claims checked
- AC5 arguments: `api` in `factory/lib/gitlab.mjs` builds `-f` fields in the order of the query object's keys, then `--paginate`. With `{ sort, order_by, per_page }` and `pullPath(12)`, that gives exactly the AC5 list, matching how the tracker's `comments` call is logged in `test/hosts.test.mjs:716`.
- AC6: `glab()` checks `enabled()` on every call and throws `HostError(e.message, firstStderrLine, stderr)`. `HostError` keeps `err` (`factory/lib/hosts.mjs:19`), and the tracker test at `test/hosts.test.mjs:718` already shows `glab: 404 Not Found (HTTP 404)` for the same stub answer. Setting `FACTORY_NO_GLAB` inside the callback therefore throws before the stub runs, and no call is logged.
- AC4: core `pullFeedback` (`factory/lib/core/corrections.mjs:193`) reads `comments[].author`, `comments[].createdAt`, `lines[].user`, `lines[].created_at`, `path` and `line`, drops `who.type === 'Bot'`, needs 20 non-space characters (every NOTES body has more), stringifies ids and sorts stably by `at`. So the result is ids `2`, `3`, `4`, `5` with the stated kinds and places, and note 6 is dropped.
- `scanReviewComments` (`factory/bin/job.mjs:4337`) wraps the call in `attempt`, so a HostError skips the job as the spec says. Its per-job dedupe uses bare ids, not `kind:id`, but GitLab note ids are unique per instance, so a comment and a line cannot collide.
- Bot regex: reran with node. It returns true for the four Bot names of AC2 and false for the four User names, as the Tool probes row says, and also false for `project_7_bot_xyz` and `GitLabDuo` (gap 3).
- The note-shape fields rest on note N25, which reads GitLab's `note.rb` and UserBasic. UserBasic carries no `bot` field, so the Decisions table is right to drop the intake's `author.bot` rule.
- Widened docs search: the only lines about which host reads pull request feedback are `docs/learning.md:48`, `docs/configuration.md:27`, `docs/configuration.md:28` and `factory/DESIGN.md:121`, all covered by AC7 and gap 2. No SKILL.md, agent, README or REVIEW_CONTRACT line describes it.
- No `probes.anchors` name appears in the spec (checked against `DEFAULT_CONFIG.probes.anchors`), so no Boundary probes are owed.
- Accepted limit (not a gap): `--paginate` relies on glab joining the pages into one JSON array. The tracker's issue notes and issue lists already depend on this, and a merge request with over 100 notes that printed joined arrays would fail to parse, so the scan would skip the job as it does for any HostError. Nothing new is at risk.
- Accepted limit (not a gap): GitLab internal bot users other than token bots (service accounts, the support bot) count as people. This is recorded by AC8 and the design's open question, with `learning.ignoreAuthors` as the remedy.

## Lessons waiting for a check
| Lesson | Result | Reason |
|---|---|---|
| L30 | not applicable | The job adds no regex to scanDiff or SCAN_PATTERNS; the only new regex tests one GitLab username, never diff text. |
