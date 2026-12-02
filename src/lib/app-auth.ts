import config from '@payload-config'
import { cookies } from 'next/headers'
import { getPayload } from 'payload'
import type { User } from '@/payload-types'

const SESSION_COOKIE = 'app-session'

export type AppUser = User & { collection: 'users' }

export async function getCurrentAppUser(): Promise<AppUser | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value
  if (!token) return null

  const payload = await getPayload({ config })
  const authHeaders = new Headers({ Authorization: `JWT ${token}` })
  const { user } = await payload.auth({ headers: authHeaders })

  if (!user || user.collection !== 'users') return null
  return user as AppUser
}

export async function createAppSession(email: string, password: string) {
  const payload = await getPayload({ config })
  const result = await payload.login({
    collection: 'users',
    data: { email, password },
    overrideAccess: false,
  })

  if (!result.token) throw new Error('Unable to create session')

  const cookieStore = await cookies()
  cookieStore.set(SESSION_COOKIE, result.token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
    priority: 'high',
  })

  return result.user as AppUser
}

export async function clearAppSession() {
  const cookieStore = await cookies()
  cookieStore.delete(SESSION_COOKIE)
}
