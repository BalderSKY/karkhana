# Spec check, round 2: REVISE

## Verdict
All seven round 1 gaps are closed in the spec. Two new gaps remain in the changed sections: the new Assumption about a line comment between a doc block and its declaration gives a workaround that breaks the comment it moves, and the widened docs search finds the gate step in `docs/how-it-works.md` with no row.

## Sections checked
| Section | Checked | Raised |
|---|---|---|
| ## Acceptance criteria | AC3, AC4, AC6, AC7, AC10, AC12, AC19 and AC21 as changed, each against the round 1 item it answers and the code it names | none |
| ## Fixtures | the new `DECLARATIONS` row for an arrow type, `CLASS_SRC` line numbers for both AC6 cases, `BUILDER_CONTRACTS`, `SPEC_CONTRACTS`, `SKILL_SENTENCE` and `CODE_SKILL` for backticked lower-case words | none |
| ## Plan | step 4 with its new whole-class rule | none |
| ## Tests that change | the two new `renderBrief` rows against `test/core.test.mjs` lines 10083 to 10098 | none |
| ## Docs that change | the widened search re-run over the files it names, and the new `README.md:21` row | gap 2 |
| ## Size estimate | the added-line count against the added criteria and probes | none |
| ## Self-check | the AC7, AC19 and AC21 rows against their criteria | none |
| ## Boundary probes | the rows req glob and req slash traced through the new AC7 opening rule on `ADD_SRC` | none |
| ## Assumptions | the two new bullets and the reasons they give | gap 1 |
| ## Decision tables | the AC7 row against the new opening rule | none |
| ## I/O trace | step 8 against AC13 as unchanged | none |

## Earlier gaps
| Gap | Closed | Where |
|---|---|---|
| G1.1 | yes | AC19 forbids backticked lower-case words but function-contracts in the four Skills texts, and BUILDER_CONTRACTS now says the setting is all without backticks |
| G1.2 | yes | AC7 now finds the opening line by its leading text, with the two glob cases in AC7 and the Boundary probes rows req glob and req slash |
| G1.3 | yes | Tests that change has rows for both charter tests and Plan step 4 states the whole-class rule |
| G1.4 | yes | AC3 keeps only string slop entries and AC10 pins the testPaths null call giving src/a.mjs |
| G1.5 | yes | AC21 and the Docs that change row for README.md line 21, with the search widened by scans the diff |
| G1.6 | yes | AC12 now lists five hostile lines including the whitespace run and the trailing-spaces declaration |
| G1.7 | yes | AC4 states where the right-hand side starts, DECLARATIONS has the arrow type row, AC6 gives new lines 7 to 9 |

## Questions for a human
None.

## Gaps the spec writer should close
- **Gap:** The new Assumption says a line comment such as `// eslint-disable-next-line` between a doc block and its declaration gives `contract-missing`, with the `no gap:` reason that the builder moves the comment above the block. That workaround is wrong: `eslint-disable-next-line`, `@ts-expect-error` and `@ts-ignore` act only on the line directly below them, so moving one above the doc block makes it act on the `/**` line and the suppression stops working. A project with such a directive above an exported function (common for `complexity` or `max-params`, which ESLint reports on the declaration line) gets a contract failure on correct code with no valid fix the gate file points to, in every installed project, since the default is `public`. The limit also has no `## Known gaps` bullet (lesson L119). Round 1's spec check accepted this limit with the same wrong workaround.
  **Answer:** Make the walk up of AC7 also skip column-0 lines that start with `//`, as it skips decorator lines, so a directive between the block and the declaration no longer hides the block; add to AC7 the case `/** Requires: a and b are numbers. */`, `// eslint-disable-next-line complexity`, then `SUM_BARE` giving `[]`, and note that the existing case `// Requires: a and b are numbers.` still gives `contract-missing` (the walk skips it and finds no `*/` line). Add a Boundary probes row: `ADD_SRC` with `// eslint-disable-next-line` inserted after line 4 gives pass. Drop the Assumption bullet. If the spec writer keeps the limit instead, correct the reason (use `// eslint-disable-line` at the end of the declaration line; `@ts-expect-error` has no such form) and add a Known gaps bullet with its text in AC22. **Evidence:** ESLint's directive comments apply to the next line only (conventional default); `## Assumptions` in `spec.md`; lesson L119.
  **Needs a human:** no
  **Builder can close:** no
