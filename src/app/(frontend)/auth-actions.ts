'use server'

import config from '@payload-config'
import { redirect } from 'next/navigation'
import { getPayload } from 'payload'
import { clearAppSession, createAppSession } from '@/lib/app-auth'

const readField = (formData: FormData, key: string) => {
  const value = formData.get(key)
  return typeof value === 'string' ? value.trim() : ''
}

export async function loginAction(formData: FormData) {
  const email = readField(formData, 'email').toLowerCase()
  const password = readField(formData, 'password')

  if (!email || !password) redirect('/login?error=missing')

  try {
    await createAppSession(email, password)
  } catch {
    redirect('/login?error=invalid')
  }

  redirect('/')
}

export async function signupAction(formData: FormData) {
  const name = readField(formData, 'name')
  const email = readField(formData, 'email').toLowerCase()
  const password = readField(formData, 'password')

  if (name.length < 2 || !email.includes('@') || password.length < 8) {
    redirect('/signup?error=invalid')
  }

  const payload = await getPayload({ config })

  try {
    await payload.create({
      collection: 'users',
      data: { email, name, password, role: "member" },
      draft: false,
      overrideAccess: false,
    })
    await createAppSession(email, password)
  } catch {
    redirect('/signup?error=exists')
  }

  redirect('/onboarding')
}

export async function logoutAction() {
  await clearAppSession()
  redirect('/login')
}
