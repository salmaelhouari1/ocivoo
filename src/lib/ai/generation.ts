import config from '@payload-config'
import { getPayload } from 'payload'
import type { AppUser } from '@/lib/app-auth'
import { normalizePlan, type GenerationPlan, type PlanChangeKind } from '@/lib/ai/plan'
import { enabledModuleKeys } from '@/lib/workspace-modules'
import type { AiChangeRequest, Workspace } from '@/payload-types'

export type ApplyResult = {
  pages: number
  databases: number
  projects: number
  tasks: number
}

const blankResult = (): ApplyResult => ({ pages: 0, databases: 0, projects: 0, tasks: 0 })

const firstLine = (value: string | null | undefined, max: number) => {
  if (!value) return ''
  const line = value
    .split(/\r?\n|(?<=[.!?])\s+/)
    .map((part) => part.trim())
    .filter(Boolean)[0]

  return (line ?? '').slice(0, max)
}

/**
 * A deterministic starter structure derived from the business profile the
 * person submitted during onboarding. It is real workspace data — editable and
 * deletable like anything else — not a mock dashboard.
 */
export function buildPlanFromProfile(workspace: Workspace): GenerationPlan {
  const profile = workspace.businessProfile
  const industry = profile?.industry || 'your industry'
  const objective = firstLine(profile?.objectives, 150)
  const challenge = firstLine(profile?.dailyChallenges, 150)
  const needs = (profile?.managementNeeds || '').toLowerCase()
  const secondDatabase = needs.includes('content') || needs.includes('campaign')
    ? 'Content calendar'
    : 'Deliverables'

  return {
    summary: `Starter structure for ${workspace.name}`,
    pages: [
      {
        title: 'Operating overview',
        kind: 'dashboard',
        body: `${workspace.name} works in ${industry}. This page is the starting point for the workspace structure.`,
      },
      {
        title: 'Business profile',
        kind: 'document',
        body: profile?.description || '',
      },
      {
        title: 'How we work',
        kind: 'wiki',
        body: [
          profile?.businessModel ? `Model: ${profile.businessModel}` : '',
          profile?.dailyChallenges ? `Daily reality: ${profile.dailyChallenges}` : '',
          profile?.managementNeeds ? `Needs organizing: ${profile.managementNeeds}` : '',
        ]
          .filter(Boolean)
          .join('\n\n'),
      },
    ],
    databases: [
      {
        name: 'Clients',
        databaseType: 'table',
        fields: [
          { name: 'Client', type: 'text' },
          { name: 'Status', type: 'select' },
          { name: 'Owner', type: 'text' },
          { name: 'Notes', type: 'text' },
        ],
      },
      {
        name: secondDatabase,
        databaseType: 'board',
        fields: [
          { name: 'Item', type: 'text' },
          { name: 'Stage', type: 'select' },
          { name: 'Due', type: 'date' },
          { name: 'Owner', type: 'text' },
        ],
      },
    ],
    projects: [
      {
        name: (objective ? `Kick off: ${objective}` : 'First 30 days').slice(0, 160),
        summary: profile?.objectives || 'Initial delivery work for this workspace.',
        status: 'active',
        progress: 10,
      },
      {
        name: `${profile?.industry || 'Operations'} operations`.slice(0, 160),
        summary: profile?.managementNeeds || 'Ongoing operational work.',
        status: 'planned',
        progress: 0,
      },
    ],
    tasks: [
      {
        title: 'Review the generated workspace structure'.slice(0, 240),
        status: 'next',
        priority: 'high',
        notes: 'Pages, databases, projects and tasks were created from your business profile.',
      },
      {
        title: 'Invite the people who run this work'.slice(0, 240),
        status: 'next',
        priority: 'medium',
      },
      ...(objective
        ? [
            {
              title: `Plan next step: ${objective}`.slice(0, 240),
              status: 'in-progress' as const,
              priority: 'high' as const,
              projectName: (objective ? `Kick off: ${objective}` : 'First 30 days').slice(0, 160),
            },
          ]
        : []),
      ...(challenge
        ? [
            {
              title: `Fix: ${challenge}`.slice(0, 240),
              status: 'inbox' as const,
              priority: 'medium' as const,
            },
          ]
        : []),
    ],
  }
}

