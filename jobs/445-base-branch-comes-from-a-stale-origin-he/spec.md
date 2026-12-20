# Spec: Base branch comes from a stale origin/HEAD after the remote's default branch changes

## Goal

When `baseBranch` is not set in `factory/factory.config.json`, a job from a ticket and a release cut take their base from the local `refs/remotes/origin/HEAD`, which git writes at clone time and never moves. After the remote's default branch changes, every job is cut from the old branch, and the mistake only shows after an intake run has been paid for. After this change, a job from a ticket and a release cut ask the code host (GitHub, GitLab or Azure DevOps) for its current default branch first, fall back to `origin/HEAD`, the current branch and `main` in that order when the host cannot answer, and print the `git remote set-head` fix when the host and `origin/HEAD` disagree. One shared implementation replaces the two copies of `baseBranch()` in `factory/bin/job.mjs` and `factory/bin/release.mjs`.

## Root cause

- Reproduction: in a scratch folder (git 2.56.1), a bare `origin.git` cloned from a repository whose HEAD was `old`, then cloned to `work`. `git symbolic-ref --short refs/remotes/origin/HEAD` in `work` printed `origin/old`. Then the remote's HEAD was moved with `git symbolic-ref HEAD refs/heads/main` inside `origin.git`, and `git fetch -q origin` was run in `work`: `origin/HEAD` still printed `origin/old`, while `git ls-remote --symref origin HEAD` printed `ref: refs/heads/main	HEAD`. Both copies of `baseBranch()` return that stale `old`, since neither asks anything else. Plan step 1's job test (AC6) reproduces it through `job.mjs create 7`: on the base code the job's `base` is `old`.
- Cause: `baseBranch()` in `factory/bin/job.mjs` (line 657) and its copy in `factory/bin/release.mjs` (line 67) return `cfg.baseBranch`, else `git symbolic-ref --short refs/remotes/origin/HEAD`, else the current branch, else `main`. The local `origin/HEAD` ref is the only remote fact they read, and git never updates it after a clone, so a remote whose default branch changed keeps giving the old branch. `startJob` then fetches `origin/<that branch>` and cuts the worktree from it; `cut` tags `origin/<that branch>`.
- Why the fix removes it: both callers go through one helper, `baseBranchOf` (AC5), which asks the code host for its current default branch (`defaultBranch`, AC4) before it reads `origin/HEAD`. The host's answer is the remote's current default, so a moved default is followed at once, and `origin/HEAD` is read only when the host cannot answer.

## Decisions that are hard to reverse

The cost of reversing any of these is low: no stored format changes, and `job.base` keeps its meaning.

| Decision | Chosen | Rejected | Why |
|---|---|---|---|
| Where the default branch comes from | A new `defaultBranch` method on the code host interface, in all three adapters (AC4) | `git ls-remote --symref origin HEAD` | The intake scope names the host call. It also asks the repository the pull request is opened on, which is the one the adapter addresses; `origin` can be a different repository (a fork). The rejected way would also serve hosts without an adapter, so it stays open as a later job. |
| Where the shared code lives | `baseBranchOf` in `factory/lib/hosts.mjs`, the order and the note as pure functions in `factory/lib/core/host.mjs` (AC1 to AC3, AC5) | A new file, or `factory/lib/env.mjs` | `hosts.mjs` already holds `attempt` and `HostError` and imports `env.mjs`; `env.mjs` cannot import the hosts (they import it). A new file would need a line in CLAUDE.md and AGENTS.md. |
| Which host answers count | Only names `branchName` accepts: ASCII letters, digits, `.`, `_`, `-`, `/`, with git's own refusals (AC1) | Any non-empty string | The answer is passed to `git fetch` and printed. A name starting with `-` would be read by git as an option. A refused name falls back to `origin/HEAD`, today's behaviour, never stops a job. |
| Where the mismatch note goes | The command's own output: `create`'s second line, a line before `Released` (AC6, AC9) | The job's history, or a ticket comment | The person who can run `git remote set-head` is the one reading the output. Nothing is stored, so nothing has to be migrated if this changes. |
| A host branch that cannot be fetched | Counts as no answer: the choice is made again without it (AC5) | Use it anyway and let the worktree or the tag fail | Today a fetch of `origin/HEAD`'s branch works; a host answer must never make a job start fail where today's rule would have worked. |

