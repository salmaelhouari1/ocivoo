'use server'

import config from '@payload-config'
import { redirect } from 'next/navigation'
import { getPayload } from 'payload'
import { buildPlanFromProfile, applyGenerationPlan, createChangeRequest, planFromChangeRequest, setChangeRequestStatus } from '@/lib/ai/generation'
import type { GenerationPlan, PlanChangeKind } from '@/lib/ai/plan'
import {
  businessProfileErrors,
  businessProfileSummary,
  readBusinessProfile,
} from '@/lib/business-profile'
import { requireWorkspace } from '@/lib/workspace-context'
import { canManageWorkspace, memberUserID, type WorkspaceRole } from '@/lib/workspaces'
import { defaultWorkspaceModules, workspaceModuleKeys, type WorkspaceModuleKey } from '@/lib/workspace-modules'
import type { AiChangeRequest, Task } from '@/payload-types'

const slugOf = (formData: FormData) => String(formData.get('slug') ?? '')

const text = (formData: FormData, key: string, max: number) => {
  const value = formData.get(key)
  return typeof value === 'string' ? value.trim().slice(0, max) : ''
}

const oneOf = <T extends string>(value: unknown, allowed: readonly T[], fallback: T): T =>
  allowed.includes(value as T) ? (value as T) : fallback

const dateOrNull = (value: FormDataEntryValue | null) => {
  if (typeof value !== 'string' || !value.trim()) return null
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date.toISOString()
}

const projectStatuses = ['planned', 'active', 'blocked', 'complete', 'archived'] as const
const taskStatuses: readonly Task['status'][] = ['inbox', 'next', 'in-progress', 'blocked', 'done']
const taskPriorities: readonly Task['priority'][] = ['low', 'medium', 'high', 'urgent']
const pageKinds = ['document', 'dashboard', 'wiki', 'brief'] as const
const databaseTypes = ['table', 'board', 'calendar', 'gallery', 'timeline'] as const
const memberRoles: readonly WorkspaceRole[] = ['owner', 'admin', 'member', 'viewer']

export async function createProjectAction(formData: FormData) {
  const { user, workspace } = await requireWorkspace(slugOf(formData))
  const base = `/w/${workspace.slug}`
  const name = text(formData, 'name', 160)

  if (name.length < 2) redirect(`${base}/projects?error=name`)

  const payload = await getPayload({ config })
  const progress = Number(formData.get('progress'))

  await payload.create({
    collection: 'projects',
    data: {
      workspace: workspace.id,
      name,
      summary: text(formData, 'summary', 2000),
      status: oneOf(formData.get('status'), projectStatuses, 'planned'),
      progress: Number.isFinite(progress) ? Math.min(100, Math.max(0, Math.round(progress))) : 0,
      dueDate: dateOrNull(formData.get('dueDate')),
      owners: [user.id],
    },
    overrideAccess: false,
    user,
  })

  redirect(`${base}/projects`)
}

export async function updateProjectStatusAction(formData: FormData) {
  const { user, workspace } = await requireWorkspace(slugOf(formData))
  const id = text(formData, 'id', 64)
  if (!id) redirect(`/w/${workspace.slug}/projects`)

  const payload = await getPayload({ config })
  const status = oneOf(formData.get('status'), projectStatuses, 'planned')
  const progress = Number(formData.get('progress'))

  await payload.update({
    collection: 'projects',
    id,
    data: {
      status,
      progress: Number.isFinite(progress)
        ? Math.min(100, Math.max(0, Math.round(progress)))
        : status === 'complete'
          ? 100
          : undefined,
    },
    overrideAccess: false,
    user,
  })

  redirect(`/w/${workspace.slug}/projects`)
}

