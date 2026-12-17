# QanoonStack

The CLI lives in bin/ and packages/runner/. The skills are independent packages in skills/.
See docs/design.md for ownership boundaries and docs/evaluation.md for behavioral trials.

Use npm test for offline checks. Run npm run demo when changing the first-run flow.
GitHub mutations are simulated in tests. Do not exercise a real push or open a PR as a test.
Keep worker instructions separate from permission checks and keep skill resources inside the skill that ships them.
