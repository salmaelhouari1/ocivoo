import type { CollectionConfig } from 'payload'

const isAppUser = (user: unknown): user is { id: string | number; collection: 'users' } => {
  if (!user || typeof user !== 'object') return false
  const candidate = user as { id?: string | number; collection?: string }
  return candidate.collection === 'users' && candidate.id !== undefined
}

export const Users: CollectionConfig = {
  slug: 'users',
  auth: {
    tokenExpiration: 60 * 60 * 24 * 7,
    maxLoginAttempts: 8,
    lockTime: 10 * 60 * 1000,
  },
  admin: {
    hidden: true,
    useAsTitle: 'email',
  },
  access: {
    create: () => true,
    read: ({ req }) => {
      if (!isAppUser(req.user)) return false
      return { id: { equals: req.user.id } }
    },
    update: ({ req }) => {
      if (!isAppUser(req.user)) return false
      return { id: { equals: req.user.id } }
    },
    delete: () => false,
  },
  hooks: {
    beforeChange: [
      ({ data, operation }) => {
        if (operation === "create") data.role = "member"
        return data
      },
    ],
  },
  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
      maxLength: 80,
    },
    {
      name: 'role',
      type: 'select',
      options: ['member', 'manager'],
      defaultValue: 'member',
      required: true,
      saveToJWT: true,
      access: {
        create: () => false,
        update: () => false,
      },
    },
    {
      name: 'onboardingComplete',
      type: 'checkbox',
      defaultValue: false,
    },
  ],
  versions: false,
}
