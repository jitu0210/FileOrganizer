import { useState, useEffect } from 'react'
import { Plus, Trash2, FolderOpen, X, ToggleLeft, ToggleRight } from 'lucide-react'

interface Condition { field: string; op: string; value: string }
interface Rule { id: number; name: string; priority: number; conditions_json: string; action_json: string; enabled: number }

const FIELDS = ['extension', 'name', 'size', 'category']
const OPS: Record<string, string[]> = {
  extension: ['equals', 'contains'],
  name: ['contains', 'startsWith', 'endsWith', 'equals'],
  size: ['gt', 'lt'],
  category: ['equals'],
}
const OP_LABELS: Record<string, string> = { equals: 'equals', contains: 'contains', startsWith: 'starts with', endsWith: 'ends with', gt: 'greater than (bytes)', lt: 'less than (bytes)' }

const EMPTY_FORM = { name: '', priority: 10, conditions: [{ field: 'name', op: 'contains', value: '' }] as Condition[], destination: '' }

export default function RulesPage() {
  const [rules, setRules] = useState<Rule[]>([])
  const [showForm, setShowForm] = useState(false)
  const [editId, setEditId] = useState<number | null>(null)
  const [form, setForm] = useState(EMPTY_FORM)

  useEffect(() => { load() }, [])

  async function load() {
    const r = await window.api.rules.getAll()
    setRules(r as Rule[])
  }

  function openCreate() { setForm(EMPTY_FORM); setEditId(null); setShowForm(true) }

  function openEdit(rule: Rule) {
    setForm({
      name: rule.name,
      priority: rule.priority,
      conditions: JSON.parse(rule.conditions_json),
      destination: JSON.parse(rule.action_json).destination || '',
    })
    setEditId(rule.id)
    setShowForm(true)
  }

  async function save() {
    if (!form.name || !form.destination || form.conditions.length === 0) return
    const payload = {
      name: form.name,
      priority: form.priority,
      conditions_json: JSON.stringify(form.conditions),
      action_json: JSON.stringify({ type: 'move', destination: form.destination }),
    }
    if (editId !== null) {
      await window.api.rules.update(editId, payload)
    } else {
      await window.api.rules.create(payload)
    }
    setShowForm(false)
    load()
  }

  async function deleteRule(id: number) {
    await window.api.rules.delete(id)
    load()
  }

  async function toggleRule(rule: Rule) {
    await window.api.rules.update(rule.id, { enabled: rule.enabled ? 0 : 1 })
    load()
  }

  async function pickDestination() {
    const folders = await window.api.dialog.selectFolder()
    if (folders[0]) setForm(f => ({ ...f, destination: folders[0] }))
  }

  function addCondition() { setForm(f => ({ ...f, conditions: [...f.conditions, { field: 'name', op: 'contains', value: '' }] })) }
  function removeCondition(i: number) { setForm(f => ({ ...f, conditions: f.conditions.filter((_, idx) => idx !== i) })) }
  function updateCondition(i: number, patch: Partial<Condition>) {
    setForm(f => ({
      ...f,
      conditions: f.conditions.map((c, idx) => idx === i ? { ...c, ...patch } : c)
    }))
  }

  const inputCls = 'bg-paper-100 border border-ink-200 px-3 py-2 font-sans text-[13px] text-ink-900 focus:outline-none focus:border-ink-900 transition-colors'

  return (
    <div className="flex-1 overflow-auto bg-paper-50">
      <div className="border-b border-ink-200 px-10 py-8 flex items-start justify-between">
        <div>
          <div className="font-sans text-[10px] tracking-[0.14em] uppercase text-ink-500 mb-2">Automation</div>
          <h1 className="font-serif text-3xl font-medium text-ink-900">Organization Rules</h1>
          <p className="font-sans text-[13px] text-ink-500 mt-1">Rules run after the organization engine. The first matching rule wins.</p>
        </div>
        <button onClick={openCreate} className="flex items-center gap-2 bg-ink-900 text-paper-50 font-sans text-[12px] tracking-[0.05em] uppercase px-5 py-3 hover:bg-ink-800 transition-colors mt-1">
          <Plus size={13} /> New rule
        </button>
      </div>

      <div className="px-10 py-8 max-w-2xl space-y-4">
        {/* Form */}
        {showForm && (
          <div className="bg-paper-0 border border-ink-900 p-6 space-y-4">
            <div className="font-sans text-[11px] uppercase tracking-[0.08em] font-medium text-ink-700 mb-2">
              {editId !== null ? 'Edit rule' : 'New rule'}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-sans text-[10px] uppercase tracking-[0.1em] text-ink-500 block mb-1.5">Rule name</label>
                <input className={`${inputCls} w-full`} value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g. Invoices to Finance" />
              </div>
              <div>
                <label className="font-sans text-[10px] uppercase tracking-[0.1em] text-ink-500 block mb-1.5">Priority (0 = first)</label>
                <input type="number" min={0} max={100} className={`${inputCls} w-full`} value={form.priority} onChange={e => setForm(f => ({ ...f, priority: Number(e.target.value) }))} />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="font-sans text-[10px] uppercase tracking-[0.1em] text-ink-500">Conditions (all must match)</label>
                <button onClick={addCondition} className="font-sans text-[11px] text-ink-900 border-b border-ink-900 hover:text-ink-600 transition-colors">+ Add condition</button>
              </div>
              <div className="space-y-2">
                {form.conditions.map((cond, i) => (
                  <div key={i} className="flex gap-2 items-center">
                    <select className={`${inputCls} flex-shrink-0`} value={cond.field} onChange={e => updateCondition(i, { field: e.target.value, op: OPS[e.target.value][0] })}>
                      {FIELDS.map(f => <option key={f} value={f}>{f}</option>)}
                    </select>
                    <select className={`${inputCls} flex-shrink-0`} value={cond.op} onChange={e => updateCondition(i, { op: e.target.value })}>
                      {(OPS[cond.field] || OPS.name).map(op => <option key={op} value={op}>{OP_LABELS[op]}</option>)}
                    </select>
                    <input className={`${inputCls} flex-1`} value={cond.value} onChange={e => updateCondition(i, { value: e.target.value })} placeholder="value" />
                    <button onClick={() => removeCondition(i)} className="text-ink-300 hover:text-ink-900 transition-colors flex-shrink-0"><X size={13} /></button>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <label className="font-sans text-[10px] uppercase tracking-[0.1em] text-ink-500 block mb-1.5">Move to folder</label>
              <div className="flex gap-2">
                <input className={`${inputCls} flex-1`} value={form.destination} onChange={e => setForm(f => ({ ...f, destination: e.target.value }))} placeholder="Destination path" />
                <button onClick={pickDestination} className="flex items-center gap-1.5 border border-ink-200 text-ink-700 font-sans text-[12px] px-3 py-2 hover:border-ink-900 transition-colors flex-shrink-0">
                  <FolderOpen size={12} /> Browse
                </button>
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <button onClick={save} className="bg-ink-900 text-paper-50 font-sans text-[12px] tracking-[0.05em] uppercase px-5 py-2.5 hover:bg-ink-800 transition-colors">
                Save rule
              </button>
              <button onClick={() => setShowForm(false)} className="border border-ink-200 text-ink-700 font-sans text-[12px] tracking-[0.05em] uppercase px-5 py-2.5 hover:border-ink-900 transition-colors">
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* Rule list */}
        {rules.length === 0 && !showForm && (
          <div className="border border-dashed border-ink-300 px-6 py-10 text-center">
            <div className="font-sans text-[13px] text-ink-500 mb-1">No rules yet.</div>
            <div className="font-sans text-[12px] text-ink-400 max-w-sm mx-auto">Rules let you override the default organization based on filename, extension, size, or category.</div>
            <div className="mt-4 font-sans text-[11px] text-ink-400 border border-ink-100 inline-block px-4 py-3 text-left">
              <div className="text-ink-600 font-medium mb-1">Example</div>
              <div>IF name contains "invoice"</div>
              <div className="text-ink-400">→ Move to Finance folder</div>
            </div>
          </div>
        )}

        {rules.map(rule => {
          const conditions: Condition[] = JSON.parse(rule.conditions_json)
          const action = JSON.parse(rule.action_json)
          return (
            <div key={rule.id} className={`bg-paper-0 border ${rule.enabled ? 'border-ink-200' : 'border-ink-100'} p-5`}>
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="font-sans text-[13px] font-medium text-ink-900">{rule.name}</span>
                    <span className="font-sans text-[10px] tracking-[0.06em] uppercase border border-ink-200 px-2 py-0.5 text-ink-500 rounded-full">
                      priority {rule.priority}
                    </span>
                    {!rule.enabled && <span className="font-sans text-[10px] text-ink-400 uppercase tracking-wider">disabled</span>}
                  </div>
                  <div className="space-y-0.5 mb-2">
                    {conditions.map((c, i) => (
                      <div key={i} className="font-sans text-[12px] text-ink-600">
                        IF <span className="text-ink-900">{c.field}</span> {OP_LABELS[c.op]} <span className="text-ink-900">"{c.value}"</span>
                      </div>
                    ))}
                  </div>
                  <div className="font-sans text-[12px] text-ink-500 truncate">→ {action.destination}</div>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <button onClick={() => toggleRule(rule)} className="text-ink-400 hover:text-ink-900 transition-colors">
                    {rule.enabled ? <ToggleRight size={18} /> : <ToggleLeft size={18} />}
                  </button>
                  <button onClick={() => openEdit(rule)} className="font-sans text-[11px] uppercase tracking-wider border border-ink-200 text-ink-700 px-2.5 py-1 hover:border-ink-900 transition-colors">Edit</button>
                  <button onClick={() => deleteRule(rule.id)} className="font-sans text-[11px] uppercase tracking-wider border border-ink-200 text-ink-700 px-2.5 py-1 hover:bg-ink-900 hover:text-paper-50 hover:border-ink-900 transition-colors">
                    <Trash2 size={11} />
                  </button>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
