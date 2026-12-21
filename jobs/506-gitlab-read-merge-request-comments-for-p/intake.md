# Intake: GitLab: read merge request comments for pull request feedback (#502 follow-up)

**Decision:** accept
**Type:** feature
**Risk:** medium
**Pain:** low
**Surfaces:** api, logic, pii, docs

## Summary
The GitLab code host's `pullFeedback(number)` will read a merge request's notes through `glab api` and return them in the `{ comments, reviews, lines }` shape core's `pullFeedback` already filters, so `job.mjs corrections` and `learn` record reviewers' comments for projects on GitLab as they do on GitHub. Today the GitLab host answers `null`, so such a project never learns from what its reviewers write.

## Scope
- In:
  - `gitlabCodeHost().pullFeedback(number)`: one paginated read of `projects/:id/merge_requests/:iid/notes` (oldest first, as the tracker's `comments` reads issue notes), with system notes (`system: true`) left out.
  - Shaping each note into what core reads: a general note into `comments` (`id`, `body`, `createdAt`, `author.login`), a diff note (`type: "DiffNote"`, with `position.new_path` / `position.new_line`, falling back to the old side for a removed line) into `lines` (`id`, `body`, `created_at`, `path`, `line`, `user.login`). The shaping is a pure function and belongs in `factory/lib/core/gitlab.mjs` beside `gitlabPullView`, exported through `core.mjs`, with a test in `test/core.test.mjs`.
  - Bots: GitLab marks an automated author with `author.bot: true` (project and group access tokens, service accounts); map it to the `type: 'Bot'` core already drops. The author's `username` becomes `login`, so `learning.ignoreAuthors` works unchanged.
  - A failed read throws a HostError (use `api`, not `tryApi`), which `scanReviewComments` already turns into "skip this job".
  - Tests in `test/hosts.test.mjs` through the `FACTORY_GLAB` stub: the mapped result, system notes dropped, a diff note's path and line, a failing glab as a HostError.
  - Docs: `docs/learning.md:48` and `docs/configuration.md:27` ("GitHub only"), `factory/DESIGN.md:121` ("GitLab and Azure DevOps answer none yet"; Azure stays), and the comment at `factory/lib/gitlab.mjs:147`.
- Out:
  - `reviews`: GitLab has no review summary with text. An approval is a system note with no body, so it carries nothing core would keep (20 non-space characters minimum). Return `reviews: []`. The issue allows this ("if GitLab has them").
  - Azure DevOps `pullFeedback` (`factory/lib/azure.mjs:211` stays `null`); not asked for.
  - Any change to core's `pullFeedback` filter, the `/factory` command rule, the window, or `scanReviewComments`. The issue says the filter is unchanged.
  - Resolved-state or thread structure of discussions: each note is one piece of feedback, as each GitHub line comment is.

Expected size: well under the 800-line target (about 40 lines of code, 100 to 150 of tests, a few doc lines).

## Where it lands
- `factory/lib/gitlab.mjs`: `pullFeedback` at line 148, and its comment at 147.
- `factory/lib/core/gitlab.mjs` and `factory/lib/core.mjs`: the pure note-to-feedback shaping and its re-export.
- `test/hosts.test.mjs` (GitLab code host tests; the GitHub equivalent is at line 1095), `test/core.test.mjs`.
- `docs/learning.md`, `docs/configuration.md`, `factory/DESIGN.md`.
- Unchanged but read: `factory/lib/core/corrections.mjs:193` (`pullFeedback`), `factory/bin/job.mjs:4337` (`scanReviewComments`), `factory/lib/github.mjs:107` (the shape to match).

## What I confirmed
- `factory/lib/gitlab.mjs:148` is `pullFeedback: () => null`, with a comment saying merge request comments are not read yet. `scanReviewComments` passes that `null` to core's `pullFeedback`, which returns `[]` for anything not a plain object, so nothing is recorded. The ticket's claim holds.
- GitHub's implementation returns `{ comments, reviews, lines }` and throws a HostError when the pull request cannot be read.
- The GitLab tracker already drops system notes for issue comments (`n.system !== true`, line 77), so the same rule has a precedent in this file.
- Core identifies a person by `who.login` and `who.type !== 'Bot'`, so the GitLab adapter must map `username` to `login`; passing GitLab's author object through unmapped would drop every comment.
- Not run: no live GitLab was queried. The notes API field names (`system`, `type`, `position.new_path`, `position.new_line`, `author.bot`) are from my knowledge of GitLab's REST API v4; the spec should verify them against GitLab's documentation or `notes.md`.

## Risks and open questions
- **Ids across kinds.** Core dedupes on `kind:id` and `job.reviewComments` stores bare ids. GitLab note ids are unique across a project, so general and diff notes cannot collide; no change needed.
- **Personal data.** Reviewers' usernames and the text they typed are read from GitLab; the text is written to `pr-comments.md` and a 120-character excerpt to the mistakes record. This is the same handling #502 introduced for GitHub, now reached by a second host, hence `pii`. Authors must stay out of what is stored, as core already ensures.
- **Bot detection.** `author.bot` may be absent on older self-managed GitLab versions; then a token bot's note would count as a person's. `learning.ignoreAuthors` is the fallback, and the docs should say so.
- **Multi-line and file-level diff notes.** A note on a file or an image has no `new_line`; path with a null line must be accepted (core already allows a null line).
- **Pagination.** `--paginate` reads every page, where GitHub reads the first 100 line comments. Reading all is the better behaviour and matches the tracker's `comments`; the cost grows with a merge request's notes but runs once per job per scan.
- Changes are under `factory/`, so the merge goes to a human for approval regardless of this rating.
