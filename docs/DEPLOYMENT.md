# Deployment

## GitHub Pages

A Pages workflow is included at `.github/workflows/deploy-pages.yml`.

After pushing the repository:

1. Open repository settings.
2. Open **Pages**.
3. Set the source to **GitHub Actions**.
4. Push to `main` or run the workflow manually.

The workflow verifies the project, builds with a relative base path, and deploys:

```text
dist/persistent-world-observer-terminal/browser/
```

## Other static hosts

Build the static bundle:

```bash
npm ci
npm run build:pages
```

Deploy the contents of the browser output directory to any static host.

## Routing

The E1 build does not currently define client-side routes, so no SPA fallback rule is required. Add host-specific fallback configuration if routes are introduced later.
