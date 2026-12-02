import type { CollectionConfig } from 'payload'
import { canCreateIntegrationGrant, integrationGrantAccess } from '@/access/workspaceAccess'

/**
 * Explicit permission for one workspace to use one connected integration.
 * Nothing is shared by default: a connection stays invisible to every
 * workspace until it is granted here.
 */
export const IntegrationGrants: CollectionConfig = {
  slug: 'integration-grants',
  admin: {
    group: 'Integrations',
    useAsTitle: 'id',
    defaultColumns: ['integration', 'workspace', 'permission', 'enabled', 'updatedAt'],
    description: 'Which workspaces may use which connected app.',
  },
  access: {
    create: canCreateIntegrationGrant,
    read: integrationGrantAccess,
    update: integrationGrantAccess,
    delete: integrationGrantAccess,
  },
  fields: [
    { name: 'integration', type: 'relationship', relationTo: 'integrations', required: true },
    { name: 'workspace', type: 'relationship', relationTo: 'workspaces', required: true },
    {
      name: 'permission',
      type: 'select',
      required: true,
      defaultValue: 'read',
      options: [
        { label: 'Read only', value: 'read' },
        { label: 'Read and write', value: 'read-write' },
      ],
    },
    { name: 'enabled', type: 'checkbox', defaultValue: true, required: true },
    { name: 'notes', type: 'text', maxLength: 240 },
  ],
}
