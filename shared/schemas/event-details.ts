import { z } from 'zod'

const trimmedText = (max: number) => z.string().trim().max(max)

const optionalText = (max: number) =>
  z.preprocess(
    (value) => (typeof value === 'string' && value.trim() === '' ? null : value),
    trimmedText(max).min(1).nullable(),
  )

const TIME_24H = /^([01]\d|2[0-3]):([0-5]\d)$/

export const eventScheduleItemSchema = z.object({
  time: z
    .string()
    .trim()
    .regex(TIME_24H, 'La hora debe tener el formato HH:MM'),
  title: trimmedText(120).min(1, 'La actividad es obligatoria'),
  description: optionalText(240),
})
export type EventScheduleItemInput = z.infer<typeof eventScheduleItemSchema>

export const eventChildSchema = z.object({
  name: trimmedText(120).min(1, 'El nombre es obligatorio'),
  age: z
    .number()
    .int('La edad debe ser un número entero')
    .min(0, 'La edad no puede ser negativa')
    .max(17, 'La edad debe ser menor de 18')
    .nullable(),
})
export type EventChildInput = z.infer<typeof eventChildSchema>

export const eventChildrenSchema = z.object({
  girls: z.array(eventChildSchema).max(100),
  boys: z.array(eventChildSchema).max(100),
})
export type EventChildrenInput = z.infer<typeof eventChildrenSchema>

export const eventFootballTeamSchema = z.object({
  name: trimmedText(120).min(1, 'El nombre del equipo es obligatorio'),
  players: z
    .array(trimmedText(120).min(1, 'El nombre del jugador es obligatorio'))
    .max(50),
})
export type EventFootballTeamInput = z.infer<typeof eventFootballTeamSchema>

function isSafeMapsUrl(value: string): boolean {
  try {
    const url = new URL(value)
    if (url.protocol !== 'https:') return false
    const host = url.hostname.toLowerCase()
    return (
      host === 'maps.google.com' ||
      host === 'www.google.com' ||
      host === 'google.com' ||
      host === 'goo.gl' ||
      host === 'maps.app.goo.gl'
    )
  } catch {
    return false
  }
}

export const eventDetailsPatchSchema = z.object({
  description: optionalText(4000).optional(),
  location: z
    .object({
      name: optionalText(160).optional(),
      address: optionalText(240).optional(),
      description: optionalText(500).optional(),
      mapsUrl: z
        .preprocess(
          (value) => (typeof value === 'string' && value.trim() === '' ? null : value),
          z
            .string()
            .trim()
            .max(1000)
            .refine(isSafeMapsUrl, 'El enlace debe ser de Google Maps (https)')
            .nullable(),
        )
        .optional(),
    })
    .strict()
    .optional(),
  schedule: z.array(eventScheduleItemSchema).max(100).optional(),
  children: eventChildrenSchema.optional(),
  footballTeams: z
    .array(eventFootballTeamSchema)
    .max(30)
    .refine(
      (teams) =>
        teams.every((team) => {
          const seen = new Set<string>()
          for (const player of team.players) {
            const key = player.trim().toLocaleLowerCase('es')
            if (seen.has(key)) return false
            seen.add(key)
          }
          return true
        }),
      'No repitas el mismo jugador dentro del mismo equipo',
    )
    .optional(),
})
export type EventDetailsPatchInput = z.infer<typeof eventDetailsPatchSchema>