The product charter, `CONTEXT.md`, is not changed or contradicted.

## Acceptance criteria

- [ ] AC1: `branchName(value)` (new, exported from `factory/lib/core/host.mjs` and re-exported from `factory/lib/core.mjs`) returns `value` unchanged when it is a string that passes every one of these rules, and `null` otherwise: 1 to 255 characters; each character an ASCII letter, a digit, `.`, `_`, `-` or `/` (tested with one linear regex, `/^[A-Za-z0-9._/-]{1,255}$/`); does not start with `-`, `.` or `/`; does not end with `/` or `.`; holds none of `..`, `//`, `/.` and `.lock/`; does not end with `.lock`; is not `HEAD`. Every failing rule gives `null`, so the order of the rules does not matter. Pinned values: `main`, `trunk`, `feature/m0-extraction-validation`, `release-1.2_x` and `a`.repeat(255) give themselves; `''`, `a`.repeat(256), `-x`, `.x`, `/x`, `x/`, `x.`, `a..b`, `a//b`, `a/.b`, `a.lock`, `a.lock/b`, `HEAD`, `a b`, `a\tb` (a real tab), `dév`, `a:b`, `null`, `[null]`, `undefined`, `7` and `{}` give `null`.
- [ ] AC2: `pickBaseBranch(facts)` (new, exported from `factory/lib/core/host.mjs` and re-exported from `factory/lib/core.mjs`) takes `facts` whole and reads `configured`, `host`, `originHead` and `current` only when `isPlain(facts)`; for `null`, `[null]` or `'x'` it returns `{ branch: 'main', source: 'default', note: null }`. Otherwise it returns `{ branch, source, note }` from the first of these rows that applies:
  1. `configured` is a non-empty string: `{ branch: configured, source: 'config', note: null }`.
  2. `branchName(host)` (AC1) is not null: `{ branch: host, source: 'host', note }`, where `note` is AC3's text when row 3's branch exists and differs from `host`, else `null`.
  3. `originHead` is a string that, trimmed and with one leading `origin/` removed, is not empty: that branch, `source: 'origin-head'`, `note: null`.
  4. `current` is a string that, trimmed, is not empty: that branch, `source: 'current'`, `note: null`.
  5. Otherwise `{ branch: 'main', source: 'default', note: null }`.
  Pinned rows: `{ configured: 'dev', host: 'trunk', originHead: 'origin/old', current: 'x' }` gives `dev`, `config`, `null` (config wins over the host); `{ configured: '', host: 'trunk', originHead: 'origin/old' }` gives `trunk`, `host` and AC3's note naming `trunk` and `old`; `{ host: 'trunk', originHead: 'origin/trunk' }` gives `trunk`, `host`, `null`; `{ host: 'trunk' }` gives `trunk`, `host`, `null` (no `origin/HEAD`, nothing disagrees); `{ host: '-x', originHead: 'origin/old', current: 'x' }` gives `old`, `origin-head`, `null`; `{ host: null, originHead: ' origin/old ', current: 'x' }` gives `old`, `origin-head`; `{ originHead: 'origin/', current: ' feat ' }` gives `feat`, `current`; `{ originHead: 7, current: '' }` gives `main`, `default`; `{}` gives `main`, `default`.
