export const workspaceModuleKeys = [
  'dashboard',
  'pages',
  'databases',
  'projects',
  'tasks',
  'assistant',
] as const

export type WorkspaceModuleKey = (typeof workspaceModuleKeys)[number]

export type WorkspaceModule = {
  key: WorkspaceModuleKey
  label: string
  description: string
  /** Appended to `/w/<slug>` to reach the module. */
  path: string
  icon: 'home' | 'pages' | 'database' | 'projects' | 'tasks' | 'spark'
}

export const workspaceModuleCatalog: WorkspaceModule[] = [
  {
    key: 'dashboard',
    label: 'Home',
    description: 'Workspace overview with live project, task and activity data.',
    path: '',
    icon: 'home',
  },
  {
    key: 'pages',
    label: 'My pages',
    description: 'Documents, briefs and wiki pages stored on this workspace.',
    path: '/pages',
    icon: 'pages',
  },
  {
    key: 'databases',
    label: 'Databases',
    description: 'Structured records with their own field schema and views.',
    path: '/databases',
    icon: 'database',
  },
  {
    key: 'projects',
    label: 'Projects',
    description: 'Delivery work with owners, status and progress.',
    path: '/projects',
    icon: 'projects',
  },
  {
    key: 'tasks',
    label: 'Tasks',
    description: 'Execution queue across every project in this workspace.',
    path: '/tasks',
    icon: 'tasks',
  },
  {
    key: 'assistant',
    label: 'Ocivo assistant',
    description: 'Propose changes, review the plan, then apply it to real records.',
    path: '/assistant',
    icon: 'spark',
  },
]

export type WorkspaceModuleRow = {
  key?: WorkspaceModuleKey | string | null
  enabled?: boolean | null
}

export const defaultWorkspaceModules = workspaceModuleKeys.map((key) => ({
  key,
  enabled: true,
}))

/** Module keys that are switched on for a workspace, falling back to all modules. */
export function enabledModuleKeys(rows: WorkspaceModuleRow[] | null | undefined): WorkspaceModuleKey[] {
  if (!rows || rows.length === 0) return [...workspaceModuleKeys]

  return rows
    .filter((row) => row.enabled !== false)
    .map((row) => row.key)
    .filter((key): key is WorkspaceModuleKey =>
      Boolean(key) && (workspaceModuleKeys as readonly string[]).includes(String(key)),
    )
}

export function workspaceModuleHref(slug: string, module: WorkspaceModule) {
  return `/w/${slug}${module.path}`
}

export function isModuleEnabled(
  modules: WorkspaceModuleRow[] | null | undefined,
  key: WorkspaceModuleKey,
) {
  return enabledModuleKeys(modules).includes(key)
}
