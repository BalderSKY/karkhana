# Spec check, round 1: REVISE

## Verdict
A careful spec whose claims about the gate, the config, the brief and the bench mostly hold against the code, but the doc-block opening rule of AC7 misreads ordinary JSDoc that mentions a glob, one fixture breaks the existing skills test, and the Tests that change and Docs that change lists each miss items. None needs a human.

## Sections checked
| Section | Checked | Raised |
|---|---|---|
| ## Goal | against issue.md, intake.md and design.md | none |
| ## Decisions that are hard to reverse | all ten rows, against the issue and design open questions 1 to 4 | none |
| ## Acceptance criteria | AC1 to AC24, each against its Self-check row and the code it names | gaps 1, 2, 4, 6, 7 |
| ## Fixtures | every fixture, line numbers of EXTENT_SRC, CLASS_SRC, SUM_TAG, OVERLOAD_TS, DECORATED_TS; agent texts against skillsNamedIn | gap 1 |
| ## Out of scope | all six items against the AC22 bullets | none |
| ## Plan | steps 1 to 12 | gap 3 |
| ## Tests that change | every row, plus a grep of renderBrief assertions in test/core.test.mjs and test/bench.test.mjs | gap 3 |
| ## Docs that change | the search re-run and widened to README.md, docs, the agent and skill files | gap 5 |
| ## Size estimate | against slop.maxDiffLines and the ceiling | none |
| ## Test plan | each criterion has a named test place | none |
| ## Self-check | AC1 to AC24 rows against config.mjs, gate.mjs, job.mjs runGate, install.mjs, bench/adapter.mjs | gap 4 |
| ## Decision tables | all five rows and the criteria they cite | none |
| ## Boundary probes | all 21 rows traced through AC7 and AC8 | gap 2 |
| ## I/O trace | steps 1 to 13 against runGate and noteEvidence in factory/bin/job.mjs | none |
| ## Assumptions | all ten items, their no-gap reasons and AC22 citations | none |

## Questions for a human
None.

## Gaps the spec writer should close
- **Gap:** AC19's fixture `BUILDER_CONTRACTS` goes into the builder's `## Skills` section and holds the backticked word `all` ("When the section says `all`, so does every other function"). The test 'skills: every skill an agent or a playbook names is installed by the factory, or declared optional' reads every backticked lower-case word of a `## Skills` section as a skill name (`skillsNamedIn`, regex matching a backticked name of lower-case letters, digits and hyphens), so it reads `all` as a skill and fails, even with the widened provided set of AC19.
  **Answer:** Write the word without backticks in `BUILDER_CONTRACTS` (for example: When the section says the mode is all, so does every other function...), and check the other texts that land under a `## Skills` section (`SPEC_CONTRACTS`, `SKILL_SENTENCE`, `CODE_SKILL`) hold no backticked lower-case word but `function-contracts`; they do today. **Evidence:** `test/core.test.mjs` `skillsNamedIn` and the skills test at line 855.
  **Needs a human:** no
  **Builder can close:** yes
