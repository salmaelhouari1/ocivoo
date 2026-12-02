import type { CollectionConfig, PayloadRequest } from 'payload'
import { appUsersOnly, workspaceMemberAccess } from '@/access/workspaceAccess'
import { slugify } from '@/lib/slug'
import { uniqueWorkspaceSlug } from '@/lib/workspaces'
import { defaultWorkspaceModules, workspaceModuleKeys } from '@/lib/workspace-modules'

const uniqueSlugFor = async (req: PayloadRequest, name: string) =>
  uniqueWorkspaceSlug(req.payload, name)

export const Workspaces: CollectionConfig = {
  slug: 'workspaces',
  admin: {
    group: 'Business workspace',
    useAsTitle: 'name',
    defaultColumns: ['name', 'industry', 'generationStatus', 'updatedAt'],
  },
  access: {
    create: appUsersOnly,
    read: workspaceMemberAccess,
    update: workspaceMemberAccess,
    delete: workspaceMemberAccess,
  },
  hooks: {
    beforeChange: [
      async ({ data, operation, originalDoc, req }) => {
        if (operation === 'create' && req.user?.collection === 'users') {
          if (!data.owner) data.owner = req.user.id
          if (!data.members || data.members.length === 0) {
            data.members = [{ user: req.user.id, role: 'owner' }]
          }
          if (!data.modules || data.modules.length === 0) {
            data.modules = defaultWorkspaceModules
          }
        }

        if (!data.slug) {
          const name = typeof data.name === 'string' ? data.name : ''
          data.slug =
            operation === 'create'
              ? await uniqueSlugFor(req, name || 'workspace')
              : (originalDoc?.slug ?? slugify(name || 'workspace'))
        }

        return data
      },
    ],
  },
  fields: [
    { name: 'name', type: 'text', required: true, maxLength: 100 },
    {
      name: 'slug',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      admin: {
        position: 'sidebar',
        description: 'Used in workspace URLs. Generated from the name.',
      },
      access: { create: () => false, update: () => false },
    },
    {
      name: 'summary',
      type: 'textarea',
      maxLength: 280,
      admin: { description: 'One or two lines shown on the My workspaces page.' },
    },
    {
      name: 'owner',
      type: 'relationship',
      relationTo: 'users',
      required: true,
      access: { create: () => false, update: () => false },
    },
    {
      name: 'members',
      type: 'array',
      required: true,
      minRows: 1,
      access: { create: () => false, update: () => false },
      fields: [
        { name: 'user', type: 'relationship', relationTo: 'users', required: true },
        {
          name: 'role',
          type: 'select',
          options: ['owner', 'admin', 'member', 'viewer'],
          required: true,
        },
      ],
    },
    {
      name: 'businessProfile',
      type: 'group',
      fields: [
        { name: 'description', type: 'textarea', required: true, maxLength: 5000 },
        { name: 'industry', type: 'text', maxLength: 120 },
        { name: 'businessModel', type: 'text', maxLength: 200 },
        { name: 'productsAndServices', type: 'textarea', maxLength: 2000 },
        { name: 'objectives', type: 'textarea', maxLength: 2000 },
        { name: 'teamSize', type: 'number', min: 1, max: 1000000 },
        { name: 'dailyChallenges', type: 'textarea', maxLength: 2000 },
        { name: 'managementNeeds', type: 'textarea', maxLength: 2000 },
      ],
    },
    {
      name: 'modules',
      type: 'array',
      admin: {
        description: 'Modules enabled inside this workspace.',
        position: 'sidebar',
      },
      fields: [
        {
          name: 'key',
          type: 'select',
          required: true,
          options: workspaceModuleKeys.map((key) => ({ label: key, value: key })),
        },
        { name: 'enabled', type: 'checkbox', defaultValue: true, required: true },
      ],
    },
    {
      name: 'aiContext',
      type: 'group',
      label: 'AI context',
      admin: {
        description:
          'Workspace-specific context every AI request is scoped to. Never shared across workspaces.',
      },
      fields: [
        {
          name: 'instructions',
          type: 'textarea',
          maxLength: 4000,
          admin: { description: 'How this workspace should be reasoned about.' },
        },
        {
          name: 'glossary',
          type: 'textarea',
          maxLength: 4000,
          admin: { description: 'Terms, naming and definitions unique to this business.' },
        },
      ],
    },
    {
      name: 'generationStatus',
      type: 'select',
      options: ['awaiting-generation', 'generating', 'ready', 'failed'],
      defaultValue: 'awaiting-generation',
      required: true,
      admin: { position: 'sidebar' },
      access: { create: () => false, update: () => false },
    },
    {
      name: 'workspaceConfig',
      type: 'json',
      admin: {
        description:
          'Provider-generated navigation, dashboard widgets, tools, and database relationships.',
      },
      access: { create: () => false, update: () => false },
    },
    {
      name: 'generatedAt',
      type: 'date',
      admin: { position: 'sidebar' },
      access: { create: () => false, update: () => false },
    },
    {
      name: 'archived',
      type: 'checkbox',
      defaultValue: false,
      admin: { position: 'sidebar' },
    },
  ],
  versions: true,
}
