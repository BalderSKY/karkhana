# Code review, round 1: PASS

## Verdict
The contract check is a pure module that follows the repo's core.mjs pattern, and it behaves as the spec and pr.md describe. Its rules skip a shape they do not know instead of failing it. I found no blocker or major issue.

## Findings
None.

## Minor (does not affect the verdict)
- The gate flag `diff-too-large` (1192 lines, target 800) is harmless. About 460 lines are `test/contracts.test.mjs`, and the rest is bench output, the regenerated Copilot agent copies, docs and the skill. The code itself is `factory/lib/core/contracts.mjs` (311 lines) plus small edits to config, text, job and install.
- This repo keeps `contracts: public`. Later jobs that edit exported JS functions outside `slop.ignorePaths` (for example in `factory/bin/` and `factory/lib/*.mjs`) will have to add contract blocks. The build note says so, and it is a deliberate decision left to the human reviewer.
- `tagFindings` reads label lines in any non-prose, non-excluded file, such as `.yml` or `.txt`. A line like `Requires (AC9): ...` there would be judged as a tag. This is unlikely in practice.
- Under `all`, the gate checks exactly what it checks under `public`. The spec records this in its Known gaps, and the DESIGN and docs say so.

## What I checked
- Gate record: `gate-1.md` starts `# Gate, round 1: PASS`. It has one `Gated commit:` line, 244023b026a1ff5a74bc41c16a95a5e6c144e098, which equals `git rev-parse HEAD`, and `git status --porcelain --untracked-files=no` printed nothing. Its `## Checks` section is one PASS line with "Tests: 1866 run, 1864 passed, 0 failed, 2 skipped." So the record holds and I did not re-run the suite.
- Ran `node --test test/contracts.test.mjs`: 19 tests passed, 0 failed.
- Ran `node factory/bin/sync-agents.mjs`: exit code 0, printed "Wrote 20 Copilot agents to .github/agents."; `git status --porcelain --untracked-files=no` afterwards printed nothing, so the Copilot copies are in step.
- Ran nine probes of `contractFindings` through `core.mjs` (node exit code 0, nine result lines printed). All gave the expected result:
  - A bare exported function gives contract-missing.
  - A function with a `Requires:` block gives no finding.
  - `export default async function` and an exported async arrow both give contract-missing.
  - A multi-line arrow and an exported class both give contract-missing.
  - `Ensures (AC9)` against a spec with only AC1 gives contract-unknown-criterion.
  - Two overloads give one finding.
  - A `//` directive line between the doc block and the declaration is skipped, and gives no finding.
- Read the whole of `factory/lib/core/contracts.mjs` and the diffs of `job.mjs`, `config.mjs`, `install.mjs`, the code-reviewer agent and `factory/DESIGN.md`:
  - The check is wired in after the build note check and runs under main's `cfg`, so a branch cannot turn it off.
  - Findings carry `set: 'main'` into the stall brake, and `citedBlobs` supplies the text at the gated commit.
  - Every function is pure and tolerates bad input (`isPlain`, `Object.hasOwn`, string filters).
  - The `contracts` config problem stops every command at start-up.
  - There is no new dependency. The module reuses `parseDiff`, `matchesAny`, `isPlain`, `SOURCE_EXTENSIONS` and `LINE_BREAKERS`.
- Charter and description: `pr.md`'s summary and both diagrams match the code (gate check, brief writer, installer, stall brake). The DESIGN and CLAUDE.md edits are the ones the spec asked for. The duplication and deletable-code angle goes to the simplification reviewer, which is on the panel.
