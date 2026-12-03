# Git and Cloudflare Pages release gate

## Release contract

GitHub is the source of truth for RetailOS source code. Cloudflare Pages is the only deployment target for the PWA.

The DEV Pages project `retailos-home` is connected to `banjk124-hub/retailos-home`:
- Production branch: `main`
- Production deployments: enabled
- Preview deployments: disabled (`preview_deployment_setting=none`)
- Cloudflare build command: `npm run build`
- Build output: `dist`

A feature branch push or pull-request update must not deploy to Cloudflare Pages. A commit merged into `main` is the only event that may trigger the Pages production deployment.

## Required development flow

1. Work on a feature or maintenance branch.
2. Open a pull request targeting `main`.
3. GitHub Actions runs the `RetailOS CI / TypeScript and production builds` required check.
4. CI must pass; review and acceptance must be completed before merge.
5. Merge the pull request into `main`.
6. Cloudflare Pages automatically builds and deploys that exact `main` commit.
7. Verify the Pages deployment commit SHA matches the merge commit before browser acceptance.

## CI responsibilities

The `.github/workflows/ci.yml` workflow runs for pull requests targeting `main` and for pushes to `main`. It performs the repository preflight, TypeScript and production build checks, Auth Worker security tests, bundle comparison on pull requests, and browser/runtime evidence tests.

A successful CI run is a merge gate, not final product acceptance. The deployed `main` commit still requires browser and operational verification on Cloudflare Pages.

## Repository settings required on `main`

Configure a GitHub branch protection rule or repository ruleset for `main` with:
- Require a pull request before merging.
- Require the status check `TypeScript and production builds` from `RetailOS CI`.
- Require the branch to be up to date before merging (recommended where practical).
- Block force pushes and branch deletion.
- Do not allow bypass for routine development accounts.

The current GitHub integration available to the maintenance workflow can read repository rulesets but cannot create or update branch-protection/ruleset settings. Until an administrator applies these settings, direct pushes to `main` remain a governance gap even though Cloudflare Preview deployments are disabled.

## Deployment ownership

Do not add a second PWA deployment workflow to GitHub Pages. The former `.github/workflows/deploy.yml` GitHub Pages build/deploy workflow is removed so the PWA has one deployment authority: Cloudflare Pages.

The `build:pages` script may remain for compatibility and local regression tests; it does not deploy anything. Cloudflare Pages uses `npm run build` and `dist`.

## Environment boundary

This contract applies to the DEV repository and DEV Cloudflare Pages project. Do not change departmental Production Cloudflare resources or production credentials as part of DEV maintenance.
