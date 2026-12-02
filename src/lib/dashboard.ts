import config from '@payload-config'
import { getPayload } from 'payload'
import type { AppUser } from '@/lib/app-auth'
import { relativeTime } from '@/lib/format'
import type {
  AiChangeRequest,
  IntegrationGrant,
  Project,
  Task,
  Workspace,
  WorkspaceDatabase,
  WorkspacePage,
} from '@/payload-types'

type IconName =
  | 'projects'
  | 'tasks'
  | 'pages'
  | 'database'
  | 'spark'
  | 'integration'
  | 'users'
  | 'chart'
  | 'clock'

export type DashboardMetric = {
  label: string
  value: string
  detail: string
  icon: IconName
}

export type DashboardActivity = {
  id: string
  icon: IconName
  text: string
  time: string
}

export type WorkspaceDashboardData = {
  metrics: DashboardMetric[]
  projects: Project[]
  tasks: Task[]
  activity: DashboardActivity[]
  counts: {
    projects: number
    openTasks: number
    completedTasks: number
    pages: number
    databases: number
  }
  pendingRequests: AiChangeRequest[]
  awaitingGeneration: boolean
  projectBreakdown: { onTrack: number; complete: number; blocked: number }
}

export const taskStatusLabels: Record<Task['status'], string> = {
  inbox: 'Inbox',
  next: 'Next up',
  'in-progress': 'In progress',
  blocked: 'Blocked',
  done: 'Done',
}

export const projectStatusLabels: Record<Project['status'], string> = {
  planned: 'Planned',
  active: 'Active',
  blocked: 'Blocked',
  complete: 'Complete',
  archived: 'Archived',
}

const relationID = (value: unknown) => {
  if (!value) return ''
  if (typeof value === 'object' && value !== null && 'id' in value) {
    return String((value as { id?: unknown }).id ?? '')
  }
  return String(value)
}

/**
 * Everything the dashboard shows comes from documents scoped to this one
 * workspace. There is no shared or global fallback data.
 */
export async function getWorkspaceDashboard(
  workspace: Workspace,
  user: AppUser,
): Promise<WorkspaceDashboardData> {
  const payload = await getPayload({ config })
  const scoped = { workspace: { equals: workspace.id } }

  const [projects, tasks, pages, databases, requests, grants] = await Promise.all([
    payload.find({
      collection: 'projects',
      where: scoped,
      overrideAccess: false,
      user,
      sort: '-updatedAt',
      limit: 100,
      depth: 0,
    }),
    payload.find({
      collection: 'tasks',
      where: scoped,
      overrideAccess: false,
      user,
      sort: 'dueDate',
      limit: 200,
      depth: 1,
    }),
    payload.find({
      collection: 'workspace-pages',
      where: scoped,
      overrideAccess: false,
      user,
      sort: '-updatedAt',
      limit: 4,
      depth: 0,
    }),
    payload.find({
      collection: 'workspace-databases',
      where: scoped,
      overrideAccess: false,
      user,
      sort: '-updatedAt',
      limit: 4,
      depth: 0,
    }),
    payload.find({
      collection: 'ai-change-requests',
      where: { ...scoped, status: { not_equals: 'applied' } },
      overrideAccess: false,
      user,
      sort: '-createdAt',
      limit: 5,
      depth: 0,
    }),
    payload.find({
      collection: 'integration-grants',
      where: { ...scoped, enabled: { equals: true } },
      overrideAccess: false,
      user,
      limit: 100,
      depth: 1,
    }),
  ])

  const openTasks = tasks.docs.filter((task) => task.status !== 'done')
  const completedTasks = tasks.docs.length - openTasks.length
  const completion = tasks.docs.length
    ? Math.round((completedTasks / tasks.docs.length) * 100)
    : 0

  const connectedGrants = grants.docs.filter((grant) => {
    const integration = (grant as IntegrationGrant).integration
    return typeof integration === 'object' && integration !== null && integration.status === 'connected'
  })

  const members = workspace.members ?? []

  const metrics: DashboardMetric[] = [
    {
      label: 'Active projects',
      value: String(projects.docs.filter((project) => project.status === 'active').length),
      detail: `${projects.docs.length} total`,
      icon: 'projects',
    },
    {
      label: 'Open tasks',
      value: String(openTasks.length),
      detail: `${completion}% complete`,
      icon: 'tasks',
    },
    {
      label: 'Workspace members',
      value: String(members.length),
      detail: workspace.businessProfile?.teamSize
        ? `${workspace.businessProfile.teamSize} people in the business`
        : 'Invite your team',
      icon: 'users',
    },
    {
      label: 'Connected tools',
      value: String(connectedGrants.length),
      detail: connectedGrants.length ? 'Granted to this workspace' : 'None granted yet',
      icon: 'integration',
    },
  ]

  const activity: DashboardActivity[] = [
    ...projects.docs.slice(0, 3).map((project) => ({
      id: `project-${project.id}`,
      icon: 'projects' as IconName,
      text: `${project.name} is ${projectStatusLabels[project.status].toLowerCase()}`,
      time: relativeTime(project.updatedAt),
      when: project.updatedAt,
    })),
    ...tasks.docs.slice(0, 4).map((task) => ({
      id: `task-${task.id}`,
      icon: 'tasks' as IconName,
      text: `${task.title} · ${taskStatusLabels[task.status].toLowerCase()}`,
      time: relativeTime(task.updatedAt),
      when: task.updatedAt,
    })),
    ...pages.docs.slice(0, 2).map((page) => ({
      id: `page-${page.id}`,
      icon: 'pages' as IconName,
      text: `Page “${page.title}” updated`,
      time: relativeTime(page.updatedAt),
      when: page.updatedAt,
    })),
    ...databases.docs.slice(0, 2).map((database) => ({
      id: `database-${database.id}`,
      icon: 'database' as IconName,
      text: `Database “${database.name}” updated`,
      time: relativeTime(database.updatedAt),
      when: database.updatedAt,
    })),
  ]
    .sort((a, b) => new Date(b.when).getTime() - new Date(a.when).getTime())
    .slice(0, 5)
    .map(({ when: _when, ...item }) => item)

  return {
    metrics,
    projects: projects.docs,
    tasks: tasks.docs
      .filter((task) => task.status !== 'done')
      .sort((a, b) => String(a.dueDate ?? '9999').localeCompare(String(b.dueDate ?? '9999')))
      .slice(0, 5),
    activity,
    counts: {
      projects: projects.docs.length,
      openTasks: openTasks.length,
      completedTasks,
      pages: pages.totalDocs,
      databases: databases.totalDocs,
    },
    pendingRequests: requests.docs,
    awaitingGeneration: workspace.generationStatus !== 'ready',
    projectBreakdown: {
      onTrack: projects.docs.filter((project) => project.status === 'active' || project.status === 'planned')
        .length,
      complete: projects.docs.filter((project) => project.status === 'complete').length,
      blocked: projects.docs.filter((project) => project.status === 'blocked').length,
    },
  }
}

export type WorkspaceRecord =
  | Project
  | Task
  | WorkspacePage
  | WorkspaceDatabase
  | AiChangeRequest

export { relationID as recordRelationID }
