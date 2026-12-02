import config from '@payload-config'
import { getPayload } from 'payload'
import AppIcon from '@/components/AppIcon'
import { createTaskAction, updateTaskStatusAction } from '@/app/(frontend)/w/[slug]/actions'
import { taskStatusLabels } from '@/lib/dashboard'
import { formatDue } from '@/lib/format'
import { requireWorkspace } from '@/lib/workspace-context'
import { isModuleEnabled } from '@/lib/workspace-modules'
import type { Task } from '@/payload-types'

const statuses: readonly Task['status'][] = ['inbox', 'next', 'in-progress', 'blocked', 'done']
const priorities: readonly Task['priority'][] = ['low', 'medium', 'high', 'urgent']
const inputClass =
  'h-10 w-full rounded-xl border border-[#ccd5d8] bg-[#fafbf9] px-3 text-xs outline-none focus:border-[#2f7cab] focus:ring-4 focus:ring-[#2f7cab]/10 dark:border-white/10 dark:bg-white/5'

export default async function TasksPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ error?: string }>
}) {
  const { slug } = await params
  const { error } = await searchParams
  const { user, workspace } = await requireWorkspace(slug)

  if (!isModuleEnabled(workspace.modules, 'tasks')) {
    return (
      <div className="rounded-2xl border border-[#dce2e4] bg-[#fafbf9] p-8 text-center dark:border-white/8 dark:bg-white/[0.035]">
        <p className="text-sm font-semibold">Tasks are turned off for this workspace</p>
        <p className="mt-2 text-xs text-[#819097]">Enable the module in workspace settings.</p>
      </div>
    )
  }

  const payload = await getPayload({ config })

  const [taskResult, projectResult] = await Promise.all([
    payload.find({
      collection: 'tasks',
      where: { workspace: { equals: workspace.id } },
      overrideAccess: false,
      user,
      sort: 'dueDate',
      limit: 300,
      depth: 1,
    }),
    payload.find({
      collection: 'projects',
      where: { workspace: { equals: workspace.id } },
      overrideAccess: false,
      user,
      sort: 'name',
      limit: 200,
      depth: 0,
    }),
  ])

  const tasks = taskResult.docs
  const open = tasks.filter((task) => task.status !== 'done')

  return (
    <div>
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#2f7cab]">
            {workspace.name}
          </p>
          <h1 className="mt-2 text-[28px] font-semibold tracking-[-0.04em]">Tasks</h1>
          <p className="mt-1.5 text-sm text-[#708087] dark:text-[#91a3aa]">
            {open.length} open · {tasks.length - open.length} done in this workspace.
          </p>
        </div>
        <a
          href="#new"
          className="flex h-10 items-center gap-2 rounded-xl bg-[#022635] px-4 text-xs font-semibold text-white dark:bg-[#2f7cab]"
        >
          <AppIcon name="plus" className="size-4" />
          New task
        </a>
      </section>

      {error && (
        <div className="mt-5 rounded-xl border border-[#e2b7b7] bg-[#fbecec] px-4 py-3 text-[11px] text-[#8d3b3b]">
          {error === 'title' ? 'Add a task title of at least 2 characters.' : error}
        </div>
      )}

      <section className="mt-6 grid gap-5 xl:grid-cols-[1.5fr_0.85fr]">
        <div className="rounded-2xl border border-[#dce2e4] bg-[#fafbf9] dark:border-white/8 dark:bg-white/[0.035]">
          {tasks.length === 0 ? (
            <div className="px-5 py-12 text-center">
              <p className="text-xs font-semibold">No tasks yet</p>
              <p className="mx-auto mt-1.5 max-w-xs text-[11px] leading-relaxed text-[#819097]">
                Every task belongs to {workspace.name} and is invisible to your other workspaces.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#e8ebec] dark:divide-white/7">
              {tasks.map((task) => {
                const due = formatDue(task.dueDate)
                const project =
                  typeof task.project === 'object' && task.project !== null ? task.project : null

                return (
                  <div key={task.id} className="flex flex-wrap items-start justify-between gap-3 px-5 py-4">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span
                          className={`size-2 rounded-full ${
                            task.status === 'done'
                              ? 'bg-[#2c6b45]'
                              : task.status === 'blocked'
                                ? 'bg-[#b4553f]'
                                : 'bg-[#2f7cab]'
                          }`}
                        />
                        <p className="truncate text-xs font-semibold">{task.title}</p>
                      </div>
                      <p className="mt-1 text-[10px] text-[#819097]">
                        {project ? project.name : 'No project'} ·{' '}
                        <span className={due.urgent ? 'font-semibold text-[#2f7cab]' : ''}>
                          {due.label}
                        </span>{' '}
                        · {task.priority}
                      </p>
                      {task.notes && (
                        <p className="mt-1 line-clamp-2 max-w-[520px] text-[10px] leading-relaxed text-[#708087] dark:text-[#9fb0b7]">
                          {task.notes}
                        </p>
                      )}
                    </div>

                    <form action={updateTaskStatusAction} className="flex shrink-0 items-center gap-2">
                      <input type="hidden" name="slug" value={workspace.slug} />
                      <input type="hidden" name="id" value={task.id} />
                      <select
                        name="status"
                        defaultValue={task.status}
                        className="h-8 rounded-lg border border-[#dce2e4] bg-white px-2 text-[10px] dark:border-white/10 dark:bg-white/5"
                      >
                        {statuses.map((status) => (
                          <option key={status} value={status}>
                            {taskStatusLabels[status]}
                          </option>
                        ))}
                      </select>
                      <button
                        type="submit"
                        className="h-8 rounded-lg border border-[#dce2e4] px-2.5 text-[10px] font-semibold text-[#53686f] dark:border-white/10 dark:text-[#9fb0b7]"
                      >
                        Save
                      </button>
                    </form>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        <section
          id="new"
          className="h-fit rounded-2xl border border-[#dce2e4] bg-[#fafbf9] p-5 dark:border-white/8 dark:bg-white/[0.035]"
        >
          <h2 className="text-sm font-semibold">New task</h2>
          <p className="mt-1 text-[11px] text-[#819097]">Scoped to {workspace.name}.</p>

          <form action={createTaskAction} className="mt-4 space-y-3">
            <input type="hidden" name="slug" value={workspace.slug} />
            <label className="block">
              <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.1em] text-[#819097]">
                Title
              </span>
              <input name="title" required maxLength={240} placeholder="Review the campaign brief" className={inputClass} />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.1em] text-[#819097]">
                Project
              </span>
              <select name="project" defaultValue="" className={inputClass}>
                <option value="">No project</option>
                {projectResult.docs.map((project) => (
                  <option key={project.id} value={project.id}>
                    {project.name}
                  </option>
                ))}
              </select>
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.1em] text-[#819097]">
                  Status
                </span>
                <select name="status" defaultValue="inbox" className={inputClass}>
                  {statuses.map((status) => (
                    <option key={status} value={status}>
                      {taskStatusLabels[status]}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.1em] text-[#819097]">
                  Priority
                </span>
                <select name="priority" defaultValue="medium" className={inputClass}>
                  {priorities.map((priority) => (
                    <option key={priority} value={priority}>
                      {priority}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <label className="block">
              <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.1em] text-[#819097]">
                Due
              </span>
              <input name="dueDate" type="date" className={inputClass} />
            </label>
            <button
              type="submit"
              className="flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#022635] text-xs font-semibold text-white dark:bg-[#2f7cab]"
            >
              <AppIcon name="plus" className="size-3.5" />
              Create task
            </button>
          </form>
        </section>
      </section>
    </div>
  )
}
