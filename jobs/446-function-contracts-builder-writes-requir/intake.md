# Intake: Function contracts: builder writes Requires/Ensures on functions that matter, and the factory checks them

**Decision:** accept
**Type:** feature
**Risk:** medium
**Pain:** high
**Surfaces:** logic, docs

## Summary
The builder will write a `Requires:` / `Ensures:` / `Throws:` contract block in the language's doc format on the exported functions it adds or changes, a factory-owned skill will define what a good contract is, and the gate will fail a JS/TS diff whose added or changed exported function has no valid block or carries a criterion tag that names no criterion of the job's spec. The QA and doubt reviewers get the matching checks, and `contracts: "off" | "public" | "all"` (default `"public"`) switches it per project. It is worth building because today a function's promises live only in the spec and nothing checks them after the merge.

Nothing of this exists yet: a search of the worktree finds no `function-contracts` skill, no `contracts` config key and no `Requires:` line anywhere.

## Scope
- In:
  - `.claude/skills/function-contracts/SKILL.md`: scope rules, the labeled lines, formats for C#, JS/TS and Python, good and bad examples, how a `Requires` becomes a guard clause. `install.mjs` copies it.
  - Builder agent file: a short must-follow summary of the rule, and the skill in its Skills list. Spec writer, QA reviewer and doubt reviewer list the skill; QA and doubt carry their checks (a test per `Ensures`; a contract the code does not keep is a blocker). `.github/agents` copies regenerated with `node factory/bin/sync-agents.mjs`.
  - A pure gate check in `factory/lib/core/` for JS/TS: an exported function added or changed in the diff needs a JSDoc block with at least one `Requires:` or `Ensures:` line; an exempt getter passes; a criterion tag that names no criterion of the job's spec fails. Tests for all four cases of acceptance criterion 3.
  - `contracts` in the config (default `"public"`, `"off"` turns every check off), validated, documented in `docs/configuration.md`; `factory/DESIGN.md` and the factory skill kept true.
  - At least one case in `bench/cases/`, the scorecard regenerated, and the before and after numbers in the pull request description.
- Out (cut to keep the job near the 800-line target; my estimate for the list above is 900 to 1,000 changed lines, tests and the generated Copilot copies included, since `.github/agents/**` is not in `slop.generated`):
  - Gate handling for C# and Python, including the "others warn" behaviour. The gate reads JS/TS only and stays silent for other languages; the skill and the agents still cover all three. One follow-up: parsers for C# and Python.
  - Any deterministic meaning for `"all"` beyond `"public"`. "Functions with real logic" cannot be decided by a parser, so in the gate `"all"` checks the same exported functions; the difference lives in what the builder and reviewers are told. The spec should say this in plain words.
  - A measured before and after of real tokens per job. One job cannot run the factory twice on comparable work; the pull request reports what `bench/costs.mjs` measures (brief and agent text sizes) and says that it is a proxy. The "revert the default to off if it does not pay" decision stays with the human reading those numbers.
  - Rewriting existing code that has no contracts (the issue already excludes it).

## Where it lands
- `.claude/skills/function-contracts/SKILL.md` (new).
- `install.mjs` line 31 copies only `.claude/skills/factory` today; it gains the second skill. `.claude-plugin/plugin.json` lists only the factory skill and `test/plugin.test.mjs` pins that, so the plugin manifest should stay as it is and the skill reach projects through `install.mjs`.
- `.claude/agents/factory-builder.md`, `factory-spec.md`, `factory-reviewer-qa.md`, `factory-reviewer-doubt.md`, each with a "## Skills" section already, and their `.github/agents/*.agent.md` copies.
- `factory/lib/core/gate.mjs` (or a new module under `factory/lib/core/`), re-exported from `factory/lib/core.mjs`. `exportedNames` in `factory/lib/core/spec-checks.mjs` (line 2037) already finds a module's exported names and can be reused.
- `factory/bin/job.mjs` `runGate` (line 2019): it already has the diff, the worktree and the job's spec (`noteEvidence` reads the criteria), so the check is wired there.
- `factory/lib/core/config.mjs` (`DEFAULT_CONFIG` and validation), `docs/configuration.md`, `factory/DESIGN.md`, `.claude/skills/factory/SKILL.md` where it describes the gate.
- `test/core.test.mjs`, a `test/job*.test.mjs` shard for the gate end to end, `bench/cases/`, `bench/SCORECARD.md`, `bench/scorecard.json`.

## Risks and open questions
These are for the design and spec stages and the human plan review, not blockers for intake.

- **Criterion id format.** The issue writes `AC-3`. The factory's own specs use `AC3` (`factory-spec.md` line 72: "Criterion holds the id alone (`AC3`, `AC16a`)"), and the spec checks cite criteria in that form. The tag should follow the form specs already use, or the gate should accept both; choosing `AC-3` alone would make no tag resolve.
- **The benchmark's history replay.** `bench/bench.mjs` `replayHistory` runs the gate's diff scan over every accepted commit under this repository's config, and `bench/floor.json` holds `replayFindingsMax` at 1. If the contract check runs inside `scanDiff` with the default `"public"`, nearly every past commit that touched an exported function becomes a finding and the floor breaks. The check needs to sit outside the replayed scan, or the replay needs a stated reason to leave it out.
- **This repository's own code.** `factory/lib/core/*.mjs` has several hundred exported functions with prose JSDoc and no `Requires:` lines. With the default on, every later factory job here that edits one must add a contract to it. That is what the issue asks for (changed functions only), but it adds lines to every job's diff against the 800-line target. Whether this repository runs with `"public"` or sets `"off"` in its own `factory/factory.config.json` is a decision for the maintainer.
- **What "changed" means without a parser.** The repository has no dependencies, so the check must decide from the diff and the file text which exported function a changed line belongs to. A wrong guess fails the gate on work that is fine. `export const f = () => ...`, `export default`, `export { a, b }` lists, classes with methods, overloads in TypeScript and re-exports all need a stated rule. The spec should give each of them a result.
- **Which functions are exempt.** "Getters, one-line helpers and private glue" needs a rule a parser can apply (for example: a `get` accessor, or a body of one statement). Exported constants that are not functions must not be flagged.
- **A block with only `Throws:`, or only `Requires:`.** The issue says a block fails with "no `Requires:` or `Ensures:` line"; I read that as needing at least one of the two. The spec should fix this in one sentence.
- **Default on in every installed project.** An upgrade turns the check on for projects that never asked for it, and the first job after it can fail the gate. `docs/configuration.md` and the upgrade notes should say so. It is easy to undo (`contracts: "off"`), which is why the risk is medium and not high.
- **Charter.** `CONTEXT.md` puts token cost per job and "never lowering the bar" first. The change adds agent text to four agents and a new skill to load; the pull request has to show the cost next to the catch rate, as the issue asks.
- **Human approval.** The change is under `factory/` and `.claude/`, so it goes to a human regardless. Pain is high because the contract format and the config key are what installed projects' code will be written against.
