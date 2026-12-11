import { z } from 'zod'
import {
  DRAW_EXECUTION_STATUSES,
  EVENT_STATUSES,
  GENDER_CATEGORIES,
  MEMBERSHIP_STATUSES,
  PRESENTATION_STATUSES,
} from '../types/domain'

export const eventStatusSchema = z.enum(EVENT_STATUSES)
export const membershipStatusSchema = z.enum(MEMBERSHIP_STATUSES)
export const genderCategorySchema = z.enum(GENDER_CATEGORIES)
export const drawExecutionStatusSchema = z.enum(DRAW_EXECUTION_STATUSES)
export const presentationStatusSchema = z.enum(PRESENTATION_STATUSES)

export const EVENT_YEAR_MIN = 2000
export const EVENT_YEAR_MAX = 2100
export const BUDGET_MAX = 100_000_000
export const ANIMATION_DURATION_MIN_MS = 1000
export const ANIMATION_DURATION_MAX_MS = 600_000

export const eventInputSchema = z.object({
  name: z.string().trim().min(1).max(120),
  year: z.number().int().min(EVENT_YEAR_MIN).max(EVENT_YEAR_MAX),
  eventDate: z.iso.date().nullable().optional(),
  budget: z.number().nonnegative().max(BUDGET_MAX).nullable().optional(),
})
export type EventInput = z.infer<typeof eventInputSchema>

export const eventMemberInputSchema = z.object({
  eventId: z.string().uuid(),
  userId: z.string().uuid(),
  familyId: z.string().uuid(),
  displayNameSnapshot: z.string().trim().min(1).max(120),
  genderCategory: genderCategorySchema.default('neutral'),
})
export type EventMemberInput = z.infer<typeof eventMemberInputSchema>

export const drawExecutionInputSchema = z.object({
  eventId: z.string().uuid(),
  algorithmVersion: z.string().trim().min(1).max(40).default('v1'),
  idempotencyKey: z.string().trim().min(1).max(200).optional(),
})
export type DrawExecutionInput = z.infer<typeof drawExecutionInputSchema>

export const assignmentInputSchema = z
  .object({
    executionId: z.string().uuid(),
    giverMemberId: z.string().uuid(),
    receiverMemberId: z.string().uuid(),
  })
  .refine((value) => value.giverMemberId !== value.receiverMemberId, {
    message: 'A participant cannot be assigned to themselves',
    path: ['receiverMemberId'],
  })
export type AssignmentInput = z.infer<typeof assignmentInputSchema>

export const presentationInputSchema = z.object({
  executionId: z.string().uuid(),
  participantId: z.string().uuid(),
  animationDurationMs: z
    .number()
    .int()
    .min(ANIMATION_DURATION_MIN_MS)
    .max(ANIMATION_DURATION_MAX_MS),
})
export type PresentationInput = z.infer<typeof presentationInputSchema>
