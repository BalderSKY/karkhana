# Function contracts: builder writes Requires/Ensures on functions that matter, and the factory checks them

https://github.com/cbeeswax/karkhana/issues/446

## Why

The builder writes code whose promises live only in the spec. Once the code is merged, nothing next to a function says what it needs from its caller or what it guarantees, and nothing checks that the code still keeps the spec's rules.

The idea comes from [Rattle](https://github.com/anthropics/rattle), where every function carries `requires` and `ensures` clauses and the compiler proves them. We can't prove contracts in C#, TypeScript or Python, but we can make the builder write them and make the factory check them. A contract that nothing checks is just a comment that goes stale, so the checking is the point.

## What to build

### 1. Contract blocks on functions that matter

The builder writes a contract block in the language's own doc format (XML doc comments in C#, JSDoc in JS/TS, docstrings in Python) on:

- every public or exported function, method and class it adds or changes;
- any other function with real logic: money, dates, limits, state changes, parsing.

Getters, one-line helpers and private glue code are exempt.

Each block has labeled lines:

- `Requires:` what the caller must guarantee (nulls, ranges, units, state).
- `Ensures:` what the function guarantees when it returns.
- `Throws:` the exceptions it raises, and when.
- A business line is tagged with the spec's acceptance criterion it enforces, such as `Ensures (AC-3): total refunded never exceeds the original charge.` Only add one when this function itself enforces that rule.

Example:

```csharp
/// <summary>Issues a refund against a paid order.</summary>
/// <remarks>
/// Requires: amount > 0; order is not null and order.Status == Paid.
/// Requires (AC-2): amount <= order.Total - order.RefundedSoFar.
/// Ensures (AC-3): total refunded never exceeds the original charge.
/// Throws: InvalidOperationException when the order isn't paid.
/// </remarks>
public Refund IssueRefund(Order order, decimal amount)
```

### 2. One skill holds the rules, and nothing depends on it being installed

Add a factory-owned skill, `.claude/skills/function-contracts/SKILL.md`, in the Agent Skills format. It is the single place that defines what a good contract is: the scope rules above, the per-language formats, good and bad examples (`Ensures: returns the result` is bad), and how each `Requires` becomes a guard clause or assert. `install.mjs` copies it into target projects.

The builder, spec writer, QA reviewer and doubt reviewer list the skill, the same way they list the skills they use today. Every runtime still gets the same rules even when its harness cannot load skills:

- The builder's agent file (and its generated `.github/agents` copy) carries a short must-follow summary of the rule: where a contract is required, its labeled lines and the AC tag.
- Enforcement is in code (step 3), so it does not depend on which CLI ran the job.

### 3. The factory checks the contracts

- **Gate (deterministic):** fail when a public or exported function added or changed in the diff has no contract block, or has a block with no `Requires:` or `Ensures:` line. Start with the languages the factory already gates (JS/TS first); others warn until they have a parser.
- **Code:** each `Requires` that is cheap to check becomes a guard clause or assert.
- **QA reviewer:** each `Ensures` needs a test that exercises it. A contract line with no test is a finding.
- **Doubt reviewer:** checks that each contract matches what the code does. A contract the code does not keep is a blocker.
- **Spec:** acceptance criteria keep their numbers, so `AC-n` tags resolve. The gate checks that every `AC-n` tag names a real criterion of the job's spec.

### 4. Configurable per project

`factory.config.json` gets `contracts: "off" | "public" | "all"`, defaulting to `"public"`. Document it in `docs/configuration.md`.

## Proving it

- Run the seeded-defect benchmark (#23) before and after, and report the catch rate.
- Report the change in tokens per job against the E8 budgets.
- If the catch rate doesn't improve enough to pay for the cost, revert the default to `"off"` and say so in the PR.

## Acceptance criteria

1. `.claude/skills/function-contracts/SKILL.md` exists, holds the scope rules, the labeled lines, formats for C#, JS/TS and Python, and good and bad examples, and `install.mjs` copies it.
2. The builder's agent file requires contract blocks as described and lists the skill. Its `.github/agents` copy is regenerated.
3. The gate fails a JS/TS diff that adds an exported function without a contract block, and passes one with a valid block. Tests cover both cases, plus an exempt getter and an `AC-n` tag that names no criterion.
4. The QA and doubt reviewer agent files carry the checks in step 3.
5. `contracts: "off"` turns every check off. The default is `"public"`.
6. The PR reports the benchmark catch rate and the tokens per job, before and after.

## Out of scope

- Proving contracts formally. This only checks that they are present, tested and consistent with the code.
- Rewriting existing code that has no contracts. Only functions added or changed in the job's diff are checked.
