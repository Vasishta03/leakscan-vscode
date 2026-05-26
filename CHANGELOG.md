# Changelog

## 0.1.0

- Initial release
- 80+ secret patterns (AWS, GitHub, Stripe, OpenAI, Supabase, Vercel, etc.)
- Real-time scanning as you type (500ms debounce)
- Scan on save
- Scan workspace command
- Problems panel integration
- Inline suppression support (nosec, gitleaks:allow)
- Configurable severity threshold and ignored paths
- Quick Fix: Move secret to .env file (auto-creates .env and updates .gitignore)
- Quick Fix: Suppress finding with nosec comment
- Quick Fix: Open rotation guide for the detected secret type
