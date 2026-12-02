import type { ReactNode } from 'react'
import AppIcon from '@/components/AppIcon'
import type { BusinessProfileInput } from '@/lib/business-profile'

const inputClass =
  'h-11 w-full rounded-xl border border-[#ccd5d8] bg-[#fafbf9] px-3.5 text-sm outline-none transition placeholder:text-[#a2adb1] focus:border-[#2f7cab] focus:ring-4 focus:ring-[#2f7cab]/10 dark:border-white/10 dark:bg-white/5'

const textareaClass =
  'w-full resize-none rounded-xl border border-[#ccd5d8] bg-[#fafbf9] px-3.5 py-3 text-xs leading-relaxed outline-none transition placeholder:text-[#a2adb1] focus:border-[#2f7cab] focus:ring-4 focus:ring-[#2f7cab]/10 dark:border-white/10 dark:bg-white/5'

const optionalFields: {
  name: keyof BusinessProfileInput
  label: string
  placeholder: string
}[] = [
  {
    name: 'productsAndServices',
    label: 'Products or services',
    placeholder: 'Brand strategy, campaign production, content retainers…',
  },
  {
    name: 'objectives',
    label: 'Current objectives',
    placeholder: 'Grow retainers, improve delivery visibility, protect margins…',
  },
  {
    name: 'dailyChallenges',
    label: 'Daily activities and challenges',
    placeholder: 'Client updates, approvals, scheduling, resource planning…',
  },
  {
    name: 'managementNeeds',
    label: 'What should Ocivo organize?',
    placeholder: 'Projects, content calendar, client CRM, capacity and reporting…',
  },
]

export default function BusinessProfileForm({
  action,
  submitLabel,
  defaults,
  showSummary = false,
  children,
}: {
  action: (formData: FormData) => void | Promise<void>
  submitLabel: string
  defaults?: Partial<BusinessProfileInput>
  showSummary?: boolean
  children?: ReactNode
}) {
  return (
    <form action={action} className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block">
          <span className="mb-2 block text-xs font-semibold">Business name</span>
          <input
            name="businessName"
            required
            maxLength={100}
            defaultValue={defaults?.businessName ?? ''}
            placeholder="Northstar Studio"
            className={inputClass}
          />
        </label>
        <label className="block">
          <span className="mb-2 block text-xs font-semibold">Industry</span>
          <input
            name="industry"
            required
            maxLength={120}
            defaultValue={defaults?.industry ?? ''}
            placeholder="Marketing and creative services"
            className={inputClass}
          />
        </label>
      </div>

      <label className="block">
        <span className="mb-2 block text-xs font-semibold">What does your business do?</span>
        <textarea
          name="description"
          required
          minLength={30}
          maxLength={5000}
          rows={4}
          defaultValue={defaults?.description ?? ''}
          placeholder="We help growing consumer brands launch campaigns, produce content, and manage their digital presence…"
          className="w-full resize-none rounded-xl border border-[#ccd5d8] bg-[#fafbf9] px-3.5 py-3 text-sm leading-relaxed outline-none transition focus:border-[#2f7cab] focus:ring-4 focus:ring-[#2f7cab]/10 dark:border-white/10 dark:bg-white/5"
        />
      </label>

      {showSummary && (
        <label className="block">
          <span className="mb-2 block text-xs font-semibold">One-line summary</span>
          <input
            name="summary"
            maxLength={280}
            defaultValue={defaults?.summary ?? ''}
            placeholder="Client campaigns, content and digital presence for consumer brands"
            className={inputClass}
          />
        </label>
      )}

      <div className="grid gap-5 sm:grid-cols-[1fr_150px]">
        <label className="block">
          <span className="mb-2 block text-xs font-semibold">Business model</span>
          <input
            name="businessModel"
            maxLength={200}
            defaultValue={defaults?.businessModel ?? ''}
            placeholder="Project retainers and fixed-scope engagements"
            className={inputClass}
          />
        </label>
        <label className="block">
          <span className="mb-2 block text-xs font-semibold">Team size</span>
          <input
            name="teamSize"
            type="number"
            min={1}
            max={1000000}
            defaultValue={defaults?.teamSize ?? 1}
            className={inputClass}
          />
        </label>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        {optionalFields.map((field) => (
          <label key={field.name} className="block">
            <span className="mb-2 block text-xs font-semibold">{field.label}</span>
            <textarea
              name={field.name}
              maxLength={2000}
              rows={3}
              defaultValue={(defaults?.[field.name] as string | undefined) ?? ''}
              placeholder={field.placeholder}
              className={textareaClass}
            />
          </label>
        ))}
      </div>

      {children}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#e2e7e8] pt-6 dark:border-white/10">
        <p className="max-w-sm text-[10px] leading-relaxed text-[#819097]">
          This context stays inside this workspace. It scopes every AI request and is never shared
          with other workspaces.
        </p>
        <button
          type="submit"
          className="flex h-11 items-center gap-2 rounded-xl bg-[#022635] px-5 text-xs font-semibold text-white transition hover:-translate-y-0.5 dark:bg-[#2f7cab]"
        >
          {submitLabel}
          <AppIcon name="arrow" className="size-4" />
        </button>
      </div>
    </form>
  )
}
