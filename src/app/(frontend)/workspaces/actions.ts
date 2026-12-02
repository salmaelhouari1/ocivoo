'use server'

import config from '@payload-config'
import { redirect } from 'next/navigation'
import { getPayload } from 'payload'
import { getCurrentAppUser } from '@/lib/app-auth'
import {
  businessProfileErrors,
  businessProfileSummary,
  readBusinessProfile,
} from '@/lib/business-profile'
import { uniqueWorkspaceSlug } from '@/lib/workspaces'

/**
 * Create one independent workspace from the AI-guided business profile flow.
 * Reused by first-run onboarding and by "New workspace" so both paths behave
 * identically.
 */
export async function createWorkspaceAction(formData: FormData) {
  const user = await getCurrentAppUser()
  if (!user) redirect('/login')

  const input = readBusinessProfile(formData)
  const errors = businessProfileErrors(input)

  if (errors.length > 0) {
    redirect(`/workspaces/new?error=${encodeURIComponent(errors[0] ?? 'invalid')}`)
  }

  const payload = await getPayload({ config })
  const slug = await uniqueWorkspaceSlug(payload, input.businessName)

  const workspace = await payload.create({
    collection: 'workspaces',
    data: {
      name: input.businessName,
      slug,
      owner: user.id,
      members: [{ user: user.id, role: 'owner' }],
      summary: businessProfileSummary(input),
      businessProfile: {
        description: input.description,
        industry: input.industry,
        businessModel: input.businessModel,
        productsAndServices: input.productsAndServices,
        objectives: input.objectives,
        teamSize: input.teamSize,
        dailyChallenges: input.dailyChallenges,
        managementNeeds: input.managementNeeds,
      },
      generationStatus: 'awaiting-generation',
      archived: false,
    },
    overrideAccess: false,
    user,
  })

  if (!user.onboardingComplete) {
    await payload.update({
      collection: 'users',
      id: user.id,
      data: { onboardingComplete: true },
      overrideAccess: false,
      user,
    })
  }

  redirect(`/w/${workspace.slug}`)
}
