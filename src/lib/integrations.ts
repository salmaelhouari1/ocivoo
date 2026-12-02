import config from '@payload-config'
import { getPayload } from 'payload'
import type { AppUser } from '@/lib/app-auth'
import type { Integration, IntegrationGrant, Workspace } from '@/payload-types'

export type IntegrationProvider = Integration['provider']

export type ProviderMeta = {
  provider: IntegrationProvider
  name: string
  category: string
  description: string
  /** Suggested platform secret that should hold the credential. */
  envVar: string
  defaultScopes: string
}

export const integrationCatalog: ProviderMeta[] = [
  {
    provider: 'slack',
    name: 'Slack',
    category: 'Communication',
    description: 'Post updates, surface approvals and keep channels in sync with workspace work.',
    envVar: 'SLACK_BOT_TOKEN',
    defaultScopes: 'channels:read, chat:write',
  },
  {
    provider: 'google-drive',
    name: 'Google Drive',
    category: 'Files',
    description: 'Reference briefs, decks and shared documents stored in Drive.',
    envVar: 'GOOGLE_DRIVE_ACCESS_TOKEN',
    defaultScopes: 'drive.file, drive.readonly',
  },
  {
    provider: 'notion',
    name: 'Notion',
    category: 'Knowledge',
    description: 'Pull wiki pages and databases into workspace context.',
    envVar: 'NOTION_API_KEY',
    defaultScopes: 'read_content',
  },
  {
    provider: 'linear',
    name: 'Linear',
    category: 'Delivery',
    description: 'Sync issues and project status with workspace projects and tasks.',
    envVar: 'LINEAR_API_KEY',
    defaultScopes: 'issues:read, issues:write',
  },
  {
    provider: 'github',
    name: 'GitHub',
    category: 'Engineering',
    description: 'Link repositories, pull requests and releases to delivery work.',
    envVar: 'GITHUB_TOKEN',
    defaultScopes: 'repo:read',
  },
  {
    provider: 'hubspot',
    name: 'HubSpot',
    category: 'CRM',
    description: 'Bring contacts, deals and pipeline activity into client workspaces.',
    envVar: 'HUBSPOT_ACCESS_TOKEN',
    defaultScopes: 'crm.objects.contacts.read',
  },
  {
    provider: 'stripe',
    name: 'Stripe',
    category: 'Revenue',
    description: 'Read subscriptions, invoices and revenue for workspace reporting.',
    envVar: 'STRIPE_SECRET_KEY',
    defaultScopes: 'read_only',
  },
  {
    provider: 'airtable',
    name: 'Airtable',
    category: 'Data',
    description: 'Mirror workspace databases into existing Airtable bases.',
    envVar: 'AIRTABLE_API_KEY',
    defaultScopes: 'data.records:read',
  },
]

export function getProviderMeta(provider: string): ProviderMeta | null {
  return integrationCatalog.find((entry) => entry.provider === provider) ?? null
}

export async function listUserIntegrations(user: AppUser) {
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'integrations',
    overrideAccess: false,
    user,
    sort: 'displayName',
    limit: 100,
    depth: 0,
  })

  return docs
}

export async function listUserGrants(user: AppUser) {
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'integration-grants',
    overrideAccess: false,
    user,
    sort: '-updatedAt',
    limit: 500,
    depth: 1,
  })

  return docs
}

export async function listWorkspaceGrants(workspace: Workspace, user: AppUser) {
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'integration-grants',
    overrideAccess: false,
    user,
    where: {
      workspace: { equals: workspace.id },
      enabled: { equals: true },
    },
    limit: 200,
    depth: 1,
  })

  return docs.filter((grant: IntegrationGrant) => {
    const integration = grant.integration
    return typeof integration === 'object' && integration !== null && integration.status === 'connected'
  })
}

export function grantWorkspaceID(grant: IntegrationGrant) {
  return typeof grant.workspace === 'object' && grant.workspace !== null
    ? String(grant.workspace.id)
    : String(grant.workspace)
}

export function grantIntegrationID(grant: IntegrationGrant) {
  return typeof grant.integration === 'object' && grant.integration !== null
    ? String(grant.integration.id)
    : String(grant.integration)
}
