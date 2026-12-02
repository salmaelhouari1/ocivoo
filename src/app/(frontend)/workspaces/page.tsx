import Link from 'next/link'
import AppIcon from '@/components/AppIcon'
import BrandLogo from '@/components/BrandLogo'
import { getUserArchivedWorkspaces, getUserWorkspaces, workspaceDisplaySubtitle } from '@/lib/workspaces'
import { requireSignedInUser } from '@/lib/workspace-context'
import { relativeTime } from '@/lib/format'

const statusCopy: Record<string, { label: string; tone: string }> = {
  'awaiting-generation': { label: 'Needs generation', tone: 'bg-[#e4eef1] text-[#245f82]' },
  generating: { label: 'Generating', tone: 'bg-[#e4eef1] text-[#245f82]' },
  ready: { label: 'Live', tone: 'bg-[#e3f1e6] text-[#2c6b45]' },
  failed: { label: 'Generation failed', tone: 'bg-[#fbe8e8] text-[#8d3b3b]' },
}

export default async function WorkspacesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>
}) {
  const user = await requireSignedInUser()
  const { q } = await searchParams
  const query = (q ?? '').trim()

  const [workspaces, archived] = await Promise.all([
    getUserWorkspaces(user),
    getUserArchivedWorkspaces(user),
  ])

  const needle = query.toLowerCase()
  const filtered = needle
    ? workspaces.filter((workspace) => {
        const haystack = [
          workspace.name,
          workspace.summary,
          workspace.businessProfile?.industry,
          workspace.businessProfile?.description,
          workspace.businessProfile?.businessModel,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()

        return haystack.includes(needle)
      })
    : workspaces

  return (
    <main className="min-h-screen bg-[#f5f5f2] text-[#10232b]">
      <div className="mx-auto max-w-[1180px] px-5 py-6 sm:px-8 lg:py-10">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <BrandLogo />
          <div className="flex items-center gap-2">
            <Link
              href="/integrations"
              className="flex h-9 items-center gap-2 rounded-lg border border-[#dce2e4] bg-white px-3 text-xs font-semibold"
            >
              <AppIcon name="integration" className="size-3.5 text-[#2f7cab]" />
              Integrations
            </Link>
            <Link
              href="/workspaces/new"
              className="flex h-9 items-center gap-2 rounded-lg bg-[#022635] px-3 text-xs font-semibold text-white"
            >
              <AppIcon name="plus" className="size-3.5" />
              New workspace
            </Link>
          </div>
        </header>

        <section className="mt-10 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#2f7cab]">
              My workspaces
            </p>
            <h1 className="mt-2 text-[32px] font-semibold tracking-[-0.04em]">
              Every business, kept separate.
            </h1>
            <p className="mt-2 max-w-[560px] text-sm leading-relaxed text-[#708087]">
              Each workspace has its own pages, databases, projects, tasks, members, modules and AI
              context. Nothing is shared between them unless you explicitly grant an integration.
            </p>
          </div>
          <form action="/workspaces" className="flex h-10 w-full max-w-[320px] items-center gap-2 rounded-xl border border-[#ccd5d8] bg-white px-3">
            <AppIcon name="search" className="size-4 shrink-0 text-[#819097]" />
            <input
              name="q"
              defaultValue={query}
              placeholder="Search workspaces"
              className="min-w-0 flex-1 bg-transparent text-xs outline-none placeholder:text-[#9aa7ac]"
            />
            {query && (
              <Link href="/workspaces" className="text-[10px] font-semibold text-[#2f7cab]">
                Clear
              </Link>
            )}
          </form>
        </section>

        {filtered.length === 0 ? (
          <section className="mt-8 rounded-2xl border border-dashed border-[#ccd5d8] bg-white/60 p-10 text-center">
            <div className="mx-auto grid size-11 place-items-center rounded-2xl bg-[#e4eef1] text-[#2f7cab]">
              <AppIcon name="building" className="size-5" />
            </div>
            <h2 className="mt-4 text-sm font-semibold">
              {query ? `No workspace matches “${query}”` : 'No workspaces yet'}
            </h2>
            <p className="mx-auto mt-2 max-w-sm text-xs leading-relaxed text-[#708087]">
              {query
                ? 'Try a different name or industry, or clear the search.'
                : 'Create your first business workspace. Ocivo will ask how the business works, then generate its structure.'}
            </p>
            <Link
              href="/workspaces/new"
              className="mt-5 inline-flex h-10 items-center gap-2 rounded-xl bg-[#022635] px-4 text-xs font-semibold text-white"
            >
              <AppIcon name="plus" className="size-3.5" />
              Create workspace
            </Link>
          </section>
        ) : (
          <section className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {filtered.map((workspace) => {
              const status = statusCopy[workspace.generationStatus] ?? statusCopy['awaiting-generation']
              const modules = workspace.modules?.filter((module) => module.enabled !== false) ?? []

              return (
                <article
                  key={workspace.id}
                  className="group flex flex-col rounded-2xl border border-[#dce2e4] bg-[#fafbf9] p-5 transition hover:-translate-y-0.5 hover:shadow-[0_14px_40px_rgba(1,20,27,0.07)]"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#022635] text-xs font-semibold text-white">
                        {workspace.name.slice(0, 2).toUpperCase()}
                      </span>
                      <div className="min-w-0">
                        <h2 className="truncate text-sm font-semibold">{workspace.name}</h2>
                        <p className="truncate text-[11px] text-[#819097]">
                          {workspaceDisplaySubtitle(workspace)}
                        </p>
                      </div>
                    </div>
                    <span className={`shrink-0 rounded-full px-2 py-0.5 text-[9px] font-semibold ${status.tone}`}>
                      {status.label}
                    </span>
                  </div>

                  <p className="mt-4 line-clamp-3 min-h-[48px] text-[11px] leading-relaxed text-[#708087]">
                    {workspace.summary || workspace.businessProfile?.description}
                  </p>

                  <div className="mt-4 flex flex-wrap gap-1.5">
                    <span className="rounded-full bg-[#e6ecee] px-2 py-0.5 text-[9px] font-medium text-[#53686f]">
                      {workspace.members?.length ?? 0} member
                      {(workspace.members?.length ?? 0) === 1 ? '' : 's'}
                    </span>
                    <span className="rounded-full bg-[#e6ecee] px-2 py-0.5 text-[9px] font-medium text-[#53686f]">
                      {modules.length} modules
                    </span>
                    <span className="rounded-full bg-[#e6ecee] px-2 py-0.5 text-[9px] font-medium text-[#53686f]">
                      {workspace.businessProfile?.teamSize ?? 1} people
                    </span>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-[#e3e7e8] pt-4">
                    <span className="text-[9px] text-[#91a0a6]">
                      Updated {relativeTime(workspace.updatedAt)}
                    </span>
                    <div className="flex items-center gap-2">
                      <Link
                        href={`/w/${workspace.slug}/settings`}
                        className="rounded-lg border border-[#dce2e4] px-2.5 py-1.5 text-[10px] font-semibold text-[#53686f]"
                      >
                        Settings
                      </Link>
                      <Link
                        href={`/w/${workspace.slug}`}
                        className="flex items-center gap-1 rounded-lg bg-[#022635] px-2.5 py-1.5 text-[10px] font-semibold text-white"
                      >
                        Open
                        <AppIcon name="arrow" className="size-3" />
                      </Link>
                    </div>
                  </div>
                </article>
              )
            })}
          </section>
        )}

        {archived.length > 0 && (
          <section className="mt-10">
            <h2 className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#91a0a6]">
              Archived workspaces
            </h2>
            <div className="mt-3 divide-y divide-[#e3e7e8] rounded-2xl border border-[#dce2e4] bg-[#fafbf9]">
              {archived.map((workspace) => (
                <div key={workspace.id} className="flex items-center justify-between gap-3 px-5 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold">{workspace.name}</p>
                    <p className="truncate text-[10px] text-[#819097]">
                      Archived {relativeTime(workspace.updatedAt)}
                    </p>
                  </div>
                  <Link
                    href={`/w/${workspace.slug}/settings`}
                    className="shrink-0 rounded-lg border border-[#dce2e4] px-2.5 py-1.5 text-[10px] font-semibold text-[#53686f]"
                  >
                    Restore
                  </Link>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  )
}
