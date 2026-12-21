# Spec: GitLab: read merge request comments for pull request feedback (#502 follow-up)

## Goal
`job.mjs corrections` and `learn` record what people write on a finished job's pull request, but GitLab's code host answers `null` to `pullFeedback`, so a GitLab project never learns from its reviewers. After this job, `gitlabCodeHost().pullFeedback(number)` reads the merge request's notes with one paginated `glab api` request and a new pure function, `gitlabPullFeedback(notes)` in `factory/lib/core/gitlab.mjs`, shapes them as GitHub's `{ comments, reviews, lines }`, so core's unchanged `pullFeedback` filter keeps a person's words. The design (`design.md`) is settled and this spec builds on it.

## Decisions that are hard to reverse
All are cheap to reverse (one function); copied from the design.

| Decision | Chosen | Rejected | Why |
|---|---|---|---|
| Where the GitLab shape becomes core's | Pure `gitlabPullFeedback` in `core/gitlab.mjs`, GitHub field names, re-exported from `core.mjs` | A second input shape in core's `pullFeedback`; mapping inline in `gitlab.mjs` | Same pattern as `gitlabPullView`; core's filter stays unchanged as the issue asks; the mapping is tested without I/O |
| Bot detection | Username matches `/^(?:project\|group)_\d+_bot(?:_[0-9a-f]+\|\d*)$/i` (GitLab's access-token bot user name, N25) gives `type: 'Bot'` | `author.bot === true` (intake) | The notes API's author is UserBasic, which has no `bot` field (N25), so that rule would never fire |
| Bot detection, extra call | Not done | `GET <home>` per author | A request per author for a case `learning.ignoreAuthors` covers; recorded as a Known gap (AC8) |
| `reviews` | Always `[]` | Approvals as reviews | An approval has no text; core keeps only 20+ non-space characters |
| Pagination | Every page (`--paginate`) | First 100, like GitHub's line comments | Matches the tracker's issue-notes read |
| System-note filter | In `gitlabPullFeedback` | In the adapter, or `activity_filter` on the request | Tested in core; works on older self-managed GitLab |

## Security lens
- Who may call it: only the factory's own `job.mjs corrections` and `learn`, through the existing reader of review comments in `factory/bin/job.mjs`, for jobs the factory itself merged or rejected; the GitLab account and its permissions are glab's, unchanged.
- Untrusted input: the notes JSON from GitLab (bodies, usernames, paths). `gitlabPullFeedback` reads only plain objects and fixed fields (AC1 to AC3); core's `pullFeedback` then checks ids, body type and length, timestamps and authors, unchanged. Bodies are never executed or put in a command.
- Secrets: none touched; glab holds the token. A failed read is a HostError carrying glab's first stderr line, exactly as every other GitLab call (`glab()` in `factory/lib/gitlab.mjs`), AC6.

## Privacy lens
- Personal data: reviewers' GitLab usernames and the text of their notes, the same data #502 reads from GitHub.
- Where it goes: usernames stay in memory for core's filter and are removed (`who` is dropped) before anything is stored; note text goes to `pr-comments.md` in the job folder and a 120-character excerpt to the job's `human-review-comment` mistake, unchanged core code. Nothing new is logged.
- How long it is kept: as long as the job folder and the lessons, as for GitHub; deleting the job folder removes `pr-comments.md`. No new store.

## Acceptance criteria

Fixture `NOTES` (a merge request's notes as GitLab returns them):

NOTES
```js
[
  { id: 1, type: null, system: true, body: 'added 1 commit', author: { username: 'ann' }, created_at: '2026-01-01T00:00:00Z' },
  { id: 2, type: null, system: false, body: 'Please reuse formatDate from utils here.', author: { username: 'ann' }, created_at: '2026-01-02T00:00:00Z' },
  { id: 3, type: 'DiscussionNote', system: false, body: 'Why is the retry count three and not five?', author: { username: 'bob' }, created_at: '2026-01-03T00:00:00Z' },
  { id: 4, type: 'DiffNote', system: false, body: 'This should throw instead of returning null.', author: { username: 'ann' }, created_at: '2026-01-04T00:00:00Z', position: { new_path: 'src/a.js', old_path: 'src/a.js', new_line: 12, old_line: null, position_type: 'text' } },
  { id: 5, type: 'DiffNote', system: false, body: 'Removing this line breaks the CLI help text.', author: { username: 'bob' }, created_at: '2026-01-05T00:00:00Z', position: { new_path: 'src/b.js', old_path: 'src/b.js', new_line: null, old_line: 7, position_type: 'text' } },
  { id: 6, type: 'DiffNote', system: false, body: 'This image is the wrong size for the docs page.', author: { username: 'project_42_bot_0123456789abcdef0123456789abcdef' }, created_at: '2026-01-06T00:00:00Z', position: { new_path: 'docs/x.png', old_path: 'docs/x.png', new_line: null, old_line: null, position_type: 'image' } },
]
```

- [ ] AC1: `gitlabPullFeedback(NOTES)` deep-equals (strict) `{ comments, reviews: [], lines }` where `comments` is `[{ id: 2, body: <note 2 body>, createdAt: '2026-01-02T00:00:00Z', author: { login: 'ann', type: 'User' } }, { id: 3, body: <note 3 body>, createdAt: '2026-01-03T00:00:00Z', author: { login: 'bob', type: 'User' } }]` and `lines` is `[{ id: 4, body: <note 4 body>, created_at: '2026-01-04T00:00:00Z', path: 'src/a.js', line: 12, user: { login: 'ann', type: 'User' } }, { id: 5, ..., path: 'src/b.js', line: 7, user: { login: 'bob', type: 'User' } }, { id: 6, ..., path: 'docs/x.png', line: null, user: { login: 'project_42_bot_0123456789abcdef0123456789abcdef', type: 'Bot' } }]` (each with exactly these keys, body and timestamp copied from the note). Rules: a note with `system === true` is left out; `type === 'DiffNote'` goes to `lines`, any other type to `comments`; `path` is `position.new_path` when a string, else `position.old_path` when a string, else `null`; `line` is `position.new_line` when a safe integer, else `position.old_line` when a safe integer, else `null`; `id`, `body` and `created_at` are copied unchecked. Each list keeps the input order; no notes give `{ comments: [], reviews: [], lines: [] }`; two kept notes of one kind give a two-entry array in input order.
- [ ] AC2: the author: when `author` is a plain object whose `username` is a non-empty string, it becomes `{ login: username, type }`, with `type` `'Bot'` when the username matches the bot pattern of the Decisions table and `'User'` otherwise; else it is `null`. Pinned through a general note's `author.type`: `project_42_bot_0123456789abcdef0123456789abcdef`, `group_3_bot_0123456789abcdef0123456789abcdef1`, `project_7_bot`, `PROJECT_7_BOT2` give `'Bot'`; `project_bot`, `ann`, `project_7_botany`, `project_7_bot_` give `'User'`; `author: { username: '' }`, `author: 'ann'` and no author give `author: null`.
- [ ] AC3: `gitlabPullFeedback(notes)` never throws for any JSON value. `gitlabPullFeedback(null)`, `gitlabPullFeedback([null])`, `gitlabPullFeedback('x')`, `gitlabPullFeedback({})` and `gitlabPullFeedback([5, 'x', [], true])` each give `{ comments: [], reviews: [], lines: [] }`. A system DiffNote, `{ id: 8, type: 'DiffNote', system: true, body: 'b', created_at: 't', author: { username: 'ann' }, position: { new_path: 'a.js', new_line: 1 } }`, is left out (the system rule wins over the type). `[{ id: 9, type: 'DiffNote', body: 'b', created_at: 't', author: { username: 'ann' }, position: 'x' }]` gives `lines: [{ id: 9, body: 'b', created_at: 't', path: null, line: null, user: { login: 'ann', type: 'User' } }]`, and with `position: { new_path: 5, old_path: 'c.js', new_line: '12', old_line: 4 }` instead it gives `path: 'c.js', line: 4`.
- [ ] AC4: end to end, `pullFeedback(gitlabPullFeedback(NOTES), DEFAULT_CONFIG)` returns four entries with ids `'2'`, `'3'`, `'4'`, `'5'` in that order and kinds `comment`, `comment`, `line`, `line`; entry `'4'` has `path: 'src/a.js', line: 12` and entry `'5'` has `path: 'src/b.js', line: 7`. Note 6 (a token bot) and note 1 (system) are not there. Core's `pullFeedback` is not changed.
- [ ] AC5: through the `withGlab` stub in `test/hosts.test.mjs`, with one answer `{ out: NOTES }`, `host.pullFeedback(12)` returns a value deep-equal to `gitlabPullFeedback(NOTES)`, and the stub's log holds exactly one call with args `['api', '-X', 'GET', 'projects/:id/merge_requests/12/notes', '-f', 'sort=asc', '-f', 'order_by=created_at', '-f', 'per_page=100', '--paginate']`. The comment above the method in `factory/lib/gitlab.mjs` becomes: `What people said on the merge request (#502, #506): its notes, oldest first, every page, shaped as GitHub's comments and line comments (gitlabPullFeedback). Throws a HostError when glab cannot read them.` `azureCodeHost` keeps `pullFeedback: () => null`.
- [ ] AC6: a failed read throws: with the answer `{ code: 1, stderr: 'glab: 404 Not Found (HTTP 404)\nmore' }` (the `\n` written as an escape in the JS string), `host.pullFeedback(12)` throws a `HostError` whose `err` is `glab: 404 Not Found (HTTP 404)`; with `FACTORY_NO_GLAB` set inside the `withGlab` callback it throws a `HostError` and the stub logs no call.
- [ ] AC7: the docs say GitLab is read. `docs/learning.md` item 7's last sentence `GitHub only for now.` becomes `On GitHub and GitLab; GitLab marks no bot in a note, so only an access token's bot user is left out by name there, and other automation goes in learning.ignoreAuthors.` (with `learning.ignoreAuthors` in a code span). In `docs/configuration.md` the `learning.correctionWindowDays` row's `(GitHub only)` becomes `(GitHub and GitLab)`, and the `learning.ignoreAuthors` row gains the sentence `On GitLab, only a project or group access token's bot user is known as a bot by its name; list any other automation account here.` In `factory/DESIGN.md`'s pull request feedback paragraph, `GitHub reads them, GitLab and Azure DevOps answer none yet` becomes `GitHub reads them, GitLab reads every merge request note but system notes (gitlabPullFeedback), Azure DevOps answers none yet` (with `gitlabPullFeedback` in a code span), and `Known gap: only the first 100 line comments` becomes `Known gap: on GitHub only the first 100 line comments`.
- [ ] AC8: `factory/DESIGN.md` gains, at the end of its `## Known gaps` list, the bullet `- **GitLab bots are known only by their token name (#506).** A GitLab note carries no bot flag, so a project or group access token's bot user is the only author left out as a bot; a service account or a person's token used by automation counts as a person until it is listed in learning.ignoreAuthors.` (written in the file with `learning.ignoreAuthors` in a code span).

## Out of scope
- Azure DevOps `pullFeedback` stays `null`. no gap: DESIGN.md's pull request feedback paragraph already says Azure DevOps answers none, and AC7 keeps that wording.
- GitLab approvals as reviews. no gap: an approval carries no text, so core's 20-character rule would drop it anyway; nothing a person wrote is lost.
- Recognising service accounts or other bots with ordinary names, or looking authors up with an extra call (AC8).
- Discussion threads and resolved state. no gap: each note is read as one piece of feedback, as each GitHub line comment is, so nothing is dropped.
- Any change to core's `pullFeedback`, the window or the job.mjs scan. no gap: the issue asks for the filter unchanged, and AC4 proves GitLab notes pass through it.

## Plan
1. `test/core.test.mjs`: add one test for `gitlabPullFeedback` covering AC1 to AC4 (import it beside `gitlabPullView` in the import list, one name per line). Red: `gitlabPullFeedback` is not exported.
2. `factory/lib/core/gitlab.mjs`: add `export function gitlabPullFeedback(notes)` with a doc comment holding `Requires:` and `Ensures:` lines tagged `(AC1)` and `(AC3)`; a module-level bot regex constant from the Decisions table; read fields only after `isPlain` (already imported from `./paths.mjs`). `factory/lib/core.mjs`: add `gitlabPullFeedback,` to the `./core/gitlab.mjs` export list. Step 1 goes green.
3. `test/hosts.test.mjs`: add one test `gitlab: the code host reads a merge request's notes as pull request feedback (#506)` for AC5 and AC6 with `withGlab`; red until step 4.
4. `factory/lib/gitlab.mjs`: import `gitlabPullFeedback` from `./core.mjs` (one name per line); replace `pullFeedback: () => null` and its comment with the AC5 comment and ``pullFeedback: (number) => gitlabPullFeedback(listOf(api('GET', `${pullPath(number)}/notes`, { query: { sort: 'asc', order_by: 'created_at', per_page: PER_PAGE }, all: true })))``. `api`, not `tryApi`, so a failure throws (AC6).
5. Docs: `docs/learning.md`, `docs/configuration.md`, `factory/DESIGN.md` per AC7 and AC8.
6. Run `npm test`.

## Tests that change
| Name | Where | Change |
|---|---|---|
| `pullFeedback` | none | `grep -rn "pullFeedback" test bench/cases` finds only GitHub and core tests, whose expectations stay; this job only adds tests |

## Docs that change
| Name | Where | New text |
|---|---|---|
| `pullFeedback` | search | `grep -rn -e "GitHub only" -e "answer none" -e pullFeedback -e ignoreAuthors README.md docs .claude factory/DESIGN.md` |
| `pullFeedback` | `docs/learning.md:48` | AC7 |
| `learning.correctionWindowDays` | `docs/configuration.md:27` | AC7 |
| `learning.ignoreAuthors` | `docs/configuration.md:28` | AC7 |
| `pullFeedback` | `factory/DESIGN.md:121` | AC7 |
| `## Known gaps` | `factory/DESIGN.md` | AC8 |

## Size estimate
- Added: 125
- Removed: 6

## Test plan
- Unit (`test/core.test.mjs`): AC1, AC2, AC3, AC4.
- Integration through the stub glab (`test/hosts.test.mjs`): AC5, AC6.
- Doc checks by review: AC7, AC8 (text in the files).

## Self-check
| Criterion | Traced through | Excludes |
|---|---|---|
| AC1 | `gitlabPullFeedback` rules on `NOTES`: note 1 dropped by `system`, 2 and 3 to comments, 4 new side, 5 old side, 6 image note null line | system notes |
| AC2 | `gitlabPullFeedback` author rule; the bot regex run with `node -e` on each listed username (Tool probes) | authors without a string username |
| AC3 | `isPlain` guard on the array and each entry; `Number.isSafeInteger` on `'12'` fails, so `old_line` 4 | non-object entries and non-array input |
| AC4 | `pullFeedback` in `factory/lib/core/corrections.mjs`: `type !== 'Bot'` drops 6, bodies all over 20 non-space characters, sorted by `at` | bots, short bodies, `/factory` commands, `learning.ignoreAuthors` (none of ann, bob in the default list) |
| AC5 | `api` in `factory/lib/gitlab.mjs` builds `-f` fields in query key order, then `--paginate`; `pullPath(12)` | none |
| AC6 | `glab()` in `factory/lib/gitlab.mjs` throws HostError with the first stderr line; `enabled()` read at call time | none |
| AC7 | `docs/learning.md:48`, `docs/configuration.md:27`, `docs/configuration.md:28`, `factory/DESIGN.md:121` read today | none |
| AC8 | `probes.knownGaps` is `factory/DESIGN.md`, whose `## Known gaps` is at line 147 | none |

## Decision tables
| Table | Throws | Overlap |
|---|---|---|
| Note to comments, lines or left out in `gitlabPullFeedback` | AC3: a non-object entry or input is left out, never read | AC3: a system DiffNote is left out (system wins over type) |
| Author to Bot, User or null | does not apply: a regex test on a string already checked to be one cannot fail | AC2: a username is Bot only when the whole pattern matches; `project_7_botany` is User |
| `path` and `line` sides | AC3: a non-object `position` gives null path and line | AC1: the new side wins when both are usable (note 4) |

## Tool probes
| Tool | Command | Output |
|---|---|---|
| gitlab | `curl -s "https://gitlab.com/api/v4/projects/278964/merge_requests/1/notes?per_page=3&sort=asc&order_by=created_at"` | `{"message":"401 Unauthorized"}`: no answer on the field names; they rest on note N25 (GitLab's `note.rb` and `user_basic.rb`) |
| node | `node -e` testing the Decisions bot regex on the AC2 usernames | `project_42_bot_<hex> true`, `group_3_bot_<hex>1 true`, `project_7_bot true`, `project_7_bot2 true`, `project_bot false`, `ann false`, `project_7_botany false`, `project_7_bot_ false` |

## Assumptions
- The notes API fields (`system`, `type`, `position.new_path`/`old_path`/`new_line`/`old_line`, `author.username`, no `bot` field) are as research note N25 read them from GitLab's source; no live GitLab was reachable without a token (Tool probes). no gap: the shape comes from GitLab's own entity code, and a missing field only drops a note or gives a null line, never breaks the scan.
- GitLab service accounts are not matched by name (design open question): their generated name could not be confirmed (AC8).
- A project's own factory account is not ignored automatically, as on GitHub. no gap: GitHub behaves the same today and `learning.ignoreAuthors` already covers it.
- Lesson L30 (scan regexes linear) does not apply: the bot regex runs on one username, not diff text, and its two branches share no character class after `_bot`. no gap: the regex never reads untrusted diff text, which is what that lesson guards.
- Note ids are unique per GitLab instance, so core's `kind:id` dedupe cannot merge a comment and a line. no gap: core keys by kind as well, so even equal ids would stay apart.