- [ ] AC3: the mismatch note is exactly `The base branch is <host>, the code host's default branch, but origin/HEAD in this checkout points at <head>. To bring it in step, run: git remote set-head origin <host>`, with `<host>` the host's branch and `<head>` row 3's branch of AC2. For `{ host: 'trunk', originHead: 'origin/old' }` it is `The base branch is trunk, the code host's default branch, but origin/HEAD in this checkout points at old. To bring it in step, run: git remote set-head origin trunk`.
- [ ] AC4: each code host adapter gains a `defaultBranch()` method, and `CODE_HOST_METHODS` in `test/hosts.test.mjs` lists it. It returns the host's raw answer (validated later by AC1) or throws a `HostError`:
  - GitHub (`githubCodeHost` in `factory/lib/github.mjs`): runs `gh repo view --json defaultBranchRef` through the adapter's `run` with a 30 000 ms timeout, and returns `defaultBranchRef.name` of the parsed output, or `null` when that field is missing (`{"defaultBranchRef":null}`). Output that is not JSON (an empty output included) throws a `HostError`; a failing gh throws `run`'s `HostError`, whose `err` is gh's stderr. Pinned: answer `{"defaultBranchRef":{"name":"main"}}` gives `main` and the logged args are `['repo', 'view', '--json', 'defaultBranchRef']`; `{"defaultBranchRef":null}` gives `null`; `oops` gives a `HostError`; exit 1 with stderr `HTTP 404` gives `attempt(...).err` equal to `HTTP 404`.
  - GitLab (`gitlabCodeHost` in `factory/lib/gitlab.mjs`): one `api('GET', 'projects/:id')` and returns its `default_branch`, or `null` when the answer or the field is missing. Pinned: answer `{ default_branch: 'trunk' }` gives `trunk` and the logged args start `['api', '-X', 'GET', 'projects/:id']`; `{ default_branch: null }` gives `null`; exit 1 gives a `HostError`.
  - Azure DevOps (`azureCodeHost` in `factory/lib/azure.mjs`): one `GET /<project>/_apis/git/repositories/<repository>?api-version=7.1` and returns its `defaultBranch` with the leading `refs/heads/` removed; a missing field or one not starting `refs/heads/` gives `null`. Pinned with `AZ_CFG`: status 200 with `{ defaultBranch: 'refs/heads/main' }` gives `main` and the request url ends `/Shop%20App/_apis/git/repositories/shop?api-version=7.1`; `{}` gives `null`; `{ defaultBranch: 'main' }` gives `null`; status 404 gives a `HostError`.
- [ ] AC5: `baseBranchOf(cfg, host, ask)` (new, exported from `factory/lib/hosts.mjs`) returns AC2's `{ branch, source, note }`:
  - When `cfg.baseBranch` is a non-empty string it returns `pickBaseBranch({ configured: cfg.baseBranch })` and runs no host call and no git command.
  - Otherwise it calls `host.defaultBranch()` only when `ask` is true and `host.enabled` is true. Any throw from that call, a `HostError` or anything else, counts as no answer (`host: null`), so an adapter can never stop a job start or a cut.
  - It reads `originHead` from `git symbolic-ref --short refs/remotes/origin/HEAD` (its output when the command succeeds, else `null`) and `current` from `git branch --show-current` (its output when it succeeds, else `null`), both through `gitTry`, and calls `pickBaseBranch` (AC2).
  - When the result's `source` is `host`, it runs `git fetch --quiet origin <branch>`; when that fails, it returns `pickBaseBranch` of the same facts with `host: null` instead.
  Pinned in `test/hosts.test.mjs`: `baseBranchOf({ baseBranch: 'dev' }, h, true)`, with `h` a host object `{ enabled: true, defaultBranch }` whose `defaultBranch` records that it was called, gives `{ branch: 'dev', source: 'config', note: null }` and `h` was not called; `baseBranchOf({}, h2, true)` with `h2.defaultBranch` throwing a `TypeError` returns a result whose `source` is not `host` and does not rethrow; `baseBranchOf({}, h3, false)` and `baseBranchOf({}, { ...h3, enabled: false }, true)` never call `h3.defaultBranch`.
