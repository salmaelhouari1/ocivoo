'use server'

import config from '@payload-config'
import { redirect } from 'next/navigation'
import { getPayload } from 'payload'
import { getProviderMeta, integrationCatalog } from '@/lib/integrations'
import { requireSignedInUser } from '@/lib/workspace-context'

const text = (formData: FormData, key: string, max: number) => {
  const value = formData.get(key)
  return typeof value === 'string' ? value.trim().slice(0, max) : ''
}

const providerValues = integrationCatalog.map((entry) => entry.provider)

export async function connectIntegrationAction(formData: FormData) {
  const user = await requireSignedInUser()
  const requested = String(formData.get('provider') ?? '')
  const provider = providerValues.includes(requested as (typeof providerValues)[number])
    ? (requested as (typeof providerValues)[number])
    : null
  const meta = provider ? getProviderMeta(provider) : null

  if (!meta) redirect('/integrations?error=provider')

  const payload = await getPayload({ config })
  const credentialRef = text(formData, 'credentialRef', 120) || meta.envVar
  const scopes = text(formData, 'scopes', 500) || meta.defaultScopes
  const accountLabel = text(formData, 'accountLabel', 160)
  const displayName = text(formData, 'displayName', 120) || meta.name

  const existing = await payload.find({
    collection: 'integrations',
    where: { provider: { equals: meta.provider } },
    overrideAccess: false,
    user,
    limit: 1,
    depth: 0,
  })

  if (existing.docs[0]) {
    await payload.update({
      collection: 'integrations',
      id: existing.docs[0].id,
      data: {
        displayName,
        accountLabel,
        credentialRef,
        scopes,
        status: 'connected',
        lastSyncedAt: new Date().toISOString(),
      },
      overrideAccess: false,
      user,
    })
  } else {
    await payload.create({
      collection: 'integrations',
      data: {
        provider: meta.provider,
        displayName,
        accountLabel,
        credentialRef,
        scopes,
        status: 'connected',
        lastSyncedAt: new Date().toISOString(),
        owner: user.id,
      },
      overrideAccess: false,
      user,
    })
  }

  redirect('/integrations?connected=1')
}

export async function disconnectIntegrationAction(formData: FormData) {
  const user = await requireSignedInUser()
  const id = text(formData, 'id', 64)
  if (!id) redirect('/integrations')

  const payload = await getPayload({ config })

  await payload.update({
    collection: 'integrations',
    id,
    data: { status: 'disconnected', connectedAt: null },
    overrideAccess: false,
    user,
  })

  redirect('/integrations?disconnected=1')
}

export async function grantIntegrationAction(formData: FormData) {
  const user = await requireSignedInUser()
  const integrationID = text(formData, 'integration', 64)
  const workspaceID = text(formData, 'workspace', 64)
  const permission = String(formData.get('permission') ?? 'read') === 'read-write' ? 'read-write' : 'read'

  if (!integrationID || !workspaceID) redirect('/integrations?error=grant')

  const payload = await getPayload({ config })

  const existing = await payload.find({
    collection: 'integration-grants',
    where: {
      integration: { equals: integrationID },
      workspace: { equals: workspaceID },
    },
    overrideAccess: false,
    user,
    limit: 1,
    depth: 0,
  })

  if (existing.docs[0]) {
    await payload.update({
      collection: 'integration-grants',
      id: existing.docs[0].id,
      data: { enabled: true, permission },
      overrideAccess: false,
      user,
    })
  } else {
    await payload.create({
      collection: 'integration-grants',
      data: {
        integration: Number(integrationID),
        workspace: Number(workspaceID),
        permission,
        enabled: true,
      },
      overrideAccess: false,
      user,
    })
  }

  redirect('/integrations?granted=1')
}

export async function revokeIntegrationAction(formData: FormData) {
  const user = await requireSignedInUser()
  const id = text(formData, 'id', 64)
  if (!id) redirect('/integrations')

  const payload = await getPayload({ config })

  await payload.delete({
    collection: 'integration-grants',
    id,
    overrideAccess: false,
    user,
  })

  redirect('/integrations?revoked=1')
}
