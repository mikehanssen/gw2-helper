type LogLevel = 'info' | 'warn' | 'error'

/** Minimal structured logger; swap for electron-log once file logging is needed. */
function write(level: LogLevel, message: string, error?: unknown): void {
  const details = error instanceof Error ? `${error.name}: ${error.message}` : ''
  const line = `[${new Date().toISOString()}] ${level.toUpperCase()} ${message} ${details}`.trimEnd()
  if (level === 'error') process.stderr.write(`${line}\n`)
  else process.stdout.write(`${line}\n`)
}

export const logger = {
  info: (message: string) => write('info', message),
  warn: (message: string, error?: unknown) => write('warn', message, error),
  error: (message: string, error?: unknown) => write('error', message, error)
}
