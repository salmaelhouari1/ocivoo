import path from 'path'
import { sqliteD1Adapter } from '@payloadcms/db-d1-sqlite'
import { mcpPlugin } from '@payloadcms/plugin-mcp'
import { r2Storage } from '@payloadcms/storage-r2'
import { en as adminLanguage } from '@payloadcms/translations/languages/en'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'url'
import { migrations } from './migrations'
import { Admins } from './collections/Admins'
import { Media } from './collections/Media'
import { Folders } from './collections/Folders'
import { Tags } from './collections/Tags'
import { Users } from './collections/Users'
import { Workspaces } from './collections/Workspaces'
import { WorkspacePages } from './collections/WorkspacePages'
import { WorkspaceDatabases } from './collections/WorkspaceDatabases'
import { Projects } from './collections/Projects'
import { Tasks } from './collections/Tasks'
import { AIChangeRequests } from './collections/AIChangeRequests'
import { Integrations } from './collections/Integrations'
import { IntegrationGrants } from './collections/IntegrationGrants'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

type D1Binding = Parameters<typeof sqliteD1Adapter>[0]['binding']
type R2Binding = Parameters<typeof r2Storage>[0]['bucket']
type WorkerEnv = { DB?: D1Binding; FILES?: R2Binding }

/**
 * True when the code is running inside the Cloudflare Workers runtime, where
 * only the D1/R2 bindings exist and the native Node SQLite client cannot load.
 */
const isCloudflareWorker =
  typeof navigator !== 'undefined' && navigator.userAgent === 'Cloudflare-Workers'

function getWorkerEnv(): undefined | WorkerEnv {
  const context = (globalThis as unknown as Record<symbol, { env?: WorkerEnv } | undefined>)[
    Symbol.for('__cloudflare-context__')
  ]

  return context?.env
}

/**
 * The Worker exposes its bindings per request, so the adapter receives a proxy
 * that resolves the real binding the first time Payload uses it.
 */
function lazyBinding<T extends object>(name: keyof WorkerEnv, label: string): T {
  return new Proxy({} as T, {
    get(_target, property) {
      const binding = getWorkerEnv()?.[name]

      if (!binding) {
        throw new Error(`${label} binding is not available in this request context.`)
      }

      const value = (binding as Record<PropertyKey, unknown>)[property]

      return typeof value === 'function' ? value.bind(binding) : value
    },
  })
}

const db = isCloudflareWorker
  ? sqliteD1Adapter({
      binding: lazyBinding<D1Binding>('DB', 'D1'),
      // Workers run with NODE_ENV=production, so the schema is applied from
      // the committed migrations instead of drizzle's development push.
      prodMigrations: migrations,
    })
  : // Dynamic so the native libsql client is never pulled into the Worker bundle.
    (
      await import('@payloadcms/db-sqlite')
    ).sqliteAdapter({
      client: {
        url: process.env.DATABASE_URI || 'file:./ocivo.db',
      },
      push: process.env.NODE_ENV !== 'production',
    })

export default buildConfig({
  // Standalone hosting: Payload needs its own secret and database instead of
  // the Figma Cloud backend. Both are read from the environment so a real
  // deployment can override them without touching this file.
  secret: process.env.PAYLOAD_SECRET || 'ocivo-local-development-only-secret',
  db,
  admin: {
    user: Admins.slug,
    constrainWidth: true,
    importMap: {
      baseDir: path.resolve(dirname),
    },
  },
  i18n: {
    fallbackLanguage: 'en',
    supportedLanguages: { en: adminLanguage },
  },
  collections: [
    Admins,
    Users,
    Workspaces,
    WorkspacePages,
    WorkspaceDatabases,
    Projects,
    Tasks,
    AIChangeRequests,
    Integrations,
    IntegrationGrants,
    Media,
    Folders,
    Tags,
  ],
  // Uploads are stored in the R2 bucket bound to the worker. Local development
  // keeps Payload's default on-disk storage.
  storage: isCloudflareWorker
    ? [
        r2Storage({
          bucket: lazyBinding<R2Binding>('FILES', 'R2'),
          collections: { media: true },
        }),
      ]
    : [],
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  localization: {
    locales: [{ code: 'en', label: 'English' }],
    fallback: true,
    defaultLocale: 'en',
  },
  plugins: [mcpPlugin({})],
})
