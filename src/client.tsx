import { useCallback, useEffect, useState, type ChangeEvent } from 'react'
import type { Context } from '@deepseek-ai/cordis'
import type {} from '@deepseek-ai/dsh-client-locale/client'
import { defaultTranslate, dictionaries, LOCALE_NS, type Translate } from './locales.js'
import type {
  ApplyImportResult,
  CloudSyncProviderStatus,
  ImportDiffReport,
  ImportMode,
  ProfileBackupStatus,
  RollbackResult,
  SnapshotIndex,
  SnapshotSummary,
  XWorkmateProfileSnapshotV1,
} from './types.js'

interface XWorkmateNativeGlobal {
  reportUiReady?: () => void
}

function notifyNativeUiReady(): void {
  if (typeof window === 'undefined') return
  const nativeBridge = (window as unknown as { xworkmateNative?: XWorkmateNativeGlobal })
    .xworkmateNative
  nativeBridge?.reportUiReady?.()
}

export interface ProfileBackupClientTransport {
  getStatus(): Promise<ProfileBackupStatus>
  listSnapshots(): Promise<SnapshotIndex>
  createSnapshot(input: {
    readonly label?: string
    readonly markLkg?: boolean
  }): Promise<SnapshotSummary>
  rollback(snapshotId: string): Promise<RollbackResult>
  markLkg(snapshotId: string): Promise<SnapshotIndex>
  deleteSnapshot(snapshotId: string): Promise<SnapshotIndex>
  previewImport(input: {
    readonly snapshot: XWorkmateProfileSnapshotV1
    readonly mode: ImportMode
  }): Promise<ImportDiffReport>
  applyImport(input: {
    readonly snapshot: XWorkmateProfileSnapshotV1
    readonly mode: ImportMode
  }): Promise<ApplyImportResult>
  exportJsonUrl(snapshotId?: string): string
  exportZipUrl(snapshotId?: string): string
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    credentials: 'same-origin',
    headers: {
      'content-type': 'application/json',
      ...(init?.headers ?? {}),
    },
    ...init,
  })
  const text = await response.text()
  if (!text.trim()) {
    throw new Error(`Empty response from host (HTTP ${response.status})`)
  }
  let parsed: T & { error?: string }
  try {
    parsed = JSON.parse(text) as T & { error?: string }
  } catch {
    throw new Error(`Invalid JSON response from host (HTTP ${response.status})`)
  }
  if (!response.ok) {
    throw new Error(parsed.error || `Request failed (HTTP ${response.status})`)
  }
  return parsed
}

export function createHttpProfileBackupTransport(): ProfileBackupClientTransport {
  return {
    async getStatus() {
      const data = await requestJson<{ status: ProfileBackupStatus }>(
        '/api/profile-backup/v1/status',
        { method: 'GET' },
      )
      return data.status
    },
    async listSnapshots() {
      return requestJson<SnapshotIndex>('/api/profile-backup/v1/snapshots', {
        method: 'GET',
      })
    },
    async createSnapshot(input) {
      const data = await requestJson<{ snapshot: SnapshotSummary }>(
        '/api/profile-backup/v1/snapshots',
        { method: 'POST', body: JSON.stringify({ trigger: 'manual', ...input }) },
      )
      return data.snapshot
    },
    async rollback(snapshotId) {
      const data = await requestJson<{ result: RollbackResult }>(
        '/api/profile-backup/v1/snapshots/rollback',
        { method: 'POST', body: JSON.stringify({ snapshotId }) },
      )
      return data.result
    },
    async markLkg(snapshotId) {
      return requestJson<SnapshotIndex>('/api/profile-backup/v1/snapshots/lkg', {
        method: 'POST',
        body: JSON.stringify({ snapshotId }),
      })
    },
    async deleteSnapshot(snapshotId) {
      return requestJson<SnapshotIndex>('/api/profile-backup/v1/snapshots/delete', {
        method: 'POST',
        body: JSON.stringify({ snapshotId }),
      })
    },
    async previewImport(input) {
      const data = await requestJson<{ diff: ImportDiffReport }>(
        '/api/profile-backup/v1/import/preview',
        { method: 'POST', body: JSON.stringify(input) },
      )
      return data.diff
    },
    async applyImport(input) {
      const data = await requestJson<{ result: ApplyImportResult }>(
        '/api/profile-backup/v1/import/apply',
        { method: 'POST', body: JSON.stringify({ ...input, validateStaging: true }) },
      )
      return data.result
    },
    exportJsonUrl(snapshotId) {
      return snapshotId
        ? `/api/profile-backup/v1/export/json?snapshotId=${encodeURIComponent(snapshotId)}`
        : '/api/profile-backup/v1/export/json'
    },
    exportZipUrl(snapshotId) {
      return snapshotId
        ? `/api/profile-backup/v1/export/zip?snapshotId=${encodeURIComponent(snapshotId)}`
        : '/api/profile-backup/v1/export/zip'
    },
  }
}