- **Gap:** The widened search of `## Docs that change` (it now holds `-e "scans the diff"`) finds `docs/how-it-works.md:72`, step 6 **Gate.**, which lists what the gate script checks ("scans the diff for committed credentials, suppressed lint rules, skipped or deleted tests, oversized files and runaway diffs"). After this job the gate also fails a changed exported function or class without a contract, and the spec has no row or criterion for that line; `DOC_HOW_BULLET` lands further down, after `- Credentials always block.` at line 224, not in the step.
  **Answer:** Add a row for `docs/how-it-works.md:72` and the text to AC21: after `runaway diffs, and flags a diff over its target size for the reviewers.` add the sentence `With contracts on (the default), it also fails an exported JavaScript or TypeScript function or class the diff adds or changes without a contract block.` **Evidence:** `docs/how-it-works.md` line 72; lesson L51.
  **Needs a human:** no
  **Builder can close:** yes

## Claims checked
- G1.1: the backticked words in `BUILDER_CONTRACTS` are `## Function contracts`, `function-contracts`, `/** */`, `///`, `Requires:`, `Ensures:`, `Throws:`, `Ensures (AC3): ...` and `Requires`; only `function-contracts` is lower-case letters and hyphens. `SPEC_CONTRACTS`, `SKILL_SENTENCE` and `CODE_SKILL` hold only `## Function contracts` and `function-contracts`. Confirmed.
- G1.3: `test/core.test.mjs` line 10084 builds one `section` ending in `## Lessons from earlier jobs` and uses it for both `briefJob` and `bareJob`; the new row keeps it for `bareJob` (no plan, so no section) and changes the `briefJob` expectation, so the builder splits it into two strings. `body(n)` and `unread(c)` split at the lessons heading and keep their expected text once they cut at `## Function contracts`. Confirmed.
- G1.5: `README.md` line 21 reads, in part, `runs your checks and scans the diff for lowered bars and credentials.`, exactly the words AC21 replaces. Confirmed.
- G1.7: on `export const f: (a: number) => number = (a) => {` the first two `=` are each followed by `>`, so the right-hand side starts after the third, at `(a) => {`, a function. On `export const f = (a = 1) => {` the right-hand side `(a = 1) => {` matches the parenthesised arrow form. Confirmed.
- AC6: `CLASS_SRC` has 11 lines (block 1 to 4, class 5 to 11); three lines after line 10 are new lines 11 to 13. Without lines 1 to 4 it has 7 lines, so three lines after line 6 are new lines 7 to 9 and the closing brace moves to line 10; the finding sits at line 1. Confirmed.
- AC7 and the probes req glob and req slash: on `ADD_SRC` the `*/` line is line 4 (5 with two LINE lines); walking up, the nearest line whose text after leading spaces starts with `/*` is line 1, `/**`, since ` * Reads src/**/*.js.` and ` * Skips src/*.js.` start with `*`. Both give pass. Confirmed.
- The search in `## Docs that change`, re-run in the worktree, finds `README.md:21`, `docs/how-it-works.md:72` and `.claude/agents/factory-reviewer-security.md:24`; the last says the gate scans for credentials, which this job does not change.

## Lessons waiting for a check
| Lesson | Result | Reason |
|---|---|---|
| L30 | met | The new regexes run outside scanDiff, and AC12 puts every regex literal of the new core module through the existing regexLintProblems lint with no allowlist entry and times contractFindings with assertLinear on five hostile shapes. |

## Probes beyond the spec
| Probe | Input | Expected |
|---|---|---|
| directive between block and export | `ADD_SRC` with `// eslint-disable-next-line complexity` inserted after line 4 | pass (gap 1; the spec today gives contract-missing) |
| line comment alone above export | `// Requires: a and b are numbers.` above `SUM_BARE`, with the walk skipping line comments | hold (contract-missing) |
| space before the colon | LINE is ` * Requires : a is finite.` | pass |
| default parameter in an arrow | the only declaration is `export const f = (a = 1) => {` over three lines | hold (contract-missing for function f) |
| generic type before the value | `export const m: Map<string, number> = new Map();` | pass (not a declaration) |
| stray opener in the block body | LINE is ` * Requires: a is finite.` then `/* note` at column 0 | hold (contract-missing: the nearest opener is not a doc block) |
