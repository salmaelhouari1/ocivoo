import Link from 'next/link'
import AppIcon from '@/components/AppIcon'
import BrandLogo from '@/components/BrandLogo'
import BusinessProfileForm from '@/components/BusinessProfileForm'
import { createWorkspaceAction } from '@/app/(frontend)/workspaces/actions'
import { requireSignedInUser } from '@/lib/workspace-context'

export default async function NewWorkspacePage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>
}) {
  await requireSignedInUser()
  const { error } = await searchParams

  return (
    <main className="min-h-screen bg-[#f5f5f2] px-4 py-6 text-[#10232b] sm:px-6 lg:py-10">
      <div className="mx-auto max-w-[1040px]">
        <header className="flex items-center justify-between">
          <Link href="/workspaces">
            <BrandLogo />
          </Link>
          <Link
            href="/workspaces"
            className="flex items-center gap-2 rounded-lg border border-[#ccd5d8] bg-white px-3 py-2 text-[11px] font-semibold text-[#53686f]"
          >
            <AppIcon name="close" className="size-3.5" />
            Cancel
          </Link>
        </header>

        <div className="mt-8 grid overflow-hidden rounded-[26px] border border-[#d7dfe1] bg-white shadow-[0_25px_80px_rgba(1,20,27,0.08)] lg:grid-cols-[320px_1fr]">
          <aside className="bg-[#022635] p-7 text-white sm:p-9">
            <div className="brand-icon grid size-11 place-items-center rounded-2xl">
              <AppIcon name="building" className="size-5 text-white" />
            </div>
            <p className="mt-8 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#8bc4e2]">
              A separate business
            </p>
            <h1 className="mt-3 text-[27px] font-semibold leading-tight tracking-[-0.04em]">
              New workspace, new operating system.
            </h1>
            <p className="mt-4 text-xs leading-relaxed text-white/55">
              This workspace gets its own data, members, modules and AI context. Existing workspaces
              are untouched and cannot read anything created here.
            </p>
            <div className="mt-10 space-y-4">
              {[
                'Reuses the AI-guided onboarding flow',
                'Generates real pages, databases and work',
                'Integration access is opt-in per workspace',
              ].map((item) => (
                <div key={item} className="flex items-center gap-3 text-[11px] text-white/75">
                  <span className="grid size-5 place-items-center rounded-full bg-[#2f7cab]/30">
                    <span className="size-1.5 rounded-full bg-[#9bd2ef]" />
                  </span>
                  {item}
                </div>
              ))}
            </div>
          </aside>

          <section className="p-6 sm:p-10">
            <div className="mb-7">
              <p className="text-xs text-[#708087]">Step 1 of 2 · Business context</p>
              <h2 className="mt-2 text-xl font-semibold tracking-[-0.025em]">
                Describe this business
              </h2>
            </div>

            {error && (
              <div className="mb-5 rounded-xl border border-[#e2b7b7] bg-[#fbecec] px-4 py-3 text-[11px] text-[#8d3b3b]">
                {decodeURIComponent(error)}
              </div>
            )}

            <BusinessProfileForm
              action={createWorkspaceAction}
              submitLabel="Create workspace"
              showSummary
            />
          </section>
        </div>
      </div>
    </main>
  )
}
