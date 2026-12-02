export type BusinessProfileInput = {
  businessName: string
  industry: string
  description: string
  businessModel: string
  teamSize: number
  productsAndServices: string
  objectives: string
  dailyChallenges: string
  managementNeeds: string
  summary: string
}

const readText = (formData: FormData, key: string, max: number) => {
  const value = formData.get(key)
  return typeof value === 'string' ? value.trim().slice(0, max) : ''
}

export function readBusinessProfile(formData: FormData): BusinessProfileInput {
  const teamSize = Number(formData.get('teamSize'))

  return {
    businessName: readText(formData, 'businessName', 100),
    industry: readText(formData, 'industry', 120),
    description: readText(formData, 'description', 5000),
    businessModel: readText(formData, 'businessModel', 200),
    teamSize: Number.isFinite(teamSize) && teamSize > 0 ? Math.min(1_000_000, Math.round(teamSize)) : 1,
    productsAndServices: readText(formData, 'productsAndServices', 2000),
    objectives: readText(formData, 'objectives', 2000),
    dailyChallenges: readText(formData, 'dailyChallenges', 2000),
    managementNeeds: readText(formData, 'managementNeeds', 2000),
    summary: readText(formData, 'summary', 280),
  }
}

/** Server-side validation shared by every place a workspace is created or edited. */
export function businessProfileErrors(input: BusinessProfileInput): string[] {
  const errors: string[] = []

  if (input.businessName.length < 2) errors.push('Add a business name of at least 2 characters.')
  if (!input.industry) errors.push('Add the industry this business operates in.')
  if (input.description.length < 30) {
    errors.push('Describe the business in at least 30 characters so the workspace can be generated.')
  }

  return errors
}

export function businessProfileSummary(input: BusinessProfileInput) {
  if (input.summary) return input.summary

  const firstSentence = input.description.split(/(?<=[.!?])\s/)[0] ?? ''
  return firstSentence.slice(0, 200)
}
