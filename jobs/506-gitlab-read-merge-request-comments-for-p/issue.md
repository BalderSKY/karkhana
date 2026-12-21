# GitLab: read merge request comments for pull request feedback (#502 follow-up)

https://github.com/cbeeswax/karkhana/issues/506

Follow-up to #502.

## Problem
`job.mjs corrections` and `learn` read people's comments on a finished job's pull request (`pullFeedback` on the code host interface), but only GitHub implements it: the GitLab code host answers `null`, so a project on GitLab never learns from what its reviewers write on merge requests.

## Wanted
- The GitLab code host's `pullFeedback(number)` reads the merge request's notes through the API it already uses (`glab api`, `FACTORY_GLAB` in tests), and returns them in the shape core's `pullFeedback` reads: general comments as `comments`, approvals or review summaries as `reviews` if GitLab has them, and diff notes (with path and line) as `lines`.
- System notes (GitLab's automatic "added 1 commit", "changed the description") are not a person's feedback and are left out.
- A failed read is a HostError, as for GitHub; core's filter (bots, short notes, `/factory` commands, `learning.ignoreAuthors`) is unchanged.
- Docs that say GitLab is not read yet are updated.
