import Link from 'next/link'
import AppIcon from '@/components/AppIcon'
import { generateStructureAction } from '@/app/(frontend)/w/[slug]/actions'
import { getWorkspaceDashboard, projectStatusLabels, taskStatusLabels } from '@/lib/dashboard'
import { formatDue, longDate, relativeTime } from '@/lib/format'
import { requireWorkspace } from '@/lib/workspace-context'
import { planItemCount } from '@/lib/ai/plan'
import { planFromChangeRequest } from '@/lib/ai/generation'

export default async function WorkspaceDashboardPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ generated?: string }>
}) {
  const { slug } = await params
  const { generated } = await searchParams
  const { user, workspace } = await requireWorkspace(slug)
  const data = await getWorkspaceDashboard(workspace, user)

  const base = `/w/${workspace.slug}`
  const firstName = (user.name || user.email).split(' ')[0]

  return (
    <div>
      {generated && (
        <div className="mb-5 rounded-xl border border-[#2f7cab]/25 bg-[#e4eef1] px-4 py-2.5 text-xs text-[#245f82] dark:bg-[#2f7cab]/12 dark:text-[#9bd2ef]">
          <strong>Structure generated.</strong> Pages, databases, projects and tasks were created in
          this workspace. Review them in the sidebar.
        </div>
      )}

      <section className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#2f7cab]">
            {longDate()}
          </p>
          <h1 className="mt-2 text-[30px] font-semibold tracking-[-0.035em] sm:text-[36px]">
            Good morning, {firstName}.
          </h1>
          <p className="mt-1.5 text-sm text-[#708087] dark:text-[#91a3aa]">
            Here’s what’s moving across {workspace.name} today.
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            href={`${base}/assistant`}
            className="flex h-10 items-center gap-2 rounded-xl border border-[#ccd5d8] bg-white px-4 text-xs font-semibold shadow-sm transition hover:-translate-y-0.5 dark:border-white/10 dark:bg-white/5"
          >
            <AppIcon name="spark" className="size-4 text-[#2f7cab]" />
            Ask Ocivo
          </Link>
          <Link
            href={`${base}/projects`}
            className="flex h-10 items-center gap-2 rounded-xl bg-[#022635] px-4 text-xs font-semibold text-white transition hover:-translate-y-0.5 dark:bg-[#2f7cab]"
          >
            <AppIcon name="plus" className="size-4" />
            New project
          </Link>
        </div>
      </section>

      {data.awaitingGeneration && (
        <section className="mt-7 rounded-2xl border border-[#2f7cab]/20 bg-[#e4eef1]/70 p-5 dark:bg-[#2f7cab]/10">
          <div className="flex flex-wrap items-start gap-4">
            <div className="brand-icon grid size-11 shrink-0 place-items-center rounded-2xl">
              <AppIcon name="spark" className="size-5 text-white" />
            </div>
            <div className="min-w-[240px] flex-1">
              <p className="text-sm font-semibold">Business profile ready to generate</p>
              <p className="mt-1 text-xs leading-relaxed text-[#64767d] dark:text-[#9fb0b7]">
                The profile is stored. Generating creates this workspace&apos;s pages, databases,
                projects and tasks from it as real records — nothing is shared with other
                workspaces.
              </p>
            </div>
            <form action={generateStructureAction} className="shrink-0">
              <input type="hidden" name="slug" value={workspace.slug} />
              <button
                type="submit"
                className="flex h-9 items-center gap-2 rounded-xl bg-[#022635] px-4 text-[11px] font-semibold text-white dark:bg-[#2f7cab]"
              >
                <AppIcon name="refresh" className="size-3.5" />
                Generate structure
              </button>
            </form>
          </div>
        </section>
      )}

      <section className="mt-8 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {data.metrics.map((metric, index) => (
          <article
            key={metric.label}
            className="group rounded-2xl border border-[#dce2e4] bg-[#fafbf9] p-4 transition hover:-translate-y-0.5 hover:shadow-[0_10px_30px_rgba(1,20,27,0.06)] dark:border-white/8 dark:bg-white/[0.035]"
          >
            <div className="flex items-start justify-between">
              <div
                className={`grid size-9 place-items-center rounded-xl ${
                  index === 0 ? 'brand-icon' : 'bg-[#e6ecee] dark:bg-white/8'
                }`}
              >
                <AppIcon
                  name={metric.icon}
                  className={`size-4 ${index === 0 ? 'text-white' : 'text-[#2f7cab]'}`}
                />
              </div>
              <AppIcon
                name="arrow"
                className="size-4 text-[#9aa7ac] opacity-0 transition group-hover:opacity-100"
              />
            </div>
            <p className="mt-5 text-[11px] font-medium text-[#7b8b91]">{metric.label}</p>
            <div className="mt-1 flex items-end justify-between gap-2">
              <p className="text-2xl font-semibold tracking-[-0.04em]">{metric.value}</p>
              <p className="pb-0.5 text-right text-[10px] font-medium text-[#2f7cab]">
                {metric.detail}
              </p>
            </div>
          </article>
        ))}
      </section>

      <div className="mt-5 grid gap-5 xl:grid-cols-[1.45fr_0.8fr]">
        <section className="rounded-2xl border border-[#dce2e4] bg-[#fafbf9] dark:border-white/8 dark:bg-white/[0.035]">
          <div className="flex items-center justify-between border-b border-[#e3e7e8] px-5 py-4 dark:border-white/8">
            <div>
              <h2 className="text-sm font-semibold">Projects in motion</h2>
              <p className="mt-0.5 text-[11px] text-[#819097]">
                {data.counts.projects} project{data.counts.projects === 1 ? '' : 's'} in this
                workspace
              </p>
            </div>
            <Link href={`${base}/projects`} className="text-[11px] font-semibold text-[#2f7cab]">
              View all
            </Link>
          </div>

          {data.projects.length === 0 ? (
            <div className="px-5 py-10 text-center">
              <p className="text-xs font-semibold">No projects yet</p>
              <p className="mx-auto mt-1.5 max-w-xs text-[11px] leading-relaxed text-[#819097]">
                Create the first project for {workspace.name}, or generate the workspace structure
                from the business profile.
              </p>
              <Link
                href={`${base}/projects`}
                className="mt-4 inline-flex h-9 items-center gap-2 rounded-xl bg-[#022635] px-4 text-[11px] font-semibold text-white dark:bg-[#2f7cab]"
              >
                <AppIcon name="plus" className="size-3.5" />
                New project
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-[#e8ebec] px-5 dark:divide-white/7">
              {data.projects.slice(0, 4).map((project) => (
                <div key={project.id} className="grid grid-cols-[1fr_auto] items-center gap-5 py-4">
                  <div>
                    <div className="flex items-center justify-between gap-3">
                      <p className="truncate text-xs font-semibold">{project.name}</p>
                      <span className="shrink-0 text-[10px] text-[#819097]">
                        {project.progress ?? 0}%
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#e4e9ea] dark:bg-white/8">
                      <div
                        className="h-full rounded-full bg-[#2f7cab]"
                        style={{ width: `${Math.min(100, Math.max(0, project.progress ?? 0))}%` }}
                      />
                    </div>
                    <p className="mt-1.5 text-[10px] text-[#91a0a6]">
                      {projectStatusLabels[project.status]}
                    </p>
                  </div>
                  <span className="rounded-full bg-[#e4eef1] px-2 py-0.5 text-[9px] font-semibold text-[#245f82] dark:bg-white/8 dark:text-[#9bd2ef]">
                    {project.status}
                  </span>
                </div>
              ))}
            </div>
          )}

          <div className="grid grid-cols-3 gap-px border-t border-[#e3e7e8] bg-[#e3e7e8] dark:border-white/8 dark:bg-white/8">
            {[
              ['Active', String(data.projectBreakdown.onTrack)],
              ['Complete', String(data.projectBreakdown.complete)],
              ['Blocked', String(data.projectBreakdown.blocked)],
            ].map(([label, value]) => (
              <div key={label} className="bg-[#fafbf9] px-5 py-3 dark:bg-[#0d242c]">
                <p className="text-lg font-semibold">{value}</p>
                <p className="text-[10px] text-[#819097]">{label}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-2xl bg-[#022635] p-5 text-white shadow-[0_14px_40px_rgba(2,38,53,0.14)]">
          <div className="flex items-start justify-between">
            <div className="brand-icon grid size-10 place-items-center rounded-2xl">
              <AppIcon name="spark" className="size-5" />
            </div>
            <span className="rounded-full bg-white/8 px-2.5 py-1 text-[9px] font-semibold text-[#9bd2ef]">
              {data.pendingRequests.length} pending
            </span>
          </div>
          <p className="mt-5 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#80b7d4]">
            AI operations
          </p>
          {data.pendingRequests[0] ? (
            <>
              <h2 className="mt-2 text-lg font-semibold leading-snug tracking-[-0.02em]">
                {data.pendingRequests[0].summary || 'A change is waiting for confirmation.'}
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-white/55">
                {planFromChangeRequest(data.pendingRequests[0])
                  ? `Proposed ${relativeTime(data.pendingRequests[0].createdAt)} · ${planItemCount(
                      planFromChangeRequest(data.pendingRequests[0])!,
                    )} record(s)`
                  : 'This request could not be read as a plan.'}
              </p>
            </>
          ) : (
            <>
              <h2 className="mt-2 text-lg font-semibold leading-snug tracking-[-0.02em]">
                No changes waiting for review.
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-white/55">
                Proposed changes are stored as change requests, reviewed here, then applied to real
                workspace records.
              </p>
            </>
          )}
          <Link
            href={`${base}/assistant`}
            className="mt-6 flex w-full items-center justify-between rounded-xl border border-white/10 bg-white/[0.07] px-4 py-3 text-xs font-semibold transition hover:bg-white/10"
          >
            {data.pendingRequests.length > 0 ? 'Review change requests' : 'Open assistant'}
            <AppIcon name="arrow" className="size-4 text-[#9bd2ef]" />
          </Link>
        </section>
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[1.35fr_0.9fr]">
        <section className="rounded-2xl border border-[#dce2e4] bg-[#fafbf9] dark:border-white/8 dark:bg-white/[0.035]">
          <div className="flex items-center justify-between px-5 py-4">
            <div>
              <h2 className="text-sm font-semibold">Upcoming tasks</h2>
              <p className="mt-0.5 text-[11px] text-[#819097]">
                {data.counts.openTasks} open · {data.counts.completedTasks} done
              </p>
            </div>
            <Link
              href={`${base}/tasks`}
              className="grid size-8 place-items-center rounded-lg border border-[#dce2e4] dark:border-white/8"
              aria-label="Add task"
            >
              <AppIcon name="plus" className="size-3.5" />
            </Link>
          </div>

          {data.tasks.length === 0 ? (
            <div className="border-t border-[#e3e7e8] px-5 py-10 text-center dark:border-white/8">
              <p className="text-xs font-semibold">Nothing scheduled</p>
              <p className="mt-1.5 text-[11px] text-[#819097]">
                Tasks created here only ever belong to {workspace.name}.
              </p>
              <Link
                href={`${base}/tasks`}
                className="mt-4 inline-flex h-9 items-center gap-2 rounded-xl bg-[#022635] px-4 text-[11px] font-semibold text-white dark:bg-[#2f7cab]"
              >
                Add a task
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-left">
                <thead>
                  <tr className="border-y border-[#e3e7e8] bg-[#f5f7f6] text-[9px] uppercase tracking-[0.1em] text-[#91a0a6] dark:border-white/8 dark:bg-white/[0.025]">
                    <th className="px-5 py-2.5 font-semibold">Task</th>
                    <th className="px-4 py-2.5 font-semibold">Status</th>
                    <th className="px-4 py-2.5 font-semibold">Due</th>
                    <th className="px-5 py-2.5 font-semibold">Priority</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e8ebec] dark:divide-white/7">
                  {data.tasks.map((task) => {
                    const due = formatDue(task.dueDate)

                    return (
                      <tr key={task.id} className="text-[11px]">
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-3">
                            <span className="size-3.5 rounded border border-[#b7c2c6]" />
                            <span className="font-medium">{task.title}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-[#708087] dark:text-[#9fb0b7]">
                          {taskStatusLabels[task.status]}
                        </td>
                        <td
                          className={`px-4 py-3.5 ${
                            due.urgent
                              ? 'font-semibold text-[#2f7cab]'
                              : 'text-[#708087] dark:text-[#9fb0b7]'
                          }`}
                        >
                          {due.label}
                        </td>
                        <td className="px-5 py-3.5">
                          <span className="rounded-full bg-[#e6ecee] px-2 py-0.5 text-[9px] font-semibold uppercase text-[#53686f] dark:bg-white/8 dark:text-[#b8c6cb]">
                            {task.priority}
                          </span>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-[#dce2e4] bg-[#fafbf9] p-5 dark:border-white/8 dark:bg-white/[0.035]">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold">Recent activity</h2>
              <p className="mt-0.5 text-[11px] text-[#819097]">Changes across this workspace</p>
            </div>
          </div>

          {data.activity.length === 0 ? (
            <p className="mt-6 text-[11px] leading-relaxed text-[#819097]">
              No activity yet. Creating a project, task, page or database records activity here.
            </p>
          ) : (
            <div className="mt-5 space-y-5">
              {data.activity.map((item, index) => (
                <div key={item.id} className="relative flex gap-3">
                  {index < data.activity.length - 1 && (
                    <span className="absolute left-[14px] top-8 h-8 w-px bg-[#dce2e4] dark:bg-white/8" />
                  )}
                  <span className="grid size-7 shrink-0 place-items-center rounded-full bg-[#e0e6e8] text-[#425962] dark:bg-white/8 dark:text-[#b8c6cb]">
                    <AppIcon name={item.icon} className="size-3.5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] leading-relaxed">{item.text}</p>
                    <p className="mt-0.5 text-[9px] text-[#91a0a6]">{item.time}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
