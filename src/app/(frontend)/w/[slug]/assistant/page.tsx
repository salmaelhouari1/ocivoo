import config from '@payload-config'
import { getPayload } from 'payload'
import AppIcon from '@/components/AppIcon'
import {
  applyChangeRequestAction,
  createChangeRequestAction,
  generateStructureAction,
  rejectChangeRequestAction,
} from '@/app/(frontend)/w/[slug]/actions'
import { planFromChangeRequest } from '@/lib/ai/generation'
import { planItemCount, planSummaryLine } from '@/lib/ai/plan'
import { relativeTime } from '@/lib/format'
import { requireWorkspace } from '@/lib/workspace-context'

const statusTone: Record<string, string> = {
  queued: 'bg-[#e6ecee] text-[#53686f]',
  analyzing: 'bg-[#e4eef1] text-[#245f82]',
  'awaiting-confirmation': 'bg-[#fdf1d6] text-[#7a5c1c]',
  applied: 'bg-[#e3f1e6] text-[#2c6b45]',
  rejected: 'bg-[#f1e8e8] text-[#7d4a4a]',
  failed: 'bg-[#fbe8e8] text-[#8d3b3b]',
}

const inputClass =
  'h-10 w-full rounded-xl border border-[#ccd5d8] bg-[#fafbf9] px-3 text-xs outline-none focus:border-[#2f7cab] focus:ring-4 focus:ring-[#2f7cab]/10 dark:border-white/10 dark:bg-white/5'

