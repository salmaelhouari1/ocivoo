import config from '@payload-config'
import { getPayload } from 'payload'
import AppIcon from '@/components/AppIcon'
import { createPageAction, togglePageFavoriteAction } from '@/app/(frontend)/w/[slug]/actions'
import { relativeTime } from '@/lib/format'
import { requireWorkspace } from '@/lib/workspace-context'
import { isModuleEnabled } from '@/lib/workspace-modules'

const kinds = ['document', 'dashboard', 'wiki', 'brief'] as const
const inputClass =
  'h-10 w-full rounded-xl border border-[#ccd5d8] bg-[#fafbf9] px-3 text-xs outline-none focus:border-[#2f7cab] focus:ring-4 focus:ring-[#2f7cab]/10 dark:border-white/10 dark:bg-white/5'

const bodyOf = (content: unknown) => {
  if (!content || typeof content !== 'object') return ''
  const blocks = (content as { blocks?: unknown }).blocks
  if (!Array.isArray(blocks)) return ''
  const first = blocks[0]
  if (!first || typeof first !== 'object') return ''
  const text = (first as { text?: unknown }).text
  return typeof text === 'string' ? text : ''
}

export default async function PagesPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ error?: string }>
}) {
  const { slug } = await params
  const { error } = await searchParams
  const { user, workspace } = await requireWorkspace(slug)

  if (!isModuleEnabled(workspace.modules, 'pages')) {
    return (
      <div className="rounded-2xl border border-[#dce2e4] bg-[#fafbf9] p-8 text-center dark:border-white/8 dark:bg-white/[0.035]">
        <p className="text-sm font-semibold">Pages are turned off for this workspace</p>
        <p className="mt-2 text-xs text-[#819097]">Enable the module in workspace settings.</p>
      </div>
    )
  }

  const payload = await getPayload({ config })
  const { docs: pages } = await payload.find({
    collection: 'workspace-pages',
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
          <h1 className="mt-2 text-[28px] font-semibold tracking-[-0.04em]">My pages</h1>
          <p className="mt-1.5 text-sm text-[#708087] dark:text-[#91a3aa]">
            {pages.length} page{pages.length === 1 ? '' : 's'} stored on this workspace.
          </p>
        </div>
        <a
          href="#new"
          className="flex h-10 items-center gap-2 rounded-xl bg-[#022635] px-4 text-xs font-semibold text-white dark:bg-[#2f7cab]"
        >
          <AppIcon name="plus" className="size-4" />
          New page
        </a>
      </section>

      {error && (
        <div className="mt-5 rounded-xl border border-[#e2b7b7] bg-[#fbecec] px-4 py-3 text-[11px] text-[#8d3b3b]">
          {error === 'title' ? 'Add a page title of at least 2 characters.' : error}
        </div>
      )}

      <section className="mt-6 grid gap-5 xl:grid-cols-[1.5fr_0.85fr]">
        <div className="grid gap-3 sm:grid-cols-2">
          {pages.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#ccd5d8] bg-white/60 p-10 text-center sm:col-span-2">
              <p className="text-xs font-semibold">No pages yet</p>
              <p className="mx-auto mt-1.5 max-w-xs text-[11px] leading-relaxed text-[#819097]">
                Pages hold documents, briefs and wiki content for {workspace.name}.
              </p>
            </div>
          ) : (
            pages.map((page) => (
              <article
                key={page.id}
                className="flex flex-col rounded-2xl border border-[#dce2e4] bg-[#fafbf9] p-4 dark:border-white/8 dark:bg-white/[0.035]"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="grid size-8 place-items-center rounded-lg bg-[#e4eef1] text-[#2f7cab] dark:bg-white/8 dark:text-[#9bd2ef]">
                    <AppIcon name="pages" className="size-4" />
                  </span>
                  <form action={togglePageFavoriteAction}>
                    <input type="hidden" name="slug" value={workspace.slug} />
                    <input type="hidden" name="id" value={page.id} />
                    <button
                      type="submit"
                      aria-label={page.favorite ? 'Remove from favourites' : 'Add to favourites'}
                      className={`grid size-7 place-items-center rounded-lg border ${
                        page.favorite
                          ? 'border-[#2f7cab]/30 bg-[#e4eef1] text-[#2f7cab]'
                          : 'border-[#dce2e4] text-[#9aa7ac] dark:border-white/10'
                      }`}
                    >
                      <AppIcon name="star" className="size-3.5" />
                    </button>
                  </form>
                </div>
                <h2 className="mt-3 line-clamp-1 text-xs font-semibold">{page.title}</h2>
                <p className="mt-1 line-clamp-3 min-h-[40px] text-[11px] leading-relaxed text-[#708087] dark:text-[#9fb0b7]">
                  {bodyOf(page.content) || 'No content yet.'}
                </p>
                <div className="mt-3 flex items-center justify-between border-t border-[#e3e7e8] pt-3 text-[9px] text-[#91a0a6] dark:border-white/8">
                  <span className="rounded-full bg-[#e6ecee] px-2 py-0.5 font-medium text-[#53686f] dark:bg-white/8 dark:text-[#b8c6cb]">
                    {page.kind}
                  </span>
                  <span>Updated {relativeTime(page.updatedAt)}</span>
                </div>
              </article>
            ))
          )}
        </div>

        <section
          id="new"
          className="h-fit rounded-2xl border border-[#dce2e4] bg-[#fafbf9] p-5 dark:border-white/8 dark:bg-white/[0.035]"
        >
          <h2 className="text-sm font-semibold">New page</h2>
          <p className="mt-1 text-[11px] text-[#819097]">Stored in {workspace.name} only.</p>

          <form action={createPageAction} className="mt-4 space-y-3">
            <input type="hidden" name="slug" value={workspace.slug} />
            <label className="block">
              <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.1em] text-[#819097]">
                Title
              </span>
              <input name="title" required maxLength={160} placeholder="Client onboarding brief" className={inputClass} />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.1em] text-[#819097]">
                Type
              </span>
              <select name="kind" defaultValue="document" className={inputClass}>
                {kinds.map((kind) => (
                  <option key={kind} value={kind}>
                    {kind}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.1em] text-[#819097]">
                Content
              </span>
              <textarea
                name="body"
                rows={6}
                maxLength={4000}
                placeholder="What this page should cover"
                className="w-full resize-none rounded-xl border border-[#ccd5d8] bg-[#fafbf9] px-3 py-2 text-xs outline-none focus:border-[#2f7cab] dark:border-white/10 dark:bg-white/5"
              />
            </label>
            <button
              type="submit"
              className="flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#022635] text-xs font-semibold text-white dark:bg-[#2f7cab]"
            >
              <AppIcon name="plus" className="size-3.5" />
              Create page
            </button>
          </form>
        </section>
      </section>
    </div>
  )
}
