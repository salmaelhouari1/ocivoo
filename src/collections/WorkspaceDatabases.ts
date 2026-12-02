import type { CollectionConfig } from 'payload'
import { canCreateWorkspaceRecord, workspaceRecordAccess } from '@/access/workspaceAccess'

export const WorkspaceDatabases: CollectionConfig = {
  slug: 'workspace-databases',
  admin: {
    group: 'Business workspace',
    useAsTitle: 'name',
    defaultColumns: ['name', 'workspace', 'databaseType', 'updatedAt'],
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
    {
      name: 'databaseType',
      type: 'select',
      options: ['table', 'board', 'calendar', 'gallery', 'timeline'],
      defaultValue: 'table',
      required: true,
    },
    { name: 'schema', type: 'json', required: true },
    { name: 'views', type: 'json' },
    {
      name: 'relatedDatabases',
      type: 'relationship',
      relationTo: 'workspace-databases',
      hasMany: true,
    },
  ],
  versions: true,
}