- [ ] AC6: `job.mjs create <issue>` cuts the job from the host's default branch when `origin/HEAD` is stale. `startJob` computes `remote` (an issue, `codeHost.enabled` and an `origin` remote) before the base, and takes `base` from `baseBranchOf(cfg, codeHost, Boolean(remote))`; the rest of `startJob` (the fetch of `origin/<base>`, `baseRef`, the worktree) is unchanged. Its report's first line stays `Created job <id> on branch factory/<id>.` (with the atlas sentence, when there is one, on that line as today), and when the result has a note, the note is the report's second line. Pinned in `test/job.test.mjs` with `makeHost`: origin gets `trunk` and `old` (`git push -q origin main:trunk`, `git push -q origin main:old`), the checkout runs `git fetch -q origin` and `git remote set-head origin old`, and the stub host answers `trunk` (`h.host({ defaultBranch: 'trunk' })`); then `create 7 --no-setup` exits 0, the job's `base` is `trunk` and `baseRef` is `origin/trunk`, the output's second line is AC3's note naming `trunk` and `old`, and the host log holds the line `repo view --json defaultBranchRef`. The stub host in `test/job.test.mjs` (`hostStub`) answers `repo view` with `{"defaultBranchRef":{"name":<st.defaultBranch>}}` only when its state has a `defaultBranch` key, and prints nothing otherwise.
- [ ] AC7: with AC6's setup (origin/HEAD `old`), `create 7 --no-setup` falls back to `old` with no note in each of these host states, one fresh repository each: no `defaultBranch` key (the stub prints nothing, so the adapter throws a `HostError`); `defaultBranch: '-x'` (AC1 refuses it); `defaultBranch: 'gone'` (a valid name origin does not have, so AC5's fetch fails). In each, the job's `base` is `old`, `baseRef` is `origin/old`, and the output holds no line starting `The base branch is`. With `defaultBranch: 'old'` (the host agrees), `base` is `old` and there is no such line either.
- [ ] AC8: no host call is made, and the host log holds no `repo view` line, when: the config sets `baseBranch: 'main'` (`makeRepo({ baseBranch: 'main' })` with `makeHost` and `defaultBranch: 'trunk'`; the job's `base` is `main`); the job is local (`create --title Local --no-setup` with `makeHost` and `defaultBranch: 'trunk'`; `base` is the current branch, `main`, as today); GitHub is off (the default `FACTORY_NO_GH=1` of `makeRepo`, where the existing tests keep passing unchanged).
- [ ] AC9: `release.mjs cut` takes its base from `baseBranchOf(cfg, openCodeHost(cfg), hasOrigin)` and, when the result has a note, prints it on its own line before the `Released` line; `--dry-run` still returns before the base is chosen. Pinned in `test/job.test.mjs`: with `makeHost`, a merged job from issue 7 and `main` pushed to origin, then `git push -q origin main:old`, `git fetch -q origin`, `git remote set-head origin old` and `h.host({ defaultBranch: 'main' })`, `cut --bump major` exits 0, its output holds AC3's note naming `main` and `old` on the line directly before `Released v1.0.0 at <sha> (main) with 1 job(s)`, and the tag `v1.0.0` points at `origin/main`. The existing test `release: with a host the tag is pushed and the release published on it, linking the pull request (#142)` asserts the log after `before` starts with `repo view --json defaultBranchRef\nrelease create v1.0.0 --verify-tag --title v1.0.0 --notes-file -\n`.
- [ ] AC10: the duplicate is gone: neither `factory/bin/job.mjs` nor `factory/bin/release.mjs` declares a function named `baseBranch` (a test in `test/hosts.test.mjs` reads both files, splits on `/\r?\n/`, and finds no line starting `function baseBranch(`), and both import `baseBranchOf` from `../lib/hosts.mjs`.
- [ ] AC11: docs: `docs/configuration.md` gains, directly after the `label` row of its first table, the row ``| `baseBranch` | `null` | The branch jobs are cut from and releases are tagged on. `null` asks the code host for its default branch, for a job from a ticket and for a release cut, then falls back to `origin/HEAD`, the current branch and `main`. When the host and `origin/HEAD` disagree, `create` and `release.mjs cut` print the `git remote set-head origin <branch>` command that brings the checkout in step. A local job is cut from `origin/HEAD` or the current branch, as before. |``; and the Code host row of the services table in `factory/DESIGN.md` gains, before its last sentence (`Branches are pushed and deleted with git, outside it.`), the sentence ``With `baseBranch` unset, a job from a ticket and a release cut take their base from the host's default branch (`defaultBranch`), then `origin/HEAD`, the current branch and `main` (`pickBaseBranch`, through `baseBranchOf` in `factory/lib/hosts.mjs`), and say so when the host and `origin/HEAD` disagree.``
- [ ] AC12: `factory/DESIGN.md` gains, at the end of its `## Known gaps` list, the bullet ``- **The base branch asks the host only for ticket jobs, and only trusts plain names.** With `baseBranch` unset, a job from a ticket and a release cut take the code host's default branch, but a local job keeps `origin/HEAD`; a host that cannot answer, or names a branch outside ASCII letters, digits, `.`, `_`, `-` and `/`, falls back to `origin/HEAD` without a word; and the factory never moves `origin/HEAD` itself, it prints the `git remote set-head` command instead.``

## Out of scope

- Repairing the local `origin/HEAD` automatically with `git remote set-head`: the factory would rewrite a ref in the user's checkout; the note tells them how (AC12).
- Asking the host for a local job (no ticket): a local job keeps today's rule (AC12).
- Re-basing jobs already cut from the wrong branch. no gap: `job.base` is fixed when the job starts by design, and such a job is rejected and created again.
- Bitbucket and other hosts. no gap: the factory has no adapter for any other code host, so there is no host to ask and today's rule applies unchanged.
- Validating a configured `baseBranch`. no gap: it is the maintainer's own setting, used exactly as today and never read from outside.

## Plan

1. Red first. Write the failing tests: in `test/core.test.mjs`, AC1's and AC2's tables and AC3's text (import `branchName` and `pickBaseBranch` from `core.mjs`, one name per line in the import list); in `test/hosts.test.mjs`, AC4's adapter tests (GitHub through `inChild` with `answers['repo view']`, GitLab through `withGlab`, Azure through `withAzure`), AC5's three `baseBranchOf` cases, AC10's source check, and `CODE_HOST_METHODS` gaining `'defaultBranch'`; in `test/job.test.mjs`, `hostStub` answering `repo view` (AC6), and AC6, AC7, AC8 and AC9's tests, with the change to the existing release host test (AC9) and to `loggedBody` (Tests that change). On the base code every new test fails: `branchName`, `pickBaseBranch`, `baseBranchOf` and `defaultBranch` do not exist, and AC6's job is cut from `old`.
2. `factory/lib/core/host.mjs`: add `branchName` (AC1) and `pickBaseBranch` (AC2, AC3), using `isPlain` already imported there; add both to the `./core/host.mjs` export list in `factory/lib/core.mjs`, in its alphabetical order. Each gets a `/** */` doc block with a `Requires:` or `Ensures:` line tagged `(AC1)` or `(AC2)`, since the project requires a function contract on each changed exported function.
3. Adapters: `defaultBranch` in `githubCodeHost` (`factory/lib/github.mjs`), `gitlabCodeHost` (`factory/lib/gitlab.mjs`) and `azureCodeHost` (`factory/lib/azure.mjs`), as AC4 says. GitHub passes `{ timeout: 30_000 }` as `run`'s second argument, which `gh` already honours; wrap its `JSON.parse` so a parse failure throws `new HostError('gh repo view printed no JSON')`. Each changed exported adapter function's doc block gains an `Ensures:` line tagged `(AC4)`.
4. `factory/lib/hosts.mjs`: add `baseBranchOf(cfg, host, ask)` as AC5 says, importing `gitTry` from `./env.mjs` and `pickBaseBranch` from `./core.mjs`; the host call is wrapped in its own `try`/`catch` that catches everything. Doc block with `Requires:`/`Ensures:` tagged `(AC5)`.
5. `factory/bin/job.mjs`: delete `baseBranch()`; in `startJob`, move the `remote` line above the base and take `const pick = baseBranchOf(cfg, codeHost, Boolean(remote))`, `const base = pick.branch`; append `pick.note` as a second line of the create headline (AC6). Import `baseBranchOf` beside `attempt` from `../lib/hosts.mjs`.
6. `factory/bin/release.mjs`: delete its `baseBranch()` and its doc comment; in `cut`, take the base from `baseBranchOf(cfg, openCodeHost(cfg), hasOrigin)` and `say` its note first when there is one (AC9). `publish` keeps opening its own host. Import `baseBranchOf` from `../lib/hosts.mjs`.
7. Docs: AC11's row and sentence, AC12's Known gaps bullet.
8. Run `npm test`.

## Tests that change

| Name | Where | Change |
|---|---|---|
| `CODE_HOST_METHODS` | `test/hosts.test.mjs` | becomes `['openPull', 'updatePull', 'pull', 'merge', 'watchChecks', 'closePull', 'publishRelease', 'defaultBranch']` (the members test sorts it) |
| `hostStub` | `test/job.test.mjs` | answers `repo view` from `st.defaultBranch` when the key is present (AC6); every existing test leaves it unset, so their jobs fall back exactly as today |
| `loggedBody` | `test/job.test.mjs` | its next-call pattern becomes `/\n(?:pr\|issue\|label\|repo) [a-z]+ /`, so a `repo view` line logged after a body never joins that body |
| `release create` log | `test/job.test.mjs` | the release host test's `sent.startsWith(...)` expects `repo view --json defaultBranchRef\n` before `release create v1.0.0 --verify-tag --title v1.0.0 --notes-file -\n` (AC9) |
| `Created job` first line | `test/job.test.mjs` | none change: `firstLine(out)` assertions and `/^Created job (\S+) on branch /m` still hold, because the note is the second line and only appears in AC6's test; searched with `grep -n "Created job" test/job.test.mjs` |
| `h.log()` lengths | `test/job.test.mjs`, `test/collect.test.mjs` | none change: `grep -n "log()" test/*.mjs` finds whole-log checks only in `collect.test.mjs`, which creates no job, and in `split:` tests whose children are local jobs (no host call); `h.log().slice(before)` checks start after `create` |

## Docs that change

| Name | Where | New text |
|---|---|---|
| `baseBranch` | search | `grep -rn -e baseBranch -e "origin/HEAD" -e "origin's HEAD" -e "default branch" README.md docs .claude factory/DESIGN.md CLAUDE.md AGENTS.md install.mjs`; the review contract under `factory/` was searched the same way, with no hits (no hits outside `docs/spikes`: nothing describes the rule today) |
| `baseBranch` | search | `grep -n -e "Code host" -e "tags the base branch" factory/DESIGN.md` (the services table's Code host row and the Release row) |
| `baseBranch` | `docs/configuration.md` | a new row after `label`, AC11 |
| `defaultBranch` | `factory/DESIGN.md` | the Code host row gains AC11's sentence |
| `release.mjs cut` | `factory/DESIGN.md` | the Release row keeps its text: it says the cut "tags the base branch's tip", which stays true; the rule for the base is in the Code host row (AC11) |
| `Known gaps` | `factory/DESIGN.md` | AC12's bullet under `## Known gaps` |

## Size estimate

- Added: 320
- Removed: 22

## Test plan

- Unit, `test/core.test.mjs`: AC1, AC2, AC3.
- Adapter tests against the stubs, `test/hosts.test.mjs`: AC4 (gh stub through `inChild`, glab stub through `withGlab`, the REST stub through `withAzure`), AC5 (host objects in-process; the `TypeError` case reads the real checkout read-only and asserts only that the source is not `host`), AC10 (reads the two files).
- Job lifecycle, `test/job.test.mjs` against real throwaway repositories and the `FACTORY_GH` stub: AC6, AC7 (four repositories: no answer, `-x`, `gone`, `old`), AC8 (three cases), AC9 (a new release test plus the changed existing one).
- AC11 and AC12 are checked by reading the diff; the spec check and the reviewers compare the text.

## Self-check

| Criterion | Traced through | Excludes |
|---|---|---|
| AC1 | `/^[A-Za-z0-9._/-]{1,255}$/` plus the substring and edge rules; `dév` fails the character class, `a.lock/b` fails `.lock/` | none |
| AC2 | rows in order; `{ configured: '' }` skips row 1 since the string is empty; `' origin/old '` trims then strips `origin/` to `old`; `'origin/'` strips to empty so row 3 is skipped | non-plain `facts` skip every row |
| AC3 | row 2 of `pickBaseBranch` builds the note from `host` and row 3's branch | `originHead` absent or equal to `host`: no note |
| AC4 | `run` in `github.mjs` passes opts to `gh`, whose `timeout` makes `execFileSync` throw; `gh` trims output, so an empty answer is `''` and `JSON.parse('')` throws; `api` in `gitlab.mjs` returns null for an empty answer; `call` in `rest.mjs` throws `HostError` on non-2xx | none |
| AC5 | `baseBranchOf` returns before any `gitTry` when `cfg.baseBranch` is set; `ask` false or `host.enabled` false skips the call | the fetch runs only when the source is `host` |
| AC6 | `commands.create` calls `gh issue view` first (stub answers issue 7), then `startJob`: `remote` true (issue, `codeHost.enabled` once `makeHost` deletes `FACTORY_NO_GH`, origin added), `gh repo view` answers `trunk`, `symbolic-ref` gives `origin/old`, fetch of `trunk` succeeds; `report` prints the headline first, so the note is line 2 when no atlas file exists | `makeRepo` writes no `.factory/atlas.json`, so the atlas sentence is empty |
| AC7 | stub prints nothing without the key, `JSON.parse('')` throws, wrapped as `HostError`; `-x` fails AC1; `gone` passes AC1 but `git fetch --quiet origin gone` fails, so `pickBaseBranch` runs again with `host: null` | the fallback pick has no note, since row 2 is skipped |
| AC8 | `cfg.baseBranch` short-circuit in `baseBranchOf`; local job: `issue` null makes `remote` false so `ask` is false; `FACTORY_NO_GH` makes `GH_ENABLED` false so `codeHost.enabled` is false | none |
| AC9 | `cut` in `release.mjs`: `releaseTags`, `unreleasedJobs`, then the base, then `fetch origin main`, `git tag ... origin/main`, `publish` logs `release create`; `hasOrigin` true after `makeHost` | `--dry-run` returns before the base |
| AC10 | `readFileSync` of both files, lines split on `/\r?\n/` (Windows CRLF checkout) | none |
| AC11 | `docs/configuration.md` first table, `factory/DESIGN.md` services table Code host row | none |
| AC12 | `factory/DESIGN.md` `## Known gaps` list | none |

## Decision tables

| Table | Throws | Overlap |
|---|---|---|
| the five rows of `pickBaseBranch` | AC5: the host call is the classifying call that can fail; any throw is read as no answer and row 2 is skipped; a host branch whose fetch fails is dropped the same way (AC7) | AC2: rows are read in order and the first that applies wins; `{ configured: 'dev', host: 'trunk', originHead: 'origin/old' }` gives `dev` from row 1 |
| the rules of `branchName` | does not apply: it reads `typeof` and the characters of a string, and calls nothing that can fail | AC1: every failing rule gives `null`, so a name breaking two rules (`-x.`) gives `null` either way |

## Assumptions

- A host that cannot answer falls back to `origin/HEAD` silently, with no line in the output (AC12).
- Branch names outside the ASCII set of AC1 are not taken from the host and fall back (AC12).
- The GitHub call waits at most 30 seconds; GitLab and Azure DevOps keep their adapters' existing limits (120 s for glab, 60 s for each REST request). no gap: each is a bounded wait that ends in the fallback, so an unreachable host delays a job start by at most that long and never stops it.
- When the host's branch is chosen, it is fetched twice: once by `baseBranchOf` to prove origin has it, once by `startJob` or `cut` as today. no gap: the second fetch of a branch just fetched transfers nothing and costs one round trip to origin.
- The note goes to the command's output only, not to the job's history or the ticket. no gap: nothing stored depends on it, and the person who can run the fix reads the output.
- `<head>` in the note comes from the local `git symbolic-ref` output. no gap: git refuses ref names holding control characters or spaces, so the text is one line from the maintainer's own checkout.
- Any throw from an adapter's `defaultBranch`, not only a `HostError`, is read as no answer. no gap: the fallback is today's rule, and AC4's adapter tests pin each adapter's answers, so a bug there shows in the tests rather than hiding at run time.
- Tool claims were run, not read (lesson L68): `gh repo view --json defaultBranchRef` in this repository printed `{"defaultBranchRef":{"name":"main"}}`, and the Root cause's git steps were run on git 2.56.1. GitLab's `default_branch` on `GET projects/:id` and Azure DevOps's `defaultBranch` (`refs/heads/<name>`) on the repository resource were not run against a live service; they are taken from each REST API's reference and pinned only against the stubs. no gap: a field that turned out missing or shaped differently gives `null` or a `HostError`, which falls back to today's rule instead of choosing a wrong base.
