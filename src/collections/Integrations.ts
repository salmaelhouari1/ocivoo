import type { CollectionConfig } from 'payload'
import { appUsersOnly, integrationOwnerAccess } from '@/access/workspaceAccess'

/**
 * A connection the signed-in person has made to an external app. Token values
 * are never stored here: `credentialRef` only names the platform secret
 * (environment variable) that holds the credential.
 */
export const Integrations: CollectionConfig = {
  slug: 'integrations',
  admin: {
    group: 'Integrations',
    useAsTitle: 'displayName',
    defaultColumns: ['displayName', 'provider', 'status', 'updatedAt'],
    description:
      'Accounts connected once per person. Workspace access is granted separately in Integration grants.',
  },
  access: {
    create: appUsersOnly,
    read: integrationOwnerAccess,
    update: integrationOwnerAccess,
    delete: integrationOwnerAccess,
  },
  hooks: {
    beforeChange: [
      ({ data, operation, req }) => {
        if (operation === 'create' && req.user?.collection === 'users') {
          data.owner = req.user.id
        }

        if (data.status === 'connected' && !data.connectedAt) {
          data.connectedAt = new Date().toISOString()
        }

        if (data.status === 'disconnected') {
          data.connectedAt = null
        }

        return data
      },
    ],
  },
  fields: [
    {
      name: 'provider',
      type: 'select',
      required: true,
      options: [
        { label: 'Slack', value: 'slack' },
        { label: 'Google Drive', value: 'google-drive' },
        { label: 'Notion', value: 'notion' },
        { label: 'Linear', value: 'linear' },
        { label: 'GitHub', value: 'github' },
        { label: 'HubSpot', value: 'hubspot' },
        { label: 'Stripe', value: 'stripe' },
        { label: 'Airtable', value: 'airtable' },
      ],
    },
    { name: 'displayName', type: 'text', required: true, maxLength: 120 },
    {
      name: 'accountLabel',
      type: 'text',
      maxLength: 160,
      admin: { description: 'Workspace, team or account the connection points at.' },
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'disconnected',
      options: ['connected', 'disconnected', 'error'],
    },
    {
      name: 'credentialRef',
      type: 'text',
      maxLength: 120,
      admin: {
        description:
          'Name of the platform environment variable that holds this credential. Never store the token itself.',
      },
    },
    {
      name: 'scopes',
      type: 'text',
      maxLength: 500,
      admin: { description: 'Comma separated scopes approved for this connection.' },
    },
    {
      name: 'notes',
      type: 'textarea',
      maxLength: 2000,
    },
    { name: 'connectedAt', type: 'date', admin: { position: 'sidebar' } },
    { name: 'lastSyncedAt', type: 'date', admin: { position: 'sidebar' } },
    {
      name: 'owner',
      type: 'relationship',
      relationTo: 'users',
      required: true,
      access: { create: () => false, update: () => false },
      admin: { position: 'sidebar' },
    },
  ],
}
