import Link from 'next/link'
import AuthCard from '@/components/AuthCard'
import { loginAction } from '@/app/(frontend)/auth-actions'

export default function LoginPage() {
  return (
    <AuthCard
      eyebrow="Welcome back"
      title="Continue to your workspace"
      description="Sign in to pick up exactly where your business left off."
    >
      <form action={loginAction} className="space-y-4">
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
            autoComplete="current-password"
            required
            className="h-11 w-full rounded-xl border border-[#ccd5d8] bg-[#fafbf9] px-3.5 text-sm outline-none transition focus:border-[#2f7cab] focus:ring-4 focus:ring-[#2f7cab]/10"
          />
        </label>
        <button
          type="submit"
          className="mt-2 h-11 w-full rounded-xl bg-[#022635] text-sm font-semibold text-white transition hover:-translate-y-0.5 hover:bg-[#073747]"
        >
          Sign in
        </button>
      </form>
      <p className="mt-6 text-center text-xs text-[#708087]">
        New to Ocivo?{' '}
        <Link href="/signup" className="font-semibold text-[#2f7cab]">
          Create your workspace
        </Link>
      </p>
    </AuthCard>
  )
}
