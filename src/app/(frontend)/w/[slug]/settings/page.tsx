import config from '@payload-config'
import { getPayload } from 'payload'
import Link from 'next/link'
import AppIcon from '@/components/AppIcon'
import BusinessProfileForm from '@/components/BusinessProfileForm'
import {
  addMemberAction,
  removeMemberAction,
  saveWorkspaceSettingsAction,
  setWorkspaceArchivedAction,
  updateMemberRoleAction,
} from '@/app/(frontend)/w/[slug]/actions'
import { relativeTime } from '@/lib/format'
import { requireWorkspace } from '@/lib/workspace-context'
import { canManageWorkspace, memberUserID, workspaceRole } from '@/lib/workspaces'
import { workspaceModuleCatalog } from '@/lib/workspace-modules'
import type { User } from '@/payload-types'

const errorCopy: Record<string, string> = {
  permission: 'Only workspace owners and admins can change these settings.',
  email: 'Enter a valid email address.',
  'no-user': 'Nobody with that email has an Ocivo account yet.',
  'already-member': 'That person is already a member of this workspace.',
  owner: 'The workspace owner cannot be removed or have their role changed.',
  member: 'Select a member first.',
}

const roles = ['admin', 'member', 'viewer'] as const

export default async function WorkspaceSettingsPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ saved?: string; invited?: string; error?: string }>
}) {
  const { slug } = await params
  const { saved, invited, error } = await searchParams
  const { user, workspace, role } = await requireWorkspace(slug)

  const canManage = canManageWorkspace(role)
  const payload = await getPayload({ config })

  const memberIDs = (workspace.members ?? [])
    .map((member) => memberUserID(member))
    .filter((id): id is number => id !== null)
  const memberUsers = memberIDs.length
    ? await payload.find({
        collection: 'users',
        where: { id: { in: memberIDs } },
        overrideAccess: true,
        depth: 0,
        limit: 200,
      })
    : { docs: [] as User[] }

  const usersByID = new Map(memberUsers.docs.map((doc) => [doc.id, doc]))
  const enabledModules = new Set(
    (workspace.modules ?? []).filter((module) => module.enabled !== false).map((module) => module.key),
  )

  return (
    <div>
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <Link
            href="/workspaces"
            className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#2f7cab]"
          >
            <AppIcon name="building" className="size-3.5" />
            All workspaces
          </Link>
          <h1 className="mt-2 text-[28px] font-semibold tracking-[-0.04em]">Workspace settings</h1>
          <p className="mt-1.5 text-sm text-[#708087] dark:text-[#91a3aa]">
            {workspace.name} · slug <span className="font-mono text-xs">{workspace.slug}</span> ·
            your role {role}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-[#e6ecee] px-2.5 py-1 text-[10px] font-semibold text-[#53686f] dark:bg-white/8 dark:text-[#b8c6cb]">
            {workspace.generationStatus}
          </span>
          <Link
            href={`/w/${workspace.slug}`}
            className="flex h-9 items-center gap-2 rounded-lg border border-[#dce2e4] bg-white px-3 text-[11px] font-semibold dark:border-white/10 dark:bg-white/5"
          >
            Back to workspace
            <AppIcon name="arrow" className="size-3.5" />
          </Link>
        </div>
      </section>

      {(saved || invited) && (
        <div className="mt-5 rounded-xl border border-[#2f7cab]/25 bg-[#e4eef1] px-4 py-2.5 text-[11px] text-[#245f82] dark:bg-[#2f7cab]/12 dark:text-[#9bd2ef]">
          {invited ? 'Member added to this workspace.' : 'Workspace settings saved.'}
        </div>
      )}

      {error && (
        <div className="mt-5 rounded-xl border border-[#e2b7b7] bg-[#fbecec] px-4 py-3 text-[11px] text-[#8d3b3b]">
          {errorCopy[error] ?? decodeURIComponent(error)}
        </div>
      )}

      {!canManage && (
        <div className="mt-5 rounded-xl border border-[#e2d7b7] bg-[#fdf6e6] px-4 py-2.5 text-[11px] text-[#7a5c1c]">
          You can read these settings, but only owners and admins can change them.
        </div>
      )}

      <div className="mt-6 grid gap-5 xl:grid-cols-[1.5fr_0.85fr]">
        <section className="rounded-2xl border border-[#dce2e4] bg-[#fafbf9] p-6 dark:border-white/8 dark:bg-white/[0.035]">
          <h2 className="text-sm font-semibold">Business profile & workspace context</h2>
          <p className="mt-1 text-[11px] text-[#819097]">
            This is the context used to generate and reason about this workspace only.
          </p>

          {canManage ? (
            <div className="mt-5">
              <BusinessProfileForm
                action={saveWorkspaceSettingsAction}
                submitLabel="Save settings"
                showSummary
                defaults={{
                  businessName: workspace.name,
                  industry: workspace.businessProfile?.industry ?? '',
                  description: workspace.businessProfile?.description ?? '',
                  businessModel: workspace.businessProfile?.businessModel ?? '',
                  teamSize: workspace.businessProfile?.teamSize ?? 1,
                  productsAndServices: workspace.businessProfile?.productsAndServices ?? '',
                  objectives: workspace.businessProfile?.objectives ?? '',
                  dailyChallenges: workspace.businessProfile?.dailyChallenges ?? '',
                  managementNeeds: workspace.businessProfile?.managementNeeds ?? '',
                  summary: workspace.summary ?? '',
                }}
              >
                <input type="hidden" name="slug" value={workspace.slug} />

                <div className="rounded-2xl border border-[#e2e7e8] bg-white p-4 dark:border-white/10 dark:bg-white/5">
                  <p className="text-xs font-semibold">Modules</p>
                  <p className="mt-1 text-[10px] text-[#819097]">
                    Turn workspace sections on or off. Hidden modules keep their data.
                  </p>
                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    {workspaceModuleCatalog.map((module) => (
                      <label
                        key={module.key}
                        className="flex items-start gap-2.5 rounded-xl border border-[#e2e7e8] px-3 py-2 dark:border-white/10"
                      >
                        <input
                          type="checkbox"
                          name="modules"
                          value={module.key}
                          defaultChecked={enabledModules.has(module.key)}
                          className="mt-0.5 size-3.5 rounded border-[#b7c2c6]"
                        />
                        <span className="min-w-0">
                          <span className="block text-[11px] font-semibold">{module.label}</span>
                          <span className="block text-[9px] leading-relaxed text-[#819097]">
                            {module.description}
                          </span>
                        </span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="rounded-2xl border border-[#e2e7e8] bg-white p-4 dark:border-white/10 dark:bg-white/5">
                  <p className="text-xs font-semibold">AI context</p>
                  <p className="mt-1 text-[10px] text-[#819097]">
                    Every AI request for this workspace is scoped to these notes.
                  </p>
                  <div className="mt-3 space-y-3">
                    <label className="block">
                      <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.1em] text-[#819097]">
                        Instructions
                      </span>
                      <textarea
                        name="aiInstructions"
                        rows={4}
                        maxLength={4000}
                        defaultValue={workspace.aiContext?.instructions ?? ''}
                        placeholder="Priorities, constraints, how this business should be reasoned about…"
                        className="w-full resize-none rounded-xl border border-[#ccd5d8] bg-[#fafbf9] px-3 py-2 text-xs outline-none focus:border-[#2f7cab] dark:border-white/10 dark:bg-white/5"
                      />
                    </label>
                    <label className="block">
                      <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.1em] text-[#819097]">
                        Glossary
                      </span>
                      <textarea
                        name="aiGlossary"
                        rows={3}
                        maxLength={4000}
                        defaultValue={workspace.aiContext?.glossary ?? ''}
                        placeholder="Terms and naming unique to this business…"
                        className="w-full resize-none rounded-xl border border-[#ccd5d8] bg-[#fafbf9] px-3 py-2 text-xs outline-none focus:border-[#2f7cab] dark:border-white/10 dark:bg-white/5"
                      />
                    </label>
                  </div>
                </div>
              </BusinessProfileForm>
            </div>
          ) : (
            <dl className="mt-5 space-y-3 text-[11px]">
              <div>
                <dt className="text-[#819097]">Industry</dt>
                <dd className="font-medium">{workspace.businessProfile?.industry || '—'}</dd>
              </div>
              <div>
                <dt className="text-[#819097]">Description</dt>
                <dd className="leading-relaxed">{workspace.businessProfile?.description}</dd>
              </div>
              <div>
                <dt className="text-[#819097]">AI instructions</dt>
                <dd className="leading-relaxed">{workspace.aiContext?.instructions || '—'}</dd>
              </div>
            </dl>
          )}
        </section>

        <div className="space-y-5">
          <section className="rounded-2xl border border-[#dce2e4] bg-[#fafbf9] p-5 dark:border-white/8 dark:bg-white/[0.035]">
            <h2 className="text-sm font-semibold">Members</h2>
            <p className="mt-1 text-[11px] text-[#819097]">
              Only these people can read anything in {workspace.name}.
            </p>

            <div className="mt-4 space-y-2">
              {(workspace.members ?? []).map((member) => {
                const id = memberUserID(member)
                if (id === null) return null

                const account = usersByID.get(id)
                const displayName = account?.name || account?.email || String(id)
                const isOwner = member.role === 'owner'

                return (
                  <div
                    key={id}
                    className="rounded-xl border border-[#e2e7e8] bg-white p-3 dark:border-white/10 dark:bg-white/5"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[#d6dddf] text-[9px] font-bold text-[#3c535d]">
                        {displayName.slice(0, 2).toUpperCase()}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[11px] font-semibold">{displayName}</p>
                        <p className="truncate text-[9px] text-[#819097]">
                          {account?.email ?? 'Member'} · {member.role}
                        </p>
                      </div>
                      {id === user.id && (
                        <span className="rounded-full bg-[#e4eef1] px-1.5 py-0.5 text-[8px] font-semibold text-[#245f82] dark:bg-white/8 dark:text-[#9bd2ef]">
                          You
                        </span>
                      )}
                    </div>

                    {canManage && !isOwner && (
                      <div className="mt-2 flex items-center gap-2">
                        <form action={updateMemberRoleAction} className="flex flex-1 items-center gap-2">
                          <input type="hidden" name="slug" value={workspace.slug} />
                          <input type="hidden" name="member" value={id} />
                          <select
                            name="role"
                            defaultValue={member.role}
                            className="h-8 flex-1 rounded-lg border border-[#dce2e4] bg-white px-2 text-[10px] dark:border-white/10 dark:bg-white/5"
                          >
                            {roles.map((option) => (
                              <option key={option} value={option}>
                                {option}
                              </option>
                            ))}
                          </select>
                          <button
                            type="submit"
                            className="h-8 rounded-lg border border-[#dce2e4] px-2 text-[10px] font-semibold text-[#53686f] dark:border-white/10 dark:text-[#9fb0b7]"
                          >
                            Save
                          </button>
                        </form>
                        <form action={removeMemberAction}>
                          <input type="hidden" name="slug" value={workspace.slug} />
                          <input type="hidden" name="member" value={id} />
                          <button
                            type="submit"
                            aria-label={`Remove ${displayName}`}
                            className="grid size-8 place-items-center rounded-lg border border-[#e2b7b7] text-[#8d3b3b]"
                          >
                            <AppIcon name="trash" className="size-3.5" />
                          </button>
                        </form>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>

            {canManage && (
              <form action={addMemberAction} className="mt-4 space-y-2 border-t border-[#e3e7e8] pt-4 dark:border-white/8">
                <input type="hidden" name="slug" value={workspace.slug} />
                <label className="block">
                  <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.1em] text-[#819097]">
                    Add an existing account
                  </span>
                  <input
                    name="email"
                    type="email"
                    required
                    placeholder="teammate@company.com"
                    className="h-10 w-full rounded-xl border border-[#ccd5d8] bg-[#fafbf9] px-3 text-xs outline-none focus:border-[#2f7cab] dark:border-white/10 dark:bg-white/5"
                  />
                </label>
                <button
                  type="submit"
                  className="flex h-9 w-full items-center justify-center gap-2 rounded-xl bg-[#022635] text-[11px] font-semibold text-white dark:bg-[#2f7cab]"
                >
                  <AppIcon name="plus" className="size-3.5" />
                  Add member
                </button>
              </form>
            )}
          </section>

          {canManage && (
            <section className="rounded-2xl border border-[#dce2e4] bg-[#fafbf9] p-5 dark:border-white/8 dark:bg-white/[0.035]">
              <h2 className="text-sm font-semibold">
                {workspace.archived ? 'Restore workspace' : 'Archive workspace'}
              </h2>
              <p className="mt-1 text-[11px] leading-relaxed text-[#819097]">
                {workspace.archived
                  ? 'Restoring brings this workspace back into My workspaces.'
                  : 'Archiving hides the workspace from the switcher. Its pages, databases, projects, tasks and members are kept.'}
              </p>
              <form action={setWorkspaceArchivedAction} className="mt-3">
                <input type="hidden" name="slug" value={workspace.slug} />
                <input type="hidden" name="archived" value={workspace.archived ? 'false' : 'true'} />
                <button
                  type="submit"
                  className="flex h-9 items-center gap-2 rounded-xl border border-[#ccd5d8] px-3 text-[11px] font-semibold text-[#53686f] dark:border-white/10 dark:text-[#9fb0b7]"
                >
                  <AppIcon name="archive" className="size-3.5" />
                  {workspace.archived ? 'Restore workspace' : 'Archive workspace'}
                </button>
              </form>
              <p className="mt-3 text-[9px] text-[#91a0a6]">
                Created {relativeTime(workspace.createdAt)} · role {workspaceRole(workspace, user) ?? 'none'}
              </p>
            </section>
          )}
        </div>
      </div>
    </div>
  )
}