/**
 * Write a plan into this workspace's real collections. Every create passes the
 * authenticated user with `overrideAccess: false`, so collection access rules
 * (membership of this exact workspace) are enforced by Payload itself.
 */
export async function applyGenerationPlan({
  workspace,
  plan,
  user,
  markGenerated = false,
}: {
  workspace: Workspace
  plan: GenerationPlan
  user: AppUser
  markGenerated?: boolean
}): Promise<ApplyResult> {
  const payload = await getPayload({ config })
  const result = blankResult()
  const projectIDs = new Map<string, number>()

  // Tasks may reference a project that already exists in this workspace, not
  // only one created by the same plan.
  const existingProjects = await payload.find({
    collection: 'projects',
    where: { workspace: { equals: workspace.id } },
    overrideAccess: false,
    user,
    limit: 200,
    depth: 0,
  })

  for (const project of existingProjects.docs) {
    projectIDs.set(project.name.toLowerCase(), project.id)
  }

  for (const page of plan.pages) {
    await payload.create({
      collection: 'workspace-pages',
      data: {
        workspace: workspace.id,
        title: page.title,
        kind: page.kind,
        content: page.body ? { blocks: [{ type: 'paragraph', text: page.body }] } : undefined,
      },
      overrideAccess: false,
      user,
    })
    result.pages += 1
  }

  for (const database of plan.databases) {
    await payload.create({
      collection: 'workspace-databases',
      data: {
        workspace: workspace.id,
        name: database.name,
        databaseType: database.databaseType,
        schema: { fields: database.fields },
        views: { default: database.databaseType },
      },
      overrideAccess: false,
      user,
    })
    result.databases += 1
  }

  for (const project of plan.projects) {
    const created = await payload.create({
      collection: 'projects',
      data: {
        workspace: workspace.id,
        name: project.name,
        summary: project.summary,
        status: project.status,
        progress: project.progress ?? 0,
        owners: [user.id],
      },
      overrideAccess: false,
      user,
    })
    projectIDs.set(project.name.toLowerCase(), created.id)
    result.projects += 1
  }

  for (const task of plan.tasks) {
    const projectID = task.projectName
      ? projectIDs.get(task.projectName.toLowerCase())
      : undefined

    await payload.create({
      collection: 'tasks',
      data: {
        workspace: workspace.id,
        title: task.title,
        status: task.status,
        priority: task.priority,
        notes: task.notes,
        project: projectID,
        assignee: user.id,
      },
      overrideAccess: false,
      user,
    })
    result.tasks += 1
  }

  if (markGenerated) {
    // Generation state is server-owned (field access denies clients), so this
    // update runs as trusted server code after the membership guard above.
    await payload.update({
      collection: 'workspaces',
      id: workspace.id,
      data: {
        generationStatus: 'ready',
        generatedAt: new Date().toISOString(),
        workspaceConfig: {
          generatedFrom: plan.summary,
          modules: enabledModuleKeys(workspace.modules),
          generatedAt: new Date().toISOString(),
        },
      },
      overrideAccess: true,
    })
  }

  return result
}

export async function createChangeRequest({
  workspace,
  user,
  prompt,
  kind,
  plan,
}: {
  workspace: Workspace
  user: AppUser
  prompt: string
  kind: PlanChangeKind
  plan: GenerationPlan
}) {
  const payload = await getPayload({ config })

  const created = await payload.create({
    collection: 'ai-change-requests',
    data: {
      workspace: workspace.id,
      requestedBy: user.id,
      prompt: prompt.slice(0, 8000),
      status: 'queued',
      kind,
      summary: plan.summary,
      proposedChanges: plan,
      confirmationRequired: true,
    },
    overrideAccess: false,
    user,
  })

  return created as AiChangeRequest
}

export async function setChangeRequestStatus(
  id: string | number,
  status: AiChangeRequest['status'],
  extra: Partial<Pick<AiChangeRequest, 'appliedAt' | 'errorMessage'>> = {},
) {
  const payload = await getPayload({ config })

  // Workflow state is server-owned; callers verify workspace membership first.
  await payload.update({
    collection: 'ai-change-requests',
    id: Number(id),
    data: { status, ...extra },
    overrideAccess: true,
  })
}

export function planFromChangeRequest(request: AiChangeRequest): GenerationPlan | null {
  return normalizePlan(request.proposedChanges)
}
