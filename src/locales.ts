export const LOCALE_NS = 'settings.profile-backup-sync'

export const dictionaries = {
  en: {
    title: 'Profile Backup, Rollback & Cloud Sync',
    summary: 'Profile: {profile} · Plugins: {plugins} · Snapshots: {snapshots} · Edition: {edition}',
    exportJson: 'Export JSON', exportZip: 'Export ZIP',
    backupLabel: 'Optional snapshot label (e.g. Before upgrade)', markLkg: 'Mark as LKG', createBackup: 'Create Backup',
    snapshotTimeline: 'Snapshot Timeline (LKG: {snapshot})', none: 'None',
    noSnapshots: 'No snapshots yet. Create a manual backup or import a profile manifest.',
    rollback: 'Rollback', markLkgAction: 'Mark LKG', delete: 'Delete', deleteActiveLkg: 'Active LKG snapshot cannot be deleted', deleteSnapshot: 'Delete snapshot',
    importTitle: 'Import Snapshot JSON (Zero-Secret Gate)', mode: 'Mode:', merge: 'Merge (Keep existing)', mirror: 'Mirror (Exact match)',
    snapshotPlaceholder: 'Paste XWorkmateProfileSnapshotV1 JSON here...', previewDiff: 'Preview Dry-Run Diff', applyImport: 'Validate & Apply Import',
    diffTitle: 'Dry-Run Diff ({mode} · platform: {platform} · unchanged: {count})', added: 'Added', upgraded: 'Upgraded', downgraded: 'Downgraded', removed: 'Removed', skippedIncompatible: 'Skipped Incompatible',
    cloudProviders: 'Cloud Sync Providers ({edition})', cnEdition: 'CN Edition', globalEdition: 'Global Edition',
    connected: 'Connected', ready: 'Ready ({phase})', unavailable: 'Unavailable ({edition})',
    created: 'Created snapshot {id}', rolledBack: 'Rolled back to {target} (pre-rollback backup: {backup})', markedLkg: 'Marked {id} as Last Known Good (LKG)', deleted: 'Deleted snapshot {id}',
    applied: 'Applied {mode} import (pre-import backup: {backup})',
    emptyPayload: 'Paste a snapshot JSON payload or upload a .json file first',
    operationFailed: 'The operation failed: {details}',
    optionTitle: 'Profile Backup & Cloud Sync', optionSubtitle: 'Snapshots / Rollback',
    providerEdition: 'Edition: {edition}',
    profileName: 'Profile name', snapshotLabel: 'Snapshot label', importPayload: 'Snapshot JSON payload',
    snapshotActions: 'Snapshot actions', fileUpload: 'Upload snapshot JSON file',
    noteApple: 'Phase 2 CloudKit / iCloud Drive container sync contract ready',
    noteGoogle: 'Phase 2 OAuth AppData folder sync contract ready',
    noteMicrosoft: 'Phase 3 Graph AppRoot sync contract ready',
    noteSvcplus: 'Optional cross-region sync via accounts.svc.plus',
    triggerManual: 'Manual', triggerPreImport: 'Before import', triggerPreRollback: 'Before rollback', triggerAuto: 'Automatic',
  },
  zh: {
    title: '配置备份、回滚与云同步',
    summary: '配置：{profile} · 插件：{plugins} · 快照：{snapshots} · 版本：{edition}',
    exportJson: '导出 JSON', exportZip: '导出 ZIP',
    backupLabel: '快照标签（可选，例如：升级前）', markLkg: '标记为 LKG', createBackup: '创建备份',
    snapshotTimeline: '快照时间线（LKG：{snapshot}）', none: '无',
    noSnapshots: '暂无快照。请创建手动备份或导入配置清单。',
    rollback: '回滚', markLkgAction: '标记为 LKG', delete: '删除', deleteActiveLkg: '无法删除当前的 LKG 快照', deleteSnapshot: '删除快照',
    importTitle: '导入快照 JSON（零密钥检查）', mode: '模式：', merge: '合并（保留现有项）', mirror: '镜像（完全匹配）',
    snapshotPlaceholder: '在此粘贴 XWorkmateProfileSnapshotV1 JSON…', previewDiff: '预览试运行差异', applyImport: '验证并应用导入',
    diffTitle: '试运行差异（{mode} · 平台：{platform} · 未更改：{count}）', added: '新增', upgraded: '升级', downgraded: '降级', removed: '移除', skippedIncompatible: '跳过不兼容项',
    cloudProviders: '云同步服务商（{edition}）', cnEdition: '中国版', globalEdition: '全球版',
    connected: '已连接', ready: '可用（{phase}）', unavailable: '不可用（{edition}）',
    created: '已创建快照 {id}', rolledBack: '已回滚到 {target}（回滚前备份：{backup}）', markedLkg: '已将 {id} 标记为最近可用版本（LKG）', deleted: '已删除快照 {id}',
    applied: '已应用 {mode} 导入（导入前备份：{backup}）',
    emptyPayload: '请先粘贴快照 JSON 内容或上传 .json 文件',
    operationFailed: '操作失败：{details}',
    optionTitle: '配置备份与云同步', optionSubtitle: '快照 / 回滚',
    providerEdition: '版本：{edition}',
    profileName: '配置名称', snapshotLabel: '快照标签', importPayload: '快照 JSON 内容',
    snapshotActions: '快照操作', fileUpload: '上传快照 JSON 文件',
    noteApple: '第二阶段 CloudKit / iCloud Drive 容器同步契约已就绪',
    noteGoogle: '第二阶段 OAuth AppData 文件夹同步契约已就绪',
    noteMicrosoft: '第三阶段 Graph AppRoot 同步契约已就绪',
    noteSvcplus: '可选的跨区域同步，通过 accounts.svc.plus 提供',
    triggerManual: '手动', triggerPreImport: '导入前', triggerPreRollback: '回滚前', triggerAuto: '自动',
  },
} as const

export type LocaleKey = keyof typeof dictionaries.en
export type Translate = (key: LocaleKey, params?: Record<string, string | number>) => string

export const defaultTranslate: Translate = (key, params) => {
  const template: string = dictionaries.en[key]
  if (!params) return template
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in params ? String(params[name]) : match,
  )
}

