# Spec check, round 3: CLEAR

## Verdict
Both round 2 gaps are closed: AC7's walk up now skips column-0 `//` lines, with the directive case in AC7 and the probe row req directive, and AC21 with its Docs that change row gives the step 6 sentence of `docs/how-it-works.md`. The changed and touched sections raise no new gap that would change what gets built.

## Sections checked
| Section | Checked | Raised |
|---|---|---|
| ## Acceptance criteria | AC7 as changed (the walk over blank, decorator and column-0 line-comment lines, both line-comment cases) and AC21 as changed (the step 6 sentence against line 72 of the worktree's how-it-works page) | none |
| ## Docs that change | the two new rows, and the search re-run in the worktree over every file it names | none |
| ## Size estimate | the added-line count against the added case, probe row and doc sentence | none |
| ## Self-check | the AC7 row against the new walk rule and its Excludes | none |
| ## Boundary probes | the new row req directive traced on `ADD_SRC` with the comment at lines 1 to 4 | none |
| ## Assumptions | the dropped directive bullet and the new round 2 adoption bullet with its reason | none |
| ## Decision tables | the AC7 row against the new walk rule | none |
| ## I/O trace | step 12 and the gate order as unchanged by this round | none |

## Earlier gaps
| Gap | Closed | Where |
|---|---|---|
| G1.1 | yes | AC19 and BUILDER_CONTRACTS write the setting all without backticks |
| G1.2 | yes | AC7 finds the opening line by its leading text, with the probe rows req glob and req slash |
| G1.3 | yes | Tests that change has both charter test rows and Plan step 4 states the whole-class rule |
| G1.4 | yes | AC3 keeps only string slop entries and AC10 pins the testPaths null call |
| G1.5 | yes | AC21 and the Docs that change row for README.md line 21 |
| G1.6 | yes | AC12 lists the whitespace run and the trailing-spaces declaration among its hostile lines |
| G1.7 | yes | AC4 states where the right-hand side starts and AC6 gives new lines 7 to 9 |
| G2.1 | yes | AC7 skips column-0 line comments, adds the eslint directive case giving an empty list, keeps the lone line comment as contract-missing, adds probe row req directive, and the Assumption is dropped |
| G2.2 | yes | AC21 adds the step 6 contracts sentence and Docs that change has the docs/how-it-works.md:72 row |

## Questions for a human
None.

## Gaps the spec writer should close
None.

## Claims checked
- G2.1: AC7 now reads that blank lines, column-0 `@` lines and column-0 `//` lines are skipped. The case of `// Requires: a and b are numbers.` alone above `SUM_BARE` in a new file still gives `contract-missing`, because the walk skips it, reaches the top of the file and finds no `*/` line. The directive case gives an empty list: the walk skips the directive and the first other line is the one-line `/** ... */` block. The Self-check and Decision tables rows agree.
- Probe row req directive: `ADD_SRC` has its comment at lines 1 to 4 (row S1 missing, S2 missing removes lines 1 to 4 as the whole comment), so the directive inserted after line 4 sits between the `*/` line and the declaration, and the walk skips it. Pass, as stated.
- AC5: a diff that adds only a directive line between an existing block and its declaration falls inside the range from the block's first line to the extent's end, so the declaration is checked, and it passes. No change needed.
- G2.2: line 72 of `docs/how-it-works.md` in the worktree holds the sentence ending `runaway diffs, and flags a diff over its target size for the reviewers.`, the anchor AC21 names.
- The Docs that change search, re-run in the worktree, also finds line 202 of `docs/how-it-works.md` (the gate fails the build for a list of lowered-bar cases). That list continues in the bullets under it down to `- Credentials always block.`, after which `DOC_HOW_BULLET` lands, so the new rule is listed in the same passage. The remaining hits (`CLAUDE.md` and `AGENTS.md` line 12 naming the slop and secrets scan, `factory/DESIGN.md` line 24, `docs/production.md` line 23, the builder and spec agent lines) describe things this job does not change.
- Accepted limit (not a gap): AC7's opening-line search runs up from any line ending in `*/`, so a column-0 code line with a trailing block comment (`const x = 1; /* note */`) directly above an export, after skipped lines, reads an earlier function's doc block as this one's. This gives a lenient pass on a rare shape, never a false failure, and the reviewers still read the diff.
- Accepted limit (not a gap): an indented `//` directive above a column-0 export is not skipped and gives `contract-missing`; directives above a top-level export sit at column 0 in practice.

## Lessons waiting for a check
| Lesson | Result | Reason |
|---|---|---|
| L30 | met | The new regexes run outside scanDiff, and AC12 puts every regex literal of the new core module through the existing regex lint and times contractFindings with assertLinear on its hostile shapes; this round adds no regex beyond a leading line-comment test. |

## Probes beyond the spec
| Probe | Input | Expected |
|---|---|---|
| two directives stacked | LINE is ` * Requires: a is finite.` and two column-0 lines `// eslint-disable-next-line complexity` and `// @ts-expect-error` inserted after line 4 | pass |
| directive then blank then directive | after line 4, a column-0 `// a`, a blank line, then a column-0 `// b` | pass |
| indented directive | after line 4, `  // eslint-disable-next-line complexity` with two leading spaces | hold (`contract-missing`) |
| line comment ending in a closer | lines 1 to 4 removed and `// see note */` placed above the declaration | hold (`contract-missing`: the line is skipped as a line comment before the closer test) |
| triple-slash line above export | lines 1 to 4 removed and `/// <reference types="node" />` placed above the declaration | hold (`contract-missing`) |
