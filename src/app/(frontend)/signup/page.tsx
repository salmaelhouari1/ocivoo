import Link from 'next/link'
import AuthCard from '@/components/AuthCard'
import { signupAction } from '@/app/(frontend)/auth-actions'

export default function SignupPage() {
  return (
    <AuthCard
      eyebrow="Create your workspace"
      title="Start with your business, not a blank page"
      description="After account creation, Ocivo will learn how your business operates."
    >
      <form action={signupAction} className="space-y-4">
        <label className="block">
          <span className="mb-2 block text-xs font-semibold">Your name</span>
          <input
            name="name"
            autoComplete="name"
            required
            minLength={2}
            placeholder="Alex Morgan"
            className="h-11 w-full rounded-xl border border-[#ccd5d8] bg-[#fafbf9] px-3.5 text-sm outline-none transition placeholder:text-[#a2adb1] focus:border-[#2f7cab] focus:ring-4 focus:ring-[#2f7cab]/10"
          />
        </label>
        <label className="block">
          <span className="mb-2 block text-xs font-semibold">Work email</span>
          <input
            name="email"
            type="email"
            autoComplete="email"
            required
            placeholder="you@company.com"
            className="h-11 w-full rounded-xl border border-[#ccd5d8] bg-[#fafbf9] px-3.5 text-sm outline-none transition placeholder:text-[#a2adb1] focus:border-[#2f7cab] focus:ring-4 focus:ring-[#2f7cab]/10"
          />
        </label>
        <label className="block">
          <span className="mb-2 block text-xs font-semibold">Password</span>
          <input
            name="password"
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            placeholder="At least 8 characters"
            className="h-11 w-full rounded-xl border border-[#ccd5d8] bg-[#fafbf9] px-3.5 text-sm outline-none transition placeholder:text-[#a2adb1] focus:border-[#2f7cab] focus:ring-4 focus:ring-[#2f7cab]/10"
          />
        </label>
        <button
          type="submit"
          className="mt-2 h-11 w-full rounded-xl bg-[#022635] text-sm font-semibold text-white transition hover:-translate-y-0.5 hover:bg-[#073747]"
        >
          Continue
        </button>
      </form>
      <p className="mt-6 text-center text-xs text-[#708087]">
        Already have an account?{' '}
        <Link href="/login" className="font-semibold text-[#2f7cab]">
          Sign in
        </Link>
      </p>
    </AuthCard>
  )
}
