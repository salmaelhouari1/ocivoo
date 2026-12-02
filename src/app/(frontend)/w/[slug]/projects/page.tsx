import config from '@payload-config'
import { getPayload } from 'payload'
import AppIcon from '@/components/AppIcon'
import { createProjectAction, updateProjectStatusAction } from '@/app/(frontend)/w/[slug]/actions'
import { projectStatusLabels } from '@/lib/dashboard'
import { formatDay } from '@/lib/format'
import { requireWorkspace } from '@/lib/workspace-context'
import { isModuleEnabled } from '@/lib/workspace-modules'

const statuses = ['planned', 'active', 'blocked', 'complete', 'archived'] as const
const inputClass =
  'h-10 w-full rounded-xl border border-[#ccd5d8] bg-[#fafbf9] px-3 text-xs outline-none focus:border-[#2f7cab] focus:ring-4 focus:ring-[#2f7cab]/10 dark:border-white/10 dark:bg-white/5'

export default async function ProjectsPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ error?: string }>
}) {
  const { slug } = await params
  const { error } = await searchParams
  const { user, workspace } = await requireWorkspace(slug)

  if (!isModuleEnabled(workspace.modules, 'projects')) {
    return (
      <div className="rounded-2xl border border-[#dce2e4] bg-[#fafbf9] p-8 text-center dark:border-white/8 dark:bg-white/[0.035]">
        <p className="text-sm font-semibold">Projects are turned off for this workspace</p>
        <p className="mt-2 text-xs text-[#819097]">Enable the module in workspace settings.</p>
      </div>
    )
  }

  const payload = await getPayload({ config })
  const { docs: projects } = await payload.find({
    collection: 'projects',
    where: { workspace: { equals: workspace.id } },
    overrideAccess: false,
    user,
    sort: '-updatedAt',
    limit: 200,
    depth: 0,
  })

  return (
    <div>
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#2f7cab]">
            {workspace.name}
          </p>
          <h1 className="mt-2 text-[28px] font-semibold tracking-[-0.04em]">Projects</h1>
          <p className="mt-1.5 text-sm text-[#708087] dark:text-[#91a3aa]">
            {projects.length} project{projects.length === 1 ? '' : 's'} in this workspace. Other
            workspaces cannot see these.
          </p>
        </div>
        <a
          href="#new"
          className="flex h-10 items-center gap-2 rounded-xl bg-[#022635] px-4 text-xs font-semibold text-white dark:bg-[#2f7cab]"
        >
          <AppIcon name="plus" className="size-4" />
          New project
        </a>
      </section>

      {error && (
        <div className="mt-5 rounded-xl border border-[#e2b7b7] bg-[#fbecec] px-4 py-3 text-[11px] text-[#8d3b3b]">
          {error === 'name' ? 'Add a project name of at least 2 characters.' : error}
        </div>
      )}

      <section className="mt-6 grid gap-5 xl:grid-cols-[1.5fr_0.85fr]">
        <div className="rounded-2xl border border-[#dce2e4] bg-[#fafbf9] dark:border-white/8 dark:bg-white/[0.035]">
          {projects.length === 0 ? (
            <div className="px-5 py-12 text-center">
              <p className="text-xs font-semibold">No projects yet</p>
              <p className="mx-auto mt-1.5 max-w-xs text-[11px] leading-relaxed text-[#819097]">
                Add the first project in {workspace.name}, or generate the workspace structure from
                the business profile.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#e8ebec] dark:divide-white/7">
              {projects.map((project) => (
                <div key={project.id} className="px-5 py-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{project.name}</p>
                      <p className="mt-1 line-clamp-2 max-w-[520px] text-[11px] leading-relaxed text-[#708087] dark:text-[#9fb0b7]">
                        {project.summary || 'No summary yet.'}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="rounded-full bg-[#e4eef1] px-2 py-0.5 text-[9px] font-semibold text-[#245f82] dark:bg-white/8 dark:text-[#9bd2ef]">
                        {projectStatusLabels[project.status]}
                      </span>
                      <span className="text-[10px] text-[#819097]">
                        {project.dueDate ? formatDay(project.dueDate) : 'No due date'}
                      </span>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center gap-3">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#e4e9ea] dark:bg-white/8">
                      <div
                        className="h-full rounded-full bg-[#2f7cab]"
                        style={{ width: `${Math.min(100, Math.max(0, project.progress ?? 0))}%` }}
                      />
                    </div>
                    <span className="text-[10px] text-[#819097]">{project.progress ?? 0}%</span>
                  </div>

                  <form
                    action={updateProjectStatusAction}
                    className="mt-3 flex flex-wrap items-center gap-2"
                  >
                    <input type="hidden" name="slug" value={workspace.slug} />
                    <input type="hidden" name="id" value={project.id} />
                    <select
                      name="status"
                      defaultValue={project.status}
                      className="h-8 rounded-lg border border-[#dce2e4] bg-white px-2 text-[10px] dark:border-white/10 dark:bg-white/5"
                    >
                      {statuses.map((status) => (
                        <option key={status} value={status}>
                          {projectStatusLabels[status]}
                        </option>
                      ))}
                    </select>
                    <input
                      name="progress"
                      type="number"
                      min={0}
                      max={100}
                      defaultValue={project.progress ?? 0}
                      className="h-8 w-16 rounded-lg border border-[#dce2e4] bg-white px-2 text-[10px] dark:border-white/10 dark:bg-white/5"
                    />
                    <button
                      type="submit"
                      className="h-8 rounded-lg border border-[#dce2e4] px-2.5 text-[10px] font-semibold text-[#53686f] dark:border-white/10 dark:text-[#9fb0b7]"
                    >
                      Update
                    </button>
                  </form>
                </div>
              ))}
            </div>
          )}
        </div>

        <section
          id="new"
          className="h-fit rounded-2xl border border-[#dce2e4] bg-[#fafbf9] p-5 dark:border-white/8 dark:bg-white/[0.035]"
        >
          <h2 className="text-sm font-semibold">New project</h2>
          <p className="mt-1 text-[11px] text-[#819097]">Created inside {workspace.name} only.</p>

          <form action={createProjectAction} className="mt-4 space-y-3">
            <input type="hidden" name="slug" value={workspace.slug} />
            <label className="block">
              <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.1em] text-[#819097]">
                Name
              </span>
              <input name="name" required maxLength={160} placeholder="Spring campaign" className={inputClass} />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.1em] text-[#819097]">
                Summary
              </span>
              <textarea
                name="summary"
                rows={3}
                maxLength={2000}
                placeholder="What this project delivers"
                className="w-full resize-none rounded-xl border border-[#ccd5d8] bg-[#fafbf9] px-3 py-2 text-xs outline-none focus:border-[#2f7cab] dark:border-white/10 dark:bg-white/5"
              />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.1em] text-[#819097]">
                  Status
                </span>
                <select name="status" defaultValue="planned" className={inputClass}>
                  {statuses.map((status) => (
                    <option key={status} value={status}>
                      {projectStatusLabels[status]}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.1em] text-[#819097]">
                  Due
                </span>
                <input name="dueDate" type="date" className={inputClass} />
              </label>
            </div>
            <button
              type="submit"
              className="flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#022635] text-xs font-semibold text-white dark:bg-[#2f7cab]"
            >
              <AppIcon name="plus" className="size-3.5" />
              Create project
            </button>
          </form>
        </section>
      </section>
    </div>
  )
}
