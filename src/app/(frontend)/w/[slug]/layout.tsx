import config from '@payload-config'
import { notFound, redirect } from 'next/navigation'
import { getPayload } from 'payload'
import type { ReactNode } from 'react'
import WorkspaceChrome from '@/components/WorkspaceChrome'
import { getCurrentAppUser } from '@/lib/app-auth'
import { listWorkspaceGrants } from '@/lib/integrations'
import { enabledModuleKeys } from '@/lib/workspace-modules'
import {
  getUserWorkspaces,
  getWorkspaceForUser,
  workspaceDisplaySubtitle,
} from '@/lib/workspaces'

export default async function WorkspaceLayout({
  children,
  params,
}: {
  children: ReactNode
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const user = await getCurrentAppUser()
  if (!user) redirect('/login')

  const [workspaces, workspace] = await Promise.all([
    getUserWorkspaces(user),
    getWorkspaceForUser(user, slug),
  ])

  if (!workspace) notFound()

  const payload = await getPayload({ config })

  const [pending, grants] = await Promise.all([
    payload.find({
      collection: 'ai-change-requests',
      where: {
        workspace: { equals: workspace.id },
        status: { equals: 'awaiting-confirmation' },
      },
      overrideAccess: false,
      user,
      limit: 1,
      depth: 0,
    }),
    listWorkspaceGrants(workspace, user),
  ])

  return (
    <WorkspaceChrome
      user={{ name: user.name || user.email, email: user.email }}
      workspace={{
        id: String(workspace.id),
        name: workspace.name,
        slug: workspace.slug,
        subtitle: workspaceDisplaySubtitle(workspace),
        generationStatus: workspace.generationStatus,
        modules: enabledModuleKeys(workspace.modules),
        pendingRequests: pending.totalDocs,
        integrations: grants.length,
      }}
      workspaces={workspaces.map((entry) => ({
        id: String(entry.id),
        name: entry.name,
        slug: entry.slug,
        subtitle: workspaceDisplaySubtitle(entry),
      }))}
    >
      {children}
    </WorkspaceChrome>
  )
}
