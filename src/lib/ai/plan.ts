export type PlanPageKind = 'document' | 'dashboard' | 'wiki' | 'brief'
export type PlanDatabaseType = 'table' | 'board' | 'calendar' | 'gallery' | 'timeline'
export type PlanProjectStatus = 'planned' | 'active' | 'blocked' | 'complete' | 'archived'
export type PlanTaskStatus = 'inbox' | 'next' | 'in-progress' | 'blocked' | 'done'
export type PlanTaskPriority = 'low' | 'medium' | 'high' | 'urgent'
export type PlanChangeKind = 'workspace-generation' | 'page' | 'database' | 'project' | 'task' | 'other'

export type PlanPage = {
  title: string
  kind: PlanPageKind
  body?: string
}

export type PlanDatabase = {
  name: string
  databaseType: PlanDatabaseType
  fields: { name: string; type: string }[]
}

export type PlanProject = {
  name: string
  summary?: string
  status: PlanProjectStatus
  progress?: number
}

export type PlanTask = {
  title: string
  status: PlanTaskStatus
  priority: PlanTaskPriority
  projectName?: string
  notes?: string
}

export type GenerationPlan = {
  summary: string
  pages: PlanPage[]
  databases: PlanDatabase[]
  projects: PlanProject[]
  tasks: PlanTask[]
}

export const emptyPlan = (summary: string): GenerationPlan => ({
  summary,
  pages: [],
  databases: [],
  projects: [],
  tasks: [],
})

const text = (value: unknown, max: number) =>
  typeof value === 'string' ? value.trim().slice(0, max) : ''

const oneOf = <T extends string>(value: unknown, allowed: readonly T[], fallback: T): T =>
  allowed.includes(value as T) ? (value as T) : fallback

const pageKinds: readonly PlanPageKind[] = ['document', 'dashboard', 'wiki', 'brief']
const databaseTypes: readonly PlanDatabaseType[] = ['table', 'board', 'calendar', 'gallery', 'timeline']
const projectStatuses: readonly PlanProjectStatus[] = ['planned', 'active', 'blocked', 'complete', 'archived']
const taskStatuses: readonly PlanTaskStatus[] = ['inbox', 'next', 'in-progress', 'blocked', 'done']
const taskPriorities: readonly PlanTaskPriority[] = ['low', 'medium', 'high', 'urgent']

export function planChangeKind(kind: PlanChangeKind | undefined): PlanChangeKind {
  return kind ?? 'other'
}

/**
 * Validate a proposed plan coming from a form or a provider before anything is
 * written. Returns null when the payload is not a usable plan.
 */
export function normalizePlan(input: unknown): GenerationPlan | null {
  if (!input || typeof input !== 'object') return null

  const raw = input as Record<string, unknown>
  const summary = text(raw.summary, 240) || 'Proposed workspace change'

  const pages = Array.isArray(raw.pages)
    ? raw.pages
        .map((page): PlanPage | null => {
          if (!page || typeof page !== 'object') return null
          const entry = page as Record<string, unknown>
          const title = text(entry.title, 160)
          if (!title) return null
          return {
            title,
            kind: oneOf(entry.kind, pageKinds, 'document'),
            body: text(entry.body, 4000) || undefined,
          }
        })
        .filter((page): page is PlanPage => Boolean(page))
        .slice(0, 20)
    : []

  const databases = Array.isArray(raw.databases)
    ? raw.databases
        .map((database): PlanDatabase | null => {
          if (!database || typeof database !== 'object') return null
          const entry = database as Record<string, unknown>
          const name = text(entry.name, 160)
          if (!name) return null

          const fields = Array.isArray(entry.fields)
            ? entry.fields
                .map((field) => {
                  if (typeof field === 'string') {
                    const fieldName = text(field, 60)
                    return fieldName ? { name: fieldName, type: 'text' } : null
                  }
                  if (!field || typeof field !== 'object') return null
                  const fieldEntry = field as Record<string, unknown>
                  const fieldName = text(fieldEntry.name, 60)
                  return fieldName
                    ? { name: fieldName, type: text(fieldEntry.type, 40) || 'text' }
                    : null
                })
                .filter((field): field is { name: string; type: string } => Boolean(field))
                .slice(0, 40)
            : []

          return {
            name,
            databaseType: oneOf(entry.databaseType, databaseTypes, 'table'),
            fields: fields.length ? fields : [{ name: 'Name', type: 'text' }],
          }
        })
        .filter((database): database is PlanDatabase => Boolean(database))
        .slice(0, 10)
    : []

  const projects = Array.isArray(raw.projects)
    ? raw.projects
        .map((project): PlanProject | null => {
          if (!project || typeof project !== 'object') return null
          const entry = project as Record<string, unknown>
          const name = text(entry.name, 160)
          if (!name) return null
          const progress = Number(entry.progress)
          return {
            name,
            summary: text(entry.summary, 2000) || undefined,
            status: oneOf(entry.status, projectStatuses, 'planned'),
            progress: Number.isFinite(progress) ? Math.min(100, Math.max(0, Math.round(progress))) : 0,
          }
        })
        .filter((project): project is PlanProject => Boolean(project))
        .slice(0, 20)
    : []

  const tasks = Array.isArray(raw.tasks)
    ? raw.tasks
        .map((task): PlanTask | null => {
          if (!task || typeof task !== 'object') return null
          const entry = task as Record<string, unknown>
          const title = text(entry.title, 240)
          if (!title) return null
          return {
            title,
            status: oneOf(entry.status, taskStatuses, 'inbox'),
            priority: oneOf(entry.priority, taskPriorities, 'medium'),
            projectName: text(entry.projectName, 160) || undefined,
            notes: text(entry.notes, 4000) || undefined,
          }
        })
        .filter((task): task is PlanTask => Boolean(task))
        .slice(0, 60)
    : []

  if (!pages.length && !databases.length && !projects.length && !tasks.length) return null

  return { summary, pages, databases, projects, tasks }
}

export function planItemCount(plan: GenerationPlan) {
  return plan.pages.length + plan.databases.length + plan.projects.length + plan.tasks.length
}

export function planSummaryLine(plan: GenerationPlan) {
  const parts = [
    plan.projects.length ? `${plan.projects.length} project${plan.projects.length === 1 ? '' : 's'}` : '',
    plan.tasks.length ? `${plan.tasks.length} task${plan.tasks.length === 1 ? '' : 's'}` : '',
    plan.pages.length ? `${plan.pages.length} page${plan.pages.length === 1 ? '' : 's'}` : '',
    plan.databases.length
      ? `${plan.databases.length} database${plan.databases.length === 1 ? '' : 's'}`
      : '',
  ].filter(Boolean)

  return parts.length ? `Creates ${parts.join(' · ')}` : 'Nothing to apply'
}
