import type { CollectionConfig } from 'payload'
import { canCreateWorkspaceRecord, workspaceRecordAccess } from '@/access/workspaceAccess'

export const WorkspacePages: CollectionConfig = {
  slug: 'workspace-pages',
  admin: {
    group: 'Business workspace',
    useAsTitle: 'title',
    defaultColumns: ['title', 'workspace', 'kind', 'updatedAt'],
  },
  access: {
    create: canCreateWorkspaceRecord,
    read: workspaceRecordAccess,
    update: workspaceRecordAccess,
    delete: workspaceRecordAccess,
  },
  fields: [
    { name: 'workspace', type: 'relationship', relationTo: 'workspaces', required: true },
    { name: 'title', type: 'text', required: true, maxLength: 160 },
    {
      name: 'kind',
      type: 'select',
      options: ['document', 'dashboard', 'wiki', 'brief'],
      defaultValue: 'document',
      required: true,
    },
    { name: 'parent', type: 'relationship', relationTo: 'workspace-pages' },
    { name: 'favorite', type: 'checkbox', defaultValue: false },
    {
      name: 'content',
      type: 'json',
      admin: { description: 'Portable block document structure.' },
    },
  ],
  versions: true,
}
