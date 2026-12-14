/**
 * Admin-managed event information shown to participants.
 * Stored as one row per event (event_details). Informational only: it never
 * affects draws, enrollments, assignments or presentation state.
 */

export type EventScheduleItem = {
  time: string
  title: string
  description: string | null
}

export type EventChild = {
  name: string
  age: number | null
}

export type EventChildren = {
  girls: EventChild[]
  boys: EventChild[]
}

export type EventFootballTeam = {
  name: string
  players: string[]
}

export type EventDetails = {
  eventId: string
  description: string | null
  location: {
    name: string | null
    address: string | null
    description: string | null
    mapsUrl: string | null
  }
  schedule: EventScheduleItem[]
  children: EventChildren
  footballTeams: EventFootballTeam[]
}

export const EMPTY_EVENT_DETAILS: Omit<EventDetails, 'eventId'> = {
  description: null,
  location: {
    name: null,
    address: null,
    description: null,
    mapsUrl: null,
  },
  schedule: [],
  children: { girls: [], boys: [] },
  footballTeams: [],
}
