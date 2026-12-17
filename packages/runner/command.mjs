import { spawn, spawnSync } from 'node:child_process'

// Workers and checks are operator-supplied executables. Task text only goes over stdin.
export function invoke(args, cwd, root, input, { timeoutMs, signal }) {
  if (signal?.aborted) return Promise.resolve({ error: 'cancelled' })
  return new Promise((resolve) => {
    const windows = process.platform === 'win32'
    const proc = spawn(args[0], args.slice(1), {
      cwd,
      detached: !windows,
      windowsHide: true,
      env: { ...process.env, QANOONSTACK_ROOT: root, PATCHBATON_ROOT: root },
      stdio: ['pipe', 'pipe', 'pipe'],
    })
    let feedback = ''
    let stopped
    for (const pipe of [proc.stdout, proc.stderr]) {
      pipe.setEncoding('utf8')
      pipe.on('data', (chunk) => {
        feedback = (feedback + chunk).slice(-4096)
      })
    }
    // Some verifiers intentionally ignore stdin.
    proc.stdin.on('error', () => {})
    proc.stdin.end(JSON.stringify(input) + '\n')
    const stop = () => {
      if (stopped || !proc.pid) return
      stopped = signal?.aborted ? 'cancelled' : 'timed out'
      if (windows) {
        spawnSync('taskkill.exe', ['/PID', String(proc.pid), '/T', '/F'], { windowsHide: true })
      } else {
        try {
          process.kill(-proc.pid, 'SIGKILL')
        } catch {
          /* already exited */
        }
      }
      proc.kill('SIGKILL')
      proc.stdout.destroy()
      proc.stderr.destroy()
    }
    const timer = setTimeout(stop, timeoutMs)
    signal?.addEventListener('abort', stop, { once: true })
    proc.on('error', (err) => {
      stopped ||= err.code || 'command error'
    })
    proc.once('close', (code, sig) => {
      clearTimeout(timer)
      signal?.removeEventListener('abort', stop)
      resolve({ error: stopped || (code === 0 ? null : 'exit ' + (code ?? sig)), feedback })
    })
  })
}
