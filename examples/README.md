# Catch a bad fix

From the QanoonStack source root run `npm run demo` with Node.js 22.16+ and Git. A scripted worker runs in a disposable repository. No account, model, or network connection is needed.

| Input | Original | First patch | Corrected |
| --- | --- | --- | --- |
| `123` | `123` | `123` | `123` |
| `00123` | `123` | `00123` | `00123` |
| `" A9 "` | `NaN` | `A9` | `" A9 "` |

The [fixture](fixture.mjs) starts with a smoke test that checks only the first row. The [worker](worker.mjs) restores the zeros but trims the spaces. A [separate verifier](verify.mjs) catches the difference and sends feedback for the next attempt. A fresh process reuses the verified commit. The [demo](demo.mjs) then removes the temporary repository.

To repeat the task with a real agent, follow [the evaluation guide](../docs/evaluation.md).
