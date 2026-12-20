import { useState } from 'react'
import { Download, Upload } from 'lucide-react'
import { toErrorMessage } from '@renderer/session/to-error-message.ts'
import { unwrap } from '@renderer/session/unwrap.ts'
import { VALUATION_MODE_OPTIONS } from '@renderer/wallet-session/valuation-mode.ts'
import { useWalletSession } from '@renderer/wallet-session/wallet-session-context.tsx'
import { describeImportResult, SESSION_EXPORT_FORMATS } from '@shared/session-transfer.ts'
import type { SessionExportFormat } from '@shared/session-transfer.ts'

interface TransferStatus {
  message: string
  isError: boolean
}

/** Export every account's play sessions, or import an export from another device. */
export function PlaySessionsTab() {
  const { valuationMode, reload } = useWalletSession()
  const [isBusy, setIsBusy] = useState(false)
  const [status, setStatus] = useState<TransferStatus | null>(null)
  const modeLabel = VALUATION_MODE_OPTIONS.find((option) => option.value === valuationMode)?.label ?? valuationMode

  async function run(action: () => Promise<string | null>) {
    setIsBusy(true)
    setStatus(null)
    try {
      const message = await action()
      if (message) setStatus({ message, isError: false })
    } catch (caught) {
      setStatus({ message: toErrorMessage(caught), isError: true })
    } finally {
      setIsBusy(false)
    }
  }

  const exportAll = (format: SessionExportFormat) =>
    run(async () => {
      const { fileName, sessionCount } = unwrap(await window.gwHelper.wallet.exportAllSessions({ format, mode: valuationMode }))
      return fileName ? `Saved ${sessionCount} ${sessionCount === 1 ? 'session' : 'sessions'} to ${fileName}.` : null
    })

  const importFile = () =>
    run(async () => {
      const result = unwrap(await window.gwHelper.wallet.importSessions())
      if (!result.fileName) return null
      if (result.added > 0) reload()
      return describeImportResult(result)
    })

  return (
    <section aria-labelledby="play-session-transfer" className="settings-section">
      <h2 id="play-session-transfer" className="section-label">
        Export and import
      </h2>
      <div className="card card--padded session-transfer-card">
        <p className="muted">
          Export the play sessions of every account on this device. JSON keeps everything and can be imported on another
          device; CSV has one row per session for spreadsheets, with items valued at {modeLabel.toLowerCase()}.
        </p>
        <div className="session-transfer-actions">
          {SESSION_EXPORT_FORMATS.map((format) => (
            <button key={format} type="button" className="btn btn--compact" onClick={() => void exportAll(format)} disabled={isBusy}>
              <Download size={14} strokeWidth={2} aria-hidden="true" />
              Export all as {format.toUpperCase()}
            </button>
          ))}
        </div>
        <p className="muted">
          Importing a JSON export adds the sessions this device doesn’t have yet, for accounts added here. Sessions are
          matched by their ID, so importing the same file twice doesn’t duplicate anything.
        </p>
        <div className="session-transfer-actions">
          <button type="button" className="btn btn--compact btn--accent-outline" onClick={() => void importFile()} disabled={isBusy}>
            <Upload size={14} strokeWidth={2} aria-hidden="true" />
            Import JSON…
          </button>
        </div>
        {status && (
          <p className={status.isError ? 'error-text' : 'muted'} role={status.isError ? 'alert' : 'status'}>
            {status.message}
          </p>
        )}
      </div>
    </section>
  )
}
