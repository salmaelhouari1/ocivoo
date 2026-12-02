import { redirect } from 'next/navigation'
import AppIcon from '@/components/AppIcon'
import BrandLogo from '@/components/BrandLogo'
import BusinessProfileForm from '@/components/BusinessProfileForm'
import { createWorkspaceAction } from '@/app/(frontend)/workspaces/actions'
import { getUserWorkspaces } from '@/lib/workspaces'
import { requireSignedInUser } from '@/lib/workspace-context'

export default async function OnboardingPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>
}) {
  const user = await requireSignedInUser()
  const existing = await getUserWorkspaces(user, true)
  if (existing.length > 0) redirect('/workspaces')

  const { error } = await searchParams

  return (
    <main className="min-h-screen bg-[#f5f5f2] px-4 py-6 text-[#10232b] sm:px-6 lg:py-10">
      <div className="mx-auto max-w-[1040px]">
        <header className="flex items-center justify-between">
          <BrandLogo />
          <div className="flex items-center gap-3 text-[11px] text-[#708087]">
            <span className="hidden sm:inline">Business profile</span>
            <span className="h-1.5 w-24 overflow-hidden rounded-full bg-[#d9e0e2]">
              <span className="block h-full w-1/3 rounded-full bg-[#2f7cab]" />
            </span>
            <span>1 of 2</span>
          </div>
        </header>

        <div className="mt-10 grid overflow-hidden rounded-[26px] border border-[#d7dfe1] bg-white shadow-[0_25px_80px_rgba(1,20,27,0.08)] lg:grid-cols-[320px_1fr]">
          <aside className="bg-[#022635] p-7 text-white sm:p-9">
            <div className="brand-icon grid size-11 place-items-center rounded-2xl">
              <AppIcon name="spark" className="size-5" />
            </div>
            <p className="mt-8 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#8bc4e2]">
              Let’s understand your business
            </p>
            <h1 className="mt-3 text-[27px] font-semibold leading-tight tracking-[-0.04em]">
              Tell Ocivo how work really happens.
            </h1>
            <p className="mt-4 text-xs leading-relaxed text-white/55">
              Your answers become the business context for this workspace. Structure is generated
              from them, then you review the plan before anything is applied.
            </p>
            <div className="mt-10 space-y-4">
              {[
                'No empty workspace',
                'Business-specific architecture',
                'Safe, reversible improvements',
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
              <p className="text-xs text-[#708087]">
                Hi {user.name?.split(' ')[0] || 'there'}, let’s begin with the essentials.
              </p>
              <h2 className="mt-2 text-xl font-semibold tracking-[-0.025em]">
                Describe your business
              </h2>
            </div>

            {error && (
              <div className="mb-5 rounded-xl border border-[#e2b7b7] bg-[#fbecec] px-4 py-3 text-[11px] text-[#8d3b3b]">
                {decodeURIComponent(error)}
              </div>
            )}

            <BusinessProfileForm
              action={createWorkspaceAction}
              submitLabel="Create my workspace"
            />
          </section>
        </div>
      </div>
    </main>
  )
}
