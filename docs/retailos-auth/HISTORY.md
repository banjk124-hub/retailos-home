# AUTH Workstream History

This is AUTH-specific history, not the current status authority. Use [IMPLEMENTATION_STATUS.md](./IMPLEMENTATION_STATUS.md) for current state.

## 2026-12-03 — Foundation

- Added provisioned employee identity model, `employee_accounts`, `account_audit_log`, RLS and initial operational-data access predicate.
- Added Auth Worker as trusted BFF between PWA and Supabase Auth Admin.
- Public employee self-signup was not part of the model.

## 2026-12-04 — Hardening and account model

- Added employee position and `pg` department model; normalized system roles to `owner` and `employee`.
- Added account-directory revision trigger, credential epoch and strict live-session verification.
- PRs #278, #285, #286 and #287 delivered AUTH foundation, fast boot/directory revision, Owner batch APIs, password policy and session enforcement.
- Auth Worker DEV deployment #22 and readiness were recorded in the previous closeout.
- The former consolidated specification was `docs/architecture/AUTH_SYSTEM.md`; its knowledge has been redistributed into this tree.

## 2026-12-14 — First-login password-change repair

- Root cause: strict `retailos_is_session_live` requires `must_change_password = false`; forced-change accounts failed the precondition for the endpoint intended to clear that flag.
- PR #357 added `retailos_is_password_change_session_live`; only `POST /auth/change-password` uses it.
- Existing strict operational RPC remained unchanged; regression test ensures forced-change accounts remain blocked from `/auth/me`.
- PR #357 merged as `a12511119a99ccd8c8f0eb0b0dde37e1e921fc91`; exact-head CI #3654 and post-merge CI #3655 passed.
- Auth Worker DEV deployment #25 passed `/ready`.
- Supabase DEV migration `20261214080000` is applied; live function definition and grants were verified.
- End-to-end first-login runtime acceptance remains open.

## 2026-12-14 — Domain documentation tree

- AUTH knowledge was reorganized into `docs/retailos-auth/`.
- Shared Context was updated to route into the tree and coordinate concurrent workstreams.
- Legacy AUTH documents became pointers/historical references, not competing specifications.
