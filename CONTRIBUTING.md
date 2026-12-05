# Contributing to Alkern PDF

Issues and pull requests are welcome. Please keep to these ground rules:

1. **Official engine only.** Download Stirling-PDF only from its official release (check the SHA-256) or registry.
2. **Pinned version.** The image tag in `docker-compose.yml` and the JAR named in `README.md` are the same exact release (no `latest`). Read the release notes before an upgrade.
3. **Localhost only** (`127.0.0.1:3700`, login off): never bind it to another address. Hosting it for others needs a sign-in in front (reverse proxy with authentication) first.
4. **No real documents in git.** `configs/`, `logs/`, `storage/`, `pipeline/` hold user data and the user database: never commit, upload or open them.
5. **Analytics stay off** (`SYSTEM_ENABLEANALYTICS`, PostHog, Scarf, feedback).
6. Run `npm test` before each commit.
