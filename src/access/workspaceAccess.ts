import type { Access } from 'payload'

type AppUser = { id: string | number; collection: 'users' }

export const isAppUser = (user: unknown): user is AppUser => {
  if (!user || typeof user !== 'object') return false
  const candidate = user as { id?: string | number; collection?: string }
  return candidate.collection === 'users' && candidate.id !== undefined
}

export const appUsersOnly: Access = ({ req }) => isAppUser(req.user)

export const workspaceMemberAccess: Access = ({ req }) => {
  if (!isAppUser(req.user)) return false
  return { 'members.user': { equals: req.user.id } }
}

export const workspaceRecordAccess: Access = ({ req }) => {
  if (!isAppUser(req.user)) return false
  return { 'workspace.members.user': { equals: req.user.id } }
}

const relationID = (value: unknown): string | null => {
  if (!value) return null
  if (typeof value === 'object' && value !== null && 'id' in value) {
    const id = (value as { id?: unknown }).id
    return id === undefined || id === null ? null : String(id)
  }
  return String(value)
}

const isWorkspaceMember = (workspace: { members?: { user?: unknown }[] | null }, userID: string) =>
  Boolean(
    workspace.members?.some((member) => relationID(member.user) === userID),
  )

export const canCreateWorkspaceRecord: Access = async ({ req, data }) => {
  if (!isAppUser(req.user) || !data?.workspace) return false

  try {
    const workspaceID = relationID(data.workspace)
    if (!workspaceID) return false

    const workspace = await req.payload.findByID({
      collection: 'workspaces',
      id: workspaceID,
      overrideAccess: true,
      depth: 0,
    })

    return isWorkspaceMember(workspace, String(req.user.id))
  } catch {
    return false
  }
}

/**
 * Integrations are connected per person, so only their owner may read or change them.
 */
export const integrationOwnerAccess: Access = ({ req }) => {
  if (!isAppUser(req.user)) return false
  return { owner: { equals: req.user.id } }
}

/**
 * A grant links one integration to one workspace. Its owner must own the
 * integration and belong to the workspace, which keeps one person's connected
 * accounts from leaking into another person's business.
 */
export const canCreateIntegrationGrant: Access = async ({ req, data }) => {
  if (!isAppUser(req.user) || !data?.integration || !data?.workspace) return false

  try {
    const integrationID = relationID(data.integration)
    const workspaceID = relationID(data.workspace)
    if (!integrationID || !workspaceID) return false

    const integration = await req.payload.findByID({
      collection: 'integrations',
      id: integrationID,
      overrideAccess: true,
      depth: 0,
    })

    if (relationID(integration.owner) !== String(req.user.id)) return false

    const workspace = await req.payload.findByID({
      collection: 'workspaces',
      id: workspaceID,
      overrideAccess: true,
      depth: 0,
    })

    return isWorkspaceMember(workspace, String(req.user.id))
  } catch {
    return false
  }
}

export const integrationGrantAccess: Access = ({ req }) => {
  if (!isAppUser(req.user)) return false
  return { 'integration.owner': { equals: req.user.id } }
}
