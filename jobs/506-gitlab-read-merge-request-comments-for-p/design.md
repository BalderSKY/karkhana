# Design: GitLab: read merge request comments for pull request feedback (#502 follow-up)

## Where this lives

```
job.mjs scanReviewComments (unchanged)
   │  host.pullFeedback(number)          ← throws HostError → "skip this job" (unchanged)
   ▼
factory/lib/gitlab.mjs  gitlabCodeHost().pullFeedback      (I/O: one paginated glab api GET)
   │  raw notes array
   ▼
factory/lib/core/gitlab.mjs  gitlabPullFeedback(notes)     (pure: notes → GitHub-shaped { comments, reviews, lines })
   │
   ▼
factory/lib/core/corrections.mjs  pullFeedback(raw, cfg)   (unchanged filter: bots, short, /factory, ignoreAuthors)
```

- `factory/lib/gitlab.mjs` (adapter, I/O): today `pullFeedback: () => null` (line 148). It already reads issue notes for the tracker's `comments` with `api('GET', …/notes, { query: { sort: 'asc', order_by: 'created_at', per_page: PER_PAGE }, all: true })` and drops `system === true`. `api` throws a HostError on any glab failure or non-JSON answer; `tryApi` swallows.
- `factory/lib/core/gitlab.mjs` (pure): turns GitLab's REST answers into the views core already reads with GitHub's field names (`gitlabPullView`, `gitlabRole`). The new shaping function belongs here, for the same reason: core's rules stay host-neutral and the GitLab-specific mapping stays in one pure, tested place.
- `factory/lib/core/corrections.mjs` `pullFeedback(raw, cfg)`: reads `{ comments: [{ id, body, createdAt, author: { login, type? } }], reviews: [...], lines: [{ id, body, created_at, path, line, user: { login, type? } }] }`. A person is a non-empty `login` not ending in `[bot]`, `type !== 'Bot'`, not in `learning.ignoreAuthors`. Unchanged by this job.
- `factory/lib/core.mjs`: re-exports the new name in the gitlab module's list (next to `gitlabPullView`, `gitlabRole`, line 594).

## The design

### New pure function (core/gitlab.mjs, re-exported from core.mjs)

```js
/**
 * GitLab merge request notes (GET /projects/:id/merge_requests/:iid/notes) as the `{ comments, reviews, lines }`
 * GitHub gives, the shape core's pullFeedback reads.
 * Requires: notes anything. Ensures: `{ comments, reviews: [], lines }`, never throws; anything not an array gives
 * empty lists, and an entry that is not an object or is a system note is left out.
 */
export function gitlabPullFeedback(notes)
```

Mapping, per note `n` (a plain object with `n.system !== true`):

| GitLab note | Goes to | Fields |
|---|---|---|
| `n.type === 'DiffNote'` | `lines` | `{ id: n.id, body: n.body, created_at: n.created_at, path, line, user: who }` |
| anything else (`null`, `'DiscussionNote'`) | `comments` | `{ id: n.id, body: n.body, createdAt: n.created_at, author: who }` |

- `path`: `position.new_path`, else `position.old_path`, else `null` (a string only).
- `line`: `position.new_line` when a safe integer, else `position.old_line` (a removed line), else `null` (a file or image note, `position_type` `file`/`image`). Core already accepts a null line.
- `who`: `{ login: n.author.username, type }` where `type` is `'Bot'` when the username is a GitLab resource-token bot (`/^(project|group)_\d+_bot(_[0-9a-f]+)?\d*$/i`), else `'User'`. With no string username, `who` is `null` (core drops it, as it should: no person to name).
- `reviews` is always `[]`: GitLab has no review summary with text; an approval is a system note.
- Values are passed through unchecked beyond the above; core's `pullFeedback` already validates `id`, `body`, timestamps and lengths.

**Bot detection differs from the intake.** The intake assumed `author.bot: true`. GitLab's note entity exposes `author` as `UserBasic` (`id, username, name, state, locked, avatar_url, web_url`), which has no `bot` field (research note N25, from `lib/api/entities/note.rb` and `user_basic.rb`). What *is* fixed is the username GitLab gives a project or group access token's bot user: `<project|group>_<id>_bot_<32 hex>` plus an optional counter (older GitLab: `project_<id>_bot` with an optional counter), from `ResourceAccessTokens::CreateService` and `Gitlab::Utils::UsernameAndEmailGenerator` (N25). So bots are recognised by that name pattern inside the pure function. Service accounts and other automation with ordinary names are left to `learning.ignoreAuthors`, and the docs say so.

### Changed adapter method (gitlab.mjs)

```js
// What people said on the merge request (#502, #506): its notes, oldest first, system notes left out, shaped as
// GitHub's comments and line comments (gitlabPullFeedback). Throws a HostError when glab cannot read them.
pullFeedback: (number) => gitlabPullFeedback(listOf(api('GET', `${pullPath(number)}/notes`,
  { query: { sort: 'asc', order_by: 'created_at', per_page: PER_PAGE }, all: true })))
```

The signature is the interface's existing one, `pullFeedback(number) → { comments, reviews, lines }`, which GitHub already implements; no interface changes. The system-note filter sits in the pure function (not the adapter) so it is tested in `core.test.mjs` as well as through the stub. `activity_filter=only_comments` is not used: the filter is client-side so older self-managed GitLab behaves the same.

### Stubs

The brief does not say "Acceptance tests: on", so no stubs are written. The only new interface is the pure `gitlabPullFeedback(notes)` above; the code host method keeps its signature.

### Tests and docs (for the spec)

