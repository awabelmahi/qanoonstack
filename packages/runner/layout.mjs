import { existsSync } from 'node:fs'
import { dirname, join } from 'node:path'

// Old installations must share their original locks, worktrees and issue numbers.
export function layout(common) {
  const legacy = existsSync(join(common, 'patchbaton'))
  if (legacy && existsSync(join(common, 'qanoonstack')))
    throw Error(
      'Both Patchbaton and QanoonStack queues exist. Stop both runners and reconcile them before starting another.',
    )
  const namespace = legacy ? 'patchbaton' : 'qanoonstack'
  const dir = join(common, namespace)
  return {
    namespace,
    dir,
    work: dirname(common) + '.' + namespace,
    file: join(dir, 'config.json'),
    tasks: join(dir, 'tasks.json'),
  }
}
