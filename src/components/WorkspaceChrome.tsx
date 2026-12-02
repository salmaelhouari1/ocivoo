'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState, type ReactNode } from 'react'
import AppIcon from '@/components/AppIcon'
import BrandLogo from '@/components/BrandLogo'
import { logoutAction } from '@/app/(frontend)/auth-actions'
import {
  workspaceModuleCatalog,
  workspaceModuleHref,
  type WorkspaceModuleKey,
} from '@/lib/workspace-modules'

export type ChromeWorkspace = {
  id: string
  name: string
  slug: string
  subtitle: string
  generationStatus: string
  modules: WorkspaceModuleKey[]
  pendingRequests: number
  integrations: number
}

export type ChromeWorkspaceSummary = {
  id: string
  name: string
  slug: string
  subtitle: string
}

export type ChromeUser = {
  name: string
  email: string
}

const initialsOf = (value: string) =>
  value
    .split(/[\s@._-]+/)
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase() || 'OC'

export default function WorkspaceChrome({
  workspace,
  workspaces,
  user,
  children,
}: {
  workspace: ChromeWorkspace
  workspaces: ChromeWorkspaceSummary[]
  user: ChromeUser
  children: ReactNode
}) {
  const pathname = usePathname()
  const [dark, setDark] = useState(false)
  const [mobileNav, setMobileNav] = useState(false)
  const [switcherOpen, setSwitcherOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)

  const modules = workspaceModuleCatalog.filter((module) =>
    workspace.modules.includes(module.key),
  )
  const activeModule =
    modules.find((module) => workspaceModuleHref(workspace.slug, module) === pathname) ??
    modules[0]

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setSearchOpen(true)
      }
      if (event.key === 'Escape') {
        setSearchOpen(false)
        setMobileNav(false)
        setSwitcherOpen(false)
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  useEffect(() => {
    setMobileNav(false)
    setSwitcherOpen(false)
    setSearchOpen(false)
  }, [pathname])

  const base = `/w/${workspace.slug}`
  const quickLinks = [
    { label: 'My workspaces', href: '/workspaces' },
    { label: 'Integrations hub', href: '/integrations' },
    ...modules
      .filter((module) => module.key !== 'dashboard')
      .map((module) => ({
        label: module.label,
        href: workspaceModuleHref(workspace.slug, module),
      })),
    { label: 'Workspace settings', href: `${base}/settings` },
  ]

  return (
    <main className={dark ? 'dark' : ''}>
      <div className="min-h-screen bg-[#f5f5f2] text-[#10232b] transition-colors dark:bg-[#071920] dark:text-[#edf5f7]">
        {mobileNav && (
          <button
            type="button"
            aria-label="Close navigation"
            className="fixed inset-0 z-30 bg-[#01141b]/40 backdrop-blur-sm lg:hidden"
            onClick={() => setMobileNav(false)}
          />
        )}

        <aside
          className={`fixed inset-y-0 left-0 z-40 flex w-[256px] flex-col border-r border-[#dce2e4] bg-[#f9faf8] transition-transform duration-300 dark:border-white/8 dark:bg-[#092029] ${
            mobileNav ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
          }`}
        >
          <div className="flex h-[72px] items-center justify-between px-5">
            <Link href="/workspaces" aria-label="All workspaces">
              <BrandLogo />
            </Link>
            <button
              type="button"
              onClick={() => setMobileNav(false)}
              className="grid size-8 place-items-center rounded-lg text-[#66777e] hover:bg-black/5 lg:hidden"
              aria-label="Close navigation"
            >
              <AppIcon name="close" className="size-4" />
            </button>
          </div>

          <div className="relative px-3">
            <button
              type="button"
              onClick={() => setSwitcherOpen((open) => !open)}
              aria-expanded={switcherOpen}
              className="flex w-full items-center gap-3 rounded-xl border border-[#dce2e4] bg-white px-3 py-2.5 text-left shadow-[0_1px_1px_rgba(1,20,27,0.03)] dark:border-white/8 dark:bg-white/5"
            >
              <span className="grid size-8 place-items-center rounded-lg bg-[#022635] text-xs font-semibold text-white">
                {initialsOf(workspace.name).slice(0, 2)}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] font-semibold">{workspace.name}</span>
                <span className="block truncate text-[11px] text-[#819097]">
                  {workspace.subtitle}
                </span>
              </span>
              <AppIcon name="chevron" className="size-3.5 text-[#819097]" />
            </button>

            {switcherOpen && (
              <div className="absolute left-3 right-3 z-50 mt-1 overflow-hidden rounded-xl border border-[#dce2e4] bg-white shadow-[0_18px_50px_rgba(1,20,27,0.14)] dark:border-white/10 dark:bg-[#102a34]">
                <p className="px-3 pb-1 pt-3 text-[9px] font-semibold uppercase tracking-[0.14em] text-[#91a0a6]">
                  Switch workspace
                </p>
                <div className="max-h-[240px] overflow-y-auto py-1">
                  {workspaces.map((entry) => (
                    <Link
                      key={entry.id}
                      href={`/w/${entry.slug}`}
                      className={`flex items-start gap-2 px-3 py-2 text-left hover:bg-[#f1f4f3] dark:hover:bg-white/5 ${
                        entry.id === workspace.id ? 'bg-[#e4eef1] dark:bg-[#2f7cab]/15' : ''
                      }`}
                    >
                      <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-md bg-[#022635]/8 text-[9px] font-bold text-[#022635] dark:bg-white/10 dark:text-white">
                        {initialsOf(entry.name).slice(0, 2)}
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-[12px] font-medium">{entry.name}</span>
                        <span className="block truncate text-[10px] text-[#819097]">
                          {entry.subtitle}
                        </span>
                      </span>
                    </Link>
                  ))}
                </div>
                <div className="border-t border-[#e3e7e8] p-1 dark:border-white/8">
                  <Link
                    href="/workspaces"
                    className="flex items-center gap-2 rounded-lg px-2 py-2 text-[11px] text-[#53686f] hover:bg-[#f1f4f3] dark:text-[#9fb0b7] dark:hover:bg-white/5"
                  >
                    <AppIcon name="building" className="size-3.5" />
                    All workspaces
                  </Link>
                  <Link
                    href="/workspaces/new"
                    className="flex items-center gap-2 rounded-lg px-2 py-2 text-[11px] font-semibold text-[#2f7cab] hover:bg-[#f1f4f3] dark:hover:bg-white/5"
                  >
                    <AppIcon name="plus" className="size-3.5" />
                    New workspace
                  </Link>
                </div>
              </div>
            )}
          </div>

          <nav className="mt-6 flex-1 overflow-y-auto px-3">
            <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#91a0a6]">
              Workspace
            </p>
            <div className="space-y-0.5">
              {modules.map((module) => {
                const href = workspaceModuleHref(workspace.slug, module)
                const active = pathname === href

                return (
                  <Link
                    key={module.key}
                    href={href}
                    className={`group flex w-full items-center gap-3 rounded-lg px-3 py-2 text-[13px] transition-colors ${
                      active
                        ? 'bg-[#e4eef1] font-semibold text-[#022635] dark:bg-[#2f7cab]/20 dark:text-white'
                        : 'text-[#64767d] hover:bg-black/[0.035] hover:text-[#022635] dark:text-[#9fb0b7] dark:hover:bg-white/5 dark:hover:text-white'
                    }`}
                  >
                    <AppIcon name={module.icon} className="size-[17px]" />
                    <span className="flex-1 text-left">{module.label}</span>
                    {module.key === 'assistant' && workspace.pendingRequests > 0 && (
                      <span className="rounded-full bg-[#2f7cab] px-1.5 text-[9px] font-semibold text-white">
                        {workspace.pendingRequests}
                      </span>
                    )}
                  </Link>
                )
              })}
            </div>

            <div className="my-5 h-px bg-[#e1e6e7] dark:bg-white/8" />
            <div className="space-y-0.5">
              <Link
                href="/workspaces"
                className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-[13px] text-[#64767d] transition-colors hover:bg-black/[0.035] hover:text-[#022635] dark:text-[#9fb0b7] dark:hover:bg-white/5 dark:hover:text-white"
              >
                <AppIcon name="building" className="size-[17px]" />
                My workspaces
              </Link>
              <Link
                href="/integrations"
                className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-[13px] text-[#64767d] transition-colors hover:bg-black/[0.035] hover:text-[#022635] dark:text-[#9fb0b7] dark:hover:bg-white/5 dark:hover:text-white"
              >
                <AppIcon name="integration" className="size-[17px]" />
                Integrations
                {workspace.integrations > 0 && (
                  <span className="ml-auto text-[10px] font-medium text-[#91a0a6]">
                    {workspace.integrations}
                  </span>
                )}
              </Link>
            </div>

            <div className="mt-8 px-2">
              <div className="relative overflow-hidden rounded-2xl bg-[#022635] p-4 text-white">
                <div className="absolute -right-5 -top-6 size-20 rounded-full bg-[#2f7cab]/35 blur-2xl" />
                <div className="relative">
                  <div className="mb-3 grid size-8 place-items-center rounded-xl bg-white/12">
                    <AppIcon name="spark" className="size-4 text-[#9bd2ef]" />
                  </div>
                  <p className="text-xs font-semibold">Ocivo intelligence</p>
                  <p className="mt-1 text-[11px] leading-relaxed text-white/55">
                    {workspace.pendingRequests > 0
                      ? `${workspace.pendingRequests} proposed change${
                          workspace.pendingRequests === 1 ? '' : 's'
                        } waiting for your confirmation.`
                      : 'Propose a change, review the plan, then apply it to real records.'}
                  </p>
                  <Link
                    href={`${base}/assistant`}
                    className="mt-3 inline-block text-[11px] font-semibold text-[#9bd2ef]"
                  >
                    Open assistant
                  </Link>
                </div>
              </div>
            </div>
          </nav>

          <div className="border-t border-[#e1e6e7] p-3 dark:border-white/8">
            <Link
              href={`${base}/settings`}
              className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-[13px] text-[#64767d] hover:bg-black/[0.035] dark:text-[#9fb0b7] dark:hover:bg-white/5"
            >
              <AppIcon name="settings" className="size-[17px]" />
              Settings
            </Link>
            <form action={logoutAction}>
              <button
                type="submit"
                className="mt-1 w-full rounded-lg px-3 py-2 text-left text-[12px] text-[#819097] hover:bg-black/[0.035] dark:hover:bg-white/5"
              >
                Sign out
              </button>
            </form>
          </div>
        </aside>

        <div className="lg:pl-[256px]">
          <header className="sticky top-0 z-20 flex h-[72px] items-center gap-3 border-b border-[#dce2e4] bg-[#f5f5f2]/90 px-4 backdrop-blur-xl sm:px-6 lg:px-8 dark:border-white/8 dark:bg-[#071920]/90">
            <button
              type="button"
              onClick={() => setMobileNav(true)}
              className="grid size-9 place-items-center rounded-lg border border-[#dce2e4] bg-white lg:hidden dark:border-white/8 dark:bg-white/5"
              aria-label="Open navigation"
            >
              <AppIcon name="menu" className="size-4" />
            </button>

            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="flex h-9 min-w-0 max-w-[460px] flex-1 items-center gap-2 rounded-lg border border-[#dce2e4] bg-white px-3 text-left text-xs text-[#7b8b91] shadow-[0_1px_1px_rgba(1,20,27,0.02)] dark:border-white/8 dark:bg-white/5 dark:text-[#9fb0b7]"
            >
              <AppIcon name="search" className="size-4 shrink-0" />
              <span className="truncate">Search {workspace.name}</span>
              <span className="ml-auto hidden rounded border border-[#dce2e4] bg-[#f5f5f2] px-1.5 py-0.5 text-[9px] sm:inline dark:border-white/10 dark:bg-white/5">
                ⌘ K
              </span>
            </button>

            <div className="ml-auto flex items-center gap-1.5">
              <Link
                href={`${base}/assistant`}
                className="hidden items-center gap-2 rounded-lg border border-[#ccd5d8] bg-white px-3 py-2 text-xs font-semibold shadow-sm sm:flex dark:border-white/10 dark:bg-white/5"
              >
                <AppIcon name="spark" className="size-3.5 text-[#2f7cab]" />
                Ask Ocivo
              </Link>
              <button
                type="button"
                onClick={() => setDark((value) => !value)}
                className="grid size-9 place-items-center rounded-lg text-[#64767d] hover:bg-black/5 dark:text-[#9fb0b7] dark:hover:bg-white/5"
                aria-label="Toggle color theme"
              >
                <AppIcon name={dark ? 'sun' : 'moon'} className="size-[17px]" />
              </button>
              <Link
                href="/integrations"
                className="relative grid size-9 place-items-center rounded-lg text-[#64767d] hover:bg-black/5 dark:text-[#9fb0b7] dark:hover:bg-white/5"
                aria-label="Integrations hub"
              >
                <AppIcon name="integration" className="size-[17px]" />
                {workspace.integrations > 0 && (
                  <span className="absolute right-2 top-2 size-1.5 rounded-full bg-[#2f7cab] ring-2 ring-[#f5f5f2] dark:ring-[#071920]" />
                )}
              </Link>
              <Link
                href={`${base}/settings`}
                className="ml-1 grid size-8 place-items-center rounded-full bg-[#c1c9cd] text-[10px] font-bold text-[#022635] ring-2 ring-white dark:ring-white/10"
                aria-label="Account and workspace settings"
              >
                {initialsOf(user.name || user.email)}
              </Link>
            </div>
          </header>

          <div className="mx-auto max-w-[1460px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
            {workspace.generationStatus !== 'ready' && (
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#2f7cab]/20 bg-[#e4eef1] px-4 py-2.5 text-xs text-[#245f82] dark:bg-[#2f7cab]/12 dark:text-[#9bd2ef]">
                <span>
                  <strong>{activeModule?.label ?? 'Workspace'}:</strong> this workspace is not
                  generated yet. Build a starter structure from your business profile.
                </span>
                <Link
                  href={`${base}/assistant`}
                  className="font-semibold underline underline-offset-4"
                >
                  Open assistant
                </Link>
              </div>
            )}
            {children}
          </div>
        </div>

        {searchOpen && (
          <div className="fixed inset-0 z-[60] flex justify-center bg-[#01141b]/30 px-4 pt-[12vh] backdrop-blur-sm">
            <button
              type="button"
              aria-label="Close search"
              className="absolute inset-0"
              onClick={() => setSearchOpen(false)}
            />
            <div className="relative h-fit w-full max-w-[620px] overflow-hidden rounded-2xl border border-[#d4dcde] bg-white shadow-[0_24px_80px_rgba(1,20,27,0.22)] dark:border-white/10 dark:bg-[#102a34]">
              <div className="flex items-center gap-3 border-b border-[#e3e7e8] px-5 py-4 dark:border-white/8">
                <AppIcon name="search" className="size-5 text-[#2f7cab]" />
                <input
                  autoFocus
                  placeholder={`Go to anything in ${workspace.name}…`}
                  className="flex-1 bg-transparent text-sm outline-none placeholder:text-[#9aa7ac]"
                />
                <span className="rounded border border-[#dce2e4] px-1.5 py-0.5 text-[9px] text-[#819097] dark:border-white/10">
                  ESC
                </span>
              </div>
              <div className="p-3">
                <p className="px-2 py-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#91a0a6]">
                  Jump to
                </p>
                {quickLinks.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-xs hover:bg-[#f1f4f3] dark:hover:bg-white/5"
                  >
                    <span className="grid size-8 place-items-center rounded-lg bg-[#e4eef1] text-[#2f7cab] dark:bg-white/8">
                      <AppIcon name="arrow" className="size-3.5" />
                    </span>
                    {item.label}
                  </Link>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  )
}
