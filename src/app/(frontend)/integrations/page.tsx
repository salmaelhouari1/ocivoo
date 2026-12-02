import Link from 'next/link'
import AppIcon from '@/components/AppIcon'
import BrandLogo from '@/components/BrandLogo'
import {
  connectIntegrationAction,
  disconnectIntegrationAction,
  grantIntegrationAction,
  revokeIntegrationAction,
} from '@/app/(frontend)/integrations/actions'
import {
  getProviderMeta,
  integrationCatalog,
  listUserGrants,
  listUserIntegrations,
} from '@/lib/integrations'
import { relativeTime } from '@/lib/format'
import { requireSignedInUser } from '@/lib/workspace-context'
import { getUserWorkspaces } from '@/lib/workspaces'

const inputClass =
  'h-9 w-full rounded-lg border border-[#ccd5d8] bg-white px-2.5 text-[11px] outline-none focus:border-[#2f7cab] dark:border-white/10 dark:bg-white/5'

export default async function IntegrationsPage({
  searchParams,
}: {
  searchParams: Promise<{
    connected?: string
    disconnected?: string
    granted?: string
    revoked?: string
    error?: string
  }>
}) {
  const user = await requireSignedInUser()
  const { connected, disconnected, granted, revoked, error } = await searchParams

  const [integrations, grants, workspaces] = await Promise.all([
    listUserIntegrations(user),
    listUserGrants(user),
    getUserWorkspaces(user),
  ])

  const grantFor = (integrationID: string, workspaceID: string) =>
    grants.find((grant) => {
      const integration = typeof grant.integration === 'object' && grant.integration !== null
        ? String(grant.integration.id)
        : String(grant.integration)
      const workspace = typeof grant.workspace === 'object' && grant.workspace !== null
        ? String(grant.workspace.id)
        : String(grant.workspace)

      return integration === integrationID && workspace === workspaceID
    })

  const connectedProviders = new Set(integrations.map((integration) => integration.provider))
  const available = integrationCatalog.filter((entry) => !connectedProviders.has(entry.provider))

  return (
    <main className="min-h-screen bg-[#f5f5f2] text-[#10232b]">
      <div className="mx-auto max-w-[1180px] px-5 py-6 sm:px-8 lg:py-10">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <Link href="/workspaces">
            <BrandLogo />
          </Link>
          <Link
            href="/workspaces"
            className="flex h-9 items-center gap-2 rounded-lg border border-[#dce2e4] bg-white px-3 text-xs font-semibold"
          >
            <AppIcon name="building" className="size-3.5" />
            My workspaces
          </Link>
        </header>

        <section className="mt-10">
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#2f7cab]">
            Integrations hub
          </p>
          <h1 className="mt-2 text-[32px] font-semibold tracking-[-0.04em]">
            Connect once. Share deliberately.
          </h1>
          <p className="mt-2 max-w-[660px] text-sm leading-relaxed text-[#708087]">
            A connected app belongs to you, not to a workspace. Each workspace only sees an app once
            you grant it here, and you can revoke that access at any time. Credentials live in the
            platform secret store — Ocivo stores only the variable name.
          </p>
        </section>

        {(connected || disconnected || granted || revoked) && (
          <div className="mt-5 rounded-xl border border-[#2f7cab]/25 bg-[#e4eef1] px-4 py-2.5 text-[11px] text-[#245f82]">
            {connected
              ? 'Connection saved. Grant it to workspaces below.'
              : disconnected
                ? 'Connection disconnected. Its workspace grants remain but stop returning data.'
                : granted
                  ? 'Workspace access granted.'
                  : 'Workspace access revoked.'}
          </div>
        )}

        {error && (
          <div className="mt-5 rounded-xl border border-[#e2b7b7] bg-[#fbecec] px-4 py-3 text-[11px] text-[#8d3b3b]">
            {decodeURIComponent(error)}
          </div>
        )}

        <section className="mt-8">
          <h2 className="text-sm font-semibold">Your connections</h2>
          <p className="mt-0.5 text-[11px] text-[#819097]">
            {integrations.length} app{integrations.length === 1 ? '' : 's'} connected to your account
          </p>

          {integrations.length === 0 ? (
            <div className="mt-3 rounded-2xl border border-dashed border-[#ccd5d8] bg-white/60 p-8 text-center">
              <p className="text-xs font-semibold">Nothing connected yet</p>
              <p className="mx-auto mt-1.5 max-w-sm text-[11px] leading-relaxed text-[#819097]">
                Connect an app below. It stays private to your account until you grant a workspace
                access to it.
              </p>
            </div>
          ) : (
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {integrations.map((integration) => {
                const meta = getProviderMeta(integration.provider)
                const secretName = integration.credentialRef ?? ''
                const secretPresent = secretName ? Boolean(process.env[secretName]) : false
                const integrationGrants = grants.filter((grant) => {
                  const id = typeof grant.integration === 'object' && grant.integration !== null
                    ? String(grant.integration.id)
                    : String(grant.integration)
                  return id === String(integration.id)
                })

                return (
                  <article
                    key={integration.id}
                    className="rounded-2xl border border-[#dce2e4] bg-[#fafbf9] p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#022635] text-white">
                          <AppIcon name="integration" className="size-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold">{integration.displayName}</p>
                          <p className="truncate text-[10px] text-[#819097]">
                            {meta?.name ?? integration.provider}
                            {integration.accountLabel ? ` · ${integration.accountLabel}` : ''}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[9px] font-semibold ${
                          integration.status === 'connected'
                            ? 'bg-[#e3f1e6] text-[#2c6b45]'
                            : 'bg-[#e6ecee] text-[#53686f]'
                        }`}
                      >
                        {integration.status}
                      </span>
                    </div>

                    <dl className="mt-3 space-y-1 text-[10px] text-[#708087]">
                      <div className="flex justify-between gap-2">
                        <dt>Secret variable</dt>
                        <dd className="font-mono text-[9px] text-[#53686f]">
                          {integration.credentialRef || '—'}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt>Secret detected</dt>
                        <dd className={secretPresent ? 'text-[#2c6b45]' : 'text-[#8d3b3b]'}>
                          {secretPresent ? 'yes' : 'not set'}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt>Workspaces</dt>
                        <dd>{integrationGrants.length}</dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt>Scopes</dt>
                        <dd className="max-w-[200px] truncate text-right">{integration.scopes || '—'}</dd>
                      </div>
                    </dl>

                    {!secretPresent && (
                      <p className="mt-2 rounded-lg bg-[#fbecec] px-2.5 py-1.5 text-[9px] leading-relaxed text-[#8d3b3b]">
                        Add <span className="font-mono">{integration.credentialRef}</span> in the
                        project environment variables so server code can use this connection.
                      </p>
                    )}

                    <div className="mt-3 flex items-center justify-between">
                      <span className="text-[9px] text-[#91a0a6]">
                        Updated {relativeTime(integration.updatedAt)}
                      </span>
                      <form action={disconnectIntegrationAction}>
                        <input type="hidden" name="id" value={integration.id} />
                        <button
                          type="submit"
                          className="rounded-lg border border-[#dce2e4] px-2 py-1 text-[9px] font-semibold text-[#53686f]"
                        >
                          Disconnect
                        </button>
                      </form>
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </section>

        <section className="mt-8 rounded-2xl border border-[#dce2e4] bg-[#fafbf9]">
          <div className="border-b border-[#e3e7e8] px-5 py-4">
            <h2 className="text-sm font-semibold">Workspace access</h2>
            <p className="mt-0.5 text-[11px] text-[#819097]">
              Nothing is shared by default. Grant an app to a workspace to let it read that
              workspace&rsquo;s data.
            </p>
          </div>

          {integrations.length === 0 || workspaces.length === 0 ? (
            <p className="px-5 py-8 text-[11px] leading-relaxed text-[#819097]">
              {workspaces.length === 0
                ? 'Create a workspace first, then return here to grant access.'
                : 'Connect an app to control which workspaces can use it.'}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left">
                <thead>
                  <tr className="border-b border-[#e3e7e8] bg-[#f5f7f6] text-[9px] uppercase tracking-[0.1em] text-[#91a0a6]">
                    <th className="px-5 py-2.5 font-semibold">App</th>
                    {workspaces.map((workspace) => (
                      <th key={workspace.id} className="px-3 py-2.5 font-semibold">
                        {workspace.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e8ebec]">
                  {integrations.map((integration) => (
                    <tr key={integration.id}>
                      <td className="px-5 py-3 text-[11px] font-medium">
                        {integration.displayName}
                      </td>
                      {workspaces.map((workspace) => {
                        const grant = grantFor(String(integration.id), String(workspace.id))
                        const enabled = grant?.enabled === true && integration.status === 'connected'

                        return (
                          <td key={workspace.id} className="px-3 py-3">
                            {enabled && grant ? (
                              <div className="flex items-center gap-1.5">
                                <span className="rounded-full bg-[#e3f1e6] px-1.5 py-0.5 text-[8px] font-semibold text-[#2c6b45]">
                                  {grant.permission}
                                </span>
                                <form action={revokeIntegrationAction}>
                                  <input type="hidden" name="id" value={grant.id} />
                                  <button
                                    type="submit"
                                    className="rounded-md border border-[#dce2e4] px-1.5 py-0.5 text-[8px] font-semibold text-[#53686f]"
                                  >
                                    Revoke
                                  </button>
                                </form>
                              </div>
                            ) : (
                              <form action={grantIntegrationAction} className="flex items-center gap-1">
                                <input type="hidden" name="integration" value={integration.id} />
                                <input type="hidden" name="workspace" value={workspace.id} />
                                <select
                                  name="permission"
                                  defaultValue="read"
                                  className="h-6 rounded-md border border-[#dce2e4] bg-white px-1 text-[8px]"
                                >
                                  <option value="read">read</option>
                                  <option value="read-write">write</option>
                                </select>
                                <button
                                  type="submit"
                                  className="rounded-md bg-[#022635] px-1.5 py-1 text-[8px] font-semibold text-white"
                                >
                                  Grant
                                </button>
                              </form>
                            )}
                          </td>
                        )
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="mt-8">
          <h2 className="text-sm font-semibold">Available apps</h2>
          <p className="mt-0.5 text-[11px] text-[#819097]">
            Record the connection here, then store the credential value in the project&rsquo;s
            environment variables.
          </p>

          <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {available.map((provider) => (
              <details
                key={provider.provider}
                className="rounded-2xl border border-[#dce2e4] bg-[#fafbf9] p-4"
              >
                <summary className="flex cursor-pointer items-start gap-3">
                  <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#e4eef1] text-[#2f7cab]">
                    <AppIcon name="integration" className="size-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs font-semibold">{provider.name}</span>
                    <span className="block text-[10px] text-[#819097]">{provider.category}</span>
                  </span>
                  <AppIcon name="plus" className="size-3.5 shrink-0 text-[#819097]" />
                </summary>

                <p className="mt-3 text-[10px] leading-relaxed text-[#708087]">
                  {provider.description}
                </p>

                <form action={connectIntegrationAction} className="mt-3 space-y-2">
                  <input type="hidden" name="provider" value={provider.provider} />
                  <label className="block">
                    <span className="mb-1 block text-[9px] font-semibold uppercase tracking-[0.1em] text-[#819097]">
                      Account label
                    </span>
                    <input
                      name="accountLabel"
                      maxLength={160}
                      placeholder="team@company.com"
                      className={inputClass}
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-[9px] font-semibold uppercase tracking-[0.1em] text-[#819097]">
                      Secret variable name
                    </span>
                    <input
                      name="credentialRef"
                      maxLength={120}
                      defaultValue={provider.envVar}
                      className={`${inputClass} font-mono`}
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-[9px] font-semibold uppercase tracking-[0.1em] text-[#819097]">
                      Scopes
                    </span>
                    <input
                      name="scopes"
                      maxLength={500}
                      defaultValue={provider.defaultScopes}
                      className={inputClass}
                    />
                  </label>
                  <button
                    type="submit"
                    className="flex h-9 w-full items-center justify-center gap-2 rounded-lg bg-[#022635] text-[10px] font-semibold text-white"
                  >
                    <AppIcon name="check" className="size-3" />
                    Connect {provider.name}
                  </button>
                </form>
              </details>
            ))}
          </div>
        </section>
      </div>
    </main>
  )
}
