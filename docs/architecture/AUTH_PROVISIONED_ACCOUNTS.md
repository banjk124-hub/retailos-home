# Provisioned employee authentication — historical reference

> **Superseded:** Current identity, authority, password, session, account lifecycle, route and deployment contracts live in [the AUTH domain tree](../retailos-auth/README.md). Read that tree before changing AUTH.

This document previously combined the employee-account product contract with implementation history. It has been retired as an independent specification to avoid duplicated and contradictory policy. Its current contract is preserved across `docs/retailos-auth/`; this file is a historical pointer only.

Historical closeout recorded 2026-12-04. AUTH was reopened for the first-password-change repair in PR #357 on 2026-12-14; current status is owned by `docs/retailos-auth/IMPLEMENTATION_STATUS.md`.

Do not rerun the one-time Owner bootstrap, recreate the Owner identity, or expose service-role/HMAC secrets to the browser.
