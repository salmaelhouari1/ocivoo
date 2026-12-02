import config from '@payload-config'
import { getPayload } from 'payload'
import AppIcon from '@/components/AppIcon'
import { createDatabaseAction } from '@/app/(frontend)/w/[slug]/actions'
import { relativeTime } from '@/lib/format'
import { requireWorkspace } from '@/lib/workspace-context'
import { isModuleEnabled } from '@/lib/workspace-modules'

const databaseTypes = ['table', 'board', 'calendar', 'gallery', 'timeline'] as const
const inputClass =
  'h-10 w-full rounded-xl border border-[#ccd5d8] bg-[#fafbf9] px-3 text-xs outline-none focus:border-[#2f7cab] focus:ring-4 focus:ring-[#2f7cab]/10 dark:border-white/10 dark:bg-white/5'

const fieldNames = (schema: unknown) => {
  if (!schema || typeof schema !== 'object') return []
  const fields = (schema as { fields?: unknown }).fields
  if (!Array.isArray(fields)) return []

  return fields
    .map((field) => {
      if (!field || typeof field !== 'object') return ''
      const name = (field as { name?: unknown }).name
      return typeof name === 'string' ? name : ''
    })
    .filter(Boolean)
}

export default async function DatabasesPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ error?: string }>
}) {
  const { slug } = await params
  const { error } = await searchParams
  const { user, workspace } = await requireWorkspace(slug)

  if (!isModuleEnabled(workspace.modules, 'databases')) {
    return (
      <div className="rounded-2xl border border-[#dce2e4] bg-[#fafbf9] p-8 text-center dark:border-white/8 dark:bg-white/[0.035]">
        <p className="text-sm font-semibold">Databases are turned off for this workspace</p>
        <p className="mt-2 text-xs text-[#819097]">Enable the module in workspace settings.</p>
      </div>
    )
  }

  const payload = await getPayload({ config })
  const { docs: databases } = await payload.find({
    collection: 'workspace-databases',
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
          <h1 className="mt-2 text-[28px] font-semibold tracking-[-0.04em]">Databases</h1>
          <p className="mt-1.5 text-sm text-[#708087] dark:text-[#91a3aa]">
            {databases.length} database{databases.length === 1 ? '' : 's'} with their own field
            schema in this workspace.
          </p>
        </div>
        <a
          href="#new"
          className="flex h-10 items-center gap-2 rounded-xl bg-[#022635] px-4 text-xs font-semibold text-white dark:bg-[#2f7cab]"
        >
          <AppIcon name="plus" className="size-4" />
          New database
        </a>
      </section>

      {error && (
        <div className="mt-5 rounded-xl border border-[#e2b7b7] bg-[#fbecec] px-4 py-3 text-[11px] text-[#8d3b3b]">
          {error === 'name' ? 'Add a database name of at least 2 characters.' : error}
        </div>
      )}

      <section className="mt-6 grid gap-5 xl:grid-cols-[1.5fr_0.85fr]">
        <div className="rounded-2xl border border-[#dce2e4] bg-[#fafbf9] dark:border-white/8 dark:bg-white/[0.035]">
          {databases.length === 0 ? (
            <div className="px-5 py-12 text-center">
              <p className="text-xs font-semibold">No databases yet</p>
              <p className="mx-auto mt-1.5 max-w-xs text-[11px] leading-relaxed text-[#819097]">
                Databases model the records {workspace.name} works with — clients, deliverables,
                anything with a consistent shape.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#e8ebec] dark:divide-white/7">
              {databases.map((database) => (
                <div key={database.id} className="px-5 py-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#e4eef1] text-[#2f7cab] dark:bg-white/8 dark:text-[#9bd2ef]">
                        <AppIcon name="database" className="size-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold">{database.name}</p>
                        <p className="text-[10px] text-[#819097]">
                          {database.databaseType} view · updated {relativeTime(database.updatedAt)}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 rounded-full bg-[#e6ecee] px-2 py-0.5 text-[9px] font-medium text-[#53686f] dark:bg-white/8 dark:text-[#b8c6cb]">
                      {fieldNames(database.schema).length} fields
                    </span>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {fieldNames(database.schema).map((field) => (
                      <span
                        key={field}
                        className="rounded-md border border-[#dce2e4] bg-white px-1.5 py-0.5 text-[9px] text-[#53686f] dark:border-white/10 dark:bg-white/5 dark:text-[#9fb0b7]"
                      >
                        {field}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <section
          id="new"
          className="h-fit rounded-2xl border border-[#dce2e4] bg-[#fafbf9] p-5 dark:border-white/8 dark:bg-white/[0.035]"
        >
          <h2 className="text-sm font-semibold">New database</h2>
          <p className="mt-1 text-[11px] text-[#819097]">Defined and stored in this workspace.</p>

          <form action={createDatabaseAction} className="mt-4 space-y-3">
            <input type="hidden" name="slug" value={workspace.slug} />
            <label className="block">
              <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.1em] text-[#819097]">
                Name
              </span>
              <input name="name" required maxLength={160} placeholder="Clients" className={inputClass} />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.1em] text-[#819097]">
                View
              </span>
              <select name="databaseType" defaultValue="table" className={inputClass}>
                {databaseTypes.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.1em] text-[#819097]">
                Fields
              </span>
              <input
                name="fields"
                maxLength={600}
                placeholder="Client, Status, Owner, Notes"
                className={inputClass}
              />
              <span className="mt-1 block text-[9px] text-[#91a0a6]">
                Comma separated. Each becomes a text field.
              </span>
            </label>
            <button
              type="submit"
              className="flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#022635] text-xs font-semibold text-white dark:bg-[#2f7cab]"
            >
              <AppIcon name="plus" className="size-3.5" />
              Create database
            </button>
          </form>
        </section>
      </section>
    </div>
  )
}
