/**
 * GamHub Jobs' own listings (from GamHub Jobs v94): its companies and jobs in
 * The Gambia, and its sample talent profiles. They are shown read-only next
 * to what the player publishes. Talent profiles carry no contact details,
 * photos or links, and no pictures are fetched from other websites.
 *
 * To update them, run the conversion script on a newer GamHub Jobs folder
 * (see docs/GAMHUB_JOBS.md).
 */
import { z } from 'zod'
import { CompanySchema, JobSchema, TalentSchema } from '../schema'
import raw from './listings.json'

const ListingsSchema = z.object({
  source: z.string(),
  companies: z.array(
    z.object({
      id: z.string(),
      data: CompanySchema,
      more: z.array(z.tuple([z.string(), z.string()])).default([]),
    }),
  ),
  jobs: z.array(z.object({ id: z.string(), companyRef: z.string(), data: JobSchema })),
  talent: z.array(z.object({ id: z.string(), data: TalentSchema })),
})

export type GamhubListings = z.infer<typeof ListingsSchema>

let parsed: GamhubListings | undefined

/** The listings, checked once. */
export function gamhubListings(): GamhubListings {
  parsed ??= ListingsSchema.parse(raw)
  return parsed
}
