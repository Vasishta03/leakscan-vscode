# Changelog

## 0.2.0 - 2026-11-15

- Rules now come from the leakscan CLI (208 rules, up from 80+), with stable IDs such as `LS-AWS-001`.
- Diagnostics show the rule ID as a link to its docs page, plus the blast radius.
- `leakscan:ignore` and `leakscan:ignore LS-XXX-000` suppression, using the right comment syntax for each language.
- Placeholder filtering, GitHub token checksum, Luhn and JWT validation, matching the CLI.
- File-specific rules (Dockerfile, .env, Terraform, Kubernetes, GitHub Actions, docker-compose, .npmrc).
- When a specific rule matches a line, generic rules on that line are dropped.
- Rotation links for every rule.
- Added the extension icon to the Marketplace listing.
- The default severity threshold is now MEDIUM.

## 0.1.1

- Fixed packaging.

## 0.1.0

- First release: 80+ patterns, scanning as you type and on save, workspace scan, Problems panel, quick fixes for
  moving a secret to .env, suppression and rotation links.
