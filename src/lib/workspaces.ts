import config from '@payload-config'
import { getPayload, type BasePayload } from 'payload'
import type { AppUser } from '@/lib/app-auth'
import { slugify } from '@/lib/slug'
import type { Workspace } from '@/payload-types'

export async function uniqueWorkspaceSlug(payload: BasePayload, name: string) {
  const base = slugify(name)
  let candidate = base

  for (let attempt = 2; attempt <= 40; attempt += 1) {
    const existing = await payload.find({
      collection: 'workspaces',
      where: { slug: { equals: candidate } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    })

    if (existing.totalDocs === 0) return candidate
    candidate = `${base}-${attempt}`
  }

  return `${base}-${Date.now().toString(36)}`
}

export type WorkspaceRole = 'owner' | 'admin' | 'member' | 'viewer'

export function workspaceRole(workspace: Workspace, user: AppUser): WorkspaceRole | null {
  const membership = workspace.members?.find((member) => {
    const memberID =
      typeof member.user === 'object' && member.user !== null ? member.user.id : member.user
    return String(memberID) === String(user.id)
  })

  return (membership?.role as WorkspaceRole | undefined) ?? null
}

export function canManageWorkspace(role: WorkspaceRole | null) {
  return role === 'owner' || role === 'admin'
}

export function memberUserID(member: { user?: unknown }): number | null {
  const value = member.user
  const id = value && typeof value === 'object' && 'id' in value ? (value as { id?: unknown }).id : value
  if (id === null || id === undefined || id === '') return null

  const numeric = Number(id)
  return Number.isFinite(numeric) ? numeric : null
}

/**
 * Workspaces the signed-in person belongs to. Access rules on the collection
 * already restrict reads to members, so no workspace can appear here for
 * somebody who is not on its member list.
 */
export async function getUserWorkspaces(user: AppUser, includeArchived = false) {
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'workspaces',
    overrideAccess: false,
    user,
    sort: '-updatedAt',
    limit: 200,
    depth: 0,
  })

  return includeArchived ? docs : docs.filter((workspace) => workspace.archived !== true)
}

export async function getUserArchivedWorkspaces(user: AppUser) {
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'workspaces',
    overrideAccess: false,
    user,
    where: { archived: { equals: true } },
    sort: '-updatedAt',
    limit: 200,
    depth: 0,
  })

  return docs
}

/**
 * Resolve one workspace by slug for the signed-in person. Returns null when the
 * person is not a member, which the caller turns into a 404 so workspace
 * existence never leaks.
 */
export async function getWorkspaceForUser(user: AppUser, slug: string) {
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'workspaces',
    overrideAccess: false,
    user,
    where: { slug: { equals: slug } },
    limit: 1,
    depth: 0,
  })

  return docs[0] ?? null
}

export function workspaceDisplaySubtitle(workspace: Workspace) {
  return (
    workspace.businessProfile?.industry ||
    workspace.summary ||
    workspace.businessProfile?.businessModel ||
    'Business workspace'
  )
}