export async function createTaskAction(formData: FormData) {
  const { user, workspace } = await requireWorkspace(slugOf(formData))
  const base = `/w/${workspace.slug}`
  const title = text(formData, 'title', 240)

  if (title.length < 2) redirect(`${base}/tasks?error=title`)

  const payload = await getPayload({ config })
  const projectID = Number(text(formData, 'project', 64))
  let project: number | undefined

  if (Number.isFinite(projectID) && projectID > 0) {
    try {
      const related = await payload.findByID({
        collection: 'projects',
        id: projectID,
        overrideAccess: false,
        user,
        depth: 0,
      })
      project = related.id
    } catch {
      project = undefined
    }
  }

  await payload.create({
    collection: 'tasks',
    data: {
      workspace: workspace.id,
      title,
      project,
      status: oneOf(formData.get('status'), taskStatuses, 'inbox'),
      priority: oneOf(formData.get('priority'), taskPriorities, 'medium'),
      dueDate: dateOrNull(formData.get('dueDate')),
      assignee: user.id,
      notes: text(formData, 'notes', 4000),
    },
    overrideAccess: false,
    user,
  })

  redirect(`${base}/tasks`)
}

export async function updateTaskStatusAction(formData: FormData) {
  const { user, workspace } = await requireWorkspace(slugOf(formData))
  const id = text(formData, 'id', 64)
  if (!id) redirect(`/w/${workspace.slug}/tasks`)

  const payload = await getPayload({ config })

  await payload.update({
    collection: 'tasks',
    id,
    data: { status: oneOf(formData.get('status'), taskStatuses, 'inbox') },
    overrideAccess: false,
    user,
  })

  redirect(`/w/${workspace.slug}/tasks`)
}

export async function createPageAction(formData: FormData) {
  const { user, workspace } = await requireWorkspace(slugOf(formData))
  const base = `/w/${workspace.slug}`
  const title = text(formData, 'title', 160)

  if (title.length < 2) redirect(`${base}/pages?error=title`)

  const payload = await getPayload({ config })
  const body = text(formData, 'body', 4000)

  await payload.create({
    collection: 'workspace-pages',
    data: {
      workspace: workspace.id,
      title,
      kind: oneOf(formData.get('kind'), pageKinds, 'document'),
      content: body ? { blocks: [{ type: 'paragraph', text: body }] } : undefined,
    },
    overrideAccess: false,
    user,
  })

  redirect(`${base}/pages`)
}

export async function togglePageFavoriteAction(formData: FormData) {
  const { user, workspace } = await requireWorkspace(slugOf(formData))
  const id = text(formData, 'id', 64)
  if (!id) redirect(`/w/${workspace.slug}/pages`)

  const payload = await getPayload({ config })
  const page = await payload.findByID({
    collection: 'workspace-pages',
    id,
    overrideAccess: false,
    user,
    depth: 0,
  })

  await payload.update({
    collection: 'workspace-pages',
    id,
    data: { favorite: page.favorite !== true },
    overrideAccess: false,
    user,
  })

  redirect(`/w/${workspace.slug}/pages`)
}

export async function createDatabaseAction(formData: FormData) {
  const { user, workspace } = await requireWorkspace(slugOf(formData))
  const base = `/w/${workspace.slug}`
  const name = text(formData, 'name', 160)

  if (name.length < 2) redirect(`${base}/databases?error=name`)

  const payload = await getPayload({ config })
  const fields = text(formData, 'fields', 600)
    .split(',')
    .map((field) => field.trim().slice(0, 60))
    .filter(Boolean)
    .slice(0, 30)

  await payload.create({
    collection: 'workspace-databases',
    data: {
      workspace: workspace.id,
      name,
      databaseType: oneOf(formData.get('databaseType'), databaseTypes, 'table'),
      schema: {
        fields: (fields.length ? fields : ['Name']).map((field) => ({
          name: field,
          type: 'text',
        })),
      },
      views: { default: oneOf(formData.get('databaseType'), databaseTypes, 'table') },
    },
    overrideAccess: false,
    user,
  })

  redirect(`${base}/databases`)
}