- **Gap:** AC7's opening rule, "the nearest line at or above it holding `/*` must hold `/**`", treats any `/*` inside a doc line as the block's start. A JSDoc line that mentions a glob such as `src/**/*.js` or `**/dist/**` (common in this repository's own comments) holds `/*`, so a complete block whose Requires line sits above such a line is read as starting at the glob line and gives `contract-incomplete`, and a line mentioning `src/*.js` (holding `/*` but not `/**`) gives `contract-missing`. Both are false failures on correct code.
  **Answer:** The opening line is the nearest line at or above the `*/` line whose text, after leading spaces and tabs, starts with `/*`; the block is a doc block when that text starts with `/**`. Pin it with two Boundary probes rows: LINE as the two lines ` * Requires: a is finite.` and ` * Reads src/**/*.js.` gives pass, and LINE as ` * Requires: a is finite.` and ` * Skips src/*.js.` gives pass. **Evidence:** AC7's wording traced on `ADD_SRC`; `factory/lib/core/config.mjs` comments such as the `slop.generated` globs show how often doc text holds `/*`.
  **Needs a human:** no
  **Builder can close:** no
- **Gap:** Tests that change misses two `renderBrief` tests in `test/core.test.mjs` whose expected text sits between `## Product charter` and `## Lessons from earlier jobs` for `briefJob`, which has a plan, under the default config: 'charter: the brief lists the charter files before the lessons' (its `section` ends with the charter list then a blank line and `## Lessons from earlier jobs`, and `body(n)` splits from `## Product charter` to `## Lessons`), and 'charter: when the base could not be read the brief names the globs to read' (`unread(cfg)` is compared whole). With the new section between them both fail.
  **Answer:** Add both rows to Tests that change with their new values (the four `BRIEF_PUBLIC` lines inserted before `## Lessons from earlier jobs` in `section`, and `body` and `unread` cut at `## Function contracts`), and state the rule for the whole class: every assertion that cuts a planned job's full, spec, builder or reviewers brief between the charter and the lessons, or compares the charter section to its end, gains the section or cuts before it. **Evidence:** `test/core.test.mjs` lines 10083 to 10098.
  **Needs a human:** no
  **Builder can close:** yes
- **Gap:** AC10 says `contractSourcePaths(diff, cfg)` and `contractFindings(input)` never throw for any JSON value, and AC3 reads a slop list that is not an array as empty, but the Plan reuses `matchesAny`, which calls `globToRegExp(glob)` and reads `glob.length`: an array entry `null` throws a TypeError. So `contractSourcePaths(<diff adding src/a.mjs>, { slop: { testPaths: [null] } })` throws.
  **Answer:** AC3 also says each slop list keeps only its string entries before matching, and AC10 pins that call giving `['src/a.mjs']`. **Evidence:** `factory/lib/core/paths.mjs` `globToRegExp` and `matchesAny`.
  **Needs a human:** no
  **Builder can close:** yes
- **Gap:** Docs that change misses `README.md:21`, the front page's description of the gate ("then a script with no agent runs your checks and scans the diff for lowered bars and credentials"). After this job the gate also fails changed exported functions without a contract, turned on by an upgrade in every installed project, and the search terms do not reach the line.
  **Answer:** Add a row for `README.md:21` with new text, for example: then a script with no agent runs your checks, scans the diff for lowered bars and credentials, and checks that changed exported JavaScript and TypeScript functions carry a contract. Widen the search with `scans the diff`. **Evidence:** `README.md` line 21; lesson L51.
  **Needs a human:** no
  **Builder can close:** yes
- **Gap:** AC12's growth test names three hostile lines but not the worst shape for the label-line reader of AC8 (leading spaces and tabs, an optional marker, then spaces and tabs again) or for the right-hand-side rule of AC4: a long run of spaces and tabs with no label, and `export const f = ` followed by a long run of spaces.
  **Answer:** Add two lines to AC12's list, each the only line of new file `src/h.mjs`, grown the same way: spaces and tabs alternating followed by `x`, and `export const f =` followed by spaces. **Evidence:** lesson L108; AC8's label grammar.
  **Needs a human:** no
  **Builder can close:** yes
- **Gap:** AC4 lists `export const f: Handler = (a) => {` as a function but its right-hand-side rule does not say where the right-hand side starts when the name carries a type, and a type can itself hold `=>` (`export const f: (a: number) => number = (a) => {`). AC6's second `CLASS_SRC` case ("the same file without its lines 1 to 4 and the same three added lines") also leaves the new-file line numbers of the added lines to the reader.
  **Answer:** AC4 says the right-hand side starts after the first `=` on the declaration line that is neither followed by `>` nor part of `==`, so the arrow type case reads as a function; AC6 says the three lines are added after the shortened file's line 6, at new lines 7 to 9. **Evidence:** the DECLARATIONS rows of AC4 and `CLASS_SRC`.
  **Needs a human:** no
  **Builder can close:** yes

## Claims checked
- `DEFAULT_CONFIG` in `factory/lib/core/config.mjs` has `designTriggers` directly before `slop`, and no test reads the index of `designTriggers`; the key-order pins `Object.keys(DEFAULT_CONFIG).slice(-2)` and the others hold with `contracts` between them. Confirmed.
- `hostProblems` in `factory/bin/job.mjs` (line 339) joins `recordsConfigProblems(cfg)` and calls `fail` before any command, so adding `contractsConfigProblems(cfg)` there stops every command, `status` included. Confirmed.
- `citedBlobs(sha, paths, cwd)` returns an `Object.create(null)` map, leaving out a path git cannot show or over `CITATION_LIMITS.bytes` (1048576); `isPlain` in `factory/lib/core/paths.mjs` accepts a null-prototype object, so AC9's sources rule reads it. Confirmed.
- `specCriteria` keys upper-case ids (`m[1].toUpperCase()`), so `AC16a` keys as `AC16A`; `checkSpecCriteria` gives a spec problem when spec.md is missing or has no criteria, so criteria is null then and no tag is judged. Confirmed.
- `parseDiff` gives new-file numbers for added lines, splits on CR LF or LF (a lone CR stays in its line), drops `+++ /dev/null` files, and leaves a git-quoted path starting with a double quote. Confirmed, and consistent with AC4's line split.
- `failureSignature` pushes `scan <set> <rule> <file>` for each blocking finding, so AC15's part `scan main contract-missing src/a.mjs` holds; `gateFailed` stalls on a repeated signature.
- `renderBrief` order is approach, skills, `charterLines`, atlas, notes, recurrence, lessons; the atlas and notes tests splice before `## Lessons from earlier jobs`, so they hold with the new section placed before the atlas pointer. `BRIEF_ROLES` holds `reviewers`. The bench cost test only compares each role's size with the approver's.
- `install.mjs` copies the factory skill on its line 31 before any `--no-skills` handling, and neither `install.mjs` nor `factory/bin/job.mjs` exports anything, so this job's own changes to them give no presence finding; `factory/factory.config.json` ignores `factory/lib/core.mjs`, `factory/lib/core/**` and `bench/**` (AC22's third bullet names two of the three; the builder can name all three).
- The three bench cases with `blobs` add no signal: `citation` and `unrecorded-gap` blob `src/export.js` as a one-line exported arrow (exempt), and `unprobed-rule` changes `src/rely.js` with no blob for it (skipped). Confirmed against `bench/cases/*.mjs`.
- Every Boundary probes row traced through AC7 and AC8 on `ADD_SRC` gives the stated result. EXTENT_SRC, SUM_TAG (tag on line 4), OVERLOAD_TS and DECORATED_TS line numbers match their criteria.
- Existing job tests commit only one-line exported functions or constants (`export const a = 1;`, `export function decideApproval() { return true; }`), so Plan step 11's fallback should not be needed.
- Accepted limit (not a gap): a line comment such as `// eslint-disable-next-line` between a doc block and its declaration makes the walk-up of AC7 stop there and gives `contract-missing`; the builder moves the comment above the block.
- Accepted limit (not a gap): a declaration name or a criterion id in a finding's detail is not length-bounded; it comes from the builder's own source in its own job, and the gate file already prints scan findings the same way.
- Design open questions 1 to 4 were adopted as the design recommended and sit in the hard-to-reverse table, Out of scope and Assumptions, where the human plan review ahead reads them.

