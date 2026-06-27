import type { FileEntry } from './scan'

export interface RuleCondition {
  field: 'extension' | 'size' | 'name' | 'category' | 'age_days'
  operator: 'equals' | 'contains' | 'gt' | 'lt' | 'regex'
  value: string
}

export interface RuleAction {
  type: 'move'
  destination: string
}

export interface Rule {
  id: number
  name: string
  priority: number
  conditions: RuleCondition[]
  action: RuleAction
  enabled: boolean
}

export interface RuleMatch {
  entry: FileEntry
  rule: Rule
  dst: string
}

function matchCondition(entry: FileEntry, condition: RuleCondition): boolean {
  const { field, operator, value } = condition
  let fieldValue: string | number

  switch (field) {
    case 'extension':
      fieldValue = entry.ext.replace(/^\./, '').toLowerCase()
      break
    case 'name':
      fieldValue = entry.name.toLowerCase()
      break
    case 'category':
      fieldValue = entry.category.toLowerCase()
      break
    case 'size':
      fieldValue = entry.size
      break
    case 'age_days': {
      const now = Date.now()
      const modified = new Date(entry.modified).getTime()
      fieldValue = Math.floor((now - modified) / (1000 * 60 * 60 * 24))
      break
    }
    default:
      return false
  }

  switch (operator) {
    case 'equals':
      return String(fieldValue) === value.toLowerCase()
    case 'contains':
      return String(fieldValue).includes(value.toLowerCase())
    case 'gt':
      return Number(fieldValue) > Number(value)
    case 'lt':
      return Number(fieldValue) < Number(value)
    case 'regex':
      try {
        return new RegExp(value, 'i').test(String(fieldValue))
      } catch {
        return false
      }
    default:
      return false
  }
}

export function applyRules(entries: FileEntry[], rules: Rule[]): RuleMatch[] {
  const sorted = [...rules].filter((r) => r.enabled).sort((a, b) => b.priority - a.priority)
  const matches: RuleMatch[] = []

  for (const entry of entries) {
    for (const rule of sorted) {
      const allMatch = rule.conditions.every((c) => matchCondition(entry, c))
      if (allMatch) {
        matches.push({ entry, rule, dst: rule.action.destination })
        break
      }
    }
  }

  return matches
}