export async function saveWorkspaceSettingsAction(formData: FormData) {
  const { user, workspace, role } = await requireWorkspace(slugOf(formData))
  const base = `/w/${workspace.slug}`

  if (!canManageWorkspace(role)) redirect(`${base}/settings?error=permission`)

  const input = readBusinessProfile(formData)
  const errors = businessProfileErrors(input)
  if (errors.length > 0) redirect(`${base}/settings?error=${encodeURIComponent(errors[0] ?? 'invalid')}`)

  const selected = new Set(
    formData
      .getAll('modules')
      .map((value) => String(value))
      .filter((value): value is WorkspaceModuleKey =>
        (workspaceModuleKeys as readonly string[]).includes(value),
      ),
  )

  if (selected.size === 0) selected.add('dashboard')

  const modules = defaultWorkspaceModules.map((module) => ({
    key: module.key,
    enabled: selected.has(module.key as WorkspaceModuleKey),
  }))

  const payload = await getPayload({ config })

  await payload.update({
    collection: 'workspaces',
    id: workspace.id,
    data: {
      name: input.businessName,
      summary: businessProfileSummary(input),
      businessProfile: {
        description: input.description,
        industry: input.industry,
        businessModel: input.businessModel,
        productsAndServices: input.productsAndServices,
        objectives: input.objectives,
        teamSize: input.teamSize,
        dailyChallenges: input.dailyChallenges,
        managementNeeds: input.managementNeeds,
      },
      modules,
      aiContext: {
        instructions: text(formData, 'aiInstructions', 4000),
        glossary: text(formData, 'aiGlossary', 4000),
      },
    },
    overrideAccess: false,
    user,
  })

  redirect(`${base}/settings?saved=1`)
}

export async function setWorkspaceArchivedAction(formData: FormData) {
  const { user, workspace, role } = await requireWorkspace(slugOf(formData))
  const base = `/w/${workspace.slug}`

  if (!canManageWorkspace(role)) redirect(`${base}/settings?error=permission`)

  const archived = String(formData.get('archived') ?? 'false') === 'true'
  const payload = await getPayload({ config })

  await payload.update({
    collection: 'workspaces',
    id: workspace.id,
    data: { archived },
    overrideAccess: false,
    user,
  })

  redirect(archived ? '/workspaces' : base)
}

