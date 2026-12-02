import type { ReactNode } from 'react'
import BrandLogo from '@/components/BrandLogo'

export default function AuthCard({
  children,
  eyebrow,
  title,
  description,
}: {
  children: ReactNode
  eyebrow: string
  title: string
  description: string
}) {
  return (
    <main className="relative min-h-screen overflow-hidden bg-[#f5f5f2] px-4 py-8 text-[#10232b]">
      <div className="absolute left-[-8rem] top-[-10rem] size-[26rem] rounded-full bg-[#2f7cab]/10 blur-[90px]" />
      <div className="absolute bottom-[-14rem] right-[-10rem] size-[30rem] rounded-full bg-[#022635]/8 blur-[100px]" />
      <div className="relative mx-auto flex min-h-[calc(100vh-4rem)] max-w-[1120px] items-center justify-center">
        <div className="grid w-full overflow-hidden rounded-[28px] border border-[#d8dfe1] bg-white shadow-[0_30px_100px_rgba(1,20,27,0.10)] lg:grid-cols-[0.85fr_1.15fr]">
          <section className="relative hidden min-h-[680px] overflow-hidden bg-[#022635] p-10 text-white lg:flex lg:flex-col">
            <div className="absolute -right-20 top-20 size-64 rounded-full bg-[#2f7cab]/30 blur-[70px]" />
            <div className="absolute bottom-6 left-8 size-48 rounded-full bg-[#7fb9d8]/15 blur-[60px]" />
            <BrandLogo inverse />
            <div className="relative my-auto">
              <div className="mb-6 flex items-center gap-2">
                <span className="h-px w-8 bg-[#7fb9d8]" />
                <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#9bd2ef]">
                  Business, organized
                </span>
              </div>
              <blockquote className="max-w-sm text-[30px] font-medium leading-[1.18] tracking-[-0.04em]">
                “Your business should never have to fit the software.”
              </blockquote>
              <p className="mt-5 max-w-xs text-sm leading-relaxed text-white/50">
                Ocivo builds the operating system around how your business already works.
              </p>
            </div>
            <div className="relative grid grid-cols-3 gap-2">
              {['Understand', 'Architect', 'Evolve'].map((step, index) => (
                <div key={step} className="rounded-xl border border-white/8 bg-white/[0.045] p-3">
                  <p className="text-[9px] text-[#7fb9d8]">0{index + 1}</p>
                  <p className="mt-2 text-[11px] font-medium">{step}</p>
                </div>
              ))}
            </div>
          </section>
          <section className="flex min-h-[620px] items-center px-6 py-12 sm:px-12 lg:px-16">
            <div className="mx-auto w-full max-w-[390px]">
              <div className="mb-10 lg:hidden">
                <BrandLogo />
              </div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#2f7cab]">
                {eyebrow}
              </p>
              <h1 className="mt-3 text-[32px] font-semibold tracking-[-0.045em]">{title}</h1>
              <p className="mt-3 text-sm leading-relaxed text-[#708087]">{description}</p>
              <div className="mt-8">{children}</div>
            </div>
          </section>
        </div>
      </div>
    </main>
  )
}