export const INITIAL_BACKUP_STATUS: ProfileBackupStatus = {
  dshHome: '',
  snapshotsDir: '',
  profileDir: '',
  profileName: 'default',
  edition: 'global',
  maxAutoSnapshots: 10,
  lkgSnapshotId: null,
  snapshotCount: 0,
  currentPluginsCount: 0,
  providers: [
    {
      id: 'apple',
      label: 'Apple iCloud Drive',
      edition: 'global',
      available: true,
      connected: false,
      phase: 'phase-2',
      note: 'Phase 2 CloudKit / iCloud Drive container sync contract ready',
    },
    {
      id: 'google',
      label: 'Google Drive AppData',
      edition: 'global',
      available: true,
      connected: false,
      phase: 'phase-2',
      note: 'Phase 2 OAuth AppData folder sync contract ready',
    },
    {
      id: 'microsoft',
      label: 'Microsoft OneDrive AppRoot',
      edition: 'global',
      available: true,
      connected: false,
      phase: 'phase-3',
      note: 'Phase 3 Graph AppRoot sync contract ready',
    },
    {
      id: 'svcplus',
      label: 'accounts.svc.plus Cloud Sync',
      edition: 'both',
      available: true,
      connected: false,
      phase: 'phase-4',
      note: 'Optional cross-region sync via accounts.svc.plus',
    },
  ],
}

export const INITIAL_SNAPSHOT_INDEX: SnapshotIndex = {
  version: 1,
  lkgSnapshotId: null,
  snapshots: [],
}

export interface ProfileBackupPanelProps {
  readonly t?: Translate
  readonly transport?: ProfileBackupClientTransport
  readonly initialStatus?: ProfileBackupStatus
  readonly initialIndex?: SnapshotIndex
  readonly initialDiff?: ImportDiffReport | null
}

type LocalizedMessage = { readonly key: keyof typeof dictionaries.en; readonly params?: Record<string, string | number> }

function messageError(err: unknown): LocalizedMessage {
  return { key: 'operationFailed', params: { details: err instanceof Error ? err.message : String(err) } }
}

function triggerDownload(url: string): void {
  if (typeof document === 'undefined') return
  const link = document.createElement('a')
  link.href = url
  link.download = ''
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}