export async function addMemberAction(formData: FormData) {
  const { user, workspace, role } = await requireWorkspace(slugOf(formData))
  const base = `/w/${workspace.slug}`

  if (!canManageWorkspace(role)) redirect(`${base}/settings?error=permission`)

  const email = text(formData, 'email', 320).toLowerCase()
  if (!email.includes('@')) redirect(`${base}/settings?error=email`)

  const payload = await getPayload({ config })
  const found = await payload.find({
    collection: 'users',
    where: { email: { equals: email } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })

  const invitee = found.docs[0]
  if (!invitee) redirect(`${base}/settings?error=no-user`)

  const members = (workspace.members ?? []).map((member) => ({
    user: memberUserID(member) ?? undefined,
    role: member.role,
  }))

  if (members.some((member) => member.user === invitee.id)) {
    redirect(`${base}/settings?error=already-member`)
  }

  members.push({ user: invitee.id, role: 'member' })

  await payload.update({
    collection: 'workspaces',
    id: workspace.id,
    data: { members },
    overrideAccess: true,
  })

  redirect(`${base}/settings?invited=1`)
}

export async function updateMemberRoleAction(formData: FormData) {
  const { workspace, role } = await requireWorkspace(slugOf(formData))
  const base = `/w/${workspace.slug}`

  if (!canManageWorkspace(role)) redirect(`${base}/settings?error=permission`)

  const memberID = text(formData, 'member', 64)
  const nextRole = oneOf(formData.get('role'), memberRoles, 'member')

  if (!memberID) redirect(`${base}/settings?error=member`)

  const payload = await getPayload({ config })
  const members = (workspace.members ?? []).map((member) => ({
    user: memberUserID(member) ?? undefined,
    role: member.role,
  }))

  const target = members.find((member) => member.user === Number(memberID))
  if (!target || target.role === 'owner') redirect(`${base}/settings?error=owner`)

  await payload.update({
    collection: 'workspaces',
    id: workspace.id,
    data: {
      members: members.map((member) =>
        member.user === Number(memberID) ? { ...member, role: nextRole } : member,
      ),
    },
    overrideAccess: true,
  })

  redirect(`${base}/settings?saved=1`)
}

export async function removeMemberAction(formData: FormData) {
  const { workspace, role } = await requireWorkspace(slugOf(formData))
  const base = `/w/${workspace.slug}`

  if (!canManageWorkspace(role)) redirect(`${base}/settings?error=permission`)

  const memberID = text(formData, 'member', 64)
  const members = (workspace.members ?? []).map((member) => ({
    user: memberUserID(member) ?? undefined,
    role: member.role,
  }))

  const target = members.find((member) => member.user === Number(memberID))
  if (!target || target.role === 'owner') redirect(`${base}/settings?error=owner`)

  const payload = await getPayload({ config })

  await payload.update({
    collection: 'workspaces',
    id: workspace.id,
    data: { members: members.filter((member) => member.user !== Number(memberID)) },
    overrideAccess: true,
  })

  redirect(`${base}/settings?saved=1`)
}

const intentChangeKinds: Record<string, PlanChangeKind> = {
  'generate-structure': 'workspace-generation',
  'add-project': 'project',
  'add-task': 'task',
  'add-page': 'page',
  'add-database': 'database',
}

/**
 * Build a concrete, validated plan from the assistant composer fields. The plan
 * is what gets stored on the change request, so applying it never depends on
 * re-reading free text.
 */
function planForIntent(intent: string, formData: FormData, fallback: GenerationPlan): GenerationPlan | null {
  if (intent === 'generate-structure') return fallback

  if (intent === 'add-project') {
    const name = text(formData, 'projectName', 160)
    if (name.length < 2) return null
    return {
      summary: `Add project “${name}”`,
      pages: [],
      databases: [],
      projects: [
        {
          name,
          summary: text(formData, 'projectSummary', 2000) || undefined,
          status: oneOf(formData.get('projectStatus'), projectStatuses, 'planned'),
          progress: 0,
        },
      ],
      tasks: [],
    }
  }

  if (intent === 'add-task') {
    const title = text(formData, 'taskTitle', 240)
    if (title.length < 2) return null
    const projectName = text(formData, 'projectName', 160)
    return {
      summary: `Add task “${title}”`,
      pages: [],
      databases: [],
      projects: [],
      tasks: [
        {
          title,
          status: oneOf(formData.get('taskStatus'), taskStatuses, 'inbox'),
          priority: oneOf(formData.get('taskPriority'), taskPriorities, 'medium'),
          projectName: projectName || undefined,
          notes: text(formData, 'taskNotes', 4000) || undefined,
        },
      ],
    }
  }

  if (intent === 'add-page') {
    const title = text(formData, 'pageTitle', 160)
    if (title.length < 2) return null
    return {
      summary: `Add page “${title}”`,
      pages: [
        {
          title,
          kind: oneOf(formData.get('pageKind'), pageKinds, 'document'),
          body: text(formData, 'pageBody', 4000) || undefined,
        },
      ],
      databases: [],
      projects: [],
      tasks: [],
    }
  }

  if (intent === 'add-database') {
    const name = text(formData, 'databaseName', 160)
    if (name.length < 2) return null
    const fields = text(formData, 'databaseFields', 600)
      .split(',')
      .map((field) => field.trim())
      .filter(Boolean)
      .map((field) => ({ name: field, type: 'text' }))

    return {
      summary: `Add database “${name}”`,
      pages: [],
      databases: [
        {
          name,
          databaseType: oneOf(formData.get('databaseType'), databaseTypes, 'table'),
          fields: fields.length ? fields : [{ name: 'Name', type: 'text' }],
        },
      ],
      projects: [],
      tasks: [],
    }
  }

  return null
}

export async function createChangeRequestAction(formData: FormData) {
  const { user, workspace } = await requireWorkspace(slugOf(formData))
  const base = `/w/${workspace.slug}`
  const intent = String(formData.get('intent') ?? 'generate-structure')
  const plan = planForIntent(intent, formData, buildPlanFromProfile(workspace))

  if (!plan) redirect(`${base}/assistant?error=invalid`)

  const request = await createChangeRequest({
    workspace,
    user,
    prompt: text(formData, 'prompt', 8000) || plan.summary,
    kind: intentChangeKinds[intent] ?? 'other',
    plan,
  })

  await setChangeRequestStatus(request.id, 'awaiting-confirmation')
  redirect(`${base}/assistant?request=${request.id}`)
}

export async function applyChangeRequestAction(formData: FormData) {
  const { user, workspace } = await requireWorkspace(slugOf(formData))
  const base = `/w/${workspace.slug}`
  const requestID = text(formData, 'request', 64)
  if (!requestID) redirect(`${base}/assistant?error=request`)

  const payload = await getPayload({ config })
  let request: AiChangeRequest

  try {
    request = await payload.findByID({
      collection: 'ai-change-requests',
      id: requestID,
      overrideAccess: false,
      user,
      depth: 0,
    })
  } catch {
    redirect(`${base}/assistant?error=request`)
  }

  const requestWorkspaceID =
    typeof request.workspace === 'object' && request.workspace !== null
      ? String(request.workspace.id)
      : String(request.workspace)

  if (requestWorkspaceID !== String(workspace.id) || request.status === 'applied') {
    redirect(`${base}/assistant?error=request`)
  }

  const plan = planFromChangeRequest(request)
  if (!plan) {
    await setChangeRequestStatus(requestID, 'failed', { errorMessage: 'Plan could not be read' })
    redirect(`${base}/assistant?error=plan`)
  }

  let applied: { pages: number; databases: number; projects: number; tasks: number } | null = null
  let failure = ''

  try {
    applied = await applyGenerationPlan({
      workspace,
      plan,
      user,
      markGenerated: request.kind === 'workspace-generation',
    })
    await setChangeRequestStatus(requestID, 'applied', { appliedAt: new Date().toISOString() })
  } catch (error) {
    failure = error instanceof Error ? error.message.slice(0, 500) : 'Apply failed'
    await setChangeRequestStatus(requestID, 'failed', { errorMessage: failure })
  }

  if (!applied) {
    redirect(`${base}/assistant?error=${encodeURIComponent(failure || 'apply')}`)
  }

  const total = applied.pages + applied.databases + applied.projects + applied.tasks
  redirect(`${base}/assistant?applied=${total}`)
}

export async function rejectChangeRequestAction(formData: FormData) {
  const { user, workspace } = await requireWorkspace(slugOf(formData))
  const base = `/w/${workspace.slug}`
  const requestID = text(formData, 'request', 64)
  if (!requestID) redirect(`${base}/assistant`)

  const payload = await getPayload({ config })

  try {
    const request = await payload.findByID({
      collection: 'ai-change-requests',
      id: requestID,
      overrideAccess: false,
      user,
      depth: 0,
    })

    const requestWorkspaceID =
      typeof request.workspace === 'object' && request.workspace !== null
        ? String(request.workspace.id)
        : String(request.workspace)

    if (requestWorkspaceID === String(workspace.id)) {
      await setChangeRequestStatus(requestID, 'rejected')
    }
  } catch {
    redirect(`${base}/assistant?error=request`)
  }

  redirect(`${base}/assistant?rejected=1`)
}

/**
 * Generate the starter structure from this workspace's own business profile and
 * write it as real documents, keeping an applied change request as the audit
 * trail.
 */
export async function generateStructureAction(formData: FormData) {
  const { user, workspace } = await requireWorkspace(slugOf(formData))
  const base = `/w/${workspace.slug}`
  const plan = buildPlanFromProfile(workspace)

  const request = await createChangeRequest({
    workspace,
    user,
    prompt: `Generate the workspace structure for ${workspace.name} from the saved business profile.`,
    kind: 'workspace-generation',
    plan,
  })

  let applied: { pages: number; databases: number; projects: number; tasks: number } | null = null
  let failure = ''

  try {
    applied = await applyGenerationPlan({ workspace, plan, user, markGenerated: true })
    await setChangeRequestStatus(request.id, 'applied', { appliedAt: new Date().toISOString() })
  } catch (error) {
    failure = error instanceof Error ? error.message.slice(0, 500) : 'Generation failed'
    await setChangeRequestStatus(request.id, 'failed', { errorMessage: failure })
  }

  if (!applied) {
    redirect(`${base}/assistant?error=${encodeURIComponent(failure || 'generate')}`)
  }

  redirect(`${base}?generated=1`)
}
