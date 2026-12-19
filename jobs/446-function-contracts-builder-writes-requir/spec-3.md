# Spec: Function contracts: builder writes Requires/Ensures on functions that matter, and the factory checks them

## Goal

Today a function's promises live only in the spec, and nothing next to the code says what a function needs or guarantees once the job is merged. After this job the builder writes a contract (labeled `Requires:`, `Ensures:` and `Throws:` lines, optionally tagged with the acceptance criterion they enforce, such as `Ensures (AC3):`) in the doc comment of every exported function, method and class it adds or changes; a new factory-owned skill, `function-contracts`, holds the rules and is copied into every project by `install.mjs`; the gate fails a JavaScript or TypeScript diff whose added or changed exported function or class has no `/** */` block with a `Requires:` or `Ensures:` line, or whose contract tag names no criterion of the job's spec; and the QA, doubt and code reviewers check that contracts are tested and true. `contracts: "off" | "public" | "all"` (default `"public"`) switches all of it per project. The design (`design.md`) is settled; this spec builds on it.

## Decisions that are hard to reverse

| Decision | Chosen | Rejected | Why |
|---|---|---|---|
| Contract syntax (installed projects' code is written against it) | Labeled lines `Requires:`, `Ensures:`, `Throws:`, with an optional `(AC3)` tag between label and colon, inside the function's own doc comment | JSDoc tags `@requires` / `@ensures`, or a native form per language | One form reads the same in C#, JS/TS and Python; `@requires` already means a module dependency in JSDoc |
| Tag id form | `AC3` canonical (the spec's own ids, `AC16a` too); `AC-3` and any letter case accepted and read as `AC3` | `AC-3` only, as the issue writes it | Specs number `AC3` and every other check cites that form; `AC-3` only would make no tag resolve (AC8) |
| A block is complete | At least one `Requires:` or `Ensures:` line with text after the colon; `Throws:` alone does not complete it | Requiring both lines | The issue fails a block "with no Requires or Ensures line"; requiring both would force empty `Requires:` lines on functions that take nothing (AC7) |
| Where the check runs | A new pure module `factory/lib/core/contracts.mjs`, called from the gate after the build note check, outside the slop and secrets scan | Inside the scan, with file texts and criteria passed in | It needs file text and the spec, which the scan does not have; and inside the scan the bench's history replay would count nearly every accepted commit and break `replayFindingsMax` (I/O trace step 8) |
| Which declarations the gate reads | Column-0 export lines only (AC4), with no parser; an unknown shape is not a declaration | A real JS/TS parser, or reading methods by indentation | The repository has no dependencies; column-0 rules find top-level declarations reliably; misreading only ever drops a declaration, never invents one |
| Classes | A change anywhere in an exported class needs the class's block; methods are not checked one by one by the gate | Per-method gate checks | Methods need indentation and keyword guessing, where false failures come from; the skill and the reviewers still ask for method blocks (AC6) |
| How `off` reaches agents | The spec, builder and reviewer briefs carry a `## Function contracts` section only while the mode is not `off`; agent files act only when their brief has it | Unconditional agent text | The issue says `off` turns every check off; reviewers reading unconditional text would still flag missing contracts (AC16, AC19) |
| Config shape | `contracts: "off" \| "public" \| "all"`, main's config only; an invalid value stops every `job.mjs` command, as an invalid `records` block does | An object `{ mode, languages }`; letting a branch config change it | The issue fixes the string; a builder must not turn its own check off (AC2, AC14) |
| Findings always block | A contract finding blocks whatever `slop.mode` says; `contracts: "off"` is the only switch | Following `slop.mode: warn` | One switch, documented in `docs/configuration.md` (AC21); a warn-mode project that wants no contract gate sets `off` |
| This repository's own setting | No `contracts` key in `factory/factory.config.json`, so the default `public` applies here and new installs (which copy this config) get the default | Setting `"off"` here | The charter says never lower the bar; running it here is the evidence of its cost. Here `slop.ignorePaths` already exempts `factory/lib/core/**` and `bench/**` (AC22) |

Charter (`CONTEXT.md`): token cost per job comes first. The change adds a brief section to four briefs and text to five agents; AC24 puts the cost next to the catch rate in the pull request, and the decision to turn the default to `off` if it does not pay stays with the human reading it.

## Acceptance criteria

- [ ] AC1: `DEFAULT_CONFIG.contracts` is `'public'`, declared directly after `designTriggers` and before `slop` (so every existing key-order pin in `test/core.test.mjs` holds), and `factory/factory.config.json` gains no `contracts` key. `contractsMode(cfg)` in `factory/lib/core/config.mjs` returns `cfg.contracts` when `cfg` is a plain object and the value is exactly `'off'`, `'public'` or `'all'`, and `'public'` for anything else: `contractsMode({ contracts: 'off' })` is `'off'`, `contractsMode({ contracts: 'all' })` is `'all'`, `contractsMode({})` is `'public'`, `contractsMode({ contracts: 'Off' })` is `'public'`, `contractsMode({ contracts: null })` is `'public'`, `contractsMode({ contracts: 5 })` is `'public'`, so a typo never turns the check off.
- [ ] AC2: `contractsConfigProblems(cfg)` in `factory/lib/core/config.mjs` returns `[]` when `cfg` is not a plain object, when `cfg.contracts` is undefined, and for `'off'`, `'public'` and `'all'`; for any other value it returns one string, `contracts must be one of: off, public, all (it is <value>).`, where `<value>` is the value as `JSON.stringify` writes it with `LINE_BREAKERS` replaced by a space: `{ contracts: 'strict' }` gives `contracts must be one of: off, public, all (it is "strict").`, `{ contracts: null }` gives `... (it is null).`, and a value holding U+2028 between `a` and `b` gives `(it is "a b").` on one line. `factory/bin/job.mjs` adds it to the config problems it checks at start-up (beside `recordsConfigProblems`), so with `"contracts": "strict"` in the repository's `factory/factory.config.json` every `job.mjs` command, `status` included, prints `ERROR: contracts must be one of: off, public, all (it is "strict").` and exits 1.
- [ ] AC3: `contractSourcePaths(diff, cfg)` in `factory/lib/core/contracts.mjs` returns a list of the paths the presence check reads: the files of `parseDiff(diff)`, in diff order, each once, whose path does not start with `"` (git quoted it), ends with one of `SOURCE_EXTENSIONS` (`.js`, `.mjs`, `.cjs`, `.jsx`, `.ts`, `.mts`, `.cts`, `.tsx`), does not end with `.d.ts`, `.d.mts` or `.d.cts`, matches none of `slop.testPaths`, `slop.generated` and `slop.ignorePaths`, and has at least one added line. With the mode `off` (`contractsMode(cfg)`) it returns the empty list `[]`; a `cfg` that is not a plain object reads as `DEFAULT_CONFIG`, a slop list that is not an array reads as empty, and each of the three slop lists, here and wherever AC8 reads them, keeps only its string entries before any glob is matched (`matchesAny` would throw on a `null` entry). Each row is a separate test: a diff adding a line to `src/a.mjs` gives `['src/a.mjs']`; `src/types.d.ts` gives `[]`; `test/a.test.mjs` gives `[]`; `pkg/dist/a.js` gives `[]`; `src/b.ts` with only removed lines gives `[]`; `app/a.py`, `src/Refund.cs` and `README.md` give `[]`; `src/a.mjs` with `slop.ignorePaths: ['src/**']` gives `[]`; a `.d.ts` file under `test/` is left out once. A diff that changes `src/b.ts` and then `src/a.mjs` gives the two items in diff order, `['src/b.ts', 'src/a.mjs']`; an empty diff gives `[]`.
- [ ] AC4: In a file's text (split into lines at each line feed, a carriage return just before it dropped, lines numbered from 1), the exported declarations are exactly the column-0 lines the fixture `DECLARATIONS` maps to a kind and a name; every line it maps to `none` is not a declaration, and a line not listed is not one either. A local declaration (`function`, `async function`, `function*`, `class`, or `const`/`let` with a function right-hand side) counts only when its name is in a column-0 `export {` list (which may run over several lines up to its first `}`) not followed by `from` on its closing line, or in a column-0 `export default <name>;`; the local name is the part before ` as `. A local function named both in an `export { }` list and in `export default` is one declaration. For `export const|let`, the right-hand side starts after the first `=` on the declaration line that is neither followed by `>` nor next to another `=` (so a type such as `(a: number) => number` before it is skipped), and it is a function when, on the declaration line, it starts with `function` followed by a non-identifier character, with `async` followed by a space or `(`, with an identifier followed by optional spaces and `=>`, or with `(`, characters other than `(` and `)`, `)`, optional spaces, an optional `:` type holding no `=` or `;`, and `=>`; or when the right-hand side is a lone `(` and a later line of the declaration's extent starts at column 0 with `)` followed (after optional spaces and an optional `:` type) by `=>`.
- [ ] AC5: A declaration's extent runs from its line to the last non-blank line before the next column-0 line that is not blank and does not start with `}`, `)` or `]` (or to the file's last non-blank line); a blank line holds only spaces and tabs. A declaration is changed when an added line of its file (the new-file line numbers `parseDiff` gives) falls between its doc block's first line (its own first line when it has no block) and the end of its extent; a declaration no added line reaches is not checked, and a change made only of removed lines is not seen. With `EXTENT_SRC` as `src/e.mjs` and `criteria: null`: a diff whose only added line is line 8 gives `findings: []` and `checked: 1`; only line 20 gives one `contract-missing` finding at line 19 with detail `function c has no /** */ doc block` and `checked: 1`; only line 15 (inside a template literal, after a column-0 line ended `b`'s extent) gives `[]` and `checked: 0`; only line 4 (inside `a`'s doc block) gives `[]` and `checked: 1`; a hunk that only removes a line from `c` gives `[]` and `checked: 0`; `EXTENT_SRC` as a new file gives two findings in line order, `contract-missing` at line 13 (`function b has no /** */ doc block`) then at line 19, and `checked: 3`.
- [ ] AC6: Exemptions and groups. A function declaration (from a function row of `DECLARATIONS`) whose extent is one line is a one-line helper: not checked and not counted, so a new file holding only `export const id = (o) => o.id;` or `export function one() { return 1; }` gives `findings: []` and `checked: 0`. A class is never exempt: a new file holding `export class E extends Error {}` gives one `contract-missing` with detail `class E has no /** */ doc block`. Consecutive declarations of one name, with only blank lines between them, are one declaration (TypeScript overloads): its block is read above the first, its range runs from the first line to the end of the last extent, and its finding sits on the first line; `OVERLOAD_TS` as new file `src/f.ts` gives one `contract-missing` at line 1 with detail `function f has no /** */ doc block` and `checked: 1`, and the same text with the line `/** Requires: a is a string or a number. */` added above it gives `[]` and `checked: 1`. A change anywhere in an exported class's extent needs the class's block, and its methods and accessors are not checked one by one: `CLASS_SRC` as `src/total.mjs`, with a diff that adds the three lines `  get value() {`, `    return this.#n;`, `  }` after line 10 (new lines 11 to 13), gives `[]`; the same file without its lines 1 to 4, with the same three lines added after its line 6 (new lines 7 to 9), gives one `contract-missing` at line 1 with detail `class Total has no /** */ doc block`. Column-0 decorator lines (starting with `@`) between a block and its declaration are skipped: `DECORATED_TS` as new file `src/store.ts` gives `[]`, and without its first line one `contract-missing` for `class Store`.
- [ ] AC7: The doc block. Walking up from the declaration's first line, blank lines, column-0 lines starting with `@` (decorators) and column-0 lines starting with `//` (line comments such as `// eslint-disable-next-line complexity`, which act only on the line below them) are skipped; the first other line must end with `*/` (trailing spaces and tabs aside), and the block's opening line is the nearest line at or above that `*/` line whose text, after leading spaces and tabs, starts with `/*`; the block is a doc block when that text starts with `/**`. A `/*` elsewhere in a line (a glob such as `src/**/*.js` in the doc text) never opens a block. No `*/` line, no opening line, or an opening line that does not start with `/**` gives `contract-missing`. Otherwise the block runs from that opening line to the `*/` line, and it is complete when one of its lines is a label line (AC8) for `Requires` or `Ensures` whose text after the colon, with one trailing `*/` removed, holds a character that is not JavaScript white space (a no-break space is white space); a block that is not complete gives `contract-incomplete` with detail `<kind> <name> has a doc block with no Requires: or Ensures: line`. Each case puts the given lines directly above `SUM_BARE` in new file `src/sum.mjs` (criteria null): `// Requires: a and b are numbers.` gives `contract-missing` (the walk skips the line comment, reaches the top of the file and finds no `*/` line); `/** Requires: a and b are numbers. */`, `// eslint-disable-next-line complexity`, then `SUM_BARE` gives `[]`; `/* Requires: a and b are numbers. */` gives `contract-missing`; `/** Requires: a and b are numbers. */` gives `[]`; `/**`, ` * Throws: TypeError when a is not a number.`, ` */` gives `contract-incomplete` with detail `function sum has a doc block with no Requires: or Ensures: line`; `/**`, ` * Requires:   `, ` * Throws: never.`, ` */` gives `contract-incomplete`; `/** Ensures: */` gives `contract-incomplete`; a complete block, then `export const LIMIT = 5;`, then `SUM_BARE` gives `contract-missing` for `sum`; a complete block, two blank lines, then `SUM_BARE` gives `[]`; `/**`, ` * Requires: a is finite.`, ` * Reads src/**/*.js.`, ` */` gives `[]`; `/**`, ` * Requires: a is finite.`, ` * Skips src/*.js.`, ` */` gives `[]`.
- [ ] AC8: Label lines and tags. A label line is a line that, after leading spaces and tabs, an optional comment marker (`/**`, a run of `*`, `///`, `//` or `#`) and spaces or tabs, holds `Requires`, `Ensures` or `Throws` (letter case as written), optional spaces or tabs, optionally a group `(` ... `)` holding no `)` followed by optional spaces or tabs, and then `:`. The group is a tag when it splits on `,` into one or more pieces that, trimmed with JavaScript's `trim`, each match `AC`, an optional `-`, digits and an optional letter, in any letter case; each id reads upper-cased without the `-` (`AC-3`, `ac3` and `AC3` read as `AC3`; `AC16a` as `AC16A`, as `specCriteria` keys it). A group with any other piece is not a tag, and the line is still a label line. Tags are read on every added line of every file in the diff whose path does not start with `"`, is not prose (`.md`, `.markdown`, `.rst`, `.adoc`, any case) and matches none of `slop.testPaths`, `slop.generated` and `slop.ignorePaths`, in any language and outside doc blocks too; each distinct id on a line that is not in `criteria` gives one `contract-unknown-criterion` finding at that line, with detail `<id> is not a criterion of spec.md`, in order of first appearance. With `criteria` not a `Set`, no tag is judged. With criteria `new Set(['AC1'])`: `src/Refund.cs` adding `    /// Ensures (AC9): total refunded never exceeds the charge.` gives one finding, detail `AC9 is not a criterion of spec.md`; `app/refund.py` adding `    Requires (AC-1): amount > 0.` gives `[]`; `docs/contracts.md` adding `Ensures (AC9): x.` gives `[]`; `test/sum.test.mjs` adding `// Ensures (AC9): x.` gives `[]`; `src/a.mjs` adding `// Ensures (AC9, AC9, ac10): x.` gives two findings on that line, `AC9` then `AC10`; `src/a.mjs` adding `// Requires(AC9): x.` gives one finding; `src/a.mjs` adding `// Requiresx (AC9): x.` gives `[]`; `src/a.mjs` adding `// Ensures (AC9, see below): x.` gives `[]`; the `.cs` line with criteria `null` gives `[]`.
- [ ] AC9: `contractFindings(input)` in `factory/lib/core/contracts.mjs` takes one argument whole; when it is a plain object it reads `input.diff` (a string, anything else read as `''`), `input.sources` (a plain object whose own string properties map a path to its text at the gated commit; anything else holds no text), `input.criteria` (a `Set` of criterion ids, or anything else for none) and `input.cfg` (as `contractSourcePaths` reads it). It returns `{ mode, findings, checked, skipped }`: `mode` is `contractsMode(cfg)`; with `off` it returns `{ mode: 'off', findings: [], checked: 0, skipped: [] }` without reading the diff. Otherwise each finding is `{ kind: 'contract', rule, file, line, detail, severity: 'block', blocking: true }` with `rule` one of `contract-missing`, `contract-incomplete`, `contract-unknown-criterion`; `findings` returns a list in this order: files in diff order, and within a file by line, first, with a presence finding before a tag finding on the same line; no finding gives the empty list `[]`; two findings in one file are two array elements in line order (AC5). `checked` counts the changed, non-exempt declarations of the files that had text; `skipped` lists, in `contractSourcePaths` order, each path with no own string entry in `sources` (an inherited entry does not count), and such a path gives no finding. A diff adding `SUM_BARE` as `src/sum.mjs` and then a new `src/big.mjs`, with sources holding only `src/sum.mjs`, criteria null and `DEFAULT_CONFIG`, gives `{ mode: 'public', findings: [{ kind: 'contract', rule: 'contract-missing', file: 'src/sum.mjs', line: 1, detail: 'function sum has no /** */ doc block', severity: 'block', blocking: true }], checked: 1, skipped: ['src/big.mjs'] }`; the same input with `contracts: 'all'` gives the same object with `mode: 'all'`; with `contracts: 'off'` it gives the off result; an empty diff gives `findings: []`, `checked: 0`, `skipped: []`.
- [ ] AC10: `contractFindings(input)`, `contractSourcePaths(diff, cfg)`, `renderContracts(result)`, `contractsMode(cfg)` and `contractsConfigProblems(cfg)` never throw for any JSON value of any argument: each reads a field only of a plain object and checks each value's type before use. `contractFindings(null)` and `contractFindings([null])` each give `{ mode: 'public', findings: [], checked: 0, skipped: [] }`; `contractSourcePaths(null, null)` and `contractSourcePaths([null], [null])` each give `[]`; `contractSourcePaths(diff, { slop: { testPaths: [null] } })`, where `diff` adds one line to new file `src/a.mjs`, gives `['src/a.mjs']`; `renderContracts(null)` and `renderContracts([null])` each give `''`; `contractsMode(null)` and `contractsMode([null])` each give `'public'`; `contractsConfigProblems(null)` and `contractsConfigProblems([null])` each give `[]`.
- [ ] AC11: `renderContracts(result)` renders the gate file's section as a list: `''` unless `result` is a plain object whose `mode` is `'public'` or `'all'`. Otherwise it is the heading `## Function contracts`, a blank line, the line `Mode `<mode>`: <n> exported declaration(s) checked in changed JavaScript and TypeScript files.` (`declaration` when `checked` is 1, `declarations` otherwise; a `checked` that is not a whole number from 0 reads as 0), a blank line, then either `No findings.` when no finding is rendered, or one row per finding in the order given, rows separated by a newline, each `- BLOCKING `<rule>` in <file>:<line>: <detail>` (`warning` in place of `BLOCKING` for a finding whose `blocking` is not true), and, when `skipped` holds a string, a blank line and `Not read, so not checked: ` followed by the skipped paths in order, separated by `, `. Findings that are not plain objects and skipped entries that are not strings are left out, and every `LINE_BREAKERS` character in a row or the skipped line becomes a space, so a detail holding a line break renders on one line. No trailing newline. The result in `RENDER_INPUT` renders exactly `CONTRACTS_SECTION` (two rows, two skipped paths); the same result with no findings, `checked: 0` and no skipped paths renders exactly `CONTRACTS_EMPTY`; one skipped path renders `Not read, so not checked: src/big.mjs`; `{ mode: 'off', findings: [], checked: 0, skipped: [] }` renders `''`.
- [ ] AC12: Every regular expression literal `factory/lib/core/contracts.mjs` adds passes the existing L30 lint over the core files (`regexLintProblems` in `test/core.test.mjs`, which reads every `factory/lib/core/*.mjs`) with no new allowlist entry, and a new test times `contractFindings(input)` with `assertLinear` on five hostile source lines grown to 12,500 and 100,000 characters, each the only line of new file `src/h.mjs`: `export const f = (` followed by `(` repeated, `/**` followed by `*` repeated, `// Requires (` followed by `A` repeated (an unclosed group), spaces and tabs alternating followed by `x` (no label, the worst shape for the label-line reader of AC8), and `export const f =` followed by spaces (the worst shape for the right-hand-side rule of AC4); each run stays linear (lesson L30: these lines are untrusted diff text, though the scan does not run them).
- [ ] AC13: The gate runs the contract check after the build note check (I/O trace step 8): it reads the text at the gated commit of each path `contractSourcePaths(diff, cfg)` names, through `citedBlobs` (a path git cannot show, or over `CITATION_LIMITS.bytes`, has no text and is listed as not read), passes `new Set(specCriteria(spec).keys())` as `criteria` when the build note check found no spec problem and `null` otherwise, writes the section `renderContracts(result)` gives right after the "Acceptance criteria evidence" section, and, when a finding blocks, adds the problem `GATE_PROBLEM` under `## Must fix`. End to end (a job test with `makeRepo()`, `toBuild`, `specDone`; the spec's one criterion is `AC1`): committing `SUM_BARE` as `src/sum.mjs` makes `gate` print `Gate FAILED`, the gate file lists `- ` and `GATE_PROBLEM` under `## Must fix` and holds `## Function contracts`, a blank line, ``Mode `public`: 1 exported declaration checked in changed JavaScript and TypeScript files.``, a blank line and ``- BLOCKING `contract-missing` in src/sum.mjs:1: function sum has no /** */ doc block``, and the job is back in `build`; committing `SUM_TAG` over it makes the next gate fail with ``- BLOCKING `contract-unknown-criterion` in src/sum.mjs:4: AC7 is not a criterion of spec.md`` and no `contract-missing` row; committing `SUM_DOC` over it makes the next gate print `Gate PASSED` with `No findings.` under `## Function contracts`. That job's `brief-builder.md` holds the `## Function contracts` section of AC16.
- [ ] AC14: `contracts: "off"` turns every part off: with `makeRepo({ contracts: 'off' })`, committing `SUM_BARE` as `src/sum.mjs` gives `Gate PASSED`, the gate file has no `## Function contracts` heading, and the job's `brief-builder.md`, `brief-spec.md`, `brief-reviewers.md` and `brief.md` have none either. Only main's value counts: in a default repository, a job whose branch commits `factory/factory.config.json` with `"contracts": "off"` together with `SUM_BARE` as `src/sum.mjs` still fails the gate, and its gate file still lists the `contract-missing` row for `sum`.
- [ ] AC15: A contract finding counts in the stall brake like a blocking scan finding: the gate passes each one to its failure facts as a finding with `set: 'main'`, so `failureSignature({ findings: [{ kind: 'contract', rule: 'contract-missing', file: 'src/a.mjs', line: 1, detail: 'x', severity: 'block', blocking: true, set: 'main' }] }).parts` is `['scan main contract-missing src/a.mjs']`; end to end, gating the `SUM_BARE` commit of AC13 twice in a row with no new commit sends the job to `needs-human`, and its blocked reason holds `scan main contract-missing src/sum.mjs`.
- [ ] AC16: `renderBrief` adds the section `BRIEF_PUBLIC` (with `public` replaced by `all`, and the sentence `BRIEF_ALL` added at the end of its paragraph, when `contractsMode(cfg)` is `'all'`) to the full brief and to the `spec`, `builder` and `reviewers` role briefs of a job that has a plan, when the mode is not `'off'`; it sits after the product charter lines and before the repo atlas pointer, research notes pointer, recurrence section and lessons, so a brief without atlas, notes or recurrence has it directly before `## Lessons from earlier jobs`. The `intake`, `design` and `grill` briefs, a job with no plan, and every brief under `'off'` have no such section. With `DEFAULT_CONFIG`, the brief-order test's expected headings gain `## Function contracts` after `## Product charter` for the full, spec, builder and reviewers briefs only, and the round-1 full and grill briefs stay byte prefixes of the round-2 ones.
- [ ] AC17: `.claude/skills/function-contracts/SKILL.md` exists in the Agent Skills format: front matter with `name: function-contracts` and a `description:` line saying when to use it, then the headings `## Where a contract is required`, `## The lines`, `## Formats`, `### C#`, `### JavaScript and TypeScript`, `### Python`, `## Good and bad lines`, `## From Requires to a guard` and `## What checks it`, in that order. It holds the scope rules (every public or exported function, method and class added or changed; under `all` also other functions with real logic: money, dates, limits, state changes, parsing; getters, one-line helpers and private glue exempt), the three labels `Requires:`, `Ensures:` and `Throws:`, the tag form `Ensures (AC3):` with the rule that a tag is added only when this function itself enforces that criterion and that `AC-3` reads as `AC3`, one example per language, `Ensures: returns the result` among the bad lines, how a cheap `Requires` becomes a guard clause or assert, and what the gate checks (AC7, AC8) and that it reads JavaScript and TypeScript only. A test asserts the front matter lines, the heading order and the strings `Requires:`, `Ensures:`, `Throws:`, `Ensures (AC3):` and `Ensures: returns the result`.
- [ ] AC18: `install.mjs` copies `.claude/skills/function-contracts` into the project right after `.claude/skills/factory`, whatever `--no-skills` says: an install with `--no-labels --no-hook --no-skills` leaves `.claude/skills/function-contracts/SKILL.md` in the project byte for byte equal to the factory's, and the new project's `factory/factory.config.json` has no `contracts` key. `.claude-plugin/plugin.json` is unchanged.
- [ ] AC19: The agent files carry the rules, each only under a brief `## Function contracts` section: `.claude/agents/factory-builder.md` gains `BUILDER_CONTRACTS` as a paragraph of `## Skills` directly before the paragraph starting `If none are installed:`; `factory-spec.md` gains `SPEC_CONTRACTS` as a paragraph directly after the paragraph of `## Skills` starting `Load these if your harness has them`; `factory-reviewer-qa.md` gains `QA_ANGLE` as item 5 of `## Your angle` and `SKILL_SENTENCE` as a paragraph at the end of `## Skills`; `factory-reviewer-doubt.md` gains `DOUBT_ANGLE` as a paragraph directly after the one starting `Also look for the claim that is missing` and `SKILL_SENTENCE` as a paragraph at the end of `## Skills`; `factory-reviewer-code.md` gains `CODE_ANGLE` as the last bullet of `## Your angle` and `CODE_SKILL` as the last bullet of `## Skills`. None of `BUILDER_CONTRACTS`, `SPEC_CONTRACTS`, `SKILL_SENTENCE` and `CODE_SKILL`, which land under a `## Skills` section, holds a backticked word of only lower-case letters, digits and hyphens other than `function-contracts` (the skills test reads every such word as a skill name). `node factory/bin/sync-agents.mjs` regenerates the five `.github/agents` copies, and the test that every skill an agent names is installed or optional also accepts each folder name under the factory's own `.claude/skills/`, so `function-contracts` passes it while an unknown name still fails.
- [ ] AC20: `DEFAULT_CONFIG.probes.anchors` ends with `'contracts'` then `'contractFindings'`, after `'autoPick'`, and the anchors-order test's `LATER` list ends the same way.
- [ ] AC21: Documentation: `docs/configuration.md` gains the row `DOC_CONFIG_ROW` directly after the `frontPage` row; `docs/how-it-works.md` gains the bullet `DOC_HOW_BULLET` directly after the line `- Credentials always block.`; `factory/DESIGN.md` gains the Brakes bullet `DOC_DESIGN_BULLET` directly after the bullet starting `- **Regression check (bug jobs):**`, and its Install paragraph's words `copies the skill, the agents and the program into the project` become `copies the factory and function-contracts skills, the agents and the program into the project`; `docs/copilot.md` gains the table row `| The function-contracts skill | `.claude/skills/function-contracts` | reads the same folder |` after the `/factory` skill row, its words `It copies the skill, the agents` become `It copies the factory's two skills (factory and function-contracts), the agents`, and its sentence `A test fails if an agent or a playbook names a skill that is in neither list, so the agents cannot drift from what the factory installs.` becomes `A test fails if an agent or a playbook names a skill that is in neither list nor a folder of the factory's own .claude/skills, so the agents cannot drift from what the factory installs.`; `CLAUDE.md` and `AGENTS.md` each gain `DOC_LAYOUT_BULLET` directly after their `.claude/skills/factory/SKILL.md` bullet; in `README.md`'s **Build and gate** bullet the words `runs your checks and scans the diff for lowered bars and credentials.` become `runs your checks, scans the diff for lowered bars and credentials, and checks that changed exported JavaScript and TypeScript functions carry a contract.`; in `docs/how-it-works.md` step 6 **Gate.**, directly after the sentence ending `runaway diffs, and flags a diff over its target size for the reviewers.`, comes the sentence `With contracts on (the default), it also fails an exported JavaScript or TypeScript function or class the diff adds or changes without a contract block.` A test asserts each new line is present.
- [ ] AC22: `factory/DESIGN.md` gains, under `## Known gaps`, after its last bullet, these three bullets in this order: `- **Function contracts are checked only for JavaScript and TypeScript, by line shape.** The gate reads column-0 export lines of changed JS and TS files with no parser: C# and Python get the skill and the reviewers' checks but no gate check, and CommonJS exports, default-exported arrows, generic arrows, re-exports, methods one by one and changes made only of removed lines are not checked.` then `- **Function contracts prove presence, not truth.** The gate checks that a changed exported function or class carries a Requires or Ensures line and that its criterion tags exist; a one-line exported function needs no block, under contracts all the gate still checks exported code only, and whether a contract is true is left to the QA and code reviewers and to the doubt reviewer, which runs only on high-risk jobs.` then `- **Function contracts skip files the gate cannot read.** A changed file git cannot show or over 1 MiB, a path git quotes, and every path under slop.ignorePaths, slop.testPaths or slop.generated is not checked; the gate file lists the unread ones. In this repository slop.ignorePaths holds factory/lib/core/** and bench/**, so their exported functions are not checked.`
- [ ] AC23: The benchmark: `bench/adapter.mjs` `evaluate` calls `contractFindings(input)` for a fixture whose `blobs` is an object, with `sources` the blobs, `criteria` a `Set` of `fixture.criteria` when it is an array and `null` otherwise, and the case's config, and turns each finding into the signal `{ probe: 'gate', outcome: 'block', rule }`. A new class in `bench/cases/uncontracted-function.mjs` has three planted cases, `missing-block` (`block:contract-missing`), `throws-only` (`block:contract-incomplete`) and `unknown-criterion` (`block:contract-unknown-criterion`, criteria `['AC1', 'AC3']`, a tag `AC9`), and four clean ones, `clean-contracted` (a complete block with a tag `AC-3`, criteria `['AC1', 'AC3']`), `clean-one-line-helper`, `clean-accessor-in-contracted-class` and `clean-untouched-neighbour` (an added line in a contracted function beside an uncontracted one the diff does not reach), each a `.js` or `.ts` file under `src/`; `test/bench.test.mjs` asserts each planted case fires exactly its one rule as `gate:block:<rule>` and each clean case fires nothing. Every existing case's signals are unchanged (the three cases with `blobs` add no signal), `bench/SCORECARD.md` and `bench/scorecard.json` are regenerated with `npm run bench`, and `bench/floor.json`'s `byClass` gains `"uncontracted-function": { "detected": 3 }`.
- [ ] AC24: The pull request description (`pr.md`, `## Summary`) reports, before and after, the scorecard's planted problems detected and false positives (from `bench/scorecard.json` on the base and on the branch), the brief sizes per role that `bench/costs.mjs` measures, and the bytes of the five changed agent files plus the new skill, says that these sizes are a proxy for tokens per job because one job cannot run the factory twice on comparable work, and says that turning the default to `off` if the catch rate does not pay for the cost is the human's decision.

## Fixtures

DECLARATIONS

```text
line at column 0                                              -> result
export function f(a) {                                        -> function f
export async function f(a) {                                  -> function f
export function* g() {                                        -> function g
export async function* g() {                                  -> function g
export default function (a) {                                 -> function default
export default async function h(a) {                          -> function h
export class C {                                              -> class C
export abstract class A {                                     -> class A
export default class {                                        -> class default
export default class D extends Base {                         -> class D
export const f = (a, b) => {                                  -> function f
export const f = async (a) => {                               -> function f
export const f = function (a) {                               -> function f
export let f = a => {                                         -> function f
export const f: Handler = (a) => {                            -> function f
export const f: (a: number) => number = (a) => {              -> function f
export const f = (   + a later column-0 line ") => {"         -> function f
function f(a) {      + "export { f };" at column 0            -> function f
async function f(a) { + "export { f as run, g };"             -> function f
class C {            + "export default C;"                    -> class C
const f = (a) => {   + "export {", "  f,", "};" on 3 lines    -> function f
function f(a) {      + "export { f };" and "export default f;" -> function f (one declaration)
export const X = 5;                                           -> none
export const o = {                                            -> none
export const m = memoize((a) => {                             -> none
export const v = (a + b) * 2;                                 -> none
export const f = <T>(a: T) => {                               -> none
export default (a) => {                                       -> none
export type T = { a: string };                                -> none
export interface I {                                          -> none
export enum E {                                               -> none
export namespace N {                                          -> none
export declare function f(): void;                            -> none
export { f } from './f.js';                                   -> none
export * from './x.js';                                       -> none
module.exports = { f };                                       -> none
  export function f() {        (indented)                     -> none
function f(a) {      + only "export { f } from './f.js';"     -> none
```

EXTENT_SRC

```js
import { x } from './x.mjs';

/**
 * Requires: n is a whole number.
 */
export function a(n) {
  if (n > 0) {
    return x(n);
  }
  return 0;
}

export function b(n) {
  return `
<p>${n}</p>
`;
}

export function c(n) {
  return n * 2;
}
```

SUM_BARE

```js
export function sum(a, b) {
  return a + b;
}
```

SUM_TAG

```js
/**
 * Adds two numbers.
 * Requires: a and b are finite numbers.
 * Ensures (AC7): returns a + b.
 */
export function sum(a, b) {
  return a + b;
}
```

SUM_DOC

```js
/**
 * Adds two numbers.
 * Requires: a and b are finite numbers.
 * Ensures (AC-1): returns a + b.
 */
export function sum(a, b) {
  return a + b;
}
```

OVERLOAD_TS

```ts
export function f(a: string): string;
export function f(a: number): number;
export function f(a: unknown): unknown {
  return a;
}
```

CLASS_SRC

```js
/**
 * A running total.
 * Ensures: total never goes below zero.
 */
export class Total {
  #n = 0;

  add(k) {
    this.#n = Math.max(0, this.#n + k);
  }
}
```

DECORATED_TS

```ts
/** Requires: a configured store. */
@Injectable()
export class Store {
  load() {}
}
```

ADD_SRC (the Boundary probes base, new file `src/add.mjs`; rows replace line 3, `LINE`, or edit the body)

```js
/**
 * Adds two numbers.
 LINE
 */
export function add(a, b) {
  return a + b;
}
```

RENDER_INPUT

```js
{
  mode: 'public',
  checked: 2,
  findings: [
    { kind: 'contract', rule: 'contract-missing', file: 'src/a.mjs', line: 3, detail: 'function a has no /** */ doc block', severity: 'block', blocking: true },
    { kind: 'contract', rule: 'contract-unknown-criterion', file: 'src/a.mjs', line: 9, detail: 'AC7 is not a criterion of spec.md', severity: 'block', blocking: true },
  ],
  skipped: ['src/big.mjs', 'src/gone.ts'],
}
```

CONTRACTS_SECTION

```text
## Function contracts

Mode `public`: 2 exported declarations checked in changed JavaScript and TypeScript files.

- BLOCKING `contract-missing` in src/a.mjs:3: function a has no /** */ doc block
- BLOCKING `contract-unknown-criterion` in src/a.mjs:9: AC7 is not a criterion of spec.md

Not read, so not checked: src/big.mjs, src/gone.ts
```

CONTRACTS_EMPTY

```text
## Function contracts

Mode `public`: 0 exported declarations checked in changed JavaScript and TypeScript files.

No findings.
```

GATE_PROBLEM

```text
Exported functions or classes were added or changed without a valid contract block, or a contract tag names no criterion of spec.md (listed under "Function contracts"). Add the block the function-contracts skill describes; do not remove the export or the tag to get past the check.
```

BRIEF_PUBLIC (the lines `renderBrief` pushes: heading, blank, paragraph, blank)

```text
## Function contracts

This project's `contracts` setting is `public`. Load the `function-contracts` skill if your harness has it. The gate fails a JavaScript or TypeScript diff that adds or changes an exported function or class without a `/** */` doc block holding a `Requires:` or `Ensures:` line, and a contract tag that names no criterion of this job's spec, written as `(AC3)` after the label.

```

BRIEF_ALL (appended to the paragraph after one space)

```text
Under `all`, also write and check contract blocks on functions that are not exported but have real logic (money, dates, limits, state changes, parsing); the gate checks exported ones only.
```

BUILDER_CONTRACTS

```text
When your brief has a `## Function contracts` section, load `function-contracts` and follow it; these rules hold even if you cannot load it. Every exported function, method and class you add or change carries a contract in its own doc comment (`/** */` JSDoc in JavaScript and TypeScript, `///` XML doc in C#, a docstring in Python): at least one `Requires:` line (what the caller must guarantee) or `Ensures:` line (what it guarantees when it returns), plus a `Throws:` line for each exception it raises on purpose. When the section says the setting is all, so does every other function with real logic: money, dates, limits, state changes, parsing. Getters, one-line helpers and private glue are exempt. Tag a line with the acceptance criterion it enforces, as `Ensures (AC3): ...`, only when this function itself enforces that rule, and use the spec's own ids. Turn each `Requires` that is cheap to check into a guard clause or an assert. The gate fails an exported JavaScript or TypeScript function or class you add or change without a `/** */` block holding a `Requires:` or `Ensures:` line, and a tag that names no criterion of the spec. Without that section, contracts are off: do not write them.
```

SPEC_CONTRACTS

```text
When your brief has a `## Function contracts` section, also load `function-contracts`, and keep each acceptance criterion's id from one spec round to the next: contract tags in the code cite them, and the gate fails a tag that names no criterion.
```

QA_ANGLE

```text
5. **Contracts.** When your brief has a `## Function contracts` section, each `Ensures` line on a function, method or class this diff adds or changes needs a test that exercises it. An `Ensures` line with no such test is a major finding.
```

DOUBT_ANGLE

```text
When your brief has a `## Function contracts` section, every `Requires`, `Ensures` and `Throws` line on a function, method or class this diff adds or changes is a claim too: check it against the code. A contract line the code does not keep is refuted, and so a blocker.
```

CODE_ANGLE

```text
- **Contracts.** When your brief has a `## Function contracts` section, a contract line the code plainly contradicts is a major finding; on a high-risk job the doubt reviewer checks every line.
```

CODE_SKILL

```text
- `function-contracts`, when your brief has a `## Function contracts` section: what each contract line promises.
```

SKILL_SENTENCE

```text
When your brief has a `## Function contracts` section, also load `function-contracts` for what each contract line promises.
```

DOC_CONFIG_ROW

```text
| `contracts` | `public` | Function contracts. `public`: the gate fails a JavaScript or TypeScript diff that adds or changes an exported function or class without a `/** */` doc block holding a `Requires:` or `Ensures:` line, or with a contract tag such as `(AC3)` that names no criterion of the job's spec, and the spec, builder and reviewer briefs tell those agents to write and check contracts (the `function-contracts` skill). `all`: the same gate check, and the agents also cover functions that are not exported but have real logic. `off`: no gate check, no brief section, and the agents neither write nor ask for contracts. A finding blocks whatever `slop.mode` says. An upgrade turns it on in a project that never set it. Any other value stops every `job.mjs` command with `contracts must be one of: off, public, all`. Main's value decides; a job's branch config cannot change it. |
```

DOC_HOW_BULLET

```text
- With `contracts` on (the default), an exported JavaScript or TypeScript function or class the diff adds or changes needs a `/** */` doc block with a `Requires:` or `Ensures:` line, and a contract tag such as `(AC3)` must name a criterion of the job's spec. The gate file lists each miss under `## Function contracts` ([configuration](configuration.md)).
```

DOC_DESIGN_BULLET

```text
- **Function contracts (#446, `contracts`):** the gate fails a JavaScript or TypeScript diff that adds or changes an exported function or class without a `/** */` doc block holding a `Requires:` or `Ensures:` line, or with a contract tag that names no criterion of the job's spec (`contractFindings` in `core.mjs`, read from column-0 export lines with no parser). The gate runs it after the build note check and outside `scanDiff`, so the bench replay of accepted commits does not see it, and lists each finding under `## Function contracts` in the gate file; a finding counts in the stall brake like a blocking scan finding. The `function-contracts` skill, which `install.mjs` copies with the factory skill, holds the rules; the spec, builder and reviewer briefs carry a `## Function contracts` section while `contracts` is not `off`, and the agents write and check contracts only then.
```

DOC_LAYOUT_BULLET

```text
- `.claude/skills/function-contracts/SKILL.md`: the rules for function contracts (`Requires:`, `Ensures:` and `Throws:` lines in a function's doc comment), which `install.mjs` copies into projects; the gate checks them for JavaScript and TypeScript (`contractFindings`, `contracts` in the config).
```

## Out of scope

- Gate checks for C# and Python, including the issue's "others warn until they have a parser" behaviour: the gate reads JavaScript and TypeScript only and is silent for other languages, while the skill and the reviewers cover all three (AC22).
- A deterministic meaning for `all` beyond `public`: functions "with real logic" cannot be decided by line rules, so under `all` the gate checks the same exported declarations and only the agents widen their scope (AC22).
- Per-method gate checks, CommonJS exports, default-exported arrows, generic arrows and re-exports (AC22).
- A measured before and after of real tokens per job. no gap: the issue's proof is a report in the pull request, not factory behaviour; AC24 reports the measurable proxy and says it is one.
- Rewriting existing code that has no contracts. no gap: the issue excludes it, and the gate checks only declarations an added line reaches (AC5), so untouched code never fails.
- Changing `.claude-plugin/plugin.json`. no gap: plugin users get the skill because the first factory command in a project runs the installer, which copies it (AC18).

## Plan

1. Red tests first, in `test/core.test.mjs`: every Boundary probes row below (all red before the fix, since `contractFindings` is not exported yet), and the unit tests of AC1 to AC12, AC15, AC16 and AC20; the red set is every Boundary probes row plus those tests. Build their diffs with a small helper (a new-file diff of given lines, or a diff adding given line numbers); grep `test/core.test.mjs` for each new top-level name first (lesson L121), and build tab, lone carriage return, no-break space and U+2028 at runtime with `String.fromCharCode` (lesson L37). Read source files with CRLF normalised (lesson L24).
2. `factory/lib/core/config.mjs`: add `contracts: 'public'` to `DEFAULT_CONFIG` directly after `designTriggers` (AC1), with a one-line comment; add `contractsMode(cfg)` (AC1) and `contractsConfigProblems(cfg)` (AC2); append `'contracts'` and `'contractFindings'` to `probes.anchors` after `'autoPick'` (AC20). Re-export both functions from `factory/lib/core.mjs` in config's list.
3. New `factory/lib/core/contracts.mjs`, re-exported from `factory/lib/core.mjs` in its own list: `contractSourcePaths(diff, cfg)` (AC3), `contractFindings(input)` (AC4 to AC9) and `renderContracts(result)` (AC11). Reuse `parseDiff` from `gate.mjs`, `matchesAny` and the plain-object test from `paths.mjs`, `SOURCE_EXTENSIONS` from `spec-checks.mjs`, `LINE_BREAKERS` from `base.mjs` and `contractsMode` from `config.mjs`; keep a one-line prose-extension test of its own with the same extensions as `gate.mjs`'s `PROSE_PATH`, so `gate.mjs` exports nothing new. Split lines at each line feed and drop a carriage return just before it. Keep every regex free of adjacent quantifiers that can match the same character (AC12, lesson L30); prefer `trim` and string tests in code over long patterns. Each function gets a doc comment, and the module's exported functions carry contract blocks of their own as examples (the module sits under this repository's `slop.ignorePaths`, so nothing forces it).
4. `factory/lib/core/text.mjs` `renderBrief`: the rule for the whole class of tests is that every assertion that cuts a planned job's full, spec, builder or reviewers brief between the charter and the lessons, or compares the charter section to its end, gains the section or cuts before `## Function contracts` (the rows in Tests that change). After the charter lines and before `ATLAS_POINTER`, push `BRIEF_PUBLIC` (or its `all` form) when the job has a plan, the role is null, `spec`, `builder` or `reviewers`, and `contractsMode(cfg)` is not `'off'` (AC16); extend its doc comment with one line saying so.
5. `factory/bin/job.mjs`: add `...contractsConfigProblems(cfg)` to the start-up config problems (AC2); in `runGate`, after the build note evidence block, run the contract check as I/O trace step 8 describes and AC13 states, push the section when not empty and the problem `GATE_PROBLEM` (AC13) when a finding blocks, and add the contract findings with `set: 'main'` to `failure.findings` (AC15); extend `runGate`'s doc comment with one sentence naming the check.
6. `install.mjs`: `copy('.claude/skills/function-contracts');` right after the factory skill's copy (AC18).
7. New `.claude/skills/function-contracts/SKILL.md` (AC17), about 100 lines.
8. Agent files (AC19), then `node factory/bin/sync-agents.mjs`; widen the skills test's provided set with the folder names under `.claude/skills/`.
9. Documentation (AC21, AC22).
10. `bench/adapter.mjs`, `bench/cases/uncontracted-function.mjs`, `test/bench.test.mjs`, `bench/floor.json` (AC23); run `npm run bench` and commit `bench/SCORECARD.md` and `bench/scorecard.json`. Record the base's scorecard numbers and brief sizes first, for AC24.
11. Job tests in `test/job.test.mjs` (AC2, AC13, AC14, AC15 end to end) and the install test in `test/install.test.mjs` (AC18). If an existing job test's gate now fails only on a contract finding, change that test's committed source (one line, or a block), never the repository's `contracts` setting.
12. Run `npm test`; write `pr.md` with the numbers of AC24.

## Tests that change

| Name | Where | Change |
|---|---|---|
| `probes.anchors` | `test/core.test.mjs` | `LATER` in 'boundary probes: the Markdown readers are anchors' ends with `'autoPick', 'contracts', 'contractFindings'` (AC20) |
| `renderBrief` | `test/core.test.mjs` | 'charter: the brief does not change when there is no charter': `expected` gains the four `BRIEF_PUBLIC` lines after `'- **builder:** \`tdd\`', ''` and before `'## Lessons from earlier jobs'` |
| `renderBrief` | `test/core.test.mjs` | 'role brief: it names its reader and keeps the facts, the approach and the charter': both `between(...)` comparisons first remove the full brief's `## Function contracts` section for the intake, design and grill roles |
| `renderBrief` | `test/core.test.mjs` | 'brief order: each brief lists its sections in the stable-first order, and each role keeps its own set (#281 AC1)': `'## Function contracts'` after the charter heading in `expected` for null, spec, builder and reviewers |
| `renderBrief` | `test/core.test.mjs` | 'charter: the brief lists the charter files before the lessons': the `briefJob` (planned) assertion expects the charter list followed by `\n\n## Function contracts` in place of `\n\n## Lessons from earlier jobs`, the `bareJob` assertion keeps `section` as it is (no plan, no section), and `body(n)` cuts at `'\n\n## Function contracts'` in place of `'\n\n## Lessons'` |
| `renderBrief` | `test/core.test.mjs` | 'charter: when the base could not be read the brief names the globs to read': `unread(c)` cuts at `'\n\n## Function contracts'` in place of `'\n\n## Lessons'`, so both assertions keep their expected text |
| `cfg.skills` | `test/core.test.mjs` | 'skills: every skill an agent or a playbook names is installed by the factory, or declared optional': `provided` also holds each folder name under `.claude/skills/` |
| `DEFAULT_CONFIG` | `test/core.test.mjs` | no key-order pin changes: `grep -n "indexOf('designTriggers')" test/core.test.mjs` finds none, and `contracts` sits between `designTriggers` and `slop` |
| `measureCosts` | `bench/scorecard.json` | regenerated by `npm run bench`: the full, spec, builder and reviewers brief sizes grow by the section's bytes; the class table gains `uncontracted-function` |
| `byClass` | `bench/floor.json` | gains `"uncontracted-function": { "detected": 3 }` |

## Docs that change

| Name | Where | New text |
|---|---|---|
| `job.mjs` | search | `grep -rn -i -e "gate fails" -e "slop and secrets" -e "the gate also" -e "copies the skill" -e "neither list" -e "skills/factory/SKILL.md" -e "scans the diff" README.md docs .claude factory/DESIGN.md factory/REVIEW_CONTRACT.md CLAUDE.md AGENTS.md` |
| `contracts` | `docs/configuration.md` | `DOC_CONFIG_ROW` after the `frontPage` row (AC21) |
| `runGate` | `docs/how-it-works.md` | `DOC_HOW_BULLET` after `- Credentials always block.` (AC21) |
| `runGate` | `docs/how-it-works.md:72` | step 6 **Gate.** gains, after `runaway diffs, and flags a diff over its target size for the reviewers.`, the contracts sentence of AC21 |
| `runGate` | `.claude/agents/factory-reviewer-security.md:24` | keeps its text: it says the gate scans for credentials, which this job does not change |
| `runGate` | `factory/DESIGN.md` | `DOC_DESIGN_BULLET` after the Regression check bullet; the Install paragraph names both skills (AC21); three Known gaps bullets (AC22) |
| `install.mjs` | `docs/copilot.md` | the skill table row, the install sentence and the skills-test sentence of AC21 |
| `install.mjs` | `CLAUDE.md` | `DOC_LAYOUT_BULLET` after the factory skill bullet (AC21); `AGENTS.md` the same |
| `runGate` | `README.md:21` | the **Build and gate** bullet ends `runs your checks, scans the diff for lowered bars and credentials, and checks that changed exported JavaScript and TypeScript functions carry a contract.` (AC21) |
| `install.mjs` | `README.md:46` | keeps its text: "copies the skill" names the factory skill, and docs/copilot.md, which it links, lists both |
| `job.mjs` | `.claude/skills/factory/SKILL.md` | keeps its text: step 5 describes the gate's merge and routing, not its scan rules, and the gate file names each contract miss |
| `runGate` | `factory/REVIEW_CONTRACT.md:22` | keeps its text: it lists the gate file's contents with "including", not every section |

## Size estimate

- Added: 1000
- Removed: 25

## Test plan

- Unit tests in `test/core.test.mjs`: AC1, AC2 (the function), AC3 to AC12, AC15 (the `failureSignature` part), AC16, AC17, AC19 (the agent texts and the widened skills test), AC20, AC21 and AC22 (each new documentation line present), and every Boundary probes row.
- Job tests in `test/job.test.mjs` (real throwaway repositories, through `run-in-process.mjs`): AC2 (the start-up refusal), AC13, AC14 and AC15 (the stall end to end).
- Install test in `test/install.test.mjs`: AC18.
- Bench: AC23 in `test/bench.test.mjs` and `npm run bench`.
- By hand: AC24, read in `pr.md` by the reviewers; the Copilot copies of AC19 are held in step by the existing sync test.

## Self-check

| Criterion | Traced through | Excludes |
|---|---|---|
| AC1 | `DEFAULT_CONFIG` key order in `config.mjs` (`designTriggers` then `slop`), the pins `charter`+1, `frontPage`+1, `contextPack`+1, `atlas`+1, `checks`+1, `playbooks`+1, `tracker`+1, last two `growth`, `runner` | none |
| AC2 | `hostProblems` in `job.mjs` line 339 calls `fail` with the joined problems before any command runs; `records` precedent `recordsConfigProblems` | the test writes the bad config after `makeRepo`, since the template build itself runs `job.mjs` |
| AC3 | `parseDiff` (drops `+++ /dev/null` files), `matchesAny` with `DEFAULT_CONFIG.slop.generated` `**/dist/**` on `pkg/dist/a.js`, `SOURCE_EXTENSIONS` | deleted files never reach the list |
| AC4 | the `DECLARATIONS` rows against the right-hand-side rule of AC4; `exportedNames` shows the existing export-list reading this departs from (it keeps the exported name, AC4 keeps the local one) | indented lines, `from` lists |
| AC5 | `EXTENT_SRC` line numbers: `a` 6 to 11, `b` 13 to 14 (line 15 starts with `<`), `c` 19 to 21; block of `a` lines 3 to 5 | lines 15 to 17 belong to no declaration |
| AC6 | the one-line rule on function rows only, the same-name grouping on `OVERLOAD_TS`, the class extent of `CLASS_SRC` lines 5 to 11 | methods and accessors |
| AC7 | `contractFindings` in `factory/lib/core/contracts.mjs`: the walk up over blank, decorator and column-0 `//` lines from the declaration, the closing test, the opening line found by its leading text (a glob line in the doc text is not an opening), then the label rule of AC8 on each block line | the walk skips blank, decorator and column-0 `//` lines, so a `// Requires:` line alone above the export never completes a block; `Throws` label lines never complete a block |
| AC8 | `specCriteria` upper-cases ids (`CRITERION_ITEM`, `m[1].toUpperCase()`); the prose extensions of `PROSE_PATH` in `gate.mjs` | test, generated, ignored and quoted paths; groups with a non-id piece |
| AC9 | `contractsMode` first, then `contractSourcePaths` for the presence files and `Object.hasOwn` for each source | the off mode reads nothing |
| AC10 | each function reads a field only after the plain-object test; `contractsMode(null)` is `'public'`, so `contractFindings(null)` runs with the public mode on an empty diff | none |
| AC11 | `renderFindings` row format (`- BLOCKING \`rule\` in file:line: detail`, `LINE_BREAKERS` to a space) | non-object findings and non-string skipped entries |
| AC12 | `assertLinear` and the regex-literal lint `regexLintProblems` in `test/core.test.mjs`, which read every `factory/lib/core/*.mjs` (`CORE_FILES`) | none |
| AC13 | `runGate` order in `job.mjs`: `noteEvidence` gives `specProblem`, then the contract check, then `ranChecks = !problems.length`; `toBuild` writes a spec whose one criterion is `AC1`, `r.commit` then `gate` | the checks do not run in a round with a contract finding |
| AC14 | `cfg` in `job.mjs` is main's config (`loadConfig`); `jobRules` reads only `checks` and `slop` from the branch config; `writeBrief` renders from `cfg` | the branch config also trips the build note's anchor rule, which the test does not assert on |
| AC15 | `failureSignature` pushes `scan ${set} ${rule} ${file}` for each blocking finding; `decideGateFailure` stalls on a repeated signature; `renderStall` lists the parts | flags never count; here every contract finding blocks |
| AC16 | `renderBrief` order: approach, skills, `charterLines`, new section, `ATLAS_POINTER`, `NOTES_POINTER`, `recurrenceLines`, lessons; the atlas and notes tests splice before `## Lessons`, after the new section | `bareJob` has no plan, so the atlas test's bare-brief assertion holds |
| AC17 | `.claude/skills/function-contracts/SKILL.md`, read by the AC17 test for its front matter, heading order and strings | none |
| AC18 | `install.mjs` `copy` runs before the `--no-skills` branch; the new config is this repository's config with keys deleted, and it has no `contracts` key | none |
| AC19 | `skillsNamedIn` in `test/core.test.mjs` reads backticked lower-case names of each `## Skills` section; `BUILDER_CONTRACTS` writes all without backticks | names in other sections |
| AC20 | `DEFAULT_CONFIG.probes.anchors` ends with `'autoPick'` today; `LATER` deepEquals the tail | none |
| AC21 | the search command in `## Docs that change` over `docs/configuration.md`, `docs/how-it-works.md`, `factory/DESIGN.md`, `docs/copilot.md`, `CLAUDE.md`, `AGENTS.md` and `README.md` line 21 | the search reads only the files it names; `README.md:46` and `factory/REVIEW_CONTRACT.md` keep their text |
| AC22 | `missingKnownGaps` with `probes.knownGaps` `factory/DESIGN.md` | none |
| AC23 | `evaluate` in `bench/adapter.mjs`; `citation`, `unprobed-rule` and `unrecorded-gap` cases carry `blobs`: `src/export.js` is one line (exempt), the other two have no blob for their changed `src/` file (skipped) | `.jsx` and `.tsx` paths, which would route the UI reviewers |
| AC24 | `validatePrDescription` headings; `bench/scorecard.json` on the base and the branch | none |

## Decision tables

| Table | Throws | Overlap |
|---|---|---|
| AC3, the file classes of `contractSourcePaths` | does not apply: it tests path strings already in memory and calls nothing that can fail | AC3: a `.d.ts` file under `test/` matches two exclusions and is left out once; every row only excludes, so no order is needed |
| AC4, the declaration shapes | AC9: a changed file git cannot show, or over the size cap, has no text, so it is listed as not read and gives no finding | AC4: a local function named both in an `export { }` list and in `export default` is one declaration |
| AC7, missing, incomplete or complete | does not apply: it reads lines already in memory | AC7: a block with an empty `Requires:` and a `Throws:` line is incomplete, never missing |
| AC8, label lines and tags | does not apply: string tests on lines already in memory | AC8: a group holding an id and a word (`AC9, see below`) is not a tag, so `AC9` in it gives no finding |
| AC2, the values of `contractsConfigProblems` and `contractsMode` | does not apply: it reads one value of a parsed config | AC1: a value outside the three is a problem for `contractsConfigProblems` and reads as `public` in `contractsMode` |

## Boundary probes

The rule under probe is the gate's pass condition on one exported function: `contractFindings(input)` passes it when the function's block is complete and its tags name criteria. Each row builds `ADD_SRC` as new file `src/add.mjs` with the change it names, and asserts `contractFindings({ diff, sources: { 'src/add.mjs': text }, criteria: new Set(['AC1', 'AC3']), cfg: DEFAULT_CONFIG }).findings.map((f) => f.rule)`: `pass` is `[]`, `hold` is the list in brackets. Every row is red before the fix (Plan step 1).

- S1: `Requires: <req>`
- S2: `Ensures (<id>): <ens>`

| Probe | Input | Expected |
|---|---|---|
| S1 missing | LINE is ` * Ensures (AC3): returns a + b.` | pass |
| S2 missing | LINE is ` * Requires: a and b are finite numbers.` | pass |
| S1 missing, S2 missing | LINE is ` * Throws: nothing.` | hold (`contract-incomplete`) |
| S1 missing, S2 missing | lines 1 to 4 (the whole comment) removed | hold (`contract-missing`) |
| S1 twice | LINE is two lines, ` * Requires: a is finite.` and ` * Requires: b is finite.` | pass |
| S2 twice | LINE is two lines, ` * Ensures (AC1): returns a number.` and ` * Ensures (AC3): returns a + b.` | pass |
| S1 stray | LINE is ` * Sums.` and the body gains `  // Requires: a is finite.` before the return | hold (`contract-incomplete`) |
| S2 stray | LINE is ` * Requires: a is finite.` and the body gains `  // Ensures (AC9): returns a + b.` before the return | hold (`contract-unknown-criterion`) |
| req any | LINE is ` * Requires: any text at all.` | pass |
| req empty | LINE is ` * Requires:` followed by two spaces | hold (`contract-incomplete`) |
| req tab | LINE is ` * Requires`, a tab, then `: a is finite.` | pass |
| req cr | LINE is ` * Requires: a is`, a lone carriage return (lone CR), then `finite.` on the same line | pass |
| req nbsp | LINE is ` * Requires`, a no-break space, then `: a is finite.` | hold (`contract-incomplete`: a no-break space between two words is neither a space nor a tab, so the line is no label line) |
| id alias | LINE is ` * Ensures (AC-3): returns a + b.` | pass |
| id lower | LINE is ` * Ensures (ac3): returns a + b.` | pass |
| id unknown | LINE is ` * Ensures (AC7): returns a + b.` | hold (`contract-unknown-criterion`) |
| id list | LINE is ` * Ensures (AC1, AC9): returns a + b.` | hold (`contract-unknown-criterion`, once) |
| id unpaired | LINE is ` * Ensures (AC3: returns a + b.` | hold (`contract-incomplete`: the unpaired parenthesis makes it no label line) |
| id prose | LINE is ` * Ensures (AC9, see below): returns a + b.` | pass (a group with a piece that is not an id is no tag; the line still completes the block) |
| ens any | LINE is ` * Ensures (AC1): any text.` | pass |
| ens nbsp | LINE is ` * Ensures (AC1):` followed by a no-break space only | hold (`contract-incomplete`) |
| req glob | LINE is two lines, ` * Requires: a is finite.` and ` * Reads src/**/*.js.` | pass (AC7: a glob in the doc text opens no block) |
| req slash | LINE is two lines, ` * Requires: a is finite.` and ` * Skips src/*.js.` | pass (AC7) |
| req directive | LINE is ` * Requires: a is finite.` and `// eslint-disable-next-line complexity` is inserted at column 0 after line 4, between the block and the declaration | pass (AC7: the walk skips a column-0 line comment) |

## I/O trace

The gate's `runGate` in `factory/bin/job.mjs`, as it runs today, with the step this job adds. `runGate` itself never changes `stage`, `waitingFor` or `prevStage`: every step leaves the job in stage `gate` as the gate command found it, and only the gate command moves it after `runGate` returns. A step that throws is not caught inside `runGate`: the gate command stops with an error and the job stays in `gate`.

1. Reads `git status --porcelain` in the worktree (throws on a git error); a dirty tree adds a problem. Runs before any fetch.
2. Counts the commits past the base ref with `git rev-list --count` (a failure reads as 0, never throws); none adds a problem.
3. When the checkout has an origin, fetches the base branch (a failure is ignored), then resolves the base sha with `git rev-parse --verify` unless a base check passed it in (throws on a git error). This is the only fetch in `runGate`; nothing is pushed and nothing is cleaned up.
4. Asks `git merge-tree --write-tree` whether the branch conflicts with the base (exit 1 adds a problem, never throws), then reads the gated commit with `git rev-parse HEAD` (throws on a git error).
5. Reads the branch view: the diff against the base ref's merge base, the name-status list and the tracked files (`branchView`; the file listing throws on a git error). Reads each changed manifest's text at HEAD (never throws), runs the slop and secrets scan (pure; a blocking finding adds a problem), reads the branch's own config, runs the branch's own scan, and pushes the scan sections.
6. Reads `pr.md` from the job folder and checks it (pure); a missing or malformed file adds a problem and a section.
7. Reads `spec.md` and the build note through `noteEvidence` (a missing file reads as null, never throws), pushes the "Acceptance criteria evidence" section, and adds the spec problem or the evidence problem.
8. NEW (this job, AC13): the contract check. It asks core for the paths to read (`contractSourcePaths(diff, cfg)`, pure, main's config), reads their text at the gated commit with `citedBlobs` (`git cat-file`, never throws: a path git cannot show, or over the size cap, is left out), reads `spec.md` from the job folder and, when step 7 found no spec problem, takes its criterion ids from `specCriteria`; then calls `contractFindings(input)` (pure). It pushes the section `renderContracts(result)` gives when it is not empty, and adds the problem AC13 pins when a finding blocks. It writes nothing, fetches nothing and pushes nothing, and runs after step 3's fetch and before the checks; it leaves `stage`, `waitingFor` and `prevStage` as they were.
9. Runs the checks only when no problem was added so far, so a round with a contract finding skips them, as a round with a blocking scan finding does; then the regression check for a bug job. Check logs are written to the job folder (a write failure throws).
10. Combines main's and the branch's rule sets; a failing branch set adds a problem.
11. Reads the job's commits for their trailers (throws when git cannot list them), pushes the "Commit attribution" section, and adds a problem for an offending commit.
12. Writes the gate file in the job folder (a write failure throws): the head line, `## Must fix` with every problem in the order added, then the sections in the order pushed, so `## Function contracts` comes directly after the evidence section.
13. Builds the gate record, the run claims and the contradicted citations (the last two only when step 9 ran the checks; blob reads never throw) and the failure facts for the stall brake. CHANGED (AC15): the failure facts' findings also carry each contract finding with `set: 'main'`. It returns; the gate command then records `lastGate` and moves the job on a pass to review (or back to design), and on a fail back to build, or to a human when the failure signature repeats or the failure cap is passed.

## Assumptions

- This repository keeps the default `public` and writes no `contracts` key, so new installs, which copy this config, get the default too; here `slop.ignorePaths` exempts `factory/lib/core/**` and `bench/**` from the check (AC22).
- An invalid `contracts` value stops every `job.mjs` command, as an invalid `records` block already does. no gap: the message names the key and the three allowed values, so the fix is one edit, and a typo can never turn the check off.
- The code reviewer gets one sentence on contracts (design open question 3, adopted), and the doubt reviewer keeps the blocker wording; the doubt reviewer still runs only on high-risk jobs (AC22).
- A one-line exported function is exempt (design open question 4, the parser's reading of "one-line helpers"), and classes are not (AC22).
- Contract findings block whatever `slop.mode` says. no gap: the configuration row states it (AC21), and `contracts: "off"` is the one documented switch for a project that wants no contract gate.
- The design's `skipped` entries carried a reason (`no-text` or `too-large`); this spec lists bare paths, because `citedBlobs` already leaves out both kinds alike. no gap: the gate file's line names every unread path, which is what the reader acts on.
- The bench passes criteria as a `criteria` array on the fixture instead of a spec text. no gap: a spec on a fixture also runs the build note and spec checks, whose signals would mix with the contract rule's (lesson L94), and the job test proves the real spec path (AC13).
- The gate's diff is read through a call that trims its output. no gap: trimming drops only white space after the last line, so no added line's new-file number changes.
- The brief section is added only for a job with a plan. no gap: a job reaches the spec, build and review stages only after intake or a ticket planned it, so every reader that acts on the section gets it.
- Contracts are CommonJS-blind and read no default-exported arrow (AC22).
- The spec check's round 1 answers are adopted as written: the opening-line rule and its two probes (AC7), string-only slop entries (AC3, AC10), the right-hand-side start and the new-file line numbers (AC4, AC6), the two extra hostile lines (AC12), the unbackticked word in the builder text (AC19) and the `README.md` line (AC21). no gap: each answer only makes a criterion exact and accepts no new limit.
- The spec check's round 2 answers are adopted as written (feedback 1): the walk up of AC7 skips column-0 `//` lines, with the directive case in AC7 and the Boundary probes row req directive, and the old Assumption accepting a directive as a limit is dropped; the step 6 sentence of `docs/how-it-works.md` (AC21). no gap: each answer removes a limit or adds a documentation line and accepts no new limit.