export default async function AssistantPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ applied?: string; rejected?: string; error?: string }>
}) {
  const { slug } = await params
  const { applied, rejected, error } = await searchParams
  const { user, workspace } = await requireWorkspace(slug)

  const payload = await getPayload({ config })
  const { docs: requests } = await payload.find({
    collection: 'ai-change-requests',
    where: { workspace: { equals: workspace.id } },
    overrideAccess: false,
    user,
    sort: '-createdAt',
    limit: 50,
    depth: 0,
  })

  const pending = requests.filter((request) => request.status === 'awaiting-confirmation')
  const history = requests.filter((request) => request.status !== 'awaiting-confirmation')

  return (
    <div>
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#2f7cab]">
            {workspace.name}
          </p>
          <h1 className="mt-2 text-[28px] font-semibold tracking-[-0.04em]">Ocivo assistant</h1>
          <p className="mt-1.5 max-w-[620px] text-sm leading-relaxed text-[#708087] dark:text-[#91a3aa]">
            Every proposal is stored as a change request, shown as a concrete plan, and only written
            to this workspace when you confirm it.
          </p>
        </div>
        <form action={generateStructureAction}>
          <input type="hidden" name="slug" value={workspace.slug} />
          <button
            type="submit"
            className="flex h-10 items-center gap-2 rounded-xl border border-[#ccd5d8] bg-white px-4 text-xs font-semibold dark:border-white/10 dark:bg-white/5"
          >
            <AppIcon name="refresh" className="size-4 text-[#2f7cab]" />
            {workspace.generationStatus === 'ready' ? 'Regenerate structure' : 'Generate structure'}
          </button>
        </form>
      </section>

      {applied && (
        <div className="mt-5 rounded-xl border border-[#2f7cab]/25 bg-[#e4eef1] px-4 py-2.5 text-[11px] text-[#245f82] dark:bg-[#2f7cab]/12 dark:text-[#9bd2ef]">
          Applied {applied} record{applied === '1' ? '' : 's'} to {workspace.name}.
        </div>
      )}

      {rejected && (
        <div className="mt-5 rounded-xl border border-[#e2e7e8] bg-white px-4 py-2.5 text-[11px] text-[#53686f] dark:border-white/10 dark:bg-white/5 dark:text-[#9fb0b7]">
          Change request rejected. Nothing was written.
        </div>
      )}

      {error && (
        <div className="mt-5 rounded-xl border border-[#e2b7b7] bg-[#fbecec] px-4 py-3 text-[11px] text-[#8d3b3b]">
          {decodeURIComponent(error)}
        </div>
      )}

      <div className="mt-6 grid gap-5 xl:grid-cols-[1.35fr_0.9fr]">
        <div className="space-y-5">
          <section className="rounded-2xl border border-[#dce2e4] bg-[#fafbf9] dark:border-white/8 dark:bg-white/[0.035]">
            <div className="flex items-center justify-between border-b border-[#e3e7e8] px-5 py-4 dark:border-white/8">
              <div>
                <h2 className="text-sm font-semibold">Waiting for confirmation</h2>
                <p className="mt-0.5 text-[11px] text-[#819097]">
                  {pending.length} request{pending.length === 1 ? '' : 's'} not applied yet
                </p>
              </div>
              <AppIcon name="shield" className="size-4 text-[#2f7cab]" />
            </div>

            {pending.length === 0 ? (
              <p className="px-5 py-8 text-[11px] leading-relaxed text-[#819097]">
                Nothing waiting. Use the composer to propose a project, task, page, database or a
                full workspace structure.
              </p>
            ) : (
              <div className="divide-y divide-[#e8ebec] dark:divide-white/7">
                {pending.map((request) => {
                  const plan = planFromChangeRequest(request)

                  return (
                    <div key={request.id} className="px-5 py-4">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-xs font-semibold">
                            {request.summary || 'Proposed change'}
                          </p>
                          <p className="mt-1 text-[10px] text-[#819097]">
                            {request.kind} · proposed {relativeTime(request.createdAt)} ·{' '}
                            {plan ? planSummaryLine(plan) : 'unreadable plan'}
                          </p>
                        </div>
                        <span className="shrink-0 rounded-full bg-[#fdf1d6] px-2 py-0.5 text-[9px] font-semibold text-[#7a5c1c]">
                          awaiting confirmation
                        </span>
                      </div>

                      {request.prompt && (
                        <p className="mt-2 rounded-lg bg-white px-3 py-2 text-[10px] leading-relaxed text-[#53686f] dark:bg-white/5 dark:text-[#9fb0b7]">
                          “{request.prompt}”
                        </p>
                      )}

                      {plan && (
                        <ul className="mt-2 space-y-1 text-[10px] text-[#708087] dark:text-[#9fb0b7]">
                          {plan.projects.slice(0, 3).map((project) => (
                            <li key={`p-${project.name}`}>Project · {project.name}</li>
                          ))}
                          {plan.tasks.slice(0, 3).map((task) => (
                            <li key={`t-${task.title}`}>Task · {task.title}</li>
                          ))}
                          {plan.pages.slice(0, 3).map((page) => (
                            <li key={`g-${page.title}`}>Page · {page.title}</li>
                          ))}
                          {plan.databases.slice(0, 3).map((database) => (
                            <li key={`d-${database.name}`}>Database · {database.name}</li>
                          ))}
                          {planItemCount(plan) > 12 && (
                            <li>…and {planItemCount(plan) - 12} more records</li>
                          )}
                        </ul>
                      )}

                      <div className="mt-3 flex items-center gap-2">
                        <form action={applyChangeRequestAction}>
                          <input type="hidden" name="slug" value={workspace.slug} />
                          <input type="hidden" name="request" value={request.id} />
                          <button
                            type="submit"
                            className="flex h-8 items-center gap-1.5 rounded-lg bg-[#022635] px-3 text-[10px] font-semibold text-white dark:bg-[#2f7cab]"
                          >
                            <AppIcon name="check" className="size-3" />
                            Apply to workspace
                          </button>
                        </form>
                        <form action={rejectChangeRequestAction}>
                          <input type="hidden" name="slug" value={workspace.slug} />
                          <input type="hidden" name="request" value={request.id} />
                          <button
                            type="submit"
                            className="h-8 rounded-lg border border-[#dce2e4] px-3 text-[10px] font-semibold text-[#53686f] dark:border-white/10 dark:text-[#9fb0b7]"
                          >
                            Reject
                          </button>
                        </form>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-[#dce2e4] bg-[#fafbf9] dark:border-white/8 dark:bg-white/[0.035]">
            <div className="border-b border-[#e3e7e8] px-5 py-4 dark:border-white/8">
              <h2 className="text-sm font-semibold">Change log</h2>
              <p className="mt-0.5 text-[11px] text-[#819097]">
                Audit trail of every proposal for this workspace
              </p>
            </div>

            {history.length === 0 ? (
              <p className="px-5 py-8 text-[11px] text-[#819097]">No change requests yet.</p>
            ) : (
              <div className="divide-y divide-[#e8ebec] dark:divide-white/7">
                {history.map((request) => (
                  <div key={request.id} className="flex flex-wrap items-start justify-between gap-2 px-5 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-[11px] font-medium">
                        {request.summary || request.prompt.slice(0, 80)}
                      </p>
                      <p className="mt-0.5 text-[9px] text-[#91a0a6]">
                        {request.kind} · {relativeTime(request.appliedAt || request.updatedAt)}
                        {request.errorMessage ? ` · ${request.errorMessage}` : ''}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[9px] font-semibold ${
                        statusTone[request.status] ?? statusTone.queued
                      }`}
                    >
                      {request.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        <section className="h-fit rounded-2xl border border-[#dce2e4] bg-[#fafbf9] p-5 dark:border-white/8 dark:bg-white/[0.035]">
          <h2 className="text-sm font-semibold">Propose a change</h2>
          <p className="mt-1 text-[11px] leading-relaxed text-[#819097]">
            Pick what to create, describe it, then review the plan before applying. Nothing is
            written until you confirm.
          </p>

          <form action={createChangeRequestAction} className="mt-4 space-y-3">
            <input type="hidden" name="slug" value={workspace.slug} />

            <label className="block">
              <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.1em] text-[#819097]">
                Change
              </span>
              <select name="intent" defaultValue="generate-structure" className={inputClass}>
                <option value="generate-structure">Generate structure from business profile</option>
                <option value="add-project">Add project</option>
                <option value="add-task">Add task</option>
                <option value="add-page">Add page</option>
                <option value="add-database">Add database</option>
              </select>
            </label>

            <label className="block">
              <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.1em] text-[#819097]">
                Why (optional)
              </span>
              <textarea
                name="prompt"
                rows={2}
                maxLength={8000}
                placeholder="Context for this change"
                className="w-full resize-none rounded-xl border border-[#ccd5d8] bg-[#fafbf9] px-3 py-2 text-xs outline-none focus:border-[#2f7cab] dark:border-white/10 dark:bg-white/5"
              />
            </label>

            <details className="rounded-xl border border-[#e2e7e8] p-3 dark:border-white/10">
              <summary className="cursor-pointer text-[11px] font-semibold">Project fields</summary>
              <div className="mt-3 space-y-2">
                <input name="projectName" maxLength={160} placeholder="Project name" className={inputClass} />
                <textarea
                  name="projectSummary"
                  rows={2}
                  maxLength={2000}
                  placeholder="Project summary"
                  className="w-full resize-none rounded-xl border border-[#ccd5d8] bg-[#fafbf9] px-3 py-2 text-xs outline-none focus:border-[#2f7cab] dark:border-white/10 dark:bg-white/5"
                />
                <select name="projectStatus" defaultValue="planned" className={inputClass}>
                  <option value="planned">Planned</option>
                  <option value="active">Active</option>
                  <option value="blocked">Blocked</option>
                  <option value="complete">Complete</option>
                </select>
              </div>
            </details>

            <details className="rounded-xl border border-[#e2e7e8] p-3 dark:border-white/10">
              <summary className="cursor-pointer text-[11px] font-semibold">Task fields</summary>
              <div className="mt-3 space-y-2">
                <input name="taskTitle" maxLength={240} placeholder="Task title" className={inputClass} />
                <select name="taskStatus" defaultValue="inbox" className={inputClass}>
                  <option value="inbox">Inbox</option>
                  <option value="next">Next up</option>
                  <option value="in-progress">In progress</option>
                  <option value="blocked">Blocked</option>
                  <option value="done">Done</option>
                </select>
                <select name="taskPriority" defaultValue="medium" className={inputClass}>
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </select>
                <input name="projectName" maxLength={160} placeholder="Existing project name (optional)" className={inputClass} />
                <textarea
                  name="taskNotes"
                  rows={2}
                  maxLength={4000}
                  placeholder="Notes"
                  className="w-full resize-none rounded-xl border border-[#ccd5d8] bg-[#fafbf9] px-3 py-2 text-xs outline-none focus:border-[#2f7cab] dark:border-white/10 dark:bg-white/5"
                />
              </div>
            </details>

            <details className="rounded-xl border border-[#e2e7e8] p-3 dark:border-white/10">
              <summary className="cursor-pointer text-[11px] font-semibold">Page fields</summary>
              <div className="mt-3 space-y-2">
                <input name="pageTitle" maxLength={160} placeholder="Page title" className={inputClass} />
                <select name="pageKind" defaultValue="document" className={inputClass}>
                  <option value="document">Document</option>
                  <option value="dashboard">Dashboard</option>
                  <option value="wiki">Wiki</option>
                  <option value="brief">Brief</option>
                </select>
                <textarea
                  name="pageBody"
                  rows={3}
                  maxLength={4000}
                  placeholder="Page content"
                  className="w-full resize-none rounded-xl border border-[#ccd5d8] bg-[#fafbf9] px-3 py-2 text-xs outline-none focus:border-[#2f7cab] dark:border-white/10 dark:bg-white/5"
                />
              </div>
            </details>

            <details className="rounded-xl border border-[#e2e7e8] p-3 dark:border-white/10">
              <summary className="cursor-pointer text-[11px] font-semibold">Database fields</summary>
              <div className="mt-3 space-y-2">
                <input name="databaseName" maxLength={160} placeholder="Database name" className={inputClass} />
                <select name="databaseType" defaultValue="table" className={inputClass}>
                  <option value="table">Table</option>
                  <option value="board">Board</option>
                  <option value="calendar">Calendar</option>
                  <option value="gallery">Gallery</option>
                  <option value="timeline">Timeline</option>
                </select>
                <input
                  name="databaseFields"
                  maxLength={600}
                  placeholder="Client, Status, Owner"
                  className={inputClass}
                />
              </div>
            </details>

            <p className="text-[9px] leading-relaxed text-[#91a0a6]">
              Only the group matching the selected change is used. Field values are validated on the
              server before a plan is stored.
            </p>

            <button
              type="submit"
              className="flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#022635] text-xs font-semibold text-white dark:bg-[#2f7cab]"
            >
              <AppIcon name="spark" className="size-3.5" />
              Propose change
            </button>
          </form>
        </section>
      </div>
    </div>
  )
}
