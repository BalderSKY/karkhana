# Build, round 2

## What changed
Round 2 replaces a local list helper in the contracts module with the existing `stringList`, as the simplification review asked. The change as a whole, unchanged otherwise: function contracts (#446), a pure gate check over changed JavaScript and TypeScript files, a `contracts` config key, a brief section, a new `function-contracts` skill copied by the installer, rules in five agent files, documentation, and a bench class.

- `factory/lib/core/contracts.mjs`: new module, `contractSourcePaths`, `contractFindings` and `renderContracts`; column-0 line rules and string scans, no parser.
- `factory/lib/core/config.mjs`: `DEFAULT_CONFIG.contracts = 'public'` after `designTriggers`, `contractsMode`, `contractsConfigProblems`, and the two new `probes.anchors`.
- `factory/lib/core/text.mjs`: `renderBrief` adds the `## Function contracts` section to the full, spec, builder and reviewers briefs of a planned job while the mode is not off.
- `factory/lib/core.mjs`: re-exports the five new functions, and `specCriteria`, which the gate now needs.
- `factory/bin/job.mjs`: start-up refusal of a bad `contracts` value; `runGate` runs the check after the build note check, writes the section, adds the problem and passes the findings to the stall brake; `noteEvidence` also returns the spec text.
- `install.mjs`: copies `.claude/skills/function-contracts` right after the factory skill.
- `.claude/skills/function-contracts/SKILL.md`: the rules, formats for three languages, good and bad lines, guards, what checks it.
- `.claude/agents/factory-builder.md`, `factory-spec.md`, `factory-reviewer-qa.md`, `factory-reviewer-doubt.md`, `factory-reviewer-code.md`: the spec's texts; the `.github/agents` copies regenerated.
- `docs/configuration.md`, `docs/how-it-works.md`, `docs/copilot.md`, `factory/DESIGN.md`, `CLAUDE.md`, `AGENTS.md`, `README.md`: the spec's documentation lines, three Known gaps bullets, and the README benchmark headline regenerated.
- `bench/adapter.mjs`, `bench/bench.mjs`, `bench/cases/uncontracted-function.mjs`, `bench/floor.json`, `bench/SCORECARD.md`, `bench/scorecard.json`: the new class and the regenerated scorecard.
- `test/contracts.test.mjs`: new unit test file for the pure check, the brief section, the skill, the agent texts and the documentation lines.
- `test/core.test.mjs`, `test/job.test.mjs`, `test/install.test.mjs`, `test/bench.test.mjs`: the changed brief and anchor assertions, the job tests end to end, the install test and the bench assertions.

## Acceptance criteria
- AC1: met. Proven by `test/contracts.test.mjs` ("contracts: contractsMode reads only the three modes, and anything else as public (AC1)").
- AC2: met. Proven by `test/contracts.test.mjs` ("contracts: contractsConfigProblems names a bad value on one line (AC2)") and `test/job.test.mjs` ("contracts: an invalid contracts value stops every job.mjs command (#446 AC2)").
- AC3: met. Proven by `test/contracts.test.mjs` ("contracts: contractSourcePaths keeps changed JS and TS sources only (AC3)").
- AC4: met. Proven by `test/contracts.test.mjs` ("contracts: the exported declarations are exactly the DECLARATIONS rows (AC4)").
- AC5: met. Proven by `test/contracts.test.mjs` ("contracts: a declaration is checked only when an added line reaches its block or its extent (AC5)").
- AC6: met. Proven by `test/contracts.test.mjs` ("contracts: one-line helpers, overloads, classes and decorators (AC6)").
- AC7: met. Proven by `test/contracts.test.mjs` ("contracts: the doc block above a declaration, and when it is complete (AC7)").
- AC8: met. Proven by `test/contracts.test.mjs` ("contracts: label lines and criterion tags, in any language (AC8)").
- AC9: met. Proven by `test/contracts.test.mjs` ("contracts: contractFindings returns mode, findings, checked and skipped (AC9)").
- AC10: met. Proven by `test/contracts.test.mjs` ("contracts: the five functions never throw for any JSON value (AC10)").
- AC11: met. Proven by `test/contracts.test.mjs` ("contracts: renderContracts writes the gate section (AC11)").
- AC12: met. Proven by `test/contracts.test.mjs` ("contracts: the check stays linear on hostile source lines (AC12)") and by the existing regex lint in `test/core.test.mjs`, which reads `factory/lib/core/contracts.mjs` with no new allowlist entry.
- AC13: met. Proven by `test/job.test.mjs` ("contracts: the gate fails an uncontracted export, then an unknown tag, then passes a contracted one (#446 AC13)").
- AC14: met. Proven by `test/job.test.mjs` ("contracts: off turns the gate check and every brief section off, and a branch cannot turn it off (#446 AC14)").
- AC15: met. Proven by `test/contracts.test.mjs` ("contracts: a contract finding counts in the stall brake like a blocking scan finding (AC15)") and `test/job.test.mjs` ("contracts: the same contract finding twice in a row goes to a human (#446 AC15)").
- AC16: met. Proven by `test/contracts.test.mjs` ("contracts: the full, spec, builder and reviewers briefs carry the section while contracts is on (AC16)") and `test/core.test.mjs` ("brief order: each brief lists its sections in the stable-first order, and each role keeps its own set (#281 AC1)").
- AC17: met. Proven by `test/contracts.test.mjs` ("contracts: the function-contracts skill has its front matter, headings and lines (AC17)") and `.claude/skills/function-contracts/SKILL.md`.
- AC18: met. Proven by `test/install.test.mjs` ("a new install gets the function-contracts skill even with --no-skills, and no contracts key (#446 AC18)").
- AC19: met. Proven by `test/contracts.test.mjs` ("contracts: the agent files carry their rules where the spec puts them (AC19)") and `test/core.test.mjs` ("skills: every skill an agent or a playbook names is installed by the factory, or declared optional").
- AC20: met. Proven by `test/core.test.mjs` ("boundary probes: the Markdown readers are anchors (lesson L8 retired)").
- AC21: met. Proven by `test/contracts.test.mjs` ("contracts: the documentation names the check (AC21, AC22)"), over `docs/configuration.md`, `docs/how-it-works.md`, `factory/DESIGN.md`, `docs/copilot.md`, `./CLAUDE.md`, `./AGENTS.md` and `./README.md`.
- AC22: met. Proven by `test/contracts.test.mjs` ("contracts: the documentation names the check (AC21, AC22)") and `factory/DESIGN.md`.
- AC23: met. Proven by `test/bench.test.mjs` ("each uncontracted-function case fires exactly its one contract rule, and each clean one nothing (#446)"), `bench/cases/uncontracted-function.mjs`, `bench/floor.json` and `bench/scorecard.json`.
- AC24: met. Verified by hand: read `bench/scorecard.json` at the base and on the branch (241 of 243 detected and 0 of 192 false positives before, 244 of 246 and 0 of 196 after; brief bytes approver 3522 to 3922, spec 2904 to 3304, builder 1628 to 2028, reviewers 1404 to 1804) and measured the five agent files with wc -c (81,180 to 83,698 bytes) and the new skill (5,518 bytes); pr.md's Summary reports them, says they are a proxy for tokens and leaves the default to the human.

## Response to feedback

- Simplification review round 1, [major] `strings` duplicates `stringList`: fixed. `factory/lib/core/contracts.mjs` now imports `stringList` from `./spec-checks.mjs` (already a dependency, so no new import edge) and uses it in `excludedGlobs` and `renderContracts`; the local helper and its comment are gone. `stringList` also drops empty strings, which changes nothing: an empty glob matches no path, and an empty skipped path is not a path. Ran `node --test test/contracts.test.mjs`: exit 0, 19 tests, 19 passed.
- Simplification minor, folding the shared exclusion filter of `contractSourcePaths` and `tagFindings` into one predicate: left as is; the reviewer would not insist, and the two read different inputs (diff paths and source lines).
- Code review minor, `tagFindings` reading label lines in non-source files such as `.yml`: left as is, as the reviewer judged it unlikely in practice; noted under What a human should look at.
- Gate round 1 flag `diff-too-large` (1192 lines, not blocking): every reviewer confirmed it holds only what the spec asks for; round 2 shrinks it by three lines.
- Round 1's points (gate `lint-suppression` on two test fixtures, fixed by building the directive at runtime; feedback 1, already in the spec) stay fixed.

## Reused instead of written
- `parseDiff` (added lines with new-file numbers), `matchesAny` and `isPlain`, `SOURCE_EXTENSIONS`, `LINE_BREAKERS` and `specCriteria` from core; `citedBlobs` in `job.mjs` reads the files' text at the gated commit with its size cap; `failureSignature` already turns any blocking finding with a `set` into a stall part, so the stall brake needed no change.
- `recordsConfigProblems` was the pattern for `contractsConfigProblems` and the start-up refusal.
- `stringList` from `spec-checks.mjs` for the string-only glob and path lists (round 2).
- No new dependency.

## Self-review
- Round 2: reused `stringList` in place of a local copy. Ran `node factory/bin/checks.mjs` on the final commit (0d5ea45) with a clean tree: exit 0, printed: PASS  npm test  (280s).
- Replaced a per-declaration scan of the added lines with a prefix count, so the "changed" test stays linear on a large new file with many declarations.
- `contractFindings` reads `sources` only through `Object.hasOwn`, so a path such as `__proto__` or one inherited from the prototype is never text.
- Spec departures, each small: the unit tests live in a new `test/contracts.test.mjs` rather than in the 23,000-line `test/core.test.mjs` (the edits the spec's "Tests that change" table names are made in place there). The Known gaps test in `test/core.test.mjs` slices the anchors list from its end, so its slice moved by two (`-15, -5`); the spec's table missed that row. `specCriteria` is now re-exported from `core.mjs`, because the gate cannot import a module directly. `noteEvidence` also returns the spec text so the gate does not read `spec.md` twice. The bench passes the case's scan config (with the fixture's own `slop`) to the check.
- A presence finding and a tag finding can never share a line, since a label line cannot start with `export`; the ordering rule still holds and is tested across lines.

## What a human should look at
- The column-0 rules in `factory/lib/core/contracts.mjs`: they decide what counts as an exported declaration. They err towards skipping, never towards a false failure, but a shape the spec did not list (for example a default-exported arrow) is silently unchecked; the Known gaps bullets name the main ones.
- `tagFindings` reads label lines in any file outside the exclusions, so a `Requires (AC9):` line in a `.yml` file would be judged as a tag; unlikely, and left.
- This repository keeps the default `public`, so every later job here that edits an exported JS function outside `slop.ignorePaths` (for example in `factory/bin/` or `factory/lib/*.mjs`) must add a contract block to it.

## Probes beyond the spec
| Probe | Input | Expected |
|---|---|---|
| closing without an opener | ` * Requires: a.` then ` */` directly above `export function sum` | hold (contract-missing) |
| label inside a string | `export const s = 'Ensures (AC9): x';` with criteria AC1 | pass (no tag finding) |
| export list never closes | `function f` then `export {` and `  f,` to the end of the file | pass (nothing exported) |
| prototype-like name | `function constructor` exported by `export { constructor };` | hold (contract-missing for constructor) |
| prototype-like path | new file `src/__proto__.mjs` with empty sources | pass (listed as not read) |
| line separator in a name | `export function f`, U+2028, `g(a) {` over three lines | hold (contract-missing, detail on one line) |
