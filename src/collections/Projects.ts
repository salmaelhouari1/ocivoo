import type { CollectionConfig } from 'payload'
import { canCreateWorkspaceRecord, workspaceRecordAccess } from '@/access/workspaceAccess'

export const Projects: CollectionConfig = {
  slug: 'projects',
  admin: {
    group: 'Operations',
    useAsTitle: 'name',
    defaultColumns: ['name', 'status', 'dueDate', 'workspace'],
  },
  access: {
    create: canCreateWorkspaceRecord,
    read: workspaceRecordAccess,
    update: workspaceRecordAccess,
    delete: workspaceRecordAccess,
  },
  fields: [
    { name: 'workspace', type: 'relationship', relationTo: 'workspaces', required: true },
    { name: 'name', type: 'text', required: true, maxLength: 160 },
    { name: 'summary', type: 'textarea', maxLength: 2000 },
    {
      name: 'status',
      type: 'select',
      options: ['planned', 'active', 'blocked', 'complete', 'archived'],
      defaultValue: 'planned',
      required: true,
      admin: { position: 'sidebar' },
    },
    { name: 'dueDate', type: 'date', admin: { position: 'sidebar' } },
    { name: 'progress', type: 'number', min: 0, max: 100, defaultValue: 0 },
    {
      name: 'owners',
      type: 'relationship',
      relationTo: 'users',
      hasMany: true,
    },
  ],
  versions: true,
}
