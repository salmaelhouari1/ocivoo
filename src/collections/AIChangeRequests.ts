import type { CollectionConfig } from 'payload'
import { canCreateWorkspaceRecord, workspaceRecordAccess } from '@/access/workspaceAccess'

export const AIChangeRequests: CollectionConfig = {
  slug: 'ai-change-requests',
  admin: {
    group: 'AI operations',
    useAsTitle: 'prompt',
    defaultColumns: ['prompt', 'status', 'confirmationRequired', 'createdAt'],
  },
  access: {
    create: canCreateWorkspaceRecord,
    read: workspaceRecordAccess,
    update: workspaceRecordAccess,
    delete: workspaceRecordAccess,
  },
  hooks: {
    beforeChange: [
      ({ data, operation, req }) => {
        if (operation === 'create' && req.user?.collection === 'users') {
          data.requestedBy = req.user.id
          data.status = 'queued'
        }
        return data
      },
    ],
  },
  fields: [
    { name: 'workspace', type: 'relationship', relationTo: 'workspaces', required: true },
    {
      name: 'requestedBy',
      type: 'relationship',
      relationTo: 'users',
      required: true,
      access: { create: () => false, update: () => false },
    },
    { name: 'prompt', type: 'textarea', required: true, maxLength: 8000 },
    {
      name: 'kind',
      type: 'select',
      required: true,
      defaultValue: 'other',
      options: [
        { label: 'Workspace generation', value: 'workspace-generation' },
        { label: 'Page', value: 'page' },
        { label: 'Database', value: 'database' },
        { label: 'Project', value: 'project' },
        { label: 'Task', value: 'task' },
        { label: 'Other', value: 'other' },
      ],
      access: { create: () => false, update: () => false },
    },
    {
      name: 'summary',
      type: 'text',
      maxLength: 240,
      admin: { description: 'One line describing what the proposed change would do.' },
      access: { create: () => false, update: () => false },
    },
    {
      name: 'status',
      type: 'select',
      options: ['queued', 'analyzing', 'awaiting-confirmation', 'applied', 'rejected', 'failed'],
      defaultValue: 'queued',
      required: true,
      access: { create: () => false, update: () => false },
    },
    {
      name: 'proposedChanges',
      type: 'json',
      access: { create: () => false, update: () => false },
    },
    {
      name: 'confirmationRequired',
      type: 'checkbox',
      defaultValue: false,
      access: { create: () => false, update: () => false },
    },
    {
      name: 'appliedAt',
      type: 'date',
      access: { create: () => false, update: () => false },
    },
    {
      name: 'errorMessage',
      type: 'textarea',
      maxLength: 2000,
      access: { create: () => false, update: () => false },
    },
  ],
  versions: true,
}
