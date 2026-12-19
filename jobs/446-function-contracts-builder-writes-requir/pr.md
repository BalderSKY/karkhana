## Summary

### What
The factory now asks for, and checks, short contracts on the functions it writes. A contract is a few labeled lines in a function's doc comment (`Requires:`, `Ensures:`, `Throws:`) saying what the function needs and what it promises, optionally tagged with the acceptance criterion it enforces, such as `Ensures (AC3):`. The gate now fails a JavaScript or TypeScript change that adds or edits an exported function or class without such a block, or whose tag names a criterion the spec does not have. A new `contracts` setting (`public` by default, `all`, or `off`) switches it per project.

### Why
Today a function's promises live only in the spec. Once the job is merged nothing next to the code says what a function needs or guarantees, and nothing checks it. Builders, reviewers and later maintainers all lose that information.

### How
- A new skill, `function-contracts`, holds the rules for C#, JavaScript, TypeScript and Python. The installer copies it into every project next to the factory skill.
- The builder, spec writer and the QA, doubt and code reviewers carry short rules, each only while their brief has a "Function contracts" section. The factory writes that section into the spec, builder and reviewer briefs only while `contracts` is not `off`, so `off` turns the agents' side off too.
- The gate check reads column-0 export lines with no parser. A shape it does not recognise is never treated as a function, so a misread can only skip a check, never fail good work. One-line exported helpers are exempt. A class's block covers all of its methods. Files the gate cannot read are listed as not checked.
- The check runs after the build note check and outside the slop scan, so the benchmark's replay of past commits does not change. A contract finding always blocks, and counts in the stall brake like a blocking scan finding. Only the main branch's setting counts, so a job cannot switch its own check off.
- An invalid `contracts` value stops every `job.mjs` command with a message that names the three allowed values, so a typo can never quietly turn the check off.

Before and after (from `bench/scorecard.json` on the base and on this branch):

| Measure | Before | After |
|---|---|---|
| Planted problems detected | 241 of 243 | 244 of 246 |
| False positives | 0 of 192 | 0 of 196 |
| Full brief, which the approver reads (bytes, `bench/costs.mjs`) | 3522 | 3922 |
| Spec brief | 2904 | 3304 |
| Builder brief | 1628 | 2028 |
| Reviewers brief | 1404 | 1804 |
| Intake, design and spec check briefs | 1234, 1479, 2728 | unchanged |
| Five changed agent files (builder, spec, QA, doubt, code reviewer) | 81,180 bytes | 83,698 bytes |
| New `function-contracts` skill | none | 5,518 bytes |

These sizes stand in for tokens per job. One job cannot run the factory twice on comparable work, so this is the measurable cost, not a measured one. Each planned job's spec, builder and reviewer briefs grow by about 400 bytes, and an agent that loads the skill reads about 5.5 KB more. Whether the catch rate is worth that cost, and whether to make `off` the default if it is not, is for the person reviewing this pull request to decide.

## Component diagram

```mermaid
flowchart LR
  config[Project config]:::changed --> mode[Contracts setting]:::added
  mode --> check[Contract check]:::added
  mode --> brief[Brief writer]:::changed
  gate[Gate command]:::changed --> check
  check --> gatefile[(Gate file)]:::unchanged
  check --> stall[Stall brake]:::unchanged
  brief --> agents[Builder, spec writer and reviewers]:::changed
  skill[Function contracts skill]:::added --> agents
  installer[Installer]:::changed --> skill
  bench[Benchmark]:::changed --> check
```

## Sequence diagram

```mermaid
sequenceDiagram
  actor Builder
  participant Gate as Gate command
  participant Check as Contract check
  participant File as Gate file
  Builder->>Gate: commits an exported function
  Gate->>Check: changed files, their text and the spec's criteria
  Check-->>Gate: functions without a contract, and unknown tags
  Gate->>File: writes the Function contracts section
  Gate-->>Builder: sends the job back when a finding blocks
  Builder->>Gate: adds the contract block and commits again
  Gate-->>Builder: passes and moves the job to review
```

## Tests
- The check's rules: automated unit tests for every declaration shape the spec lists, the extent and "changed" rules, one-line helpers, overloads, classes, decorators, complete and incomplete blocks, label lines and criterion tags in several languages, the boundary probes, and bad inputs that must never throw.
- Speed: an automated test proves the check stays linear on five hostile lines of up to 100,000 characters.
- The gate end to end, in real throwaway repositories: an uncontracted function fails, an unknown tag fails, a correct block passes, `off` turns off the check and every brief section, a branch cannot switch it off, the same finding twice goes to a human, and an invalid setting stops every command.
- The installer copies the skill even with `--no-skills`. The agents' and documents' new lines are checked by tests.
- Benchmark: seven new cases (three planted problems, four clean ones), all as expected, and every existing case unchanged.
- Not tested: C# and Python, which the gate does not check yet, and whether contracts are true. Reviewers judge that, as the known gaps say.
