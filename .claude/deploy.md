# Deploy config

```yaml
base-branch: develop
promotion: staircase
promotion-target: main
direct-push: [staging]
gates:
  - npm run type-check
  - npm run lint
  - npm run build
  - npm test -- run
docs: update.docs
```

## Promotion

- **develop → staging:** once develop's CI passes, merge `develop` into `staging` and push.
- **staging → main:** open a PR from `staging` once its CI passes, E2E included. Merge it when the
  PR's checks pass. Merging deploys to production on Vercel (www.svolta.app).

`scripts/deploy-to-production.sh` is the older route: it pushes `main` directly and waits for a
typed confirmation. Use the PR instead.
