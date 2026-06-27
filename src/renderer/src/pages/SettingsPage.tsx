import { useState, useEffect } from 'react'
import { Save } from 'lucide-react'
import { useAppStore } from '../store/appStore'

export default function SettingsPage() {
  const { settings, setSettings, updateSetting } = useAppStore()
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    window.api.settings.getAll().then((s: Record<string, string>) => setSettings(s))
  }, [])

  async function save() {
    for (const [k, v] of Object.entries(settings)) {
      await window.api.settings.set(k, v)
    }
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  function update(key: string, value: string) { updateSetting(key, value) }

  const ignoreFolders = settings.ignoreFolders ? JSON.parse(settings.ignoreFolders) as string[] : []
  const ignoreExtensions = settings.ignoreExtensions ? JSON.parse(settings.ignoreExtensions) as string[] : []

  function updateList(key: string, value: string) {
    update(key, JSON.stringify(value.split(',').map((s) => s.trim()).filter(Boolean)))
  }

  const Field = ({ label, children }: { label: string; children: React.ReactNode }) => (
    <div>
      <label className="block font-sans text-[10px] tracking-[0.1em] uppercase text-ink-500 mb-2">{label}</label>
      {children}
    </div>
  )

  const inputCls = 'w-full bg-paper-100 border border-ink-200 px-3 py-2.5 font-sans text-[13px] text-ink-900 focus:outline-none focus:border-ink-900 transition-colors duration-100 resize-none'

  return (
    <div className="flex-1 overflow-auto bg-paper-50">
      {/* Header */}
      <div className="border-b border-ink-200 px-10 py-8">
        <div className="font-sans text-[10px] tracking-[0.14em] uppercase text-ink-500 mb-2">Configuration</div>
        <h1 className="font-serif text-3xl font-medium text-ink-900">Settings</h1>
        <p className="font-sans text-[13px] text-ink-500 mt-1">Configure scan and organization behaviour.</p>
      </div>

      <div className="px-10 py-8 max-w-xl space-y-0">
        {/* Scan */}
        <div className="border-b border-ink-200 pb-6 mb-6">
          <div className="font-sans text-[10px] tracking-[0.14em] uppercase text-ink-500 mb-4">Scan options</div>
          <div className="space-y-4">
            <Field label="Ignore folders (comma-separated)">
              <textarea
                value={ignoreFolders.join(', ')}
                onChange={(e) => updateList('ignoreFolders', e.target.value)}
                rows={2}
                className={inputCls}
              />
            </Field>
            <Field label="Ignore extensions (comma-separated, no dot)">
              <input
                type="text"
                value={ignoreExtensions.join(', ')}
                onChange={(e) => updateList('ignoreExtensions', e.target.value)}
                className={inputCls}
                placeholder="e.g. tmp, log, bak"
              />
            </Field>
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.includeHidden === 'true'}
                onChange={(e) => update('includeHidden', e.target.checked ? 'true' : 'false')}
                className="w-3.5 h-3.5 accent-ink-900"
              />
              <span className="font-sans text-[13px] text-ink-700">Include hidden files</span>
            </label>
          </div>
        </div>

        {/* Organization */}
        <div className="border-b border-ink-200 pb-6 mb-6">
          <div className="font-sans text-[10px] tracking-[0.14em] uppercase text-ink-500 mb-4">Organization options</div>
          <div className="space-y-4">
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.backupBeforeMove === 'true'}
                onChange={(e) => update('backupBeforeMove', e.target.checked ? 'true' : 'false')}
                className="w-3.5 h-3.5 accent-ink-900 mt-0.5"
              />
              <div>
                <div className="font-sans text-[13px] text-ink-900">Backup before move</div>
                <div className="font-sans text-[11px] text-ink-500 mt-0.5">Log all moves for undo</div>
              </div>
            </label>
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.autoOrganize === 'true'}
                onChange={(e) => update('autoOrganize', e.target.checked ? 'true' : 'false')}
                className="w-3.5 h-3.5 accent-ink-900 mt-0.5"
              />
              <div>
                <div className="font-sans text-[13px] text-ink-900">Auto-organize watched folders</div>
                <div className="font-sans text-[11px] text-ink-500 mt-0.5">Organize new files as they arrive</div>
              </div>
            </label>
          </div>
        </div>

        {/* AI */}
        <div className="border-b border-ink-200 pb-6 mb-6">
          <div className="font-sans text-[10px] tracking-[0.14em] uppercase text-ink-500 mb-4">AI settings</div>
          <Field label={`AI sensitivity — ${Math.round(parseFloat(settings.aiSensitivity || '0.7') * 100)}%`}>
            <input
              type="range"
              min="0" max="1" step="0.05"
              value={settings.aiSensitivity || '0.7'}
              onChange={(e) => update('aiSensitivity', e.target.value)}
              className="w-full accent-ink-900"
            />
            <div className="flex justify-between font-sans text-[11px] text-ink-400 mt-1">
              <span>Conservative</span>
              <span>Aggressive</span>
            </div>
          </Field>
        </div>

        {/* Save */}
        <button
          onClick={save}
          className="flex items-center gap-2 bg-ink-900 text-paper-50 font-sans text-[12px] tracking-[0.05em] uppercase px-6 py-3 hover:bg-ink-800 transition-colors duration-100"
        >
          <Save size={13} />
          {saved ? 'Saved!' : 'Save settings'}
        </button>
      </div>
    </div>
  )
}
