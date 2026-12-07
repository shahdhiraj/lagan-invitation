# Launch documentation

Status on 2 December 2026: **CONDITIONALLY READY — MANUAL ACTION REQUIRED** (see FINAL_LAUNCH_REPORT.md).

| File | Contents |
|---|---|
| [FINAL_LAUNCH_REPORT.md](FINAL_LAUNCH_REPORT.md) | Status, what changed, results, remaining issues, files changed |
| [RELEASE_QA_REPORT.md](RELEASE_QA_REPORT.md) | The independent release QA pass: what it found, what it fixed, evidence per requirement, and the verdict |
| [../responsive/FINAL_RESPONSIVE_REPORT.md](../responsive/FINAL_RESPONSIVE_REPORT.md) | The responsive and device-adaptive audit (viewport matrix 320×568 to 3840×2160), with its audit and test-matrix pages |
| [PRE_LAUNCH_AUDIT.md](PRE_LAUNCH_AUDIT.md) | The issue register: every finding with severity, cause, fix, verification and status (security, SEO, legal, accessibility, responsive, data, performance) |
| [MANUAL_ACTIONS.md](MANUAL_ACTIONS.md) | What must be done outside the code before and after launch |
| [PERFORMANCE_REPORT.md](PERFORMANCE_REPORT.md) | Lighthouse before/after with test conditions |
| [TEST_REPORT.md](TEST_REPORT.md) | Every command and suite run, with outcomes, and what was not tested |
| [DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md) | Deploy, smoke test, rollback, monitoring, backups, maintenance schedule |
| [ENVIRONMENT_SETUP.md](ENVIRONMENT_SETUP.md) | Every environment variable: who reads it, public or secret, when required |
| [ANALYTICS_EVENTS.md](ANALYTICS_EVENTS.md) | GA4 events, consent behaviour, how to verify |

The suggested separate SEO, security, accessibility, responsive, rollback and maintenance reports are sections of the register and the deployment guide rather than separate files, so each fact lives in one place.

One command checks the repository before any deploy: `npm run verify` (typecheck, lint, tests, production build).
