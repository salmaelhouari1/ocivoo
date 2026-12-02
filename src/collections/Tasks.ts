import type { CollectionConfig } from 'payload'
import { canCreateWorkspaceRecord, workspaceRecordAccess } from '@/access/workspaceAccess'

export const Tasks: CollectionConfig = {
  slug: 'tasks',
  admin: {
    group: 'Operations',
    useAsTitle: 'title',
    defaultColumns: ['title', 'status', 'priority', 'dueDate', 'assignee'],
  },
  access: {
    create: canCreateWorkspaceRecord,
    read: workspaceRecordAccess,
    update: workspaceRecordAccess,
    delete: workspaceRecordAccess,
  },
  fields: [
    { name: 'workspace', type: 'relationship', relationTo: 'workspaces', required: true },
    { name: 'title', type: 'text', required: true, maxLength: 240 },
    { name: 'project', type: 'relationship', relationTo: 'projects' },
    {
      name: 'status',
      type: 'select',
      options: ['inbox', 'next', 'in-progress', 'blocked', 'done'],
      defaultValue: 'inbox',
      required: true,
    },
    {
      name: 'priority',
      type: 'select',
      options: ['low', 'medium', 'high', 'urgent'],
      defaultValue: 'medium',
      required: true,
    },
    { name: 'dueDate', type: 'date' },
    { name: 'assignee', type: 'relationship', relationTo: 'users' },
    { name: 'notes', type: 'textarea', maxLength: 4000 },
  ],
  versions: true,
}
