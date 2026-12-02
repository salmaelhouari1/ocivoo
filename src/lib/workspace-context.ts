import { notFound, redirect } from 'next/navigation'
import { getCurrentAppUser, type AppUser } from '@/lib/app-auth'
import { getWorkspaceForUser, workspaceRole, type WorkspaceRole } from '@/lib/workspaces'
import type { Workspace } from '@/payload-types'

export type WorkspaceContext = {
  user: AppUser
  workspace: Workspace
  role: WorkspaceRole
}

/**
 * Server-side guard for every workspace route and action: the person must be
 * signed in and must be on this workspace's member list.
 */
export async function requireWorkspace(slug: string): Promise<WorkspaceContext> {
  const user = await getCurrentAppUser()
  if (!user) redirect('/login')

  const workspace = await getWorkspaceForUser(user, slug)
  if (!workspace) notFound()

  const role = workspaceRole(workspace, user)
  if (!role) notFound()

  return { user, workspace, role }
}

export async function requireSignedInUser(): Promise<AppUser> {
  const user = await getCurrentAppUser()
  if (!user) redirect('/login')
  return user
}