function DiffCategorySection({
  title,
  tone,
  entries,
  t,
}: {
  readonly title: string
  readonly tone: string
  readonly entries: ImportDiffReport['added']
  readonly t: Translate
}) {
  return (
    <div style={{ padding: 8, borderRadius: 6, border: '1px solid rgba(128,128,128,0.22)' }}>
      <div style={{ fontSize: 12, fontWeight: 600, color: tone }}>
        {title} ({entries.length})
      </div>
      {entries.length === 0 ? (
        <div style={{ fontSize: 12, opacity: 0.6 }}>{t('none')}</div>
      ) : (
        <ul style={{ margin: '4px 0 0', paddingLeft: 16, fontSize: 12 }}>
          {entries.map((entry) => (
            <li key={`${title}-${entry.name}`}>
              <code>{entry.name}</code>
              {entry.currentVersion && entry.targetVersion
                ? ` (${entry.currentVersion} → ${entry.targetVersion})`
                : entry.targetVersion
                  ? ` (${entry.targetVersion})`
                  : entry.currentVersion
                    ? ` (${entry.currentVersion})`
                    : ''}
              {entry.reason ? ` — ${entry.reason}` : ''}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function CloudSyncProviderCard({
  provider,
  activeEdition,
  t,
}: {
  readonly provider: CloudSyncProviderStatus
  readonly activeEdition: string
  readonly t: Translate
}) {
  const badgeColor = provider.connected
    ? '#16a34a'
    : provider.available
      ? '#2563eb'
      : '#6b7280'
  const statusText = provider.connected
    ? t('connected')
    : provider.available
      ? t('ready', { phase: provider.phase })
      : t('unavailable', { edition: activeEdition.toUpperCase() })

  return (
    <div
      data-testid={`cloud-provider-card-${provider.id}`}
      style={{
        padding: 10,
        borderRadius: 8,
        border: '1px solid rgba(128,128,128,0.25)',
        display: 'flex',
        flexDirection: 'column',
        gap: 4,
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <strong style={{ fontSize: 13 }}>{provider.label}</strong>
        <span style={{ fontSize: 11, fontWeight: 600, color: badgeColor }}>{statusText}</span>
      </div>
      <div style={{ fontSize: 11, opacity: 0.75 }}>
        {t('providerEdition', { edition: provider.edition.toUpperCase() })} · {t((`note${provider.id[0]!.toUpperCase()}${provider.id.slice(1)}`) as 'noteApple' | 'noteGoogle' | 'noteMicrosoft' | 'noteSvcplus')}
      </div>
    </div>
  )
}

export function ProfileBackupPanel(props: ProfileBackupPanelProps) {
  const t = props.t ?? defaultTranslate
  const [transport] = useState<ProfileBackupClientTransport>(
    () => props.transport ?? createHttpProfileBackupTransport(),
  )
  const [status, setStatus] = useState<ProfileBackupStatus>(
    () => props.initialStatus ?? INITIAL_BACKUP_STATUS,
  )
  const [index, setIndex] = useState<SnapshotIndex>(
    () => props.initialIndex ?? INITIAL_SNAPSHOT_INDEX,
  )
  const [backupLabel, setBackupLabel] = useState('')
  const [markNewLkg, setMarkNewLkg] = useState(false)
  const [importMode, setImportMode] = useState<ImportMode>('merge')
  const [importJsonText, setImportJsonText] = useState('')
  const [diffReport, setDiffReport] = useState<ImportDiffReport | null>(
    () => props.initialDiff ?? null,
  )
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<LocalizedMessage | null>(null)
  const [errorMessage, setErrorMessage] = useState<LocalizedMessage | null>(null)

  const refresh = useCallback(async () => {
    const [nextStatus, nextIndex] = await Promise.all([
      transport.getStatus(),
      transport.listSnapshots(),
    ])
    setStatus(nextStatus)
    setIndex(nextIndex)
  }, [transport])

  useEffect(() => {
    notifyNativeUiReady()
    if (props.initialStatus && props.initialIndex) return
    let cancelled = false
    void refresh().catch((err) => {
      if (cancelled) return
      setErrorMessage(messageError(err))
    })
    return () => {
      cancelled = true
    }
  }, [props.initialIndex, props.initialStatus, refresh])

  const handleCreateBackup = async () => {
    setBusy(true)
    setErrorMessage(null)
    setNotice(null)
    try {
      const created = await transport.createSnapshot({
        ...(backupLabel.trim() ? { label: backupLabel.trim() } : {}),
        markLkg: markNewLkg,
      })
      setBackupLabel('')
      setMarkNewLkg(false)
      await refresh()
      setNotice({ key: 'created', params: { id: created.snapshotId } })
    } catch (err) {
      setErrorMessage(messageError(err))
    } finally {
      setBusy(false)
    }
  }

  const handleRollback = async (snapshotId: string) => {
    setBusy(true)
    setErrorMessage(null)
    setNotice(null)
    try {
      const res = await transport.rollback(snapshotId)
      await refresh()
      setNotice(
        { key: 'rolledBack', params: { target: res.rolledBackTo, backup: res.preRollbackSnapshotId } },
      )
    } catch (err) {
      setErrorMessage(messageError(err))
    } finally {
      setBusy(false)
    }
  }

  const handleMarkLkg = async (snapshotId: string) => {
    setBusy(true)
    setErrorMessage(null)
    try {
      await transport.markLkg(snapshotId)
      await refresh()
      setNotice({ key: 'markedLkg', params: { id: snapshotId } })
    } catch (err) {
      setErrorMessage(messageError(err))
    } finally {
      setBusy(false)
    }
  }

  const handleDelete = async (snapshotId: string) => {
    setBusy(true)
    setErrorMessage(null)
    try {
      await transport.deleteSnapshot(snapshotId)
      await refresh()
      setNotice({ key: 'deleted', params: { id: snapshotId } })
    } catch (err) {
      setErrorMessage(messageError(err))
    } finally {
      setBusy(false)
    }
  }

  const parseImportSnapshot = (): XWorkmateProfileSnapshotV1 => {
    if (!importJsonText.trim()) {
      throw new Error(t('emptyPayload'))
    }
    return JSON.parse(importJsonText) as XWorkmateProfileSnapshotV1
  }

  const handleFileUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    const text = await file.text()
    setImportJsonText(text)
    setDiffReport(null)
  }

  const handlePreviewDiff = async () => {
    setBusy(true)
    setErrorMessage(null)
    setNotice(null)
    try {
      const snapshot = parseImportSnapshot()
      const diff = await transport.previewImport({ snapshot, mode: importMode })
      setDiffReport(diff)
    } catch (err) {
      setErrorMessage(messageError(err))
    } finally {
      setBusy(false)
    }
  }

  const handleApplyImport = async () => {
    setBusy(true)
    setErrorMessage(null)
    setNotice(null)
    try {
      const snapshot = parseImportSnapshot()
      const result = await transport.applyImport({ snapshot, mode: importMode })
      setDiffReport(result.diff)
      await refresh()
      setNotice({ key: 'applied', params: { mode: importMode, backup: result.preImportSnapshotId } })
    } catch (err) {
      setErrorMessage(messageError(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <section
      data-testid="profile-backup-panel"
      style={{ display: 'flex', flexDirection: 'column', gap: 16, padding: 12 }}
    >
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 16 }}>{t('title')}</h2>
          <div style={{ fontSize: 12, opacity: 0.75 }}>
            {t('summary', { profile: status.profileName, plugins: status.currentPluginsCount, snapshots: index.snapshots.length, edition: status.edition.toUpperCase() })}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            type="button"
            data-testid="export-json-btn"
            onClick={() => triggerDownload(transport.exportJsonUrl())}
            disabled={busy}
          >
            {t('exportJson')}
          </button>
          <button
            type="button"
            data-testid="export-zip-btn"
            onClick={() => triggerDownload(transport.exportZipUrl())}
            disabled={busy}
          >
            {t('exportZip')}
          </button>
        </div>
      </header>

      {errorMessage ? (
        <div
          role="alert"
          style={{
            padding: '8px 12px',
            borderRadius: 6,
            background: 'rgba(220, 38, 38, 0.12)',
            color: '#dc2626',
            fontSize: 13,
          }}
        >
          {t(errorMessage.key, errorMessage.params)}
        </div>
      ) : null}

      {notice ? (
        <div
          role="status"
          style={{
            padding: '8px 12px',
            borderRadius: 6,
            background: 'rgba(22, 163, 74, 0.12)',
            color: '#16a34a',
            fontSize: 13,
          }}
        >
          {t(notice.key, notice.params)}
        </div>
      ) : null}

      <div
        data-testid="manual-backup-controls"
        style={{
          padding: 12,
          borderRadius: 8,
          border: '1px solid rgba(128,128,128,0.25)',
          display: 'flex',
          flexWrap: 'wrap',
          gap: 8,
          alignItems: 'center',
        }}
      >
        <input
          type="text"
          aria-label={t('snapshotLabel')}
          value={backupLabel}
          onChange={(e) => setBackupLabel(e.target.value)}
          placeholder={t('backupLabel')}
          disabled={busy}
          style={{ flex: '1 1 220px' }}
        />
        <label style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 12 }}>
          <input
            type="checkbox"
            aria-label={t('markLkg')}
            checked={markNewLkg}
            onChange={(e) => setMarkNewLkg(e.target.checked)}
            disabled={busy}
          />
          Mark as LKG
        </label>
        <button
          type="button"
          data-testid="create-backup-btn"
          onClick={handleCreateBackup}
          disabled={busy}
        >
          {t('createBackup')}
        </button>
      </div>

      <div data-testid="snapshot-timeline" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <h3 style={{ margin: 0, fontSize: 14 }}>
          {t('snapshotTimeline', { snapshot: index.lkgSnapshotId ?? t('none') })}
        </h3>
        {index.snapshots.length === 0 ? (
          <div style={{ fontSize: 13, opacity: 0.7 }}>
            {t('noSnapshots')}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {index.snapshots.map((snap) => (
              <div
                key={snap.snapshotId}
                data-testid={`snapshot-row-${snap.snapshotId}`}
                style={{
                  padding: 10,
                  borderRadius: 8,
                  border: '1px solid rgba(128,128,128,0.25)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 12,
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <div style={{ fontSize: 13, fontWeight: 600 }}>
                    <code>{snap.snapshotId}</code>
                    {snap.isLkg ? (
                      <span style={{ marginLeft: 8, color: '#16a34a', fontSize: 11 }}>[LKG]</span>
                    ) : null}
                    <span style={{ marginLeft: 8, fontSize: 11, opacity: 0.7 }}>
                      ({t(({ manual: 'triggerManual', 'pre-import': 'triggerPreImport', 'pre-rollback': 'triggerPreRollback', auto: 'triggerAuto' } as const)[snap.trigger])})
                    </span>
                  </div>
                  <div style={{ fontSize: 12, opacity: 0.75 }}>
                    {snap.label ? `${snap.label} · ` : ''}
                    {snap.pluginCount} plugins · {snap.platform} ·{' '}
                    {snap.createdAt} · sha256:{snap.checksumSha256.slice(0, 12)}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    type="button"
                    onClick={() => handleRollback(snap.snapshotId)}
                    disabled={busy}
                  >
                    {t('rollback')}
                  </button>
                  {!snap.isLkg ? (
                    <button
                      type="button"
                      onClick={() => handleMarkLkg(snap.snapshotId)}
                      disabled={busy}
                    >
                      {t('markLkgAction')}
                    </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => handleDelete(snap.snapshotId)}
                    disabled={busy || snap.isLkg}
                    title={snap.isLkg ? t('deleteActiveLkg') : t('deleteSnapshot')}
                  >
                    {t('delete')}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div
        data-testid="json-import-section"
        style={{
          padding: 12,
          borderRadius: 8,
          border: '1px solid rgba(128,128,128,0.25)',
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
          <h3 style={{ margin: 0, fontSize: 14 }}>{t('importTitle')}</h3>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 12 }}>
            <label>
              {t('mode')}{' '}
              <select
                value={importMode}
                onChange={(e) => setImportMode(e.target.value as ImportMode)}
                disabled={busy}
              >
                <option value="merge">{t('merge')}</option>
                <option value="mirror">{t('mirror')}</option>
              </select>
            </label>
            <input
              type="file"
              aria-label={t('fileUpload')}
              accept=".json,application/json"
              onChange={handleFileUpload}
              disabled={busy}
            />
          </div>
        </div>

        <textarea
          rows={4}
          value={importJsonText}
          onChange={(e) => {
            setImportJsonText(e.target.value)
            setDiffReport(null)
          }}
          aria-label={t('importPayload')}
          placeholder={t('snapshotPlaceholder')}
          disabled={busy}
          style={{ width: '100%', fontFamily: 'monospace', fontSize: 12 }}
        />

        <div style={{ display: 'flex', gap: 8 }}>
          <button
            type="button"
            data-testid="preview-diff-btn"
            onClick={handlePreviewDiff}
            disabled={busy}
          >
            {t('previewDiff')}
          </button>
          <button
            type="button"
            data-testid="apply-import-btn"
            onClick={handleApplyImport}
            disabled={busy}
          >
            {t('applyImport')}
          </button>
        </div>

        {diffReport ? (
          <div
            data-testid="import-diff-report"
            style={{ display: 'flex', flexDirection: 'column', gap: 8 }}
          >
            <div style={{ fontSize: 12, opacity: 0.8 }}>
              {t('diffTitle', { mode: diffReport.mode.toUpperCase(), platform: diffReport.platform, count: diffReport.unchangedCount })}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 8 }}>
              <DiffCategorySection title={t('added')} t={t} tone="#16a34a" entries={diffReport.added} />
              <DiffCategorySection title={t('upgraded')} t={t} tone="#2563eb" entries={diffReport.upgraded} />
              <DiffCategorySection title={t('downgraded')} t={t} tone="#d97706" entries={diffReport.downgraded} />
              <DiffCategorySection title={t('removed')} t={t} tone="#dc2626" entries={diffReport.removed} />
              <DiffCategorySection
                title={t('skippedIncompatible')}
                t={t}
                tone="#6b7280"
                entries={diffReport.skippedIncompatible}
              />
            </div>
          </div>
        ) : null}
      </div>

      <div data-testid="cloud-sync-providers" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <h3 style={{ margin: 0, fontSize: 14 }}>
          {t('cloudProviders', { edition: status.edition === 'cn' ? t('cnEdition') : t('globalEdition') })}
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 8 }}>
          {status.providers.map((provider) => (
            <CloudSyncProviderCard
              key={provider.id}
              provider={provider}
              activeEdition={status.edition}
              t={t}
            />
          ))}
        </div>
      </div>
    </section>
  )
}

function ProfileBackupOption(props: { readonly t?: Translate }) {
  const [open, setOpen] = useState(false)
  useEffect(() => {
    notifyNativeUiReady()
  }, [])
  return (
    <details
      className="xw-connector-option"
      name="xworkmate-connectors"
      data-xw-profile-backup-connector
      open={open}
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <summary>
        {props.t?.('optionTitle') ?? defaultTranslate('optionTitle')} <span>{props.t?.('optionSubtitle') ?? defaultTranslate('optionSubtitle')}</span>
      </summary>
      {open && <ProfileBackupPanel t={props.t} />}
    </details>
  )
}

interface LooseSlots {
  inject(name: string, callback: () => () => void): () => void
  register(options: Record<string, unknown>, component: unknown): () => void
}

export const inject = ['slots', 'locale']

export function apply(ctx: Context): void {
  ctx.effect(() => ctx.locale.register(LOCALE_NS, 'en', dictionaries.en), 'profile-backup-sync: English copy')
  ctx.effect(() => ctx.locale.register(LOCALE_NS, 'zh', dictionaries.zh), 'profile-backup-sync: Chinese copy')
  const slots = (ctx as unknown as { slots?: LooseSlots }).slots
  if (!slots) return

  slots.inject('settings.connectors.option', () =>
    slots.register(
      { name: 'settings.connectors.option', id: 'profile-backup-sync', order: 20, locale: LOCALE_NS },
      ProfileBackupOption,
    ),
  )
}
