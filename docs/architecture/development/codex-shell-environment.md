# Codex Shell and VSCodium Environment

## Purpose

This note records environment behavior relevant to work on the web app. It separates observations from explanations that remain unverified.

## Observed behavior

- The Codex shell and the VSCodium environment were reported to have the same `HOME` and `XDG_CONFIG_HOME` values.
- The Codex shell was reported unable to write to VSCodium's state directory.
- In the inspected shell, the process runs as `bertdev` (UID/GID 1000), with `HOME=/home/bertdev` and `XDG_CONFIG_HOME=/home/bertdev/.config`.
- `/home/bertdev/.config/VSCodium` is owned by `bertdev` and has mode `0700`. Its `User/globalStorage` directory is owned by `bertdev` and has mode `0775`.
- The shell advertises `CODEX_PERMISSION_PROFILE=:workspace`. The task's writable roots are the project, a task visualization directory, and `/tmp`; the VSCodium state directory is outside those roots.

## Interpretation and limits

The matching home and XDG variables do not establish that both processes use the same VSCodium profile, user-data directory, or extension storage. The observed filesystem ownership and mode also do not grant the restricted Codex shell access beyond its sandbox allow-list. A sandbox write restriction is therefore consistent with the reported failure, even though ordinary Unix directory permissions appear to allow the `bertdev` account to write there.

The exact profile difference remains unresolved. No profile identity, VSCodium command-line arguments, active user-data path, or extension storage mapping has been verified. The reported write failure has not been independently reproduced in this task.

## Working with the existing GitHub integration

When work requires the GitHub integration already configured in VSCodium, open VSCodium from the desktop launcher so that its existing desktop session and integration are used. Do not infer that a shell-launched editor has the same signed-in state or profile.

## Follow-up evidence needed

To resolve the profile question, compare the running VSCodium process's user-data and extensions directories with the profile selected in the desktop app, and test state-directory access from each environment. Record the paths and results without treating matching `HOME` or `XDG_CONFIG_HOME` values as proof of profile identity.
