## Summary

### What
Projects that keep their code on GitLab now learn from what reviewers write on the factory's merge requests, as GitHub projects already do. After a job is merged or rejected, the factory reads the merge request's comments and line comments, keeps what people wrote, and hands it to the retrospective so the factory can avoid the same mistake next time.

### Why
The learning step added in #502 read pull request comments only on GitHub. On GitLab it read nothing, so a GitLab team's review comments never reached the factory's memory.

### How
- The GitLab connection fetches every note on the merge request, oldest first, across all pages, in one request.
- A small new rule turns GitLab's notes into the same shape GitHub gives: general notes become comments, notes on a line of the diff become line comments, and GitLab's own system notes (such as "added 1 commit") are left out.
- The existing filter that keeps only people's words is unchanged and now runs on GitLab notes too.
- GitLab does not mark a note's author as a bot. The only bots it can recognise by name are the users GitLab creates for project and group access tokens. Other automation, such as GitLab Duo's reviewer, counts as a person until the project lists it in its ignored authors setting. The docs say this, and the design records it as a known gap.
- A file name GitLab sends with a line comment is kept only if it is short and cannot break the page it is shown on (no line breaks, control characters or backticks); otherwise it is left out.
- If GitLab cannot be read, the job is skipped and tried again on the next scan, as on GitHub.

## Component diagram

```mermaid
flowchart LR
  scan[Learning scan]:::unchanged --> host[GitLab connection]:::changed
  host --> glab[glab and GitLab API]:::unchanged
  host --> shape[Note shaping rule]:::added
  shape --> filter[People's words filter]:::unchanged
  filter --> memory[(Job folder and lessons)]:::unchanged
```

## Sequence diagram

```mermaid
sequenceDiagram
  participant Scan as Learning scan
  participant Host as GitLab connection
  participant GitLab
  participant Shape as Note shaping rule
  participant Filter as People's words filter
  Scan->>Host: what did people say on merge request 12?
  Host->>GitLab: every note, oldest first, all pages
  GitLab-->>Host: notes
  Host->>Shape: notes
  Shape-->>Host: comments and line comments, system notes left out
  Host-->>Scan: feedback
  Scan->>Filter: keep only people's words
  Filter-->>Scan: kept feedback, recorded for the retrospective
```

## Tests
- Automated: a sample merge request with a system note, two general notes, line notes on an added and a removed line, and an image note by a token bot is shaped exactly as expected.
- Automated: token bot names are recognised as bots, ordinary and look-alike names are not, and an author with no name is dropped.
- Automated: odd or broken input (not a list, junk entries, bad positions, 1000 random notes) never causes an error.
- Automated: a file name from GitLab that is too long or holds a line break, a control character or a backtick is not shown; the note's other file name, or none, is used instead.
- Automated: the sample passes through the unchanged filter, keeping the four people's notes and dropping the bot and system notes.
- Automated, with a stand-in for glab: the exact GitLab request is made once; a GitLab error or a disabled GitLab is reported as a host error.
- Not tested: a live GitLab server (none was reachable without a token); the field names come from GitLab's own source code.
