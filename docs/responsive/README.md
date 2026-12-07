# Responsive and device-adaptive documentation

Status on 3 December 2026: **responsive across the tested matrix (320×568 to 3840×2160, landscape, 200%/400% zoom, touch, reduced motion). Real-device and non-Chromium testing is still a manual action.** See [FINAL_RESPONSIVE_REPORT.md](FINAL_RESPONSIVE_REPORT.md).

| File | Contents |
|---|---|
| [FINAL_RESPONSIVE_REPORT.md](FINAL_RESPONSIVE_REPORT.md) | Outcome, what changed, what was verified, what was not tested |
| [RESPONSIVE_AUDIT.md](RESPONSIVE_AUDIT.md) | The existing responsive architecture (tokens, fluid type, breakpoints, container queries, navigation, viewport units, safe areas, tables, touch sizes, motion, images), the findings register (RSP-01…16) and the adaptive profiles by device class |
| [RESPONSIVE_TEST_MATRIX.md](RESPONSIVE_TEST_MATRIX.md) | Every viewport tested, what the probes check, the results before and after the fixes, the dashboard sweep, and how to re-run them |

The brief suggested eleven files (audit, breakpoint strategy, design tokens, navigation, components, forms, media, motion, performance, test matrix and final report). They are consolidated into these three so that each fact lives in one place:
- Tokens, breakpoints, navigation, components, forms, media and motion are sections of RESPONSIVE_AUDIT.md.
- Performance budgets and Core Web Vitals live in [../launch/PERFORMANCE_REPORT.md](../launch/PERFORMANCE_REPORT.md).
- Accessibility findings that are not about layout live in [../launch/PRE_LAUNCH_AUDIT.md](../launch/PRE_LAUNCH_AUDIT.md).

The test scripts that produced the numbers (the DevTools driver, the viewport matrix and the dashboard sweep) are in [tools/](tools/); RESPONSIVE_TEST_MATRIX.md section 7 says how to run them.

Statuses used: PASS, FIXED AND VERIFIED, FAIL, NOT TESTED, MANUAL ACTION REQUIRED, NOT APPLICABLE.
