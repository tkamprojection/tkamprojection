# Project collaboration preferences

## GitHub changes and verification

The user has authorized Codex to commit and push routine project changes directly to GitHub without requesting per-change confirmation. After implementing a change:

1. Review the changed files and run relevant local validation.
2. Commit and push the change to the repository's `master` branch using the connected GitHub integration when the local Git metadata is unavailable or read-only.
3. Check the GitHub Actions run triggered by the push and follow it until it completes.
4. If Actions fails, inspect the job logs, fix the cause, push the correction, and verify the resulting run.

Do not leave implementation changes local-only when the user's goal depends on GitHub Actions or the deployed Pages site. This authorization covers ordinary changes in this repository; ask before unrelated or destructive GitHub operations.
