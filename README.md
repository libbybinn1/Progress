# ScopeGuard

Hackathon demo — Hebrew/RTL contract-scope manager for service providers and their clients.

- **Read first:** [CLAUDE.md](CLAUDE.md) (rules, types, routes, demo script) and [STATUS.md](STATUS.md) (what exists, who owns what).
- Visual spec: [docs/ScopeGuard-spec.html](docs/ScopeGuard-spec.html)

```bash
npm install
cp .env.example .env.local   # fill in Azure keys, or set DEMO_FALLBACK=1
npm run dev                  # http://localhost:3000 (landing page)
npm run build && npm run demo   # production build; on the corporate network use demo / dev:corp (adds --use-system-ca)
npm run build                # must pass before every merge
```

Demo: provider at `/provider`, client portal at `/portal/luna-2026` in a second tab (same browser — tabs sync via localStorage).

Behind a TLS-intercepting proxy, run Node tools with `NODE_OPTIONS=--use-system-ca`.
