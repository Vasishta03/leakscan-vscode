# leakscan for VS Code

Highlights leaked API keys, tokens and private keys while you type, before they reach a commit.

It uses the same 208 rules as the [leakscan CLI](https://github.com/Vasishta03/leakscan), with the same rule IDs,
placeholder filtering and checksum validation. A finding in the editor means the same thing as a finding in CI.

## What you get

- Red or yellow squiggles on secrets, and an entry in the Problems panel with the rule ID and blast radius
- Click the rule ID (for example `LS-STRIPE-001`) to open its docs page
- Quick fixes:
  - **Move secret to .env file**: moves the value into `.env`, replaces it with an environment variable lookup, and adds `.env` to `.gitignore`
  - **Ignore LS-XXX-000 on this line**: adds a `leakscan:ignore` comment in the right syntax for the language
  - **How to rotate this secret**: opens the provider's key page
- **leakscan: Scan Workspace** and **leakscan: Scan Current File** commands
- Placeholders like `EXAMPLE`, `changeme` and `${VAR}` are ignored, and fake GitHub tokens (bad checksum) aren't flagged

## Suppressing a line

```python
API_KEY = "sk_live_..."   # leakscan:ignore LS-STRIPE-001
TOKEN = "ghp_..."         # leakscan:ignore
```

`# nosec` and `# gitleaks:allow` also work.

## Settings

| Setting | Default | |
|---|---|---|
| `leakscan.enabled` | `true` | Turn the extension on or off |
| `leakscan.scanOnSave` | `true` | Scan when a file is saved |
| `leakscan.scanOnType` | `true` | Scan as you type (500 ms debounce) |
| `leakscan.severityThreshold` | `MEDIUM` | Lowest severity to show |
| `leakscan.ignorePaths` | `node_modules`, `.git`, `dist`, ... | Globs to skip in workspace scans |

## Install

Search for "leakscan" in the Extensions view, or run:

```bash
code --install-extension vasishta03.leakscan
```

## The CLI

The extension covers files open in the editor. For git history, pull request diffs, notebooks, Docker images,
pre-commit hooks and CI, use the CLI:

```bash
pipx install leakscan
leakscan scan . --history
```

Nothing leaves your machine. The extension makes no network calls.

MIT licensed.