- `test/core.test.mjs`: `gitlabPullFeedback`, covering a general note, a DiscussionNote, a DiffNote on a new line, one on a removed line (old side), a file note (null line), a system note dropped, a token-bot username giving `type: 'Bot'` (and so dropped by `pullFeedback`), non-array and junk input. Plus one test that runs `pullFeedback(gitlabPullFeedback(notes))` end to end, so the two stay in step.
- `test/hosts.test.mjs` through `withGlab`: the request (`api -X GET projects/:id/merge_requests/<n>/notes … --paginate`), the mapped result, and a failing glab giving a HostError.
- Docs: `docs/learning.md:48` and `docs/configuration.md:27` change "GitHub only" to "GitHub and GitLab" and say that on GitLab, bots are recognised only by the access-token bot name, so other automation goes in `learning.ignoreAuthors`. `factory/DESIGN.md:121` changes to say only Azure DevOps answers none. Remove the "not read yet" comment at `gitlab.mjs:147`.

## Decisions

| Decision | Chosen | Alternative | Why | Cost to reverse |
|---|---|---|---|---|
| Where GitLab's note shape becomes core's shape | A pure `gitlabPullFeedback` in `core/gitlab.mjs`, emitting GitHub's field names | Teach core's `pullFeedback` a host-neutral input (or a second GitLab branch) | Matches how `gitlabPullView` and `azurePullView` work: core rules stay single-shape and unchanged (the issue says the filter must not change), and the mapping can be tested without I/O | Low: one function and its callers |
| Mapping inline in the adapter instead | Not chosen | Map notes inside `gitlab.mjs` as the tracker's `comments` does | The adapter can only be tested through the glab stub, and the CLAUDE.md rule is that decisions (which note is a person's, which is a line) live in core with a test | Low |
| Bot detection | The access-token bot username pattern, plus `ignoreAuthors` | `author.bot === true` (intake) | The notes API does not return `bot` (N25), so the intake's rule would never fire. The username pattern is what GitLab generates for token bots | Low: a regex in one function |
| Bot detection, extra call | Not chosen | Look up each author with `GET <home>` (returns `bot`) | One request per distinct author per merge request, for a corner that `ignoreAuthors` already covers. It adds latency and failure points to a scan that runs over many jobs | Low |
| `reviews` | Always `[]` | Read approvals (`/approvals`) as reviews | An approval has no text, and core keeps only 20+ non-space characters, so it would always be dropped | Low |
| Pagination | Every page (`--paginate`) | First 100, as GitHub's line comments | Same as the tracker's `comments`; reading everything is more correct, and the scan runs once per job per window | Low |

## What must stay true

- Core's `pullFeedback`, `reviewCommentScope` and `scanReviewComments` are unchanged; the filter (bots, `[bot]` logins, `type: 'Bot'`, under 20 non-space characters, `/factory` commands, `learning.ignoreAuthors`) applies to GitLab exactly as to GitHub.
- `pullFeedback` on a code host returns `{ comments, reviews, lines }` or throws a HostError; it never returns partial data silently. GitLab uses `api`, not `tryApi`. A disabled GitLab (`FACTORY_NO_GLAB`) throws a HostError, as every other read does.
- Authors are not stored: the author's username is used only for the filter, and core removes `who` before it returns entries. Only the note text (in `pr-comments.md`) and a 120-character excerpt (in the mistake record) are kept, as for GitHub.
- System notes are never feedback.
- `core.mjs` callers import from `core.mjs`, never from `core/gitlab.mjs`.
- `gitlabPullFeedback` never throws (its contract), so a strange note cannot break the scan; only the read itself can fail.
- Azure DevOps keeps `pullFeedback: () => null`.

## Failure and existing data

- **glab fails, is not logged in, the merge request is gone, or the answer is not JSON:** `api` throws a HostError; `scanReviewComments` already skips that job and tries again on the next scan inside the window. Nothing is recorded.
- **Slow:** each glab call has the adapter's 120 s timeout; a merge request with many notes costs one request per 100 notes.
- **Bad or unexpected input:** a non-array answer gives empty lists; a note that is not an object, has no username, no id or a short body is dropped by the shaping or by core. An unknown `type` counts as a general comment, which is the safe reading (a person's words are kept, not lost).
- **Bots with ordinary names** (service accounts, a personal token used by CI): their notes are counted as a person's until the project lists them in `learning.ignoreAuthors`. Docs say so. Worst case is an extra `human-review-comment` mistake for the retro to read and dismiss.
- **Existing data:** GitLab jobs have nothing recorded in `job.reviewComments` today. After this change, the next `corrections`/`learn` records notes on merged or rejected GitLab jobs still inside `learning.correctionWindowDays`. That is the intended effect, not a migration. Ids are GitLab note ids (unique per instance), stored as strings by core, so they do not collide across comment and line kinds.
- **Personal data:** usernames and note text are read from GitLab; usernames go no further than the in-memory filter; note text reaches `pr-comments.md` in the job folder and an excerpt in the mistakes record, kept as long as the job folder and the lessons, exactly as #502 does for GitHub. No logging of note content or authors is added.
- **Secrets:** none read or stored by this code; glab holds the account. A HostError carries glab's first stderr line, as every other GitLab call does.

## Open questions

- **Should GitLab service accounts be treated as bots by name (`service_account_…`)?** I could not confirm GitLab's generated service account username from its source (the EE service was not reachable), so I would leave it out and rely on `learning.ignoreAuthors`, documented. Adding a confirmed pattern later is one regex.
- **Should a project's own factory account be ignored automatically?** Not on GitHub either today; out of scope. I would leave it to `ignoreAuthors`.
