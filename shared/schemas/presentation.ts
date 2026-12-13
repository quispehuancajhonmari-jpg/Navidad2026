import { z } from 'zod'

/**
 * Body of the administrator's "finish event" action.
 *
 * `force` allows closing the event even if some participants have not revealed
 * their result yet (RR-09: the decision is documented and audited).
 */
export const finishPresentationSchema = z.object({
  force: z.boolean().optional().default(false),
})
export type FinishPresentationInput = z.infer<typeof finishPresentationSchema>
