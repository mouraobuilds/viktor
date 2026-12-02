---
name: commits-workflow
description: Plans and executes small, cohesive commits incrementally, pushing each immediately after it is created. Use together with git-workflow-and-versioning whenever implementing changes that should be committed, or when asked to plan, make, or push commits.
---

# Commits Workflow

Always use this skill together with `git-workflow-and-versioning`. That skill defines the broader Git conventions; this skill makes commit planning and immediate publishing part of the implementation loop.

## Before implementation

1. Inspect the working tree, current branch, upstream, recent history, and available tests.
2. Identify and preserve pre-existing modifications and untracked files. Never include unrelated user work in a commit.
3. Divide the requested work into the smallest meaningful, independently verifiable slices. Prefer concise commits that each express one coherent intent; avoid arbitrary fragmentation that leaves broken intermediate states.
4. Present the ordered commit plan before changing files. Include intended paths, purpose, validation, and proposed concise commit message for each slice.
5. Confirm the current branch tracks the intended remote branch and check whether it is safe to push. Do not force-push. If upstream is absent, ambiguous, or unexpectedly diverged, stop and report rather than guessing.

## Incremental implementation and publishing

For each planned slice, in order:

1. Implement only that slice.
2. Run the narrowest relevant tests and any required broader checks.
3. Stage explicit paths only; inspect the staged diff and verify it contains only this slice, no secrets, generated artifacts, or unrelated work.
4. Create a concise, descriptive commit following the repository's conventions and the `git-workflow-and-versioning` skill.
5. Immediately push that commit to its verified upstream before beginning the next slice. Never accumulate several commits to push later.
6. Verify the push succeeded and the local branch is synchronized before continuing.

If validation fails, do not commit the failing slice; investigate and report. If a push is rejected, do not force-push or rewrite shared history. Inspect the cause, preserve all work, and stop for safe resolution. If the remote is unavailable, clearly report that the commit exists locally but was not pushed; do not claim completion.

## Safety and scope

- Never use broad staging (`git add .` or `git add -A`) in a non-clean worktree. Stage only reviewed paths.
- Do not commit pre-existing changes unless they are explicitly in scope and their ownership is clear.
- Re-check branch/upstream and staged contents before every commit/push pair.
- A request to push authorizes pushing only the task's commits to the already-configured, verified upstream; it does not authorize force pushes, unrelated changes, or publishing secrets.
- If there is no configured upstream, ask for the intended destination instead of inventing one.

## Completion report

Summarize the slices, commit IDs/messages, push results, tests, and any intentionally untouched changes or blockers. Distinguish clearly between committed locally and successfully pushed.