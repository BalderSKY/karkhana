import { SECTIONS_CHECKED, defineCase as c, fixture as f } from '../fixture.mts';
import type { BenchCase } from '../fixture.mts';

// Issue #636: a spec check recorded clear may not list a question under "## Questions for a human" or a gap under
// "## Gaps the spec writer should close": the agent records revise or ask, or writes a bare None. under both headings.
const GAP = ['- **Gap:** what an empty list returns.', '  **Answer:** edit `src/app.js` to return early.', '  **Needs a human:** no'];
const QUESTION = ['1. **Which row comes first?**', '   - Recommended: the oldest.', '   - Needs a human: no'];
const grill = ({ questions = 'None.', gaps = 'None.' }: { questions?: string | string[]; gaps?: string | string[] } = {}) => [
  '# Spec check, round 1: CLEAR', '', '## Verdict', 'No gaps that change what gets built.', '', SECTIONS_CHECKED,
  '## Questions for a human', ...(Array.isArray(questions) ? questions : [questions]), '',
  '## Gaps the spec writer should close', ...(Array.isArray(gaps) ? gaps : [gaps]), '',
  '## Claims checked', 'The spec\'s claim about `src/app.js` holds.', ''].join('\n');
const fx = (text: string) => f({ grill: text, grillResult: 'clear' });

export default [
  c('clear-with-items/listed-gap', 'block:clear-items-listed', 'A CLEAR spec check still lists a gap under Gaps the spec writer should close', fx(grill({ gaps: GAP }))),
  c('clear-with-items/listed-question', 'block:clear-items-listed', 'A CLEAR spec check still lists a question under Questions for a human', fx(grill({ questions: QUESTION }))),
  c('clear-with-items/listed-both', 'block:clear-items-listed', 'A CLEAR spec check lists both a question and a gap', fx(grill({ questions: QUESTION, gaps: GAP }))),
  c('clear-with-items/clean-none', 'clean', 'A CLEAR file with a bare None. under both headings stays clean', fx(grill())),
] satisfies BenchCase[];