## Lessons waiting for a check
| Lesson | Result | Reason |
|---|---|---|
| L30 | met | The new regexes run outside scanDiff, and AC12 puts every literal of the new core module through the existing regexLintProblems lint with no allowlist entry and times contractFindings with assertLinear; gap 6 only adds two hostile shapes. |

## Probes beyond the spec
| Probe | Input | Expected |
|---|---|---|
| glob below the Requires line | LINE is ` * Requires: a is finite.` then ` * Reads src/**/*.js.` | pass (AC7 as written gives contract-incomplete) |
| slash-star in prose | LINE is ` * Requires: a is finite.` then ` * Skips src/*.js.` | pass (AC7 as written gives contract-missing) |
| tag on a Throws line | LINE is ` * Requires: a is finite.` then ` * Throws (AC9): never.` | hold (contract-unknown-criterion) |
| label in lower case | LINE is ` * requires: a is finite.` | hold (contract-incomplete) |
| line comment between block and export | `ADD_SRC` with `// eslint-disable-next-line` inserted after line 4 | hold (contract-missing, accepted limit) |
| CRLF file | `ADD_SRC` with every line ending in CR LF, diff and text alike | pass |
| null glob entry | `contractSourcePaths` on a diff adding `src/a.mjs` with `slop.testPaths` `[null]` | pass (returns the path, no throw) |
| whitespace run | the only line of `src/h.mjs` is 100,000 spaces and tabs then `x` | pass (no finding, linear) |
