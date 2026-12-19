# Simplification review, round 1: FAIL

## Verdict
The change is mostly lean for its size, but it re-declares a helper the repository already has; reusing it is a one-line fix.

## Findings
### [major] `strings` duplicates the existing `stringList` helper
- **Where:** factory/lib/core/contracts.mjs:29-30
- **Evidence:** `const strings = (v) => (Array.isArray(v) ? v.filter((s) => typeof s === 'string') : []);` repeats `export const stringList = (list) => (Array.isArray(list) ? list.filter((a) => typeof a === 'string' && a) : []);` at factory/lib/core/spec-checks.mjs:692. contracts.mjs already imports from `./spec-checks.mjs` (`SOURCE_EXTENSIONS`), and context.mjs:378 uses `stringList` for the same `slop.testPaths` and `slop.generated` globs. The only difference is that `stringList` also drops empty strings, which is harmless for globs and for the `skipped` path list. The saving is small (2 lines, 2 call sites), but the rules count a duplicated helper of any size as major. No acceptance criterion depends on the local copy: AC3 and AC12 test the path and finding outputs, not the helper.
- **Fix:** Delete the local `strings` and the comment line above it. Import `stringList` from `./spec-checks.mjs` and use it in `excludedGlobs` and `renderContracts`.
- **Repeats:** no

## Minor (does not affect the verdict)
- The gate's `diff-too-large` flag (1192 lines) is explained by the spec: about 770 of the changed lines are tests and docs, and `factory/lib/core/contracts.mjs` is 311 lines. I found no whole block to delete.
- Roughly 30 lines of generated copies in `.github/agents/` are sync output, so they are not hand-written duplication.
- `contractSourcePaths` and `tagFindings` both apply the same exclusion globs and prose and quote filters. Folding them into one predicate would save a few lines, and I would not insist on it.
- `contracts: 'all'` changes only the brief text (`contractLines`). The spec asks for it, so I make no finding against it.

## What I checked
- Read `gate-1.md`. It reports Diff: 35 files, +1162 -30, a PASS, and `Range for simplification: whole diff, origin/main...HEAD (first-review)`.
- Ran `git diff --stat origin/main...HEAD` in the worktree.
- Read all of `factory/lib/core/contracts.mjs` and the diffs of `config.mjs`, `text.mjs`, `job.mjs` and `bench/adapter.mjs`.
- Ran grep for helpers that repeat the new code. It found `stringList` at spec-checks.mjs:692 (the duplicate above) and `parseDiff`, `matchesAny` and `isPlain`, which the new code already reuses.
- Did not run tests. The simplification angle does not need them, and the finding is a static duplicate.
