# Build, round 2

## What changed
GitLab's code host now answers `pullFeedback`: it reads every note of the merge request with one paginated `glab api` GET, and a new pure function, `gitlabPullFeedback`, shapes the notes as GitHub's `{ comments, reviews, lines }`, leaving out system notes and marking a project or group access token's bot user as `type: 'Bot'`. Round 2 bounds the file path a diff note carries, since it is shown inside backticks and kept in a recorded mistake. Core's `pullFeedback` filter is unchanged, so a person's words on a GitLab merge request are now recorded as `human-review-comment` mistakes, as on GitHub.

- `factory/lib/core/gitlab.mjs`: adds `gitlabPullFeedback` with the token-bot name pattern and two small helpers (author, diff place); round 2 keeps a diff note's path only when it is 1 to 300 characters with no control character or backtick.
- `factory/lib/core.mjs`: re-exports `gitlabPullFeedback` in the gitlab module's list.
- `factory/lib/gitlab.mjs`: `pullFeedback(number)` reads the notes through `api` (so a failure throws a HostError) and maps them.
- `test/hosts.test.mjs`: the `NOTES` fixture and five tests: shape, bot names, junk input with 1000 seeded random notes, end to end through core's `pullFeedback`, and the stub-glab read and its failures.
- `docs/learning.md`, `docs/configuration.md`: say GitLab is read, and that only token bots are known by name there.
- `factory/DESIGN.md`: the pull request feedback paragraph names GitLab's reader; a new Known gaps bullet for GitLab bots.
- `test/core.test.mjs`, `test/contracts.test.mjs`: two tests that slice DESIGN.md's Known gaps from the end move their window by one (see "What a human should look at").

## Acceptance criteria
- AC1: met. Proven by `test/hosts.test.mjs` ("gitlabPullFeedback shapes merge request notes as GitHub comments and line comments, leaving out system notes (#506)").
- AC2: met. Proven by `test/hosts.test.mjs` ("gitlabPullFeedback knows only an access token bot user as a bot, and an author with no user name is null (#506)").
- AC3: met. Proven by `test/hosts.test.mjs` ("gitlabPullFeedback never throws: junk gives empty lists, a system diff note is left out, a bad position gives null (#506)").
- AC4: met. Proven by `test/hosts.test.mjs` ("gitlab notes pass through the unchanged pullFeedback filter: people kept, the token bot and system note left out (#506)").
- AC5: met. Proven by `test/hosts.test.mjs` ("gitlab: the code host reads a merge request's notes as pull request feedback (#506)") and the comment in `factory/lib/gitlab.mjs`.
- AC6: met. Proven by `test/hosts.test.mjs` ("gitlab: the code host reads a merge request's notes as pull request feedback (#506)").
- AC7: met. Proven by `docs/learning.md`, `docs/configuration.md` and `factory/DESIGN.md`.
- AC8: met. Proven by `factory/DESIGN.md` and `test/contracts.test.mjs` ("contracts: the documentation names the check (AC21, AC22)"), which now finds its three gaps one place further from the end.

## Response to feedback
- Privacy review, round 1, major (path kept with only a type check): fixed. `notePlace` now takes a side's path only when it matches `USABLE_PATH`, 1 to 300 characters with no control character (U+0000 to U+001F, U+007F) and no backtick; otherwise the other side's path, else null. The contract on `gitlabPullFeedback` says so. The AC3 test now checks a 300-character path is kept, and that 301 characters, a newline, a carriage return, a tab, NUL, DEL, a backtick and the empty string each give null, or the old side's path when that one is usable.
- Code review minor (the GitLabDuo example in `docs/configuration.md`): kept; it is builder gap G1.3's recommendation, confirmed against GitLab's docs in round 1.
- Code and security review notes on the `unlisted-test-edit` flags: no change; both are the offset shift AC8's new Known-gaps bullet forces (see below).
- Security review minor (no role filter on GitLab commenters): no change; the spec chose parity with GitHub.

## Builder gaps
- G1.1: closed as recommended. The AC1 to AC4 tests sit in `test/hosts.test.mjs` beside the `gitlabPullView` test, `gitlabPullFeedback` is imported after `gitlabPullView`, and `NOTES` is one top-level const there (no other declaration of that name in the file).
- G1.2: closed. DESIGN.md's paragraph now says "comments, reviews and line comments"; the Known gap sentence says the 100 limit is GitHub's.
- G1.3: closed. GitLab's own Duo Code Review documentation (`doc/user/gitlab_duo/code_review.md` in gitlabhq) assigns the reviewer as `@GitLabDuo`, so the `learning.ignoreAuthors` row names "GitLabDuo, GitLab Duo's code reviewer" as an example. `DEFAULT_CONFIG.learning.ignoreAuthors` is unchanged.

## Reused instead of written
- `api`, `listOf`, `pullPath` and `PER_PAGE` in `factory/lib/gitlab.mjs`: the same request the tracker's `comments` makes for issue notes.
- `isPlain` from `core/paths.mjs` for every shape check.
- Core's `pullFeedback` does all the filtering (ids, short bodies, `/factory` commands, `ignoreAuthors`); the new function only renames fields and leaves out system notes.
- The `withGlab` stub and `HostError` for the adapter test; no new test helper.

## Self-review
Round 2: the path rule is one module-level regex beside the token-bot pattern rather than a new helper, and it lives in the GitLab mapper only, as the review asked; core's `pullFeedback` and `renderPullFeedback` are unchanged, so GitHub paths are not bounded by this job. The first draft of the adapter test built the Azure host with an empty config, which throws on construction; it now uses the file's `AZ_CFG`. The module header of `core/gitlab.mjs` was reworded so its three items read as one list. Nothing left over that I chose to keep.

## What a human should look at
- Two existing tests changed outside the spec's "Tests that change": `test/core.test.mjs` ("the design describes the return to design and its limits (#116)") and `test/contracts.test.mjs` ("contracts: the documentation names the check (AC21, AC22)") pick a run of DESIGN.md's Known gaps by offsets from the end. AC8 puts the new bullet at the end, so each offset moves by one (-78/-69 to -79/-70, -5/-2 to -6/-3) and their comments name the new gap. The expected gap titles are untouched.
- GitHub line comment paths are still not bounded (core's `pullFeedback` only checks the type); this job bounds GitLab's only, where the review found it. A follow-up could move the bound into `pullFeedback` for both hosts.
- The token-bot pattern is the only bot rule on GitLab (AC8 gap): a service account or GitLab Duo counts as a person unless a project lists it in `learning.ignoreAuthors`.

## Probes beyond the spec
| Probe | Input | Expected |
|---|---|---|
| a line number past the safe range falls back to the old side | `{ new_line: 9007199254740992, old_line: 0 }` | pass (line 0) |
| a non-string username is no author | `author: { username: 5 }` | hold (author null) |
| non-array scalars | `undefined`, `0`, `-1`, `NaN` | hold (empty lists) |
| random notes with odd values in every field | 1000 seeded notes, seed 506 | hold (never throws, reviews empty, line null or safe integer) |
| a bot-looking name with an empty suffix | `project_7_bot_` | hold (User) |
| an overlong diff path | 301 `a` characters as `new_path` | hold (path null, or the old side's) |
| a diff path that would break the backtick heading | ``a`b.js`` and `a\nb.js` as `new_path` | hold (falls back to `old_path`) |
