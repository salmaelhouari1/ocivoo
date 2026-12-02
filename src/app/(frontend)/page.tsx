import Link from 'next/link'
import { redirect } from 'next/navigation'
import AppIcon from '@/components/AppIcon'
import BrandLogo from '@/components/BrandLogo'
import { getCurrentAppUser } from '@/lib/app-auth'
import { getUserWorkspaces } from '@/lib/workspaces'

export default async function HomePage() {
  const user = await getCurrentAppUser()

  if (user) {
    const workspaces = await getUserWorkspaces(user)
    if (workspaces.length === 0) redirect('/onboarding')
    redirect(`/w/${workspaces[0].slug}`)
  }

  return (
    <main className="min-h-screen bg-[#f5f5f2] text-[#10232b]">
      <div className="mx-auto flex min-h-screen max-w-[1180px] flex-col px-5 py-6 sm:px-8">
        <header className="flex items-center justify-between">
          <BrandLogo />
          <div className="flex items-center gap-2">
            <Link
              href="/login"
              className="rounded-lg px-3 py-2 text-xs font-semibold text-[#53686f] hover:bg-black/5"
            >
              Sign in
            </Link>
            <Link
              href="/signup"
              className="rounded-lg bg-[#022635] px-4 py-2 text-xs font-semibold text-white"
            >
              Create workspace
            </Link>
          </div>
        </header>

        <section className="flex flex-1 flex-col justify-center py-16">
          <div className="grid items-center gap-12 lg:grid-cols-[1.1fr_0.9fr]">
            <div>
              <div className="flex items-center gap-2">
                <span className="h-px w-8 bg-[#2f7cab]" />
                <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#2f7cab]">
                  AI-native business workspace
                </span>
              </div>
              <h1 className="mt-5 max-w-[620px] text-[40px] font-semibold leading-[1.06] tracking-[-0.045em] sm:text-[56px]">
                Your business should never have to fit the software.
              </h1>
              <p className="mt-6 max-w-[520px] text-[15px] leading-relaxed text-[#64767d]">
                Ocivo learns how your business actually operates, then builds real pages,
                databases, projects and tasks around it — one independent workspace per business,
                with its own members, modules and AI context.
              </p>
              <div className="mt-9 flex flex-wrap gap-3">
                <Link
                  href="/signup"
                  className="flex h-11 items-center gap-2 rounded-xl bg-[#022635] px-5 text-xs font-semibold text-white transition hover:-translate-y-0.5"
                >
                  Start with your business
                  <AppIcon name="arrow" className="size-4" />
                </Link>
                <Link
                  href="/login"
                  className="flex h-11 items-center gap-2 rounded-xl border border-[#ccd5d8] bg-white px-5 text-xs font-semibold"
                >
                  I already have a workspace
                </Link>
              </div>
            </div>

            <div className="rounded-[26px] border border-[#d7dfe1] bg-white p-6 shadow-[0_25px_80px_rgba(1,20,27,0.08)]">
              <div className="brand-icon grid size-11 place-items-center rounded-2xl">
                <AppIcon name="spark" className="size-5 text-white" />
              </div>
              <h2 className="mt-6 text-lg font-semibold tracking-[-0.03em]">
                From a conversation to a working system
              </h2>
              <div className="mt-6 space-y-5">
                {[
                  {
                    step: '01',
                    title: 'Understand',
                    body: 'Tell Ocivo how the business makes money, what the team does daily and what keeps breaking.',
                  },
                  {
                    step: '02',
                    title: 'Architect',
                    body: 'Pages, databases, projects and tasks are created as real records you can edit.',
                  },
                  {
                    step: '03',
                    title: 'Evolve',
                    body: 'Propose a change, review the plan, then apply it — per workspace, fully isolated.',
                  },
                ].map((item) => (
                  <div key={item.step} className="flex gap-4">
                    <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-[#e4eef1] text-[10px] font-bold text-[#2f7cab]">
                      {item.step}
                    </span>
                    <div>
                      <p className="text-xs font-semibold">{item.title}</p>
                      <p className="mt-1 text-[11px] leading-relaxed text-[#708087]">{item.body}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <footer className="flex flex-col items-start justify-between gap-2 border-t border-[#dce2e4] pt-5 text-[10px] text-[#819097] sm:flex-row sm:items-center">
          <span>Ocivo — an AI-powered business operating system.</span>
          <span>Multiple workspaces · Explicit integration access · Isolated data</span>
        </footer>
      </div>
    </main>
  )
}
